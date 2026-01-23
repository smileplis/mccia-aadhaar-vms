"""
ASGI config for aadhaar_vms project.
Includes Django Channels for WebSocket support.
"""

import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'aadhaar_vms.settings')

# Initialize Django ASGI application first
django_asgi_app = get_asgi_application()

# Import websocket routing after Django is initialized
from visitor.routing import websocket_urlpatterns

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": AuthMiddlewareStack(
        URLRouter(websocket_urlpatterns)
    ),
})
