"""
Authentication routes
"""

from flask import request, jsonify
from flask_jwt_extended import (
    create_access_token, 
    create_refresh_token,
    jwt_required,
    get_jwt_identity
)
from models.user import UserModel
from . import auth_bp


@auth_bp.route('/login', methods=['POST'])
def login():
    """User login endpoint"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'message': 'No data provided'
            }), 400
        
        email = data.get('email', '').lower().strip()
        password = data.get('password', '')
        
        if not email or not password:
            return jsonify({
                'success': False,
                'message': 'Email and password are required'
            }), 400
            
        # Normal DB Login


        # Normal DB Login for others (or if password didn't match hardcode)
        # Find user
        user = UserModel.find_by_email(email)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'Email not authorized'
            }), 401
        
        if not user.get('is_active', True):
            return jsonify({
                'success': False,
                'message': 'Account is inactive'
            }), 401
        
        if not UserModel.check_password(user, password):
            return jsonify({
                'success': False,
                'message': 'Invalid password'
            }), 401
        
        # Create tokens using string user ID
        user_id = str(user['_id'])
        access_token = create_access_token(identity=user_id)
        refresh_token = create_refresh_token(identity=user_id)
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': UserModel.to_dict(user)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Login failed: {str(e)}'
        }), 500


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    try:
        current_user_id = get_jwt_identity()
        access_token = create_access_token(identity=current_user_id)
        
        return jsonify({
            'success': True,
            'access_token': access_token
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Token refresh failed: {str(e)}'
        }), 500


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current logged-in user"""
    try:
        user_id = get_jwt_identity()
        
        # Check for virtual/hardcoded admin
        if isinstance(user_id, str) and user_id.startswith('virtual_admin_'):
            email_part = user_id.replace('virtual_admin_', '')
            # Reconstruct email (approximation as we split earlier)
            from config import Config
            # Simple match against hardcoded list to find full email
            user_email = f"{email_part}@kec.edu" # default guess
            for admin_email in Config.HARDCODED_ADMINS:
                if admin_email.startswith(email_part):
                     user_email = admin_email
                     break
            
            return jsonify({
                'success': True,
                'user': {
                    'id': user_id,
                    'name': f"Admin {email_part.title()}",
                    'email': user_email,
                    'role': 'admin',
                    'initials': 'AD',
                    'is_active': True,
                    'created_at': None,
                    'added_by': 'System'
                }
            }), 200

        user = UserModel.find_by_id(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        return jsonify({
            'success': True,
            'user': UserModel.to_dict(user)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to get user: {str(e)}'
        }), 500


@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Change user password"""
    try:
        user_id = get_jwt_identity()
        
        # Block password change for virtual users
        if isinstance(user_id, str) and user_id.startswith('virtual_admin_'):
             return jsonify({
                'success': False,
                'message': 'Cannot change password for hardcoded/virtual admin accounts. Please contact system administrator.'
            }), 403

        user = UserModel.find_by_id(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        data = request.get_json()
        current_password = data.get('current_password', '')
        new_password = data.get('new_password', '')
        
        if not current_password or not new_password:
            return jsonify({
                'success': False,
                'message': 'Current and new passwords are required'
            }), 400
        
        if not UserModel.check_password(user, current_password):
            return jsonify({
                'success': False,
                'message': 'Current password is incorrect'
            }), 401
        
        if len(new_password) < 6:
            return jsonify({
                'success': False,
                'message': 'New password must be at least 6 characters'
            }), 400
        
        UserModel.set_password(user_id, new_password)
        
        return jsonify({
            'success': True,
            'message': 'Password changed successfully'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to change password: {str(e)}'
        }), 500


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """User logout (client-side token removal)"""
    return jsonify({
        'success': True,
        'message': 'Logged out successfully'
    }), 200