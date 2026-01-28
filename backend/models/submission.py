"""
Submission model for MongoDB
"""

from datetime import datetime
from bson import ObjectId
from . import mongo


class SubmissionModel:
    """PPT Submission model"""
    
    collection_name = 'submissions'
    
    @staticmethod
    def get_collection():
        """Get the submissions collection"""
        return mongo.db[SubmissionModel.collection_name]
    
    @staticmethod
    def create_submission(data):
        """Create a new submission"""
        collection = SubmissionModel.get_collection()
        
        # Convert team_id to ObjectId if string
        team_id = data['team_id']
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        # Get next version number
        version = SubmissionModel.get_next_version(team_id)
        
        submission_doc = {
            'team_id': team_id,
            'review_id': ObjectId(data['review_id']) if data.get('review_id') else None,
            'file_name': data['file_name'],
            'version': version,
            'review_phase': data.get('review_phase', 'Review 1'),
            'uploaded_at': datetime.utcnow()
        }
        
        # Handle drive link submissions
        if data.get('submission_type') == 'drive_link':
            submission_doc.update({
                'submission_type': 'drive_link',
                'drive_link': data.get('drive_link'),
                'file_type': data.get('file_type', 'pptx'),
                'file_path': None,
                'file_size': None
            })
        else:
            # Handle file upload submissions
            submission_doc.update({
                'submission_type': 'file_upload',
                'file_path': data['file_path'],
                'file_size': data.get('file_size'),
                'file_type': data.get('file_type'),
                'drive_link': None,
                'drive_file_id': None
            })
        
        result = collection.insert_one(submission_doc)
        submission_doc['_id'] = result.inserted_id
        
        # Update team status
        from .team import TeamModel
        team = TeamModel.find_by_id(team_id)
        if team and team.get('status') == 'registered':
            TeamModel.update_status(team_id, 'submitted')
        
        return submission_doc
    
    @staticmethod
    def find_by_id(submission_id):
        """Find submission by ID"""
        collection = SubmissionModel.get_collection()
        if isinstance(submission_id, str):
            submission_id = ObjectId(submission_id)
        return collection.find_one({'_id': submission_id})
    
    @staticmethod
    def get_team_submissions(team_id):
        """Get all submissions for a team"""
        collection = SubmissionModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return list(collection.find({'team_id': team_id}).sort('uploaded_at', -1))
    
    @staticmethod
    def get_latest_submission(team_id):
        """Get latest submission for a team"""
        collection = SubmissionModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return collection.find_one(
            {'team_id': team_id},
            sort=[('uploaded_at', -1)]
        )
    
    @staticmethod
    def get_next_version(team_id):
        """Get next version number for a team"""
        collection = SubmissionModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        count = collection.count_documents({'team_id': team_id})
        return count + 1
    
    @staticmethod
    def delete_submission(submission_id):
        """Delete submission"""
        collection = SubmissionModel.get_collection()
        if isinstance(submission_id, str):
            submission_id = ObjectId(submission_id)
        return collection.delete_one({'_id': submission_id})
    
    @staticmethod
    def to_dict(submission):
        """Convert submission document to dictionary"""
        if not submission:
            return None
        
        result = {
            'id': str(submission['_id']),
            'team_id': str(submission['team_id']),
            'review_id': str(submission['review_id']) if submission.get('review_id') else None,
            'file_name': submission['file_name'],
            'file_type': submission.get('file_type'),
            'version': submission.get('version', 1),
            'review_phase': submission.get('review_phase'),
            'submission_type': submission.get('submission_type', 'file_upload'),
            'uploaded_at': submission['uploaded_at'].isoformat() if submission.get('uploaded_at') else None
        }
        
        # Add drive link specific fields
        if submission.get('submission_type') == 'drive_link':
            result.update({
                'drive_link': submission.get('drive_link')
            })
        else:
            # Add file upload specific fields
            result.update({
                'file_path': submission.get('file_path'),
                'file_size': submission.get('file_size')
            })
        
        return result
    
    @staticmethod
    def count():
        """Count all submissions"""
        collection = SubmissionModel.get_collection()
        return collection.count_documents({})
    
    @staticmethod
    def count_by_team(team_id):
        """Count submissions by team"""
        collection = SubmissionModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return collection.count_documents({'team_id': team_id})