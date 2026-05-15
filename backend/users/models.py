from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom user model extending Django's AbstractUser.
    No extra fields needed initially — extend here as requirements grow.
    """

    class Meta:
        db_table = 'users_user'

    def __str__(self):
        return self.username
