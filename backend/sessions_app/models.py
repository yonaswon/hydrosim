from django.conf import settings
from django.db import models


class SimulationSession(models.Model):
    """
    Persisted record of a simulation run including input parameters and output results.
    Implemented in Task 8.1.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('running', 'Running'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='simulation_sessions',
    )
    name = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    parameters = models.JSONField()
    results = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [('user', 'name')]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} — {self.name} ({self.status})"


class SimulationPreset(models.Model):
    """
    Named, reusable set of simulation input parameters.
    Implemented in Task 8.1.
    """
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    parameters = models.JSONField()
    is_public = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='simulation_presets',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['category', 'name']

    def __str__(self):
        return f"{self.name} ({self.category})"
