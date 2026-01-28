"""
Application entry point
"""

import os
from app import create_app

# Create application
app = create_app(os.environ.get('FLASK_ENV', 'development'))

if __name__ == '__main__':
    print("""
    ╔═══════════════════════════════════════════════════════════════╗
    ║                                                               ║
    ║   🚀 SPARK FUND API SERVER (MongoDB Atlas)                    ║
    ║                                                               ║
    ║   Server running at: http://127.0.0.1:5000                   ║
    ║                                                               ║
    ║   Default Admin Login:                                        ║
    ║   📧 Email: admin@kec.edu                                     ║
    ║   🔑 Password: kecSparkfund-26                                ║
    ║                                                               ║
    ║   API Endpoints:                                              ║
    ║   • Auth:        /api/auth                                    ║
    ║   • Teams:       /api/teams                                   ║
    ║   • Reviews:     /api/reviews                                 ║
    ║   • Submissions: /api/submissions                             ║
    ║   • Admin:       /api/admin                                   ║
    ║                                                               ║
    ║   Health Check:  /health                                      ║
    ║                                                               ║
    ╚═══════════════════════════════════════════════════════════════╝
    """)
    
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True
    )