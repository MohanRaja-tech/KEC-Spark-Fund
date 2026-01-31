"""
Team model for MongoDB
"""

from datetime import datetime
from bson import ObjectId
from . import mongo


class TeamModel:
    """Team model for registered teams"""
    
    collection_name = 'teams'
    
    @staticmethod
    def get_collection():
        """Get the teams collection"""
        return mongo.db[TeamModel.collection_name]
    
    @staticmethod
    def create_team(data):
        """Create a new team"""
        collection = TeamModel.get_collection()
        
        team_doc = {
            'team_name': data['team_name'],
            'project_name': data['project_name'],
            'leader': {
                'name': data['leader_name'],
                'roll_number': data['leader_roll'],
                'email': data['leader_email'].lower().strip() if data.get('leader_email') else '',
                'phone': data['leader_phone']
            },
            'mentor': {
                'name': data['mentor_name'],
                'phone': data.get('mentor_phone')
            },
            'members': data.get('members', []),
            'status': 'registered',  # registered, submitted, under-review, approved, rejected
            'registration_date': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        result = collection.insert_one(team_doc)
        team_doc['_id'] = result.inserted_id
        return team_doc
    
    @staticmethod
    def find_by_id(team_id):
        """Find team by ID"""
        collection = TeamModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return collection.find_one({'_id': team_id})
    
    @staticmethod
    def find_by_name(team_name):
        """Find team by name"""
        collection = TeamModel.get_collection()
        return collection.find_one({'team_name': team_name})

    @staticmethod
    def find_by_member_email(email):
        """Find team by member email (leader or member)"""
        collection = TeamModel.get_collection()
        import re
        email = email.lower().strip()
        # Use case-insensitive regex to match emails (handles legacy data with non-normalized emails)
        email_regex = re.compile(f'^{re.escape(email)}$', re.IGNORECASE)
        return collection.find_one({
            '$or': [
                {'leader.email': email_regex},
                {'members.email': email_regex}
            ]
        })
    
    @staticmethod
    def get_all_teams():
        """Get all teams"""
        collection = TeamModel.get_collection()
        return list(collection.find().sort('registration_date', -1))
    
    @staticmethod
    def update_team(team_id, update_data):
        """Update team"""
        collection = TeamModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        update_data['updated_at'] = datetime.utcnow()
        
        collection.update_one(
            {'_id': team_id},
            {'$set': update_data}
        )
        return TeamModel.find_by_id(team_id)
    
    @staticmethod
    def delete_team(team_id):
        """Delete team and related data"""
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        collection = TeamModel.get_collection()
        
        # Delete related submissions
        mongo.db.submissions.delete_many({'team_id': team_id})
        
        # Delete related review comments
        mongo.db.review_comments.delete_many({'team_id': team_id})
        
        # Delete related consolidated reports
        mongo.db.consolidated_reports.delete_many({'team_id': team_id})
        
        # Delete team
        return collection.delete_one({'_id': team_id})
    
    @staticmethod
    def add_member(team_id, member_data):
        """Add a member to team"""
        collection = TeamModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        member = {
            'name': member_data['name'],
            'roll_number': member_data['roll_number'],
            'email': member_data.get('email', '').lower().strip() if member_data.get('email') else ''
        }
        
        collection.update_one(
            {'_id': team_id},
            {
                '$push': {'members': member},
                '$set': {'updated_at': datetime.utcnow()}
            }
        )
        return TeamModel.find_by_id(team_id)
    
    @staticmethod
    def update_status(team_id, status):
        """Update team status"""
        collection = TeamModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        collection.update_one(
            {'_id': team_id},
            {'$set': {
                'status': status,
                'updated_at': datetime.utcnow()
            }}
        )
    
    @staticmethod
    def get_initials(team_name):
        """Get team initials"""
        if not team_name:
            return 'TM'
        parts = team_name.split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        return team_name[:2].upper()
    
    @staticmethod
    def has_submission(team_id):
        """Check if team has any submission"""
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return mongo.db.submissions.count_documents({'team_id': team_id}) > 0
    
    @staticmethod
    def to_dict(team, include_submissions=False):
        """Convert team document to dictionary"""
        if not team:
            return None
        
        team_id = team['_id']
        if isinstance(team_id, ObjectId):
            team_id_str = str(team_id)
        else:
            team_id_str = team_id
        
        data = {
            'id': team_id_str,
            'team_name': team['team_name'],
            'project_name': team['project_name'],
            'initials': TeamModel.get_initials(team['team_name']),
            'leader': team['leader'],
            'mentor': team['mentor'],
            'members': team.get('members', []),
            'status': team.get('status', 'registered'),
            'has_submission': TeamModel.has_submission(team['_id']),
            'registration_date': team['registration_date'].isoformat() if team.get('registration_date') else None,
            'updated_at': team['updated_at'].isoformat() if team.get('updated_at') else None
        }
        
        if include_submissions:
            from .submission import SubmissionModel
            submissions = SubmissionModel.get_team_submissions(team['_id'])
            data['submissions'] = [SubmissionModel.to_dict(s) for s in submissions]
        
        return data
    
    @staticmethod
    def count():
        """Count all teams"""
        collection = TeamModel.get_collection()
        return collection.count_documents({})
    
    @staticmethod
    def count_by_status(status):
        """Count teams by status"""
        collection = TeamModel.get_collection()
        return collection.count_documents({'status': status})
    
    @staticmethod
    def get_teams_with_submissions():
        """Get count of teams with at least one submission"""
        pipeline = [
            {
                '$lookup': {
                    'from': 'submissions',
                    'localField': '_id',
                    'foreignField': 'team_id',
                    'as': 'submissions'
                }
            },
            {
                '$match': {
                    'submissions': {'$ne': []}
                }
            },
            {
                '$count': 'count'
            }
        ]
        result = list(TeamModel.get_collection().aggregate(pipeline))
        return result[0]['count'] if result else 0