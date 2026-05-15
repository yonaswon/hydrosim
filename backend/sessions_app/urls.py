from django.urls import path, include
from rest_framework.routers import DefaultRouter

from sessions_app.views import SimulateView, SessionViewSet, PresetViewSet

router = DefaultRouter()
router.register(r"sessions", SessionViewSet, basename="session")
router.register(r"presets", PresetViewSet, basename="preset")

urlpatterns = [
    path("simulate/", SimulateView.as_view(), name="simulate"),
    path("", include(router.urls)),
]
