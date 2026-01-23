"""
URL routing for visitor app
"""

from django.urls import path
from django.views.generic import TemplateView
from . import views

urlpatterns = [
    # Main kiosk page
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    
    # API endpoints
    path('api/health/', views.health_check, name='health'),
    path('api/config/', views.get_config, name='config'),
    path('api/employees/<str:branch_id>/', views.get_employees_by_branch, name='employees_by_branch'),
    path('api/start-checkin/', views.start_checkin, name='start_checkin'),
    path('api/generate-qr/', views.generate_qr, name='generate_qr'),
    path('api/session/<str:txn_id>/', views.get_session, name='get_session'),
    path('api/callback/', views.aadhaar_callback, name='callback'),
    path('api/mock-callback/', views.mock_callback, name='mock_callback'),
    path('api/manual-checkin/', views.manual_checkin, name='manual_checkin'),
    path('api/ocr-extract/', views.ocr_extract, name='ocr_extract'),
]
