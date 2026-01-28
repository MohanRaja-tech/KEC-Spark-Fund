# backend/routes/teams.py
"""
Team management routes
"""

from flask import request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.team import TeamModel
from models.submission import SubmissionModel
from utils.decorators import admin_required, faculty_required # Import decorators
from . import teams_bp


@teams_bp.route('', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can view all teams for review)
def get_all_teams():
    """Get all teams"""
    try:
        teams = TeamModel.get_all_teams()
        
        return jsonify({
            'success': True,
            'teams': [TeamModel.to_dict(team) for team in teams],
            'total': len(teams)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch teams: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch teams.'
        }), 500


@teams_bp.route('/my-team', methods=['GET'])
@jwt_required()
def get_my_team():
    """Get current user's team"""
    try:
        current_user_id = get_jwt_identity()
        from models.user import UserModel
        
        # Get user email
        user = UserModel.find_by_id(current_user_id)
        if not user:
             return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
            
        email = user['email']
        
        # Find team
        team = TeamModel.find_by_member_email(email)
        
        if not team:
             return jsonify({
                'success': True, # Request successful, just no team found
                'team': None
            }), 200
            
        return jsonify({
            'success': True,
            'team': TeamModel.to_dict(team, include_submissions=True)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch my team: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch team.'
        }), 500


@teams_bp.route('/<team_id>', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR
def get_team(team_id):
    """Get single team by ID"""
    try:
        team = TeamModel.find_by_id(team_id)
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        return jsonify({
            'success': True,
            'team': TeamModel.to_dict(team, include_submissions=True)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch team: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch team.'
        }), 500


@teams_bp.route('', methods=['POST'])
def register_team():
    """Register a new team (public endpoint)"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'message': 'No data provided'
            }), 400
        
        # Validate required fields
        required_fields = ['team_name', 'project_name', 'leader_name', 
                          'leader_roll', 'leader_email', 'leader_phone', 'mentor_name']
        
        for field in required_fields:
            if not data.get(field):
                return jsonify({
                    'success': False,
                    'message': f'{field.replace("_", " ").title()} is required'
                }), 400
        
        # Check for duplicate team name
        existing_team = TeamModel.find_by_name(data['team_name'])
        if existing_team:
            return jsonify({
                'success': False,
                'message': 'Team name already exists'
            }), 400
        
        # Create team
        team = TeamModel.create_team(data)
        
        return jsonify({
            'success': True,
            'message': 'Team registered successfully',
            'team': TeamModel.to_dict(team)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to register team: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to register team.'
        }), 500


@teams_bp.route('/<team_id>', methods=['PUT'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin can update teams for now)
# CONSIDER: creating a @team_leader_or_admin_required for team leaders to edit their own team.
def update_team(team_id):
    """Update team details"""
    try:
        team = TeamModel.find_by_id(team_id)
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        data = request.get_json()
        update_data = {}
        
        # Build update data
        if data.get('team_name'):
            update_data['team_name'] = data['team_name']
        if data.get('project_name'):
            update_data['project_name'] = data['project_name']
        if data.get('status'):
            update_data['status'] = data['status']
        
        # Update leader info
        if any(data.get(f'leader_{field}') for field in ['name', 'roll', 'email', 'phone']):
            leader = team.get('leader', {})
            if data.get('leader_name'):
                leader['name'] = data['leader_name']
            if data.get('leader_roll'):
                leader['roll_number'] = data['leader_roll']
            if data.get('leader_email'):
                leader['email'] = data['leader_email']
            if data.get('leader_phone'):
                leader['phone'] = data['leader_phone']
            update_data['leader'] = leader
        
        # Update mentor info
        if any(data.get(f'mentor_{field}') for field in ['name', 'email', 'phone']):
            mentor = team.get('mentor', {})
            if data.get('mentor_name'):
                mentor['name'] = data['mentor_name']
            if data.get('mentor_email'):
                mentor['email'] = data['mentor_email']
            if data.get('mentor_phone'):
                mentor['phone'] = data['mentor_phone']
            update_data['mentor'] = mentor
        
        if update_data:
            team = TeamModel.update_team(team_id, update_data)
        
        return jsonify({
            'success': True,
            'message': 'Team updated successfully',
            'team': TeamModel.to_dict(team)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to update team: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to update team.'
        }), 500


@teams_bp.route('/<team_id>', methods=['DELETE'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin can delete teams)
def delete_team(team_id):
    """Delete a team"""
    try:
        team = TeamModel.find_by_id(team_id)
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        TeamModel.delete_team(team_id)
        
        return jsonify({
            'success': True,
            'message': 'Team deleted successfully'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to delete team: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to delete team.'
        }), 500


@teams_bp.route('/<team_id>/members', methods=['POST'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin can add members for now)
# CONSIDER: creating a @team_leader_or_admin_required for team leaders to add their own members.
def add_team_member(team_id):
    """Add a member to team"""
    try:
        team = TeamModel.find_by_id(team_id)
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        data = request.get_json()
        
        if not data.get('name') or not data.get('roll_number'):
            return jsonify({
                'success': False,
                'message': 'Name and roll number are required'
            }), 400
        
        team = TeamModel.add_member(team_id, data)
        
        return jsonify({
            'success': True,
            'message': 'Member added successfully',
            'team': TeamModel.to_dict(team)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to add member: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to add member.'
        }), 500


@teams_bp.route('/stats', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR
def get_team_stats():
    """Get team statistics"""
    try:
        total_teams = TeamModel.count()
        teams_with_ppt = TeamModel.get_teams_with_submissions()
        
        return jsonify({
            'success': True,
            'stats': {
                'total_teams': total_teams,
                'submitted_teams': teams_with_ppt,
                'pending_teams': total_teams - teams_with_ppt
            }
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch stats: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch stats.'
        }), 500

