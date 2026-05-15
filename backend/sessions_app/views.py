import time
from datetime import datetime

from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from core.runner import SimulationRunner
from core.serializers_sim import SimulationInputSerializer
from sessions_app.export import export_session_csv, export_session_json
from sessions_app.models import SimulationSession, SimulationPreset
from sessions_app.serializers import (
    SimulationSessionSerializer,
    SimulationSessionListSerializer,
    SimulationPresetSerializer,
)


class SessionPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class SimulateView(APIView):
    """POST /api/simulate/ — validate params, run simulation, persist session."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SimulationInputSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated = serializer.validated_data
        session_name = validated.pop("session_name", None) or (
            f"Simulation {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}"
        )

        # Build a unique name if needed
        base_name = session_name
        counter = 1
        while SimulationSession.objects.filter(
            user=request.user, name=session_name
        ).exists():
            session_name = f"{base_name} ({counter})"
            counter += 1

        session = SimulationSession.objects.create(
            user=request.user,
            name=session_name,
            status="running",
            parameters=validated,
        )

        t_start = time.perf_counter()
        runner = SimulationRunner()
        result = runner.run(validated)
        elapsed_ms = round((time.perf_counter() - t_start) * 1000)

        if "error" in result:
            session.status = "failed"
            session.results = result
            session.save(update_fields=["status", "results", "updated_at"])
            return Response(
                {
                    "session_id": session.id,
                    "error": result["error"],
                    "model": result.get("model"),
                    "detail": result.get("detail"),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        result["total_execution_ms"] = elapsed_ms
        session.status = "completed"
        session.results = result
        session.save(update_fields=["status", "results", "updated_at"])

        return Response(
            {"session_id": session.id, "results": result},
            status=status.HTTP_200_OK,
        )


class SessionViewSet(ModelViewSet):
    """CRUD /api/sessions/ — restricted to the authenticated user's own sessions."""

    permission_classes = [IsAuthenticated]
    pagination_class = SessionPagination

    def get_serializer_class(self):
        if self.action == "list":
            return SimulationSessionListSerializer
        return SimulationSessionSerializer

    def get_queryset(self):
        return SimulationSession.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=["get"], url_path="export")
    def export(self, request, pk=None):
        """GET /api/sessions/{id}/export/?format=csv|json"""
        session = self.get_object()
        if session.status != "completed":
            return Response(
                {"detail": "Session is not yet complete."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fmt = request.query_params.get("format", "json").lower()
        if fmt == "csv":
            return export_session_csv(session)
        return export_session_json(session)


class PresetViewSet(ReadOnlyModelViewSet):
    """Read-only /api/presets/ — public presets + user's private presets."""

    permission_classes = [IsAuthenticated]
    serializer_class = SimulationPresetSerializer

    def get_queryset(self):
        user = self.request.user
        return SimulationPreset.objects.filter(
            Q(is_public=True) | Q(created_by=user)
        )
