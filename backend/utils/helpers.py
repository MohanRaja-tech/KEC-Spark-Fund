"""
Helper functions for the application
"""

import os
from datetime import datetime
from werkzeug.utils import secure_filename
from flask import current_app


def allowed_file(filename):
    """Check if file extension is allowed"""
    if '.' not in filename:
        return False
    ext = filename.rsplit('.', 1)[1].lower()
    return ext in current_app.config.get('ALLOWED_EXTENSIONS', {'ppt', 'pptx'})


def get_file_extension(filename):
    """Get file extension"""
    if '.' in filename:
        return filename.rsplit('.', 1)[1].lower()
    return ''


def format_file_size(size_bytes):
    """Format file size in human-readable format"""
    if size_bytes == 0:
        return "0 Bytes"
    
    sizes = ["Bytes", "KB", "MB", "GB"]
    i = 0
    size = float(size_bytes)
    
    while size >= 1024 and i < len(sizes) - 1:
        size /= 1024
        i += 1
    
    return f"{size:.2f} {sizes[i]}"


def generate_unique_filename(filename):
    """Generate unique filename with timestamp"""
    name, ext = os.path.splitext(secure_filename(filename))
    timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    return f"{name}_{timestamp}{ext}"


def get_initials(name):
    """Get initials from name"""
    if not name:
        return 'UN'
    parts = name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    return name[:2].upper()


def format_datetime(dt):
    """Format datetime for display"""
    if not dt:
        return None
    return dt.strftime('%Y-%m-%d %H:%M')


def format_date(d):
    """Format date for display"""
    if not d:
        return None
    if isinstance(d, datetime):
        return d.strftime('%b %d, %Y')
    return d.strftime('%b %d, %Y')


def parse_date(date_string):
    """Parse date string to date object"""
    try:
        return datetime.strptime(date_string, '%Y-%m-%d').date()
    except (ValueError, TypeError):
        return None


def create_upload_folder():
    """Create upload folder if it doesn't exist"""
    upload_folder = current_app.config.get('UPLOAD_FOLDER')
    if upload_folder and not os.path.exists(upload_folder):
        os.makedirs(upload_folder)
    return upload_folder


def is_valid_object_id(id_string):
    """Check if string is a valid MongoDB ObjectId"""
    from bson import ObjectId
    try:
        ObjectId(id_string)
        return True
    except:
        return False