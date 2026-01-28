# backend/utils/decorators.py
"""
Custom decorators for the application
"""

from functools import wraps
from flask import jsonify, current_app # Import current_app for logging
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from models.user import UserModel
from bson import ObjectId
from pymongo.errors import ConnectionFailure, OperationFailure # Import specific PyMongo errors

def _get_user_and_role(user_id):
    """
    Helper function to retrieve user object and role,
    handling both real MongoDB user IDs and virtual admin IDs.
    """
    if isinstance(user_id, str) and user_id.startswith('virtual_admin_'):
        # This is a virtual admin from hardcoded login
        return {'role': 'admin', 'is_active': True, 'name': user_id.replace('virtual_admin_', '').title() + ' Admin', 'id': user_id}, 'admin'
    
    user = None
    role = None
    
    if ObjectId.is_valid(user_id):
        try:
            user = UserModel.find_by_id(user_id)
            role = user.get('role') if user else None
        except (ConnectionFailure, OperationFailure) as e:
            current_app.logger.error(f"MongoDB connection/operation failed in decorator for user_id {user_id}: {e}")
            # If DB is down, treat user as not found for authorization purposes
            user = None
            role = None
        except Exception as e:
            current_app.logger.error(f"Unexpected error retrieving user in decorator for user_id {user_id}: {e}")
            user = None
            role = None
            
    return user, role


def admin_required(fn):
    """Decorator to require admin role"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user, role = _get_user_and_role(user_id)
        
        if not user or role != 'admin':
            return jsonify({
                'success': False,
                'message': 'Admin access required'
            }), 403
        
        return fn(*args, **kwargs)
    return wrapper


def faculty_required(fn):
    """Decorator to require faculty or higher role (admin, hod, reviewer, faculty)"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user, role = _get_user_and_role(user_id)
        
        allowed_roles = ['admin', 'faculty', 'hod', 'reviewer']
        
        if not user or role not in allowed_roles:
            return jsonify({
                'success': False,
                'message': 'Faculty access required'
            }), 403
        
        return fn(*args, **kwargs)
    return wrapper


def active_user_required(fn):
    """Decorator to require an active user"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user, _ = _get_user_and_role(user_id)
        
        if not user or not user.get('is_active', True):
            return jsonify({
                'success': False,
                'message': 'Account is inactive'
            }), 403
        
        return fn(*args, **kwargs)
    return wrapper

