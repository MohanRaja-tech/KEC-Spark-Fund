# backend/models/review.py
"""
Review models for MongoDB
"""

from datetime import datetime
from bson import ObjectId
from . import mongo
from flask import current_app # Import current_app for logging




class ReviewModel:
    collection_name = 'reviews'

    @staticmethod
    def get_collection():
        return mongo.db[ReviewModel.collection_name]

    @staticmethod
    def create_review(data, created_by='Admin'):
        collection = ReviewModel.get_collection()
        
        review_date_input = data.get('date') # Use .get() to avoid KeyError if 'date' is missing
        parsed_review_date = None
        
        if isinstance(review_date_input, str):
            try:
                parsed_review_date = datetime.strptime(review_date_input, '%Y-%m-%d').date()
            except ValueError:
                current_app.logger.warning(f"Invalid date format for review '{data.get('name')}', defaulting to current UTC date.")
                # Decide policy: default or return error. Defaulting for robustness here.
                parsed_review_date = datetime.utcnow().date() 
        elif isinstance(review_date_input, datetime):
            parsed_review_date = review_date_input.date()
        else:
            current_app.logger.warning(f"Unexpected date type for review '{data.get('name')}', defaulting to current UTC date.")
            parsed_review_date = datetime.utcnow().date()
            
        review_doc = {
            'name': data['name'],
            'description': data.get('description'),
            'date': datetime.combine(parsed_review_date, datetime.min.time()),
            'status': 'active',
            'created_by': created_by,
            'created_at': datetime.utcnow()
        }
        
        result = collection.insert_one(review_doc)
        review_doc['_id'] = result.inserted_id
        return review_doc
    # ...

    


    
    @staticmethod
    def find_by_id(review_id):
        """Find review by ID"""
        collection = ReviewModel.get_collection()
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        return collection.find_one({'_id': review_id})
    
    @staticmethod
    def find_by_name(name):
        """Find review by name"""
        collection = ReviewModel.get_collection()
        return collection.find_one({'name': name})
    
    @staticmethod
    def get_all_reviews():
        """Get all reviews"""
        collection = ReviewModel.get_collection()
        return list(collection.find().sort('date', -1))
    
    @staticmethod
    def update_review(review_id, update_data):
        """Update review"""
        collection = ReviewModel.get_collection()
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        
        collection.update_one(
            {'_id': review_id},
            {'$set': update_data}
        )
        return ReviewModel.find_by_id(review_id)
    
    @staticmethod
    def delete_review(review_id):
        """Delete review and related data"""
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        
        # Delete related comments
        mongo.db.review_comments.delete_many({'review_id': review_id})
        
        # Delete related consolidated reports
        mongo.db.consolidated_reports.delete_many({'review_id': review_id})
        
        # Delete review
        collection = ReviewModel.get_collection()
        return collection.delete_one({'_id': review_id})
    
    @staticmethod
    def get_teams_reviewed_count(review_id):
        """Get count of teams reviewed for this review"""
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        
        pipeline = [
            {'$match': {'review_id': review_id}},
            {'$group': {'_id': '$team_id'}},
            {'$count': 'count'}
        ]
        result = list(mongo.db.review_comments.aggregate(pipeline))
        return result[0]['count'] if result else 0
    
    @staticmethod
    def to_dict(review):
        """Convert review document to dictionary"""
        if not review:
            return None
        return {
            'id': str(review['_id']),
            'name': review['name'],
            'description': review.get('description'),
            'date': review['date'].strftime('%Y-%m-%d') if review.get('date') else None,
            'status': review.get('status', 'active'),
            'created_by': review.get('created_by', 'Admin'),
            'created_at': review['created_at'].isoformat() if review.get('created_at') else None,
            'teams_reviewed': ReviewModel.get_teams_reviewed_count(review['_id'])
        }
    
    @staticmethod
    def count():
        """Count all reviews"""
        collection = ReviewModel.get_collection()
        return collection.count_documents({})


