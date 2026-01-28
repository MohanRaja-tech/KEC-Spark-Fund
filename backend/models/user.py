"""
User model for MongoDB
"""

from datetime import datetime
from bson import ObjectId
from flask_bcrypt import generate_password_hash, check_password_hash
from . import mongo


class UserModel:
    """User model for admin and authorized users"""
    
    collection_name = 'users'
    
    @staticmethod
    def get_collection():
        """Get the users collection"""
        return mongo.db[UserModel.collection_name]
    
    @staticmethod
    def create_user(name, email, password, role='faculty', added_by='System'):
        """Create a new user"""
        collection = UserModel.get_collection()
        
        user_doc = {
            'name': name,
            'email': email.lower().strip(),
            'password_hash': generate_password_hash(password).decode('utf-8'),
            'role': role,  # admin, faculty, hod, reviewer
            'is_active': True,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
            'added_by': added_by
        }
        
        result = collection.insert_one(user_doc)
        user_doc['_id'] = result.inserted_id
        return user_doc
    
    @staticmethod
    def find_by_email(email):
        """Find user by email"""
        collection = UserModel.get_collection()
        return collection.find_one({'email': email.lower().strip()})
    
    @staticmethod
    def find_by_id(user_id):
        """Find user by ID"""
        collection = UserModel.get_collection()
        if isinstance(user_id, str):
            user_id = ObjectId(user_id)
        return collection.find_one({'_id': user_id})
    
    @staticmethod
    def get_all_users():
        """Get all users"""
        collection = UserModel.get_collection()
        return list(collection.find().sort('created_at', -1))
    
    @staticmethod
    def update_user(user_id, update_data):
        """Update user"""
        collection = UserModel.get_collection()
        if isinstance(user_id, str):
            user_id = ObjectId(user_id)
        
        update_data['updated_at'] = datetime.utcnow()
        
        # Hash password if being updated
        if 'password' in update_data:
            update_data['password_hash'] = generate_password_hash(
                update_data.pop('password')
            ).decode('utf-8')
        
        collection.update_one(
            {'_id': user_id},
            {'$set': update_data}
        )
        return UserModel.find_by_id(user_id)
    
    @staticmethod
    def delete_user(user_id):
        """Delete user"""
        collection = UserModel.get_collection()
        if isinstance(user_id, str):
            user_id = ObjectId(user_id)
        return collection.delete_one({'_id': user_id})
    
    @staticmethod
    def check_password(user, password):
        """Check if password matches"""
        return check_password_hash(user['password_hash'], password)
    
    @staticmethod
    def set_password(user_id, password):
        """Set new password"""
        collection = UserModel.get_collection()
        if isinstance(user_id, str):
            user_id = ObjectId(user_id)
        
        collection.update_one(
            {'_id': user_id},
            {'$set': {
                'password_hash': generate_password_hash(password).decode('utf-8'),
                'updated_at': datetime.utcnow()
            }}
        )
    
    @staticmethod
    def get_initials(name):
        """Get user initials"""
        if not name:
            return 'UN'
        parts = name.split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[1][0]).upper()
        return name[:2].upper()
    
    @staticmethod
    def to_dict(user):
        """Convert user document to dictionary"""
        if not user:
            return None
        return {
            'id': str(user['_id']),
            'name': user['name'],
            'email': user['email'],
            'role': user.get('role', 'faculty'),
            'initials': UserModel.get_initials(user['name']),
            'is_active': user.get('is_active', True),
            'created_at': user['created_at'].isoformat() if user.get('created_at') else None,
            'added_by': user.get('added_by', 'System')
        }
    
    @staticmethod
    def count():
        """Count all users"""
        collection = UserModel.get_collection()
        return collection.count_documents({})
    
    @staticmethod
    def count_active():
        """Count active users"""
        collection = UserModel.get_collection()
        return collection.count_documents({'is_active': True})