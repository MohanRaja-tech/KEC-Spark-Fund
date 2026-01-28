"""
Routes package - API endpoints
"""

from flask import Blueprint

# Create blueprints
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
teams_bp = Blueprint('teams', __name__, url_prefix='/api/teams')
reviews_bp = Blueprint('reviews', __name__, url_prefix='/api/reviews')
submissions_bp = Blueprint('submissions', __name__, url_prefix='/api/submissions')
admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

# Import routes to register them
from . import auth
from . import teams
from . import reviews
from . import submissions
from . import admin