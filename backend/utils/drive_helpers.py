"""
Google Drive helper utilities for handling PPT links and PDF conversion
"""

import os
import re
import requests
from datetime import datetime
from werkzeug.utils import secure_filename


def extract_drive_file_id(drive_link):
    """
    Extract Google Drive file ID from various link formats
    
    Supports formats:
    - https://drive.google.com/file/d/FILE_ID/view
    - https://drive.google.com/open?id=FILE_ID
    - https://docs.google.com/presentation/d/FILE_ID/edit
    """
    patterns = [
        r'/file/d/([a-zA-Z0-9_-]+)',
        r'id=([a-zA-Z0-9_-]+)',
        r'/d/([a-zA-Z0-9_-]+)',
        r'/presentation/d/([a-zA-Z0-9_-]+)',
    ]
    
    for pattern in patterns:
        match = re.search(pattern, drive_link)
        if match:
            return match.group(1)
    
    return None


def validate_drive_link(drive_link):
    """
    Validate if the provided link is a valid Google Drive link
    """
    if not drive_link:
        return False, "Drive link is required"
    
    # Check if it's a Google Drive or Google Docs link
    valid_domains = [
        'drive.google.com',
        'docs.google.com'
    ]
    
    if not any(domain in drive_link for domain in valid_domains):
        return False, "Invalid Google Drive link. Please provide a valid Google Drive or Google Docs link"
    
    # Extract file ID
    file_id = extract_drive_file_id(drive_link)
    if not file_id:
        return False, "Could not extract file ID from the link. Please check the link format"
    
    return True, file_id


def get_drive_file_info(file_id):
    """
    Get basic file information from Google Drive (public access)
    This works for publicly shared files without authentication
    """
    try:
        # Try to access file metadata via public API
        metadata_url = f"https://drive.google.com/file/d/{file_id}/view"
        
        # Make a request to check if file is accessible
        response = requests.head(metadata_url, allow_redirects=True, timeout=10)
        
        if response.status_code == 200:
            return {
                'accessible': True,
                'file_id': file_id,
                'message': 'File is accessible'
            }
        else:
            return {
                'accessible': False,
                'file_id': file_id,
                'message': 'File is not publicly accessible. Please ensure the file is shared with "Anyone with the link can view"'
            }
    except Exception as e:
        return {
            'accessible': False,
            'file_id': file_id,
            'message': f'Error accessing file: {str(e)}'
        }


def get_drive_export_link(file_id, export_format='pdf'):
    """
    Generate Google Drive export link for PPT to PDF conversion
    
    Args:
        file_id: Google Drive file ID
        export_format: Format to export (pdf, pptx, etc.)
    
    Returns:
        Export URL
    """
    if export_format == 'pdf':
        # For Google Slides presentations
        return f"https://docs.google.com/presentation/d/{file_id}/export/pdf"
    elif export_format == 'pptx':
        return f"https://docs.google.com/presentation/d/{file_id}/export/pptx"
    else:
        # For regular Drive files
        return f"https://drive.google.com/uc?export=download&id={file_id}"


def get_drive_preview_link(file_id):
    """
    Generate Google Drive preview link
    """
    return f"https://drive.google.com/file/d/{file_id}/preview"


def get_drive_direct_link(file_id):
    """
    Generate direct view link for Google Drive file
    """
    return f"https://drive.google.com/file/d/{file_id}/view"


def download_drive_file_as_pdf(file_id, save_path):
    """
    Download a Google Drive presentation as PDF
    
    Args:
        file_id: Google Drive file ID
        save_path: Local path to save the PDF
    
    Returns:
        dict: Success status and file info
    """
    try:
        # Get PDF export URL
        pdf_url = get_drive_export_link(file_id, 'pdf')
        
        # Download the PDF
        response = requests.get(pdf_url, timeout=30)
        
        if response.status_code == 200:
            # Ensure directory exists
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            
            # Save the PDF
            with open(save_path, 'wb') as f:
                f.write(response.content)
            
            file_size = os.path.getsize(save_path)
            
            return {
                'success': True,
                'message': 'PDF downloaded successfully',
                'file_path': save_path,
                'file_size': format_file_size(file_size)
            }
        else:
            return {
                'success': False,
                'message': f'Failed to download PDF. Status code: {response.status_code}. Please ensure the file is a Google Slides presentation and is shared publicly.'
            }
    except Exception as e:
        return {
            'success': False,
            'message': f'Error downloading PDF: {str(e)}'
        }


def format_file_size(size_bytes):
    """
    Convert bytes to human-readable format
    """
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.2f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.2f} TB"


def generate_pdf_filename(team_name, review_phase):
    """
    Generate a unique PDF filename
    """
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    safe_team_name = secure_filename(team_name.replace(' ', '_'))
    safe_review = secure_filename(review_phase.replace(' ', '_'))
    return f"{safe_team_name}_{safe_review}_{timestamp}.pdf"
