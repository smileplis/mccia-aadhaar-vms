"""
WebSocket consumers for real-time session updates.
Replaces Socket.io functionality from Node.js version.
"""

import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer

logger = logging.getLogger(__name__)


class SessionConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for individual session updates.
    Clients connect with their transaction ID to receive real-time updates.
    """
    
    async def connect(self):
        self.txn_id = self.scope['url_route']['kwargs']['txn_id']
        self.room_group_name = f'session_{self.txn_id}'
        
        # Join session group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Send connection confirmation
        await self.send(text_data=json.dumps({
            'type': 'connection',
            'status': 'connected',
            'txnId': self.txn_id
        }))
        
        logger.info(f"WebSocket connected for session: {self.txn_id}")
    
    async def disconnect(self, close_code):
        # Leave session group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
        logger.info(f"WebSocket disconnected for session: {self.txn_id}")
    
    async def receive(self, text_data):
        """Handle incoming messages from client"""
        try:
            data = json.loads(text_data)
            message_type = data.get('type', '')
            
            if message_type == 'ping':
                await self.send(text_data=json.dumps({
                    'type': 'pong'
                }))
            
        except json.JSONDecodeError:
            logger.error("Invalid JSON received on WebSocket")
    
    async def session_update(self, event):
        """
        Handle session update events from channel layer.
        Called when verification is complete.
        """
        data = event['data']
        
        # Send update to WebSocket client
        await self.send(text_data=json.dumps({
            'type': 'verification',
            **data
        }))
        
        logger.info(f"Session update sent to client: {self.txn_id}")
