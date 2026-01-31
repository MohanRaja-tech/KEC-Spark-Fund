# backend/routes/submissions.py
"""
PPT Submission routes
"""

import os
from flask import request, jsonify, send_from_directory, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models.submission import SubmissionModel
from models.team import TeamModel
from models.user import UserModel
from utils.helpers import allowed_file, format_file_size, generate_unique_filename, create_upload_folder
from utils.decorators import admin_required, faculty_required
from . import submissions_bp


@submissions_bp.route('/team/<team_id>', methods=['GET'])
@jwt_required()
# ADD THIS DECORATOR (Faculty need to see submissions)
def get_team_submissions(team_id):
    """Get all submissions for a team"""
    try:
        team = TeamModel.find_by_id(team_id)
        
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        submissions = SubmissionModel.get_team_submissions(team_id)
        
        return jsonify({
            'success': True,
            'submissions': [SubmissionModel.to_dict(sub) for sub in submissions],
            'total': len(submissions)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to fetch submissions: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch submissions.'
        }), 500


@submissions_bp.route('/submit-drive-link', methods=['POST'])
@jwt_required()
def submit_drive_link():
    """Submit a Google Drive link for PPT"""
    try:
        data = request.get_json()
        
        # Get required fields
        drive_link = data.get('drive_link', '').strip()
        team_id = data.get('team_id')
        review_phase = data.get('review_phase', 'Review 1')
        review_id = data.get('review_id')
        
        # Validate inputs
        if not drive_link:
            return jsonify({
                'success': False,
                'message': 'Google Drive link is required'
            }), 400
        
        if not team_id:
            return jsonify({
                'success': False,
                'message': 'Team ID is required'
            }), 400
        
        # Validate team exists
        team = TeamModel.find_by_id(team_id)
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        # Get current user (just to log who submitted)
        current_user_id = get_jwt_identity()
        current_app.logger.info(f"User {current_user_id} submitting drive link for team {team_id}")
        
        # Create submission record with drive link (no validation)
        team_name = team.get('team_name', 'team')
        submission_data = {
            'team_id': team_id,
            'file_name': f"{team_name}_{review_phase}_presentation",
            'drive_link': drive_link,
            'submission_type': 'drive_link',
            'file_type': 'pptx',
            'review_id': review_id,
            'review_phase': review_phase
        }
        
        submission = SubmissionModel.create_submission(submission_data)
        
        return jsonify({
            'success': True,
            'message': 'Google Drive link submitted successfully',
            'submission': SubmissionModel.to_dict(submission)
        }), 201
        
    except Exception as e:
        import traceback
        current_app.logger.error(f"Failed to submit drive link: {str(e)}")
        current_app.logger.error(traceback.format_exc())
        return jsonify({
            'success': False,
            'message': f'Failed to submit drive link: {str(e)}'
        }), 500


@submissions_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_submission():
    """Upload a PPT file (legacy support)"""
    try:
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'message': 'No file provided'
            }), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({
                'success': False,
                'message': 'No file selected'
            }), 400
        
        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'message': 'Only PPT and PPTX files are allowed'
            }), 400
        
        # Get team_id from form data
        team_id = request.form.get('team_id')
        review_phase = request.form.get('review_phase', 'Review 1')
        review_id = request.form.get('review_id')
        
        if not team_id:
            return jsonify({
                'success': False,
                'message': 'Team ID is required'
            }), 400
        
        team = TeamModel.find_by_id(team_id)
        if not team:
            return jsonify({
                'success': False,
                'message': 'Team not found'
            }), 404
        
        # Get current user (just to log who uploaded)
        current_user_id = get_jwt_identity()
        current_app.logger.info(f"User {current_user_id} uploading file for team {team_id}")
        
        # Create upload folder if needed
        upload_folder = create_upload_folder()
        
        # Generate unique filename
        original_filename = secure_filename(file.filename)
        unique_filename = generate_unique_filename(original_filename)
        file_path = os.path.join(upload_folder, unique_filename)
        
        # Save file
        file.save(file_path)
        
        # Get file size
        file_size = format_file_size(os.path.getsize(file_path))
        
        # Create submission record
        submission_data = {
            'team_id': team_id,
            'file_name': original_filename,
            'file_path': unique_filename,
            'file_size': file_size,
            'file_type': original_filename.rsplit('.', 1)[1].lower() if '.' in original_filename else 'pptx',
            'submission_type': 'file_upload',
            'review_id': review_id,
            'review_phase': review_phase
        }
        
        submission = SubmissionModel.create_submission(submission_data)
        
        return jsonify({
            'success': True,
            'message': 'File uploaded successfully',
            'submission': SubmissionModel.to_dict(submission)
        }), 201
        
    except Exception as e:
        current_app.logger.error(f"Failed to upload file: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to upload file.'
        }), 500


@submissions_bp.route('/download/<submission_id>', methods=['GET'])
@jwt_required()

def download_submission(submission_id):
    """Download a submission file or get drive link"""
    try:
        submission = SubmissionModel.find_by_id(submission_id)
        
        if not submission:
            return jsonify({
                'success': False,
                'message': 'Submission not found'
            }), 404
        
        # --- GRANULAR AUTHORIZATION NEEDED HERE FOR PRODUCTION ---
        # Current user should be an admin, or faculty member, or the team leader.
        # This is partially covered by @faculty_required, but if teams can download their own,
        # additional check for team leader is needed.
        
        # Check if this is a Google Drive link submission
        if submission.get('submission_type') == 'drive_link':
            # Return the drive link for the frontend to open
            return jsonify({
                'success': True,
                'type': 'drive_link',
                'drive_link': submission.get('drive_link'),
                'message': 'Google Drive link'
            }), 200
        
        # For file uploads, send the file
        upload_folder = current_app.config['UPLOAD_FOLDER']
        
        if not submission.get('file_path'):
            return jsonify({
                'success': False,
                'message': 'File not found for this submission'
            }), 404
        
        return send_from_directory(
            upload_folder,
            submission['file_path'],
            as_attachment=True,
            download_name=submission['file_name']
        )
        
    except Exception as e:
        current_app.logger.error(f"Failed to download file: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to download file.'
        }), 500


@submissions_bp.route('/<submission_id>', methods=['DELETE'])
@jwt_required()
@admin_required # ADD THIS DECORATOR (Only admin should be able to delete submissions)
def delete_submission(submission_id):
    """Delete a submission"""
    try:
        submission = SubmissionModel.find_by_id(submission_id)
        
        if not submission:
            return jsonify({
                'success': False,
                'message': 'Submission not found'
            }), 404
        
        # Delete file from disk
        upload_folder = current_app.config['UPLOAD_FOLDER']
        file_path = os.path.join(upload_folder, submission['file_path'])
        
        if os.path.exists(file_path):
            os.remove(file_path)
        
        SubmissionModel.delete_submission(submission_id)
        
        return jsonify({
            'success': True,
            'message': 'Submission deleted successfully'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Failed to delete submission: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to delete submission.'
        }), 500
