import pytest
import jwt
from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.test import APIRequestFactory
from api.authentication import ServiceTokenAuthentication

@pytest.mark.django_db
class TestServiceAuthentication:

    # src: https://www.django-rest-framework.org/api-guide/testing/
    def test_valid_service_token(self):
        payload = {"service": "polling_service"}
        token = jwt.encode(payload, settings.SERVICE_SECRET_KEY, algorithm='HS256')
        
        factory = APIRequestFactory()
        request = factory.get('/')
        request.headers = {'X-Service-Token': token}

        auth = ServiceTokenAuthentication()
        user, auth_none = auth.authenticate(request)

        assert user.is_service is True
        assert user.service_name == "polling_service"
    
    def test_invalid_token(self):
        token = jwt.encode({"service": "polling_service"}, "test_invalid_service_token", algorithm='HS256')
        
        factory = APIRequestFactory()
        request = factory.get('/')
        request.headers = {'X-Service-Token': token}

        auth = ServiceTokenAuthentication()
        
        with pytest.raises(AuthenticationFailed):
            auth.authenticate(request)

    def test_untrusted_service(self):
        token = jwt.encode({"service": "untrusted_service"}, settings.SERVICE_SECRET_KEY, algorithm='HS256')
        
        factory = APIRequestFactory()
        request = factory.get('/')
        request.headers = {'X-Service-Token': token}

        auth = ServiceTokenAuthentication()
        
        with pytest.raises(AuthenticationFailed) as reply:
            auth.authenticate(request)
        assert "Unknown service" in str(reply.value)
