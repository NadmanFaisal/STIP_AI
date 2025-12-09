import pytest
from django.contrib.auth.models import User
from api.serializers import RegisterSerializer, FavoriteSerializer
from api.models import FavoriteRouteStop

@pytest.mark.django_db
class TestRegisterSerializer:

    def test_valid_user_registration(self):
        valid_data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "strongpassword123"
        }
        
        serializer = RegisterSerializer(data=valid_data)
        
        assert serializer.is_valid()
        
        user = serializer.save()
        
        assert user.username == "newuser"
        assert user.email == "new@example.com"
        assert user.password != "strongpassword123"
        assert user.check_password("strongpassword123")

