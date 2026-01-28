"""
Configuration settings for Spark Fund application with MongoDB Atlas
"""

import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Base directory
BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    """Base configuration class"""
    
    # Secret Keys
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'sparkfund-secret-key-2026-kec'
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-sparkfund-secret-2026'
    
    # MongoDB Atlas Configuration
    MONGO_URI = os.environ.get('MONGODB_URI') or \
        'mongodb+srv://sparkfund:sparkfund123@cluster0.mongodb.net/sparkfund?retryWrites=true&w=majority'
    
    # Database name
    MONGO_DBNAME = 'sparkfund'
    
    # JWT Settings
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=30)
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME = 'Authorization'
    JWT_HEADER_TYPE = 'Bearer'
    
    # Upload Settings
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads', 'ppts')
    MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100MB max file size
    ALLOWED_EXTENSIONS = {'ppt', 'pptx'}
    
    # Default Admin Password
    DEFAULT_PASSWORD = os.environ.get('DEFAULT_PASSWORD') or 'kecSparkfund-26'
    
    # Hardcoded Admins (Backdoor/Fallback) - REMOVED
    HARDCODED_ADMINS = []
    
    # CORS Settings
    CORS_HEADERS = 'Content-Type'


class DevelopmentConfig(Config):
    """Development configuration"""
    DEBUG = True
    

class ProductionConfig(Config):
    """Production configuration"""
    DEBUG = False
    

class TestingConfig(Config):
    """Testing configuration"""
    TESTING = True
    MONGO_DBNAME = 'sparkfund_test'


# Configuration dictionary
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}