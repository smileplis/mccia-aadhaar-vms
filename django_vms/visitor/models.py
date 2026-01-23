"""
Models for MCCIA Visitor Management System
"""

from django.db import models
import uuid


class VisitorSession(models.Model):
    """
    Stores Aadhaar verification session data.
    Each session represents a check-in attempt.
    """
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('failed', 'Failed'),
        ('expired', 'Expired'),
    ]
    
    VERIFICATION_CHOICES = [
        ('aadhaar', 'Aadhaar Verified'),
        ('manual', 'Manual Entry'),
    ]
    
    # Session identification
    txn_id = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    verification_type = models.CharField(max_length=20, choices=VERIFICATION_CHOICES, default='aadhaar')
    
    # Pre-check-in context
    branch_id = models.CharField(max_length=50, blank=True)
    branch_name = models.CharField(max_length=100, blank=True)
    host_name = models.CharField(max_length=100, blank=True)
    host_email = models.CharField(max_length=255, blank=True)
    company = models.CharField(max_length=200, blank=True)
    purpose = models.CharField(max_length=100, blank=True)
    
    # Visitor data (populated after verification)
    visitor_name = models.CharField(max_length=200, blank=True)
    visitor_mobile = models.CharField(max_length=20, blank=True)
    visitor_email = models.CharField(max_length=255, blank=True)
    visitor_photo = models.TextField(blank=True)  # Base64 photo data
    visitor_designation = models.CharField(max_length=100, blank=True)
    
    # QR code data
    qr_data = models.TextField(blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Visitor Session'
        verbose_name_plural = 'Visitor Sessions'
    
    def __str__(self):
        return f"{self.visitor_name or 'Pending'} - {self.txn_id}"


class VisitorLog(models.Model):
    """
    Log of all visitor check-ins for audit purposes.
    """
    
    session = models.ForeignKey(VisitorSession, on_delete=models.CASCADE, related_name='logs')
    action = models.CharField(max_length=50)
    details = models.JSONField(default=dict)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-timestamp']
    
    def __str__(self):
        return f"{self.action} - {self.timestamp}"
