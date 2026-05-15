from rest_framework import serializers
from django.contrib.auth import get_user_model
from sessions_app.models import SimulationSession, SimulationPreset

User = get_user_model()


class UserMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email")


class SimulationSessionSerializer(serializers.ModelSerializer):
    user = UserMinimalSerializer(read_only=True)

    class Meta:
        model = SimulationSession
        fields = (
            "id", "user", "name", "status",
            "parameters", "results",
            "created_at", "updated_at",
        )
        read_only_fields = ("id", "user", "results", "created_at", "updated_at")


class SimulationSessionListSerializer(serializers.ModelSerializer):
    """Lighter serializer for list views — omits full results."""
    class Meta:
        model = SimulationSession
        fields = (
            "id", "name", "status",
            "created_at", "updated_at",
        )
        read_only_fields = fields


class SimulationPresetSerializer(serializers.ModelSerializer):
    class Meta:
        model = SimulationPreset
        fields = (
            "id", "name", "category",
            "parameters", "is_public",
            "created_by", "created_at",
        )
        read_only_fields = fields
