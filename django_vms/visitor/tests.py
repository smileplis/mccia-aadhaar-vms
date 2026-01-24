from django.test import TestCase
from unittest.mock import patch, mock_open
from .views import load_config

class ConfigTests(TestCase):
    def setUp(self):
        # clear cache before each test
        load_config.cache_clear()

    @patch('builtins.open', new_callable=mock_open, read_data='{"test": "data"}')
    def test_load_config_caching(self, mock_file):
        # First call
        config1 = load_config()
        self.assertEqual(config1, {"test": "data"})

        # Second call
        config2 = load_config()
        self.assertEqual(config2, {"test": "data"})

        # Check that open was called only once
        mock_file.assert_called_once()
