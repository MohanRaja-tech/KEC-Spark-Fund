# backend/routes/admin.py
"""
Admin management routes
"""

from flask import request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.user import UserModel
from models.team import TeamModel
from models.review import ReviewModel
from models.submission import SubmissionModel
from utils.decorators import admin_required, faculty_required # Import new decorators
from . import admin_bp


@admin_bp.route('/users', methods=['GET'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def get_all_users():
    """Get all authorized users"""
    try:
        users = UserModel.get_all_users()
        
        return jsonify({
            'success': True,
            'users': [UserModel.to_dict(user) for user in users],
            'total': len(users)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': 'Failed to fetch users.' # Generic error message
        }), 500


@admin_bp.route('/users', methods=['POST'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def add_user():
    """Add a new authorized user"""
    try:
        current_user_id = get_jwt_identity()
        
        # Use helper for consistency with decorators
        from utils.decorators import _get_user_and_role
        current_user, _ = _get_user_and_role(current_user_id)
        
        if not current_user:
            return jsonify({
                'success': False,
                'message': 'Current user not found'
            }), 404
        
        data = request.get_json()
        
        if not data.get('name') or not data.get('email'):
            return jsonify({
                'success': False,
                'message': 'Name and email are required'
            }), 400
        
        email = data['email'].lower().strip()
        
        # Check for duplicate email
        existing = UserModel.find_by_email(email)
        if existing:
            return jsonify({
                'success': False,
                'message': 'This email is already registered'
            }), 400
        
        # Use default password if not provided
        password = data.get('password') or current_app.config['DEFAULT_PASSWORD']
        
        user = UserModel.create_user(
            name=data['name'],
            email=email,
            password=password,
            role=data.get('role', 'student'),
            added_by=current_user['name']
        )
        
        return jsonify({
            'success': True,
            'message': f'{user["name"]} has been added to authorized users',
            'user': UserModel.to_dict(user)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to add user: {str(e)}") # Log detailed error
        return jsonify({
            'success': False,
            'message': 'Failed to add user.' # Generic error message
        }), 500


@admin_bp.route('/users/<user_id>', methods=['PUT'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def update_user(user_id):
    """Update a user"""
    try:
        user = UserModel.find_by_id(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        data = request.get_json()
        update_data = {}
        
        if data.get('name'):
            update_data['name'] = data['name']
        
        if data.get('email'):
            email = data['email'].lower().strip()
            # Check for duplicate email (excluding current user)
            existing = UserModel.find_by_email(email)
            if existing and str(existing['_id']) != user_id:
                return jsonify({
                    'success': False,
                    'message': 'This email is already in use'
                }), 400
            update_data['email'] = email
        
        if data.get('password'):
            update_data['password'] = data['password']
        
        if data.get('role'):
            update_data['role'] = data['role']
        
        if 'is_active' in data:
            update_data['is_active'] = data['is_active']
        
        if update_data:
            user = UserModel.update_user(user_id, update_data)
        
        return jsonify({
            'success': True,
            'message': 'User updated successfully',
            'user': UserModel.to_dict(user)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to update user: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to update user.'
        }), 500


@admin_bp.route('/users/<user_id>', methods=['DELETE'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def delete_user(user_id):
    """Delete a user"""
    try:
        current_user_id = get_jwt_identity()
        
        # Prevent self-deletion for real users (virtual admins can't delete themselves this way anyway)
        from bson import ObjectId # Import ObjectId
        if ObjectId.is_valid(current_user_id) and str(ObjectId(current_user_id)) == user_id:
            return jsonify({
                'success': False,
                'message': 'You cannot delete yourself'
            }), 400
        
        user = UserModel.find_by_id(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        user_name = user['name']
        UserModel.delete_user(user_id)
        
        return jsonify({
            'success': True,
            'message': f'{user_name} has been removed from authorized users'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to delete user: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to delete user.'
        }), 500


@admin_bp.route('/users/<user_id>/reset-password', methods=['POST'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def reset_user_password(user_id):
    """Reset user password to default"""
    try:
        user = UserModel.find_by_id(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        default_password = current_app.config['DEFAULT_PASSWORD']
        UserModel.set_password(user_id, default_password)
        
        return jsonify({
            'success': True,
            'message': f'Password reset to default for {user["name"]}'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to reset password: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to reset password.'
        }), 500


@admin_bp.route('/dashboard-stats', methods=['GET'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def get_dashboard_stats():
    """Get dashboard statistics"""
    try:
        total_teams = TeamModel.count()
        # Count only active students (not admins or faculty)
        from models import mongo
        total_users = mongo.db.users.count_documents({'is_active': True, 'role': 'student'})
        total_reviews = ReviewModel.count()
        teams_with_ppt = TeamModel.get_teams_with_submissions()
        
        # Get recent reviews
        # OPTIMIZATION: This still fetches all and slices. For large datasets,
        # consider adding a limit directly to `get_all_reviews` in the model.
        reviews = ReviewModel.get_all_reviews()[:5] 
        
        return jsonify({
            'success': True,
            'stats': {
                'total_teams': total_teams,
                'submitted_teams': teams_with_ppt,
                'authorized_users': total_users,
                'total_reviews': total_reviews
            },
            'recent_reviews': [ReviewModel.to_dict(r) for r in reviews]
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch stats: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch dashboard stats.'
        }), 500


@admin_bp.route('/search', methods=['GET'])
@jwt_required()
@admin_required # ADD THIS DECORATOR
def search():
    """Global search for teams and users"""
    try:
        query = request.args.get('q', '').strip()
        
        if not query:
            return jsonify({
                'success': True,
                'teams': [],
                'users': []
            }), 200
        
        # Search teams
        from models import mongo
        teams = list(mongo.db.teams.find({
            '$or': [
                {'team_name': {'$regex': query, '$options': 'i'}},
                {'project_name': {'$regex': query, '$options': 'i'}},
                {'leader.name': {'$regex': query, '$options': 'i'}}
            ]
        }).limit(10))
        
        # Search users
        users = list(mongo.db.users.find({
            '$or': [
                {'name': {'$regex': query, '$options': 'i'}},
                {'email': {'$regex': query, '$options': 'i'}}
            ]
        }).limit(10))
        
        return jsonify({
            'success': True,
            'teams': [TeamModel.to_dict(t) for t in teams],
            'users': [UserModel.to_dict(u) for u in users]
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Search failed: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Search failed.'
        }), 500

