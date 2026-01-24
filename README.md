# Admin Dashboard - Team Management System

## Overview
A professional frontend admin dashboard for managing team registrations, reviewing PPT submissions with custom review phases, and providing collaborative feedback. Features a modern blue color palette and Poppins font for a clean, professional appearance.

## Design Features
- 🎨 **Professional Blue Color Palette**: Modern gradient blues for a corporate look
- 📝 **Poppins Font Family**: Clean, professional typography
- 📱 **Fully Responsive**: Works seamlessly on desktop, tablet, and mobile
- ✨ **Smooth Animations**: Subtle transitions and hover effects
- 🎯 **Intuitive UI**: Card-based layout with clear visual hierarchy

## Key Features

### 1. **Dashboard Statistics**
- Total Teams Registered
- Teams with PPT Submissions
- Teams Under Review
- Approved Teams
- Real-time updates based on actions

### 2. **Team Management**
- View all registered teams in a clean table format
- Display team name, leader name, roll number, and contact details
- Status tracking (Registered, Submitted, Under Review, Approved, Rejected, Needs Revision)
- Detailed team view with all member information

### 3. **Custom Review Phases** ⭐ NEW
- Create custom review phases for each PPT submission
- Each phase can have:
  - **Phase Name**: e.g., "Technical Review", "Design Review", "Performance Review"
  - **Description**: What will be evaluated in this phase
  - **Score**: 0-100 point scale (optional)
  - **Feedback**: Detailed feedback for the phase
  - **Status**: Pending, In Progress, Completed, Passed, or Failed
- Multiple admins can add different review phases
- Each phase shows reviewer name and timestamp
- Color-coded status badges for easy identification

### 4. **PPT Review System**
- View submitted PPT details
- Multiple admins can add review comments
- Comments are visible to all admins
- Each admin can provide their individual feedback

### 5. **Final Decision System**
- Any admin can submit a final decision
- Final comment is visible to students
- Three status options:
  - **Approved**: Team is approved
  - **Rejected**: Team is rejected
  - **Needs Revision**: Team needs to make changes
- Once final decision is made, it's displayed prominently

## Files Structure

```
Frontend/
├── index.html      # Main HTML structure
├── styles.css      # Complete styling
├── script.js       # All functionality and data management
└── README.md       # This file
```

## How to Use

### Running the Dashboard
1. Open `index.html` in any modern web browser
2. The dashboard will load with sample data

### Viewing Teams
- All registered teams are displayed in the main table
- Click **"View"** button to see complete team details including all members

### Reviewing PPTs
1. Click **"Review"** button next to teams that have submitted PPTs
2. In the review modal, you can:
   - View PPT submission details
   - Read comments from other admins
   - Add your own review comment
   - Submit a final decision (if not already submitted)

### Adding Custom Review Phases
1. Open the review modal for a team
2. Click **"+ Add Review Phase"** button
3. Fill in the phase details:
   - **Phase Name**: Give your phase a descriptive name
   - **Description**: Explain what this phase evaluates
   - **Score**: Optional 0-100 score
   - **Feedback**: Your detailed feedback for this phase
   - **Status**: Select the phase status
4. Click **"Add Phase"**
5. The phase will be displayed with color-coded status

### Review Phase Statuses
- 🟡 **Pending**: Phase not yet started
- 🔵 **In Progress**: Currently being reviewed
- 🟢 **Completed**: Review completed
- ✅ **Passed**: Team passed this phase
- ❌ **Failed**: Team did not pass this phase

### Adding Comments
1. Open the review modal for a team
2. Scroll to "Add Your Comment" section
3. Type your review feedback
4. Click **"Post Comment"**
5. Your comment will be added with your admin name and timestamp

### Submitting Final Decision
1. In the review modal, scroll to "Final Decision" section
2. Enter the final decision text (this will be visible to students)
3. Select a status from dropdown (Approve/Reject/Needs Revision)
4. Click **"Submit Final Decision"**
5. Confirm the action
6. The team's status will be updated and students can see this decision

## Sample Data

The dashboard includes 5 sample teams demonstrating different states:

1. **Tech Innovators** - Has 2 review phases (Technical & Design Review), pending final decision
2. **Code Warriors** - Just Registered, no PPT yet
3. **AI Masters** - Approved with 3 completed review phases (Algorithm, Data Analysis, Performance)
4. **Web Wizards** - Under Review with ongoing phases
5. **Data Dynamos** - Needs Revision with mixed phase results

## Customization

### Adding/Modifying Teams
Edit the `teams` array in `script.js` to add or modify team data.

### Changing Admin Name
Modify the `currentAdmin` variable in `script.js` to change the logged-in admin name.

### Styling
All styles are in `styles.css`. The dashboard uses:
- **Poppins Font**: Professional Google Font
- **Blue Color Palette**: 
  - Primary: #2563eb (Blue 600)
  - Secondary: #1e40af (Blue 800)
  - Accent: #3b82f6 (Blue 500)
  - Light: #dbeafe (Blue 100)
- Responsive design for mobile devices
- Clean card-based layout with gradient backgrounds
- Color-coded status badges

## Features Highlights

✅ **Custom Review Phases**: Create multiple evaluation phases for each submission  
✅ **Professional Design**: Blue color palette with Poppins font  
✅ **Multiple Admin Collaboration**: All admins can view and comment on submissions  
✅ **Flexible Scoring**: Optional 0-100 point scoring system per phase  
✅ **Status Tracking**: Color-coded statuses for phases and teams  
✅ **Final Decision Authority**: Any admin can submit the final decision  
✅ **Student Visibility**: Final comments are clearly marked as visible to students  
✅ **Responsive Design**: Works on desktop, tablet, and mobile devices  
✅ **Real-time Statistics**: Dashboard stats update automatically  
✅ **Clean UI**: Modern, professional interface with smooth interactions  

## Browser Compatibility
- Chrome (recommended)
- Firefox
- Safari
- Edge
- Any modern browser with JavaScript enabled

## Future Enhancements (Backend Integration)
To make this production-ready, you would need to:
1. Connect to a backend API for data persistence
2. Implement user authentication and authorization
3. Add file upload functionality for PPT submissions
4. Implement actual PPT viewer
5. Add email notifications for students
6. Add search and filter functionality
7. Export reports feature

## Technical Details

### Color Palette
```css
Primary: #2563eb (Blue 600)
Primary Dark: #1e40af (Blue 800)
Primary Light: #3b82f6 (Blue 500)
Accent: #60a5fa (Blue 400)
Background Light: #dbeafe (Blue 100)
Background Lighter: #eff6ff (Blue 50)
```

### Status Color Coding
- **Registered**: Light Blue (#dbeafe)
- **Submitted**: Light Yellow (#fef3c7)
- **Under Review**: Light Indigo (#e0e7ff)
- **Approved**: Light Green (#d1fae5)
- **Rejected**: Light Red (#fee2e2)
- **Needs Revision**: Light Amber (#fef3c7)

## Keyboard Shortcuts
- **Escape**: Close any open modal

## Notes
- Currently uses sample data stored in JavaScript
- All data is reset on page refresh
- In production, integrate with a backend API (Node.js, Django, etc.)
- Consider adding database (MongoDB, PostgreSQL, etc.)

## Support
For any issues or questions, refer to the code comments in each file.

---

**Built with ❤️ using HTML, CSS, and JavaScript**