class ReviewCommentModel:
    """Review comments/feedback from faculty"""
    
    collection_name = 'review_comments'
    
    @staticmethod
    def get_collection():
        """Get the review_comments collection"""
        return mongo.db[ReviewCommentModel.collection_name]
    
    @staticmethod
    def create_comment(data):
        """Create a new review comment"""
        collection = ReviewCommentModel.get_collection()
        
        comment_doc = {
            'review_id': ObjectId(data['review_id']) if isinstance(data['review_id'], str) else data['review_id'],
            'team_id': ObjectId(data['team_id']) if isinstance(data['team_id'], str) else data['team_id'],
            'user_id': ObjectId(data['user_id']) if isinstance(data['user_id'], str) else data['user_id'],
            'feedback': data['feedback'],
            'status': data.get('status', 'Submitted'),
            'marks': data.get('marks'),
            'recommendations': data.get('recommendations'),
            'reviewed_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        result = collection.insert_one(comment_doc)
        comment_doc['_id'] = result.inserted_id
        return comment_doc
    
    @staticmethod
    def find_by_id(comment_id):
        """Find comment by ID"""
        collection = ReviewCommentModel.get_collection()
        if isinstance(comment_id, str):
            comment_id = ObjectId(comment_id)
        return collection.find_one({'_id': comment_id})
    
    @staticmethod
    def find_user_comment(review_id, team_id, user_id):
        """Find comment by user for specific review and team"""
        collection = ReviewCommentModel.get_collection()
        
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        if isinstance(user_id, str):
            user_id = ObjectId(user_id)
        
        return collection.find_one({
            'review_id': review_id,
            'team_id': team_id,
            'user_id': user_id
        })
    
    @staticmethod
    def get_review_comments(review_id, team_id):
        """Get all comments for a review and team"""
        collection = ReviewCommentModel.get_collection()
        
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        return list(collection.find({
            'review_id': review_id,
            'team_id': team_id
        }).sort('reviewed_at', -1))
    
    @staticmethod
    def get_team_review_history(team_id):
        """Get all review comments for a team"""
        collection = ReviewCommentModel.get_collection()
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        return list(collection.find({'team_id': team_id}).sort('reviewed_at', -1))
    
    @staticmethod
    def update_comment(comment_id, update_data):
        """Update comment"""
        collection = ReviewCommentModel.get_collection()
        if isinstance(comment_id, str):
            comment_id = ObjectId(comment_id)
        
        update_data['updated_at'] = datetime.utcnow()
        
        collection.update_one(
            {'_id': comment_id},
            {'$set': update_data}
        )
        return ReviewCommentModel.find_by_id(comment_id)
    
    @staticmethod
    def delete_comment(comment_id):
        """Delete comment"""
        collection = ReviewCommentModel.get_collection()
        if isinstance(comment_id, str):
            comment_id = ObjectId(comment_id)
        return collection.delete_one({'_id': comment_id})
    
    @staticmethod
    def to_dict(comment):
        """Convert comment document to dictionary"""
        if not comment:
            return None
        
        # Get reviewer info
        from .user import UserModel
        reviewer = UserModel.find_by_id(comment['user_id'])
        
        return {
            'id': str(comment['_id']),
            'review_id': str(comment['review_id']),
            'team_id': str(comment['team_id']),
            'user_id': str(comment['user_id']),
            'reviewer_name': reviewer['name'] if reviewer else 'Unknown',
            'reviewer_initials': UserModel.get_initials(reviewer['name']) if reviewer else 'UN',
            'feedback': comment['feedback'],
            'status': comment.get('status', 'Submitted'),
            'marks': comment.get('marks'),
            'recommendations': comment.get('recommendations'),
            'reviewed_at': comment['reviewed_at'].isoformat() if comment.get('reviewed_at') else None,
            'updated_at': comment['updated_at'].isoformat() if comment.get('updated_at') else None
        }


class ConsolidatedReportModel:
    """Consolidated report for a team's review"""
    
    collection_name = 'consolidated_reports'
    
    @staticmethod
    def get_collection():
        """Get the consolidated_reports collection"""
        return mongo.db[ConsolidatedReportModel.collection_name]
    
    @staticmethod
    def save_report(review_id, team_id, content, updated_by, is_published=False):
        """Save or update consolidated report"""
        collection = ConsolidatedReportModel.get_collection()
        
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        # Check if report exists
        existing = collection.find_one({
            'review_id': review_id,
            'team_id': team_id
        })
        
        if existing:
            # Update existing
            collection.update_one(
                {'_id': existing['_id']},
                {'$set': {
                    'content': content,
                    'is_published': is_published,
                    'updated_by': updated_by,
                    'updated_at': datetime.utcnow()
                }}
            )
            return collection.find_one({'_id': existing['_id']})
        else:
            # Create new
            report_doc = {
                'review_id': review_id,
                'team_id': team_id,
                'content': content,
                'is_published': is_published,
                'updated_by': updated_by,
                'updated_at': datetime.utcnow()
            }
            result = collection.insert_one(report_doc)
            report_doc['_id'] = result.inserted_id
            return report_doc
    
    @staticmethod
    def get_report(review_id, team_id):
        """Get consolidated report"""
        collection = ConsolidatedReportModel.get_collection()
        
        if isinstance(review_id, str):
            review_id = ObjectId(review_id)
        if isinstance(team_id, str):
            team_id = ObjectId(team_id)
        
        return collection.find_one({
            'review_id': review_id,
            'team_id': team_id
        })
    
    @staticmethod
    def to_dict(report):
        """Convert report document to dictionary"""
        if not report:
            return None
        return {
            'id': str(report['_id']),
            'review_id': str(report['review_id']),
            'team_id': str(report['team_id']),
            'content': report['content'],
            'is_published': report.get('is_published', False),
            'updated_by': report.get('updated_by'),
            'updated_at': report['updated_at'].isoformat() if report.get('updated_at') else None
        }