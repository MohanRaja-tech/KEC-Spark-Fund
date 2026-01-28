# backend/routes/reviews.py
"""
Review management routes
"""

from flask import request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.review import ReviewModel, ReviewCommentModel, ConsolidatedReportModel
from models.team import TeamModel
from models.user import UserModel
from utils.decorators import admin_required, faculty_required # Import decorators
from . import reviews_bp


@reviews_bp.route('', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can view all reviews)
def get_all_reviews():
    """Get all reviews"""
    try:
        reviews = ReviewModel.get_all_reviews()
        
        return jsonify({
            'success': True,
            'reviews': [ReviewModel.to_dict(review) for review in reviews],
            'total': len(reviews)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch reviews: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch reviews.'
        }), 500


@reviews_bp.route('/<review_id>', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR
def get_review(review_id):
    """Get single review by ID"""
    try:
        review = ReviewModel.find_by_id(review_id)
        
        if not review:
            return jsonify({
                'success': False,
                'message': 'Review not found'
            }), 404
        
        return jsonify({
            'success': True,
            'review': ReviewModel.to_dict(review)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch review: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch review.'
        }), 500


@reviews_bp.route('', methods=['POST'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin can create reviews)
def create_review():
    """Create a new review"""
    try:
        user_id = get_jwt_identity()
        from utils.decorators import _get_user_and_role
        user, _ = _get_user_and_role(user_id) # Get user for 'created_by' field
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        data = request.get_json()
        
        if not data.get('name') or not data.get('date'):
            return jsonify({
                'success': False,
                'message': 'Name and date are required'
            }), 400
        
        # Check for duplicate name
        existing = ReviewModel.find_by_name(data['name'])
        if existing:
            return jsonify({
                'success': False,
                'message': 'A review with this name already exists'
            }), 400
        
        review = ReviewModel.create_review(data, created_by=user['name'])
        
        return jsonify({
            'success': True,
            'message': 'Review created successfully',
            'review': ReviewModel.to_dict(review)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to create review: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to create review.'
        }), 500


@reviews_bp.route('/<review_id>', methods=['DELETE'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin can delete reviews)
def delete_review(review_id):
    """Delete a review"""
    try:
        review = ReviewModel.find_by_id(review_id)
        
        if not review:
            return jsonify({
                'success': False,
                'message': 'Review not found'
            }), 404
        
        ReviewModel.delete_review(review_id)
        
        return jsonify({
            'success': True,
            'message': 'Review deleted successfully'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to delete review: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to delete review.'
        }), 500


@reviews_bp.route('/<review_id>/teams/<team_id>/comments', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can view comments)
def get_review_comments(review_id, team_id):
    """Get all comments for a team's review"""
    try:
        comments = ReviewCommentModel.get_review_comments(review_id, team_id)
        
        return jsonify({
            'success': True,
            'comments': [ReviewCommentModel.to_dict(c) for c in comments],
            'total': len(comments)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch comments: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch comments.'
        }), 500


@reviews_bp.route('/<review_id>/teams/<team_id>/comments', methods=['POST'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can add/update comments)
def add_review_comment(review_id, team_id):
    """Add a review comment"""
    try:
        user_id = get_jwt_identity()
        from utils.decorators import _get_user_and_role
        user, _ = _get_user_and_role(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        # Verify review and team exist
        review = ReviewModel.find_by_id(review_id)
        team = TeamModel.find_by_id(team_id)
        
        if not review:
            return jsonify({
                'success': False,
                'message': 'Review not found'
            }), 404
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        data = request.get_json()
        
        if not data.get('feedback'):
            return jsonify({
                'success': False,
                'message': 'Feedback is required'
            }), 400
        
        # Check if user already submitted for this review
        existing = ReviewCommentModel.find_user_comment(review_id, team_id, user['id'] if user_id.startswith('virtual_admin_') else user_id)
        
        if existing:
            # Update existing comment
            update_data = {
                'feedback': data['feedback'],
                'status': data.get('status', 'Submitted'),
                'marks': data.get('marks'),
                'recommendations': data.get('recommendations')
            }
            comment = ReviewCommentModel.update_comment(existing['_id'], update_data)
            
            return jsonify({
                'success': True,
                'message': 'Review updated successfully',
                'comment': ReviewCommentModel.to_dict(comment)
            }), 200
        
        # Create new comment
        comment_data = {
            'review_id': review_id,
            'team_id': team_id,
            'user_id': user['id'] if user_id.startswith('virtual_admin_') else user_id, # Use correct ID for virtual admin
            'feedback': data['feedback'],
            'status': data.get('status', 'Submitted'),
            'marks': data.get('marks'),
            'recommendations': data.get('recommendations')
        }
        
        comment = ReviewCommentModel.create_comment(comment_data)
        
        # Update team status if needed
        if team.get('status') == 'registered': # Should be submitted after PPT upload
            TeamModel.update_status(team_id, 'under-review')
        
        return jsonify({
            'success': True,
            'message': 'Review submitted successfully',
            'comment': ReviewCommentModel.to_dict(comment)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to submit review: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to submit review.'
        }), 500


@reviews_bp.route('/comments/<comment_id>', methods=['DELETE'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can delete their own or admin can delete any)
def delete_review_comment(comment_id):
    """Delete a review comment"""
    try:
        user_id = get_jwt_identity()
        from utils.decorators import _get_user_and_role
        current_user, _ = _get_user_and_role(user_id)
        
        comment = ReviewCommentModel.find_by_id(comment_id)
        
        if not comment:
            return jsonify({
                'success': False,
                'message': 'Comment not found'
            }), 404
        
        # Only allow owner or admin to delete
        # Convert to string for comparison, handle virtual admin ID correctly
        comment_user_id_str = str(comment['user_id'])
        current_user_id_str = str(user_id) if ObjectId.is_valid(user_id) else user_id
        
        if comment_user_id_str != current_user_id_str and current_user.get('role') != 'admin':
            return jsonify({
                'success': False,
                'message': 'Not authorized to delete this comment'
            }), 403
        
        ReviewCommentModel.delete_comment(comment_id)
        
        return jsonify({
            'success': True,
            'message': 'Comment deleted successfully'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to delete comment: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to delete comment.'
        }), 500


@reviews_bp.route('/<review_id>/teams/<team_id>/consolidated', methods=['POST'])
@jwt_required()
@faculty_required # Faculty members can save consolidated report
def save_consolidated_report(review_id, team_id):
    """Save consolidated report for a team"""
    try:
        user_id = get_jwt_identity()
        from utils.decorators import _get_user_and_role
        user, _ = _get_user_and_role(user_id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        # Get user name with fallback
        user_name = user.get('name', 'Unknown User')
        
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'message': 'No data provided'
            }), 400
        
        if not data.get('content'):
            return jsonify({
                'success': False,
                'message': 'Content is required'
            }), 400
        
        report = ConsolidatedReportModel.save_report(
            review_id=review_id,
            team_id=team_id,
            content=data['content'],
            updated_by=user_name,
            is_published=data.get('is_published', False)
        )
        
        return jsonify({
            'success': True,
            'message': 'Consolidated report saved successfully',
            'report': ConsolidatedReportModel.to_dict(report)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to save report: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to save report: {str(e)}'
        }), 500


@reviews_bp.route('/<review_id>/teams/<team_id>/consolidated', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can view consolidated report)
def get_consolidated_report(review_id, team_id):
    """Get consolidated report for a team"""
    try:
        report = ConsolidatedReportModel.get_report(review_id, team_id)
        
        return jsonify({
            'success': True,
            'report': ConsolidatedReportModel.to_dict(report) if report else None
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch report: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch report.'
        }), 500


@reviews_bp.route('/teams/<team_id>/history', methods=['GET'])
@jwt_required()
@faculty_required # ADD THIS DECORATOR (Faculty can view team review history)
def get_team_review_history(team_id):
    """Get all review history for a team"""
    try:
        comments = ReviewCommentModel.get_team_review_history(team_id)
        
        return jsonify({
            'success': True,
            'history': [ReviewCommentModel.to_dict(c) for c in comments],
            'total': len(comments)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch history: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch history.'
        }), 500

