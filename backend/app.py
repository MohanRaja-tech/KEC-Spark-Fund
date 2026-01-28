# backend/app.py

import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS # Ensure this is imported
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

from config import config
from models import mongo, bcrypt, UserModel


def create_app(config_name='default'):
    """Application factory"""
    
    # Load environment variables
    load_dotenv()
    
    # Initialize Flask app
    # static_folder points to the base directory of the project, NOT inside backend
    app = Flask(__name__, static_folder='../static', static_url_path='/static') 
    
    # Load configuration
    app.config.from_object(config[config_name])
    
    # Ensure upload folder exists
    upload_folder = app.config.get('UPLOAD_FOLDER')
    if upload_folder and not os.path.exists(upload_folder):
        os.makedirs(upload_folder)
    
    # Initialize extensions
    
    # --- START OF CORS FIX ---
    # Determine the frontend origins based on configuration or environment
    # In development, your frontend often runs on a different port like 3000, 8080, or 5500 (Live Server)
    # In production, replace these with your actual frontend domain(s)
    
    # Define a list of explicitly allowed origins
    # IMPORTANT: In production, do NOT use "*" or "file://*".
    # Replace with your actual frontend domain, e.g., "https://yourfrontend.com"
    allowed_origins = [
        "http://localhost:5500",      # Your Live Server default origin
        "http://127.0.0.1:5500",      # Another common Live Server origin
        "http://localhost:3000",      # Common for React/Vue dev servers
        "http://127.0.0.1:3000",      # Common for React/Vue dev servers
        "http://localhost:8080",      # Common for other dev servers
        "http://127.0.0.1:8080",      # Common for other dev servers
        # "https://your-production-frontend.com", # Add your production frontend domain here
        # "https://your-admin-frontend.com",      # Add your admin frontend domain here
    ]

    # You had a conditional check for DEBUG, but let's make it simpler for now
    # If config_name is 'development' or app.config.get('DEBUG') is True,
    # you might add more permissive origins, but it's generally better to be explicit.
    # For now, we'll just add the common dev server origins.

    CORS(app, resources={
        r"/api/*": {
            "origins": "*", # Allow all origins for development (including file://)
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })
    # --- END OF CORS FIX ---
    
    # Initialize MongoDB
    import certifi
    mongo.init_app(app, tlsCAFile=certifi.where())
    
    # Initialize Bcrypt
    bcrypt.init_app(app)
    
    # Initialize JWT
    jwt = JWTManager(app)
    
    # JWT error handlers
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'success': False,
            'message': 'Token has expired'
        }), 401
    
    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({
            'success': False,
            'message': 'Invalid token'
        }), 401
    
    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({
            'success': False,
            'message': 'Authorization token is missing'
        }), 401
    
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        return False  # Implement token blocklist if needed
    
    # Register blueprints
    from routes import auth_bp, teams_bp, reviews_bp, submissions_bp, admin_bp
    
    app.register_blueprint(auth_bp)
    app.register_blueprint(teams_bp)
    app.register_blueprint(reviews_bp)
    app.register_blueprint(submissions_bp)
    app.register_blueprint(admin_bp)
    
    # Root route
    @app.route('/')
    def index():
        return jsonify({
            'name': 'Spark Fund API',
            'version': '1.0.0',
            'database': 'MongoDB Atlas',
            'status': 'running',
            'endpoints': {
                'auth': '/api/auth',
                'teams': '/api/teams',
                'reviews': '/api/reviews',
                'submissions': '/api/submissions',
                'admin': '/api/admin'
            }
        })
    
    # Health check
    @app.route('/health')
    def health_check():
        try:
            # Test MongoDB connection
            mongo.db.command('ping')
            db_status = 'connected'
        except Exception as e:
            db_status = f'error: {str(e)}'
        
        return jsonify({
            'status': 'healthy',
            'database': db_status
        })
    
    # Serve frontend files (for development)
    @app.route('/app/<path:path>')
    def serve_frontend(path):
        # This assumes frontend files are one level up from backend/app.py
        frontend_folder = os.path.join(os.path.dirname(__file__), '..') 
        return send_from_directory(frontend_folder, path)

    
    # Initialize default admin user
    with app.app_context():
        try:
            # Check if admin exists
            admin_email = 'admin@kec.edu'
            existing_admin = UserModel.find_by_email(admin_email)
            
            if not existing_admin:
                admin = UserModel.create_user(
                    name='Dr. Sarah Johnson',
                    email=admin_email,
                    password=app.config['DEFAULT_PASSWORD'],
                    role='admin',
                    added_by='System'
                )
                print(f"✅ Default admin user created: {admin_email}")
            else:
                print(f"ℹ️  Admin user already exists: {admin_email}")
                
        except Exception as e:
            print(f"⚠️  Could not initialize admin user: {str(e)}")
    
    return app


# Create app instance
app = create_app(os.environ.get('FLASK_ENV', 'development'))


if __name__ == '__main__':
    app.run(debug=True, port=5000)