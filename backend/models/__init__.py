from flask_pymongo import PyMongo
from flask_bcrypt import Bcrypt

# Initialize extensions
mongo = PyMongo()
bcrypt = Bcrypt()

# Import models
from .user import UserModel
from .team import TeamModel
from .review import ReviewModel
from .submission import SubmissionModel

__all__ = [
    'mongo',
    'bcrypt',
    'UserModel',
    'TeamModel',
    'ReviewModel',
    'SubmissionModel'
]