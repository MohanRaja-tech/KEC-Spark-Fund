// ===========================
// Global State & Configuration
// ===========================
const currentAdmin = "Dr. Sarah Johnson";
const DEFAULT_PASSWORD = "kecSparkfund-26";
let currentReviewTeamId = null;
let currentReviewId = null;
let currentActionTeamId = null;
let allReviewsHistoryExpanded = false;
let isEditingReview = false;

// Reviews Data
let reviews = [];

// Sample Teams Data
let teams = [
    {
        id: 1,
        teamName: "Tech Innovators",
        projectName: "Smart Campus Management System",
        leader: {
            name: "Rahul Sharma",
            rollNumber: "CS2101",
            email: "rahul.sharma@university.edu",
            phone: "+91 98765 43210"
        },
        mentor: {
            name: "Dr. Anil Kumar",
            email: "anil.kumar@university.edu",
            phone: "+91 98765 00001"
        },
        members: [
            { name: "Priya Patel", rollNumber: "CS2102", email: "priya.patel@university.edu" },
            { name: "Amit Kumar", rollNumber: "CS2103", email: "amit.kumar@university.edu" },
            { name: "Sneha Reddy", rollNumber: "CS2104", email: "sneha.reddy@university.edu" }
        ],
        registrationDate: "2026-01-10",
        status: "submitted",
        pptSubmission: {
            fileName: "Tech_Innovators_Project.pptx",
            submittedAt: "2026-01-20 14:30",
            fileSize: "5.2 MB",
            fileUrl: "#"
        },
        reviewHistory: []
    },
    {
        id: 2,
        teamName: "Code Warriors",
        projectName: "AI-Based Attendance System",
        leader: {
            name: "Ananya Singh",
            rollNumber: "CS2105",
            email: "ananya.singh@university.edu",
            phone: "+91 98765 43211"
        },
        mentor: {
            name: "Dr. Priya Sharma",
            email: "priya.sharma@university.edu",
            phone: "+91 98765 00002"
        },
        members: [
            { name: "Vikram Joshi", rollNumber: "CS2106", email: "vikram.joshi@university.edu" },
            { name: "Meera Nair", rollNumber: "CS2107", email: "meera.nair@university.edu" }
        ],
        registrationDate: "2026-01-12",
        status: "not-submitted",
        pptSubmission: null,
        reviewHistory: []
    },
    {
        id: 3,
        teamName: "AI Masters",
        projectName: "Predictive Healthcare Analytics",
        leader: {
            name: "Karthik Iyer",
            rollNumber: "CS2108",
            email: "karthik.iyer@university.edu",
            phone: "+91 98765 43212"
        },
        mentor: {
            name: "Dr. Ramesh Gupta",
            email: "ramesh.gupta@university.edu",
            phone: "+91 98765 00003"
        },
        members: [
            { name: "Divya Menon", rollNumber: "CS2109", email: "divya.menon@university.edu" },
            { name: "Rohan Desai", rollNumber: "CS2110", email: "rohan.desai@university.edu" },
            { name: "Shruti Agarwal", rollNumber: "CS2111", email: "shruti.agarwal@university.edu" }
        ],
        registrationDate: "2026-01-08",
        status: "submitted",
        pptSubmission: {
            fileName: "AI_Masters_Presentation.pptx",
            submittedAt: "2026-01-18 16:00",
            fileSize: "8.7 MB",
            fileUrl: "#"
        },
        reviewHistory: []
    },
    {
        id: 4,
        teamName: "Web Wizards",
        projectName: "E-Learning Platform",
        leader: {
            name: "Pooja Krishnan",
            rollNumber: "CS2112",
            email: "pooja.krishnan@university.edu",
            phone: "+91 98765 43213"
        },
        mentor: {
            name: "Dr. Suresh Reddy",
            email: "suresh.reddy@university.edu",
            phone: "+91 98765 00004"
        },
        members: [
            { name: "Arjun Pillai", rollNumber: "CS2113", email: "arjun.pillai@university.edu" },
            { name: "Neha Gupta", rollNumber: "CS2114", email: "neha.gupta@university.edu" }
        ],
        registrationDate: "2026-01-15",
        status: "submitted",
        pptSubmission: {
            fileName: "Web_Wizards_Demo.pptx",
            submittedAt: "2026-01-22 11:00",
            fileSize: "4.5 MB",
            fileUrl: "#"
        },
        reviewHistory: []
    },
    {
        id: 5,
        teamName: "Data Dynamos",
        projectName: "Real-time Traffic Analysis",
        leader: {
            name: "Sanjay Verma",
            rollNumber: "CS2115",
            email: "sanjay.verma@university.edu",
            phone: "+91 98765 43214"
        },
        mentor: {
            name: "Dr. Kavitha Nair",
            email: "kavitha.nair@university.edu",
            phone: "+91 98765 00005"
        },
        members: [
            { name: "Riya Shah", rollNumber: "CS2116", email: "riya.shah@university.edu" },
            { name: "Aditya Rao", rollNumber: "CS2117", email: "aditya.rao@university.edu" },
            { name: "Kavya Jain", rollNumber: "CS2118", email: "kavya.jain@university.edu" }
        ],
        registrationDate: "2026-01-05",
        status: "submitted",
        pptSubmission: {
            fileName: "Data_Dynamos_Proposal.pptx",
            submittedAt: "2026-01-17 13:00",
            fileSize: "6.1 MB",
            fileUrl: "#"
        },
        reviewHistory: []
    }
];

// ===========================
// Initialization
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('adminName').textContent = currentAdmin;
    document.getElementById('adminInitials').textContent = getInitials(currentAdmin);

    const today = new Date().toISOString().split('T')[0];
    const reviewDateInput = document.getElementById('reviewDate');
    if (reviewDateInput) {
        reviewDateInput.value = today;
        reviewDateInput.min = today;
    }

    // Initialize authorized users
    initAuthorizedUsers();

    updateStatistics();
    renderReviewsList();
    renderTeamsGrid();
});

// ===========================
// Statistics Functions
// ===========================
function updateStatistics() {
    const totalTeams = teams.length;
    const submittedTeams = teams.filter(t => t.pptSubmission !== null).length;

    document.getElementById('totalTeams').textContent = totalTeams;
    document.getElementById('submittedTeams').textContent = submittedTeams;

    // Update authorized users count
    updateAuthorizedUserCount();

    const submissionProgress = totalTeams > 0 ? (submittedTeams / totalTeams) * 100 : 0;
    document.getElementById('submissionProgress').style.width = `${submissionProgress}%`;
}

// ===========================
// Reviews List Management
// ===========================
function renderReviewsList() {
    const container = document.getElementById('reviewsList');
    const noReviewsMessage = document.getElementById('noReviewsMessage');

    if (reviews.length === 0) {
        container.style.display = 'none';
        noReviewsMessage.style.display = 'flex';
        return;
    }

    container.style.display = 'grid';
    noReviewsMessage.style.display = 'none';

    container.innerHTML = reviews.map(review => {
        const teamsReviewed = teams.filter(t =>
            t.reviewHistory.some(r => r.reviewId === review.id)
        ).length;
        const totalTeamsWithPPT = teams.filter(t => t.pptSubmission !== null).length;

        return `
            <div class="review-item">
                <div class="review-item-header">
                    <h4 class="review-item-name">${review.name}</h4>
                    <span class="review-item-date">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        ${formatDate(review.date)}
                    </span>
                </div>
                ${review.description ? `<p class="review-item-description">${review.description}</p>` : ''}
                <div class="review-item-actions">
                    <span class="review-item-badge">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                        </svg>
                        ${teamsReviewed}/${totalTeamsWithPPT} Reviewed
                    </span>
                    <button class="btn btn-secondary btn-sm" onclick="deleteReview(${review.id})" title="Delete Review">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteReview(reviewId) {
    const review = reviews.find(r => r.id === reviewId);
    if (!review) return;

    if (!confirm(`Are you sure you want to delete "${review.name}"? This will also remove all associated team reviews.`)) {
        return;
    }

    reviews = reviews.filter(r => r.id !== reviewId);

    teams.forEach(team => {
        team.reviewHistory = team.reviewHistory.filter(r => r.reviewId !== reviewId);
    });

    updateStatistics();
    renderReviewsList();
    renderTeamsGrid();
    showToast('Review deleted successfully', 'success');
}

// ===========================
// Create Review Modal
// ===========================
function openCreateReviewModal() {
    document.getElementById('createReviewModal').classList.add('active');
    document.body.style.overflow = 'hidden';

    document.getElementById('createReviewForm').reset();
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('reviewDate').value = today;
}

function closeCreateReviewModal() {
    document.getElementById('createReviewModal').classList.remove('active');
    document.body.style.overflow = '';
}

function handleCreateReview(event) {
    event.preventDefault();

    const name = document.getElementById('reviewName').value.trim();
    const date = document.getElementById('reviewDate').value;
    const description = document.getElementById('reviewDescription').value.trim();

    if (!name || !date) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    if (reviews.some(r => r.name.toLowerCase() === name.toLowerCase())) {
        showToast('A review with this name already exists', 'error');
        return;
    }

    const newReview = {
        id: reviews.length > 0 ? Math.max(...reviews.map(r => r.id)) + 1 : 1,
        name: name,
        date: date,
        description: description,
        status: "active",
        createdBy: currentAdmin,
        createdAt: getCurrentDateTime()
    };

    reviews.push(newReview);

    updateStatistics();
    renderReviewsList();
    renderTeamsGrid();
    closeCreateReviewModal();

    showToast(`Review "${name}" created successfully!`, 'success');
}

// ===========================
// Teams Grid Functions
// ===========================
function renderTeamsGrid() {
    const container = document.getElementById('teamsGrid');
    const emptyState = document.getElementById('emptyTeamsState');

    if (teams.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    container.style.display = 'grid';
    emptyState.style.display = 'none';

    const filter = document.getElementById('statusFilter').value;
    let filteredTeams = [...teams];

    if (filter === 'submitted') {
        filteredTeams = teams.filter(t => t.pptSubmission !== null);
    } else if (filter === 'not-submitted') {
        filteredTeams = teams.filter(t => t.pptSubmission === null);
    }

    const searchValue = document.getElementById('searchTeams').value.toLowerCase();
    if (searchValue) {
        filteredTeams = filteredTeams.filter(t =>
            t.teamName.toLowerCase().includes(searchValue) ||
            t.projectName.toLowerCase().includes(searchValue) ||
            t.leader.name.toLowerCase().includes(searchValue) ||
            t.mentor.name.toLowerCase().includes(searchValue)
        );
    }

    container.innerHTML = filteredTeams.map((team, index) => {
        // Find the original index in the teams array for numbering
        const teamNumber = teams.indexOf(team) + 1;
        return createTeamCard(team, teamNumber);
    }).join('');
}

function createTeamCard(team, teamNumber) {
    const hasSubmission = team.pptSubmission !== null;
    const statusClass = hasSubmission ? 'submitted' : 'not-submitted';
    const statusText = hasSubmission ? 'PPT Submitted' : 'Not Submitted';

    return `
        <div class="team-card" onclick="openTeamActionsModal(${team.id})" data-team-id="${team.id}">
            <div class="team-card-header">
                <div class="team-number-badge">
                    <span>Team ${teamNumber}</span>
                </div>
                <div class="team-status ${statusClass}">
                    <span class="status-dot"></span>
                    ${statusText}
                </div>
            </div>
            <div class="team-card-body">
                <h3 class="team-name">${team.teamName}</h3>
                <p class="project-name">${team.projectName}</p>
               
                <div class="team-info-grid">
                    <div class="info-row">
                        <div class="info-label">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                            Team Lead
                        </div>
                        <div class="info-value">${team.leader.name}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                <polyline points="22,6 12,13 2,6"></polyline>
                            </svg>
                            Lead Email
                        </div>
                        <div class="info-value">${team.leader.email}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                <circle cx="9" cy="7" r="4"></circle>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                            </svg>
                            Mentor
                        </div>
                        <div class="info-value">${team.mentor.name}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                <polyline points="22,6 12,13 2,6"></polyline>
                            </svg>
                            Mentor Email
                        </div>
                        <div class="info-value">${team.mentor.email}</div>
                    </div>
                </div>
            </div>
            <div class="team-card-footer">
                <span class="click-hint">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M2.239 16.812l2.897-.777M7.965 18.864l-.777 2.898"></path>
                    </svg>
                    Click to view team
                </span>
            </div>
        </div>
    `;
}

function searchTeams() {
    renderTeamsGrid();
}

function filterTeams() {
    renderTeamsGrid();
}

// ===========================
// Team Actions Modal
// ===========================
function openTeamActionsModal(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    currentActionTeamId = teamId;

    // Get team number
    const teamNumber = teams.indexOf(team) + 1;
    const hasSubmission = team.pptSubmission !== null;

    document.getElementById('teamActionsAvatar').innerHTML = `<span>Team ${teamNumber}</span>`;
    document.getElementById('teamActionsName').textContent = team.teamName;
    document.getElementById('teamActionsProject').textContent = team.projectName;

    document.getElementById('teamActionsLead').textContent = team.leader.name;
    document.getElementById('teamActionsMentor').textContent = team.mentor.name;
    document.getElementById('teamActionsStatus').textContent = hasSubmission ? 'Submitted' : 'Not Submitted';

    const statusIcon = document.getElementById('teamActionsStatusIcon');
    if (hasSubmission) {
        statusIcon.classList.add('submitted');
    } else {
        statusIcon.classList.remove('submitted');
    }

    const pptBtn = document.getElementById('viewPPTBtn');
    pptBtn.disabled = !hasSubmission;

    populateReviewButtons(team);

    document.getElementById('teamActionsModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeTeamActionsModal() {
    document.getElementById('teamActionsModal').classList.remove('active');
    document.body.style.overflow = '';
    currentActionTeamId = null;
}

function populateReviewButtons(team) {
    const container = document.getElementById('teamActionsReviews');
    const hasSubmission = team.pptSubmission !== null;

    if (reviews.length === 0) {
        container.innerHTML = `
            <div class="no-reviews-text">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 8px; opacity: 0.5;">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                </svg>
                <p>No reviews created yet. Create a review from the Review Management section.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = reviews.map(review => {
        const teamReviews = team.reviewHistory.filter(r => r.reviewId === review.id);
        const myReview = teamReviews.find(r => r.reviewedBy === currentAdmin);
        const isCompleted = myReview !== undefined;
        const totalReviewers = teamReviews.length;
        const buttonClass = isCompleted ? 'completed' : '';

        return `
            <button class="btn-review-num ${buttonClass}"
                    onclick="openReviewForTeam(${team.id}, ${review.id})"
                    ${!hasSubmission ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                ${review.name}
                ${totalReviewers > 0 ? `<span class="review-count">(${totalReviewers})</span>` : ''}
                ${isCompleted ? `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                ` : ''}
            </button>
        `;
    }).join('');
}

function viewPPTFromActions() {
    if (currentActionTeamId) {
        closeTeamActionsModal();
        viewPPT(currentActionTeamId);
    }
}

// ===========================
// Team Details Modal
// ===========================
function viewTeamDetails(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    closeTeamActionsModal();

    document.getElementById('modalTeamName').textContent = team.teamName;
    document.getElementById('modalProjectName').textContent = team.projectName;
    document.getElementById('modalRegDate').textContent = formatDate(team.registrationDate);

    document.getElementById('modalLeaderName').textContent = team.leader.name;
    document.getElementById('leaderInitials').textContent = getInitials(team.leader.name);
    document.getElementById('modalLeaderRoll').textContent = team.leader.rollNumber;
    document.getElementById('modalLeaderEmail').textContent = team.leader.email;
    document.getElementById('modalLeaderPhone').textContent = team.leader.phone;

    document.getElementById('modalMentorName').textContent = team.mentor.name;
    document.getElementById('mentorInitials').textContent = getInitials(team.mentor.name);
    document.getElementById('modalMentorEmail').textContent = team.mentor.email;
    document.getElementById('modalMentorPhone').textContent = team.mentor.phone;

    const membersContainer = document.getElementById('modalMembers');
    membersContainer.innerHTML = '';

    if (team.members.length === 0) {
        membersContainer.innerHTML = '<div class="empty-state">No additional team members</div>';
    } else {
        team.members.forEach(member => {
            const memberCard = document.createElement('div');
            memberCard.className = 'member-card';
            memberCard.innerHTML = `
                <div class="member-name">${member.name}</div>
                <div class="member-details">Roll: ${member.rollNumber} | Email: ${member.email}</div>
            `;
            membersContainer.appendChild(memberCard);
        });
    }

    document.getElementById('teamModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeTeamModal() {
    document.getElementById('teamModal').classList.remove('active');
    document.body.style.overflow = '';
}

// ===========================
// View PPT Modal
// ===========================
function viewPPT(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team || !team.pptSubmission) {
        showToast('No PPT submission found for this team', 'error');
        return;
    }

    currentReviewTeamId = teamId;
    closeTeamActionsModal();

    document.getElementById('pptModalTitle').textContent = `${team.teamName} - PPT`;
    document.getElementById('pptFileName').textContent = team.pptSubmission.fileName;
    document.getElementById('pptMeta').textContent = `Submitted: ${formatDateTime(team.pptSubmission.submittedAt)} • Size: ${team.pptSubmission.fileSize}`;

    document.getElementById('viewPPTModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeViewPPTModal() {
    document.getElementById('viewPPTModal').classList.remove('active');
    document.body.style.overflow = '';
}

function downloadPPT() {
    const team = teams.find(t => t.id === currentReviewTeamId);
    if (!team || !team.pptSubmission) return;

    showToast(`Downloading ${team.pptSubmission.fileName}...`, 'info');
}

// ===========================
// Review Modal Functions
// ===========================
function openReviewForTeam(teamId, reviewId) {
    console.log('Opening review for team:', teamId, 'review:', reviewId);

    currentReviewTeamId = teamId;
    currentReviewId = reviewId;
    allReviewsHistoryExpanded = false;
    isEditingReview = false;

    const team = teams.find(t => t.id === teamId);
    const review = reviews.find(r => r.id === reviewId);

    if (!team || !review) {
        showToast('Team or Review not found', 'error');
        return;
    }

    if (!team.pptSubmission) {
        showToast('This team has not submitted their PPT yet', 'warning');
        return;
    }

    // Close team actions modal first
    closeTeamActionsModal();

    // Populate header
    document.getElementById('reviewModalTeamName').textContent = team.teamName;
    document.getElementById('reviewNameBadge').textContent = review.name;

    // Populate team summary
    document.getElementById('reviewProjectName').textContent = team.projectName;
    document.getElementById('reviewTeamLead').textContent = team.leader.name;
    document.getElementById('reviewMentor').textContent = team.mentor.name;

    // Populate PPT details
    document.getElementById('reviewPPTName').textContent = team.pptSubmission.fileName;
    document.getElementById('reviewSubmitTime').textContent = formatDateTime(team.pptSubmission.submittedAt);

    // Check if current user has already submitted a review
    const myReview = team.reviewHistory.find(r => r.reviewId === reviewId && r.reviewedBy === currentAdmin);

    if (myReview) {
        // Show submitted review, hide form
        showSubmittedReview(myReview);
        hideReviewForm();
    } else {
        // Show form, hide submitted review section
        hideSubmittedReview();
        showReviewForm();
        clearReviewForm();
    }

    // Render previous reviews from other faculty
    renderPreviousReviews(team, reviewId);

    // Render all reviews history
    renderAllReviewsHistory(team);

    // Reset toggle button
    resetHistoryToggle();

    // Open the modal
    document.getElementById('reviewModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeReviewModal() {
    document.getElementById('reviewModal').classList.remove('active');
    document.body.style.overflow = '';
    currentReviewTeamId = null;
    currentReviewId = null;
    isEditingReview = false;

    clearReviewForm();
}

// ===========================
// Show/Hide Review Sections
// ===========================
function showSubmittedReview(review) {
    const section = document.getElementById('yourSubmittedReviewSection');
    const card = document.getElementById('yourSubmittedReviewCard');

    const statusClass = getStatusClass(review.status);

    card.innerHTML = `
        <div class="submitted-review-header">
            <div class="submitted-review-info">
                <div class="submitted-review-avatar">
                    ${getInitials(currentAdmin)}
                </div>
                <div class="submitted-review-meta">
                    <span class="submitted-review-name">
                        ${currentAdmin}
                        <span class="you-badge">YOU</span>
                    </span>
                    <span class="submitted-review-time">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        ${formatDateTime(review.reviewedAt)}
                    </span>
                </div>
            </div>
            <div class="submitted-review-actions">
                <button class="btn-edit" onclick="editMyReview()">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    Edit
                </button>
                <button class="btn-delete" onclick="deleteMyReview()">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                    Delete
                </button>
            </div>
        </div>
       
        <div class="submitted-review-badges">
            <span class="submitted-status-badge ${statusClass}">
                ${getStatusEmoji(review.status)} ${review.status}
            </span>
            ${review.marks ? `
                <span class="submitted-marks-badge">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                        <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    ${review.marks}/100 Marks
                </span>
            ` : ''}
        </div>
       
        <div class="submitted-review-content">
            <div class="submitted-feedback-section">
                <span class="submitted-feedback-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    Your Feedback
                </span>
                <p class="submitted-feedback-text">${review.feedback}</p>
            </div>
           
            ${review.recommendations ? `
                <div class="submitted-recommendations-section">
                    <span class="submitted-recommendations-label">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="12" y1="8" x2="12" y2="12"></line>
                            <line x1="12" y1="16" x2="12.01" y2="16"></line>
                        </svg>
                        Recommendations
                    </span>
                    <p class="submitted-recommendations-text">${review.recommendations}</p>
                </div>
            ` : ''}
        </div>
    `;

    section.style.display = 'block';
}

function hideSubmittedReview() {
    document.getElementById('yourSubmittedReviewSection').style.display = 'none';
}

function showReviewForm() {
    const section = document.getElementById('reviewFormSection');
    section.style.display = 'block';

    if (isEditingReview) {
        document.getElementById('reviewFormTitle').textContent = 'Edit Your Review';
        document.getElementById('submitBtnText').textContent = 'Update Review';
    } else {
        document.getElementById('reviewFormTitle').textContent = 'Add Your Review';
        document.getElementById('submitBtnText').textContent = 'Submit Review';
    }
}

function hideReviewForm() {
    document.getElementById('reviewFormSection').style.display = 'none';
}

function clearReviewForm() {
    document.getElementById('reviewFeedback').value = '';
    // Removed: status, marks, recommendations clear
}

function resetHistoryToggle() {
    const toggleBtn = document.getElementById('toggleHistoryBtn');
    if (toggleBtn) {
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
            Show All
        `;
    }
    const container = document.getElementById('allReviewsHistoryContainer');
    if (container) {
        container.style.display = 'none';
    }
}

// ===========================
// Edit & Delete Review Functions
// ===========================
function editMyReview() {
    const team = teams.find(t => t.id === currentReviewTeamId);
    if (!team) return;

    const myReview = team.reviewHistory.find(r => r.reviewId === currentReviewId && r.reviewedBy === currentAdmin);
    if (!myReview) return;

    isEditingReview = true;

    // Populate form with existing data
    // Populate form with existing data
    document.getElementById('reviewFeedback').value = myReview.feedback || '';
    // Removed: status, marks, recommendations population

    // Hide submitted review, show form
    hideSubmittedReview();
    showReviewForm();

    // Scroll to form
    document.getElementById('reviewFormSection').scrollIntoView({ behavior: 'smooth' });
}

function deleteMyReview() {
    if (!confirm('Are you sure you want to delete your review? This action cannot be undone.')) {
        return;
    }

    const team = teams.find(t => t.id === currentReviewTeamId);
    if (!team) return;

    // Remove the review
    team.reviewHistory = team.reviewHistory.filter(
        r => !(r.reviewId === currentReviewId && r.reviewedBy === currentAdmin)
    );

    // Update UI
    hideSubmittedReview();
    showReviewForm();
    clearReviewForm();

    // Re-render other sections
    renderPreviousReviews(team, currentReviewId);
    renderAllReviewsHistory(team);
    renderReviewsList();
    renderTeamsGrid();

    showToast('Your review has been deleted', 'success');
}

function cancelReviewForm() {
    if (isEditingReview) {
        // Go back to showing submitted review
        const team = teams.find(t => t.id === currentReviewTeamId);
        const myReview = team?.reviewHistory.find(r => r.reviewId === currentReviewId && r.reviewedBy === currentAdmin);

        if (myReview) {
            showSubmittedReview(myReview);
            hideReviewForm();
            isEditingReview = false;
        }
    } else {
        closeReviewModal();
    }
}

// ===========================
// Render Previous Reviews
// ===========================
function renderPreviousReviews(team, reviewId) {
    const section = document.getElementById('previousReviewsSection');
    const container = document.getElementById('previousReviewsContainer');
    const countBadge = document.getElementById('reviewCountBadge');

    // Get all reviews for this specific review ID from OTHER faculty
    const otherFacultyReviews = team.reviewHistory.filter(
        r => r.reviewId === reviewId && r.reviewedBy !== currentAdmin
    );

    if (otherFacultyReviews.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    countBadge.textContent = `${otherFacultyReviews.length} review${otherFacultyReviews.length > 1 ? 's' : ''}`;

    container.innerHTML = otherFacultyReviews.map(review => {
        const statusClass = getStatusClass(review.status);

        return `
            <div class="previous-review-card">
                <div class="previous-review-header">
                    <div class="reviewer-info">
                        <div class="reviewer-avatar">
                            ${getInitials(review.reviewedBy)}
                        </div>
                        <div class="reviewer-details">
                            <span class="reviewer-name">${review.reviewedBy}</span>
                            <span class="review-timestamp">${formatDateTime(review.reviewedAt)}</span>
                        </div>
                    </div>
                    <div class="review-meta-badges">
                        <span class="status-badge ${statusClass}">${review.status}</span>
                        ${review.marks ? `
                            <span class="marks-badge">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                                </svg>
                                ${review.marks}/100
                            </span>
                        ` : ''}
                    </div>
                </div>
                <div class="previous-review-content">
                    <div class="review-feedback-text">${review.feedback}</div>
                    ${review.recommendations ? `
                        <div class="review-recommendations">
                            <span class="recommendations-label">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="8" x2="12" y2="12"></line>
                                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                </svg>
                                Recommendations
                            </span>
                            <p class="recommendations-text">${review.recommendations}</p>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// ===========================
// Render All Reviews History
// ===========================
function renderAllReviewsHistory(team) {
    const section = document.getElementById('allReviewsHistorySection');
    const container = document.getElementById('allReviewsHistoryContainer');

    if (team.reviewHistory.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';

    // Group reviews by review ID
    const groupedReviews = {};
    team.reviewHistory.forEach(review => {
        if (!groupedReviews[review.reviewId]) {
            groupedReviews[review.reviewId] = [];
        }
        groupedReviews[review.reviewId].push(review);
    });

    let html = '';

    Object.keys(groupedReviews).forEach(reviewId => {
        const reviewInfo = reviews.find(r => r.id === parseInt(reviewId));
        const reviewsInGroup = groupedReviews[reviewId];

        if (reviewInfo) {
            html += `
                <div class="review-history-group">
                    <div class="review-history-group-header">
                        <span class="review-history-group-title">${reviewInfo.name}</span>
                        <span class="review-history-group-date">${formatDate(reviewInfo.date)}</span>
                    </div>
                    <div class="review-history-items">
                        ${reviewsInGroup.map(review => `
                            <div class="review-history-item">
                                <div class="review-history-item-header">
                                    <span class="review-history-reviewer">
                                        ${review.reviewedBy}
                                        ${review.reviewedBy === currentAdmin ? ' (You)' : ''}
                                    </span>
                                    <span class="review-history-status">${review.status}${review.marks ? ` • ${review.marks}/100` : ''}</span>
                                </div>
                                <p class="review-history-feedback">${review.feedback}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    });

    container.innerHTML = html || '<p class="no-previous-reviews">No review history available.</p>';
}

function toggleAllReviewsHistory() {
    const container = document.getElementById('allReviewsHistoryContainer');
    const btn = document.getElementById('toggleHistoryBtn');

    allReviewsHistoryExpanded = !allReviewsHistoryExpanded;

    if (allReviewsHistoryExpanded) {
        container.style.display = 'block';
        btn.classList.add('active');
        btn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
            Hide All
        `;
    } else {
        container.style.display = 'none';
        btn.classList.remove('active');
        btn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
            Show All
        `;
    }
}

function openPPTFromReview() {
    if (currentReviewTeamId) {
        closeReviewModal();
        viewPPT(currentReviewTeamId);
    }
}

// ===========================
// Submit Review
// ===========================
// ===========================
// Submit Review
// ===========================
function submitReview() {
    const team = teams.find(t => t.id === currentReviewTeamId);
    const review = reviews.find(r => r.id === currentReviewId);

    if (!team || !review) {
        showToast('Error: Team or Review not found', 'error');
        return;
    }

    const feedback = document.getElementById('reviewFeedback').value.trim();
    // Removed: status, marks, recommendations

    if (!feedback) {
        showToast('Please enter your feedback', 'error');
        return;
    }

    // Find existing review by current user
    const existingIndex = team.reviewHistory.findIndex(
        r => r.reviewId === currentReviewId && r.reviewedBy === currentAdmin
    );

    const reviewData = {
        reviewId: currentReviewId,
        reviewName: review.name,
        feedback: feedback,
        status: 'Submitted', // Default status since user input is removed
        marks: null,
        recommendations: null, // Removed recommendations
        reviewedBy: currentAdmin,
        reviewedAt: getCurrentDateTime()
    };

    if (existingIndex >= 0) {
        team.reviewHistory[existingIndex] = reviewData;
        showToast('Your review has been updated!', 'success');
    } else {
        team.reviewHistory.push(reviewData);
        showToast('Review added successfully!', 'success');
    }

    // Update UI - show submitted review, hide form
    showSubmittedReview(reviewData);
    hideReviewForm();
    isEditingReview = false;

    // Re-render other sections
    renderPreviousReviews(team, currentReviewId);
    renderAllReviewsHistory(team);
    renderReviewsList();
    renderTeamsGrid();
}

// ===========================
// Consolidated Report
// ===========================
function saveConsolidatedReport() {
    const team = teams.find(t => t.id === currentReviewTeamId);
    if (!team) return;

    const feedback = document.getElementById('consolidatedFeedback').value.trim();
    const publish = document.getElementById('publishToTeam').checked;

    if (!feedback) {
        showToast('Please enter content for the consolidated report', 'error');
        return;
    }

    // Save report to team object (mimicking backend)
    team.consolidatedReport = {
        reviewId: currentReviewId,
        content: feedback,
        isPublished: publish,
        updatedAt: getCurrentDateTime(),
        updatedBy: currentAdmin
    };

    showToast('Consolidated report saved successfully!', 'success');

    // Update UI elements if needed (e.g. show "Published" badge)
    if (publish) {
        const badge = document.getElementById('publishedBadge');
        if (badge) badge.style.display = 'inline-block';
    }
}

// ===========================
// Utility Functions
// ===========================
function getStatusClass(status) {
    const statusMap = {
        'Excellent': 'excellent',
        'Good': 'good',
        'Satisfactory': 'satisfactory',
        'Needs Improvement': 'needs-improvement',
        'Rejected': 'rejected'
    };
    return statusMap[status] || 'satisfactory';
}

function getStatusEmoji(status) {
    const emojiMap = {
        'Excellent': '🌟',
        'Good': '👍',
        'Satisfactory': '✓',
        'Needs Improvement': '⚠️',
        'Rejected': '❌'
    };
    return emojiMap[status] || '📝';
}

function getInitials(name) {
    if (!name) return '??';
    return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '-';

    let date;
    if (dateTimeStr.includes(' ')) {
        const [datePart, timePart] = dateTimeStr.split(' ');
        date = new Date(`${datePart}T${timePart}`);
    } else {
        date = new Date(dateTimeStr);
    }

    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getCurrentDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// ===========================
// Toast Notification
// ===========================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    toastMessage.textContent = message;
    toastIcon.className = `toast-icon ${type}`;

    let iconSVG = '';
    switch (type) {
        case 'success':
            iconSVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>`;
            break;
        case 'error':
            iconSVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>`;
            break;
        case 'warning':
            iconSVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>`;
            break;
        default:
            iconSVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>`;
    }

    toastIcon.innerHTML = iconSVG;
    toast.classList.add('active');

    setTimeout(() => {
        hideToast();
    }, 3000);
}

function hideToast() {
    const toast = document.getElementById('toast');
    toast.classList.remove('active');
}

// ===========================
// Logout
// ===========================
function handleLogout() {
    const confirmLogout = confirm('Are you sure you want to logout?');
    if (confirmLogout) {
        showToast('Logging out...', 'info');
        setTimeout(() => {
            sessionStorage.clear();
            localStorage.clear();
            window.location.href = 'login.html';
        }, 1000);
    }
}

// ===========================
// Keyboard Shortcuts
// ===========================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeTeamModal();
        closeReviewModal();
        closeCreateReviewModal();
        closeViewPPTModal();
        closeTeamActionsModal();
        closeAuthorizedUsersModal();
        closeDeleteConfirmModal();
        closeEditUserModal();
    }
});

// ===========================
// Authorized Users Management
// ===========================

// Store for authorized users
let authorizedUsers = [];
let userToDelete = null;
let userToEdit = null;

// Initialize authorized users from localStorage
function initAuthorizedUsers() {
    const stored = localStorage.getItem('authorizedUsers');
    if (stored) {
        authorizedUsers = JSON.parse(stored);
    } else {
        // Add default admin (current user)
        authorizedUsers = [
            {
                id: generateUniqueId(),
                name: currentAdmin,
                email: 'admin@university.edu',
                password: DEFAULT_PASSWORD,
                addedDate: new Date().toISOString(),
                addedBy: 'System'
            }
        ];
        saveAuthorizedUsers();
    }
    updateAuthorizedUserCount();
}

// Generate unique ID
function generateUniqueId() {
    return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Save to localStorage
function saveAuthorizedUsers() {
    localStorage.setItem('authorizedUsers', JSON.stringify(authorizedUsers));
    updateAuthorizedUserCount();
}

// Update user count in stat card
function updateAuthorizedUserCount() {
    const countElement = document.getElementById('authorizedUserCount');
    const listCountBadge = document.getElementById('emailListCount');

    if (countElement) {
        countElement.textContent = authorizedUsers.length;
    }
    if (listCountBadge) {
        listCountBadge.textContent = authorizedUsers.length;
    }
}

// Open Authorized Users Modal
function openAuthorizedUsersModal() {
    document.getElementById('authorizedUsersModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    renderAuthorizedUsersList();

    // Reset form and set default password
    document.getElementById('addEmailForm').reset();
    document.getElementById('newUserPassword').value = DEFAULT_PASSWORD;
}

// Close Authorized Users Modal
function closeAuthorizedUsersModal() {
    document.getElementById('authorizedUsersModal').classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('addEmailForm').reset();
}

// Toggle Password Visibility
function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    const eyeOpen = button.querySelector('.eye-open');
    const eyeClosed = button.querySelector('.eye-closed');

    if (input.type === 'password') {
        input.type = 'text';
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        input.type = 'password';
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
}

// Reset to Default Password
function resetToDefaultPassword(inputId) {
    const input = document.getElementById(inputId);
    input.value = DEFAULT_PASSWORD;
    input.type = 'password';

    // Reset the toggle button icons
    const wrapper = input.closest('.password-input-wrapper');
    if (wrapper) {
        const eyeOpen = wrapper.querySelector('.eye-open');
        const eyeClosed = wrapper.querySelector('.eye-closed');
        if (eyeOpen) eyeOpen.style.display = 'block';
        if (eyeClosed) eyeClosed.style.display = 'none';
    }

    showToast('Password reset to default', 'success');
}

// Format date for display
function formatUserDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

// Render Authorized Users List
function renderAuthorizedUsersList(filteredUsers = null) {
    const container = document.getElementById('authorizedEmailsList');
    const emptyState = document.getElementById('emptyEmailsState');
    const users = filteredUsers || authorizedUsers;

    if (users.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }

    container.style.display = 'block';
    emptyState.style.display = 'none';

    // Sort by date (newest first)
    const sortedUsers = [...users].sort((a, b) => new Date(b.addedDate) - new Date(a.addedDate));

    container.innerHTML = sortedUsers.map((user, index) => {
        const isCurrentUser = user.name === currentAdmin;
        const userNumber = authorizedUsers.indexOf(user) + 1;

        return `
            <div class="email-item ${isCurrentUser ? 'current-user' : ''}" data-id="${user.id}">
                <div class="email-item-left">
                    <div class="email-avatar">
                        ${getInitials(user.name)}
                    </div>
                    <div class="email-info">
                        <span class="email-name">
                            ${user.name}
                            ${isCurrentUser ? '<span class="you-tag">YOU</span>' : ''}
                        </span>
                        <span class="email-address">${user.email}</span>
                        <div class="email-meta">
                            <div class="password-display">
                                <span class="password-label">Password:</span>
                                <span class="password-value" id="pwd-${user.id}">••••••••</span>
                                <button type="button" class="password-view-btn" onclick="toggleUserPasswordView('${user.id}', '${user.password}', this)">
                                    <svg class="eye-open" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                    <svg class="eye-closed" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display: none;">
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                        <line x1="1" y1="1" x2="23" y2="23"></line>
                                    </svg>
                                </button>
                            </div>
                            <span class="added-date">Added ${formatUserDate(user.addedDate)}</span>
                        </div>
                    </div>
                </div>
                <div class="email-item-right">
                    <button class="edit-email-btn" onclick="openEditUserModal('${user.id}')" title="Edit User">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="delete-email-btn" onclick="promptDeleteUser('${user.id}')" title="Remove User"
                        ${isCurrentUser ? 'disabled' : ''}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    updateAuthorizedUserCount();
}

// Toggle password visibility in the list
function toggleUserPasswordView(userId, password, button) {
    const pwdElement = document.getElementById(`pwd-${userId}`);
    const eyeOpen = button.querySelector('.eye-open');
    const eyeClosed = button.querySelector('.eye-closed');

    if (pwdElement.textContent === '••••••••') {
        pwdElement.textContent = password;
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        pwdElement.textContent = '••••••••';
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
}

// Add new authorized user
function addAuthorizedEmail(event) {
    event.preventDefault();

    const name = document.getElementById('newUserName').value.trim();
    const email = document.getElementById('newUserEmail').value.trim().toLowerCase();
    const password = document.getElementById('newUserPassword').value || DEFAULT_PASSWORD;

    // Validate required fields
    if (!name || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    // Check for duplicate email
    if (authorizedUsers.some(user => user.email.toLowerCase() === email)) {
        showToast('This email is already in the authorized list', 'error');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }

    // Add new user
    const newUser = {
        id: generateUniqueId(),
        name: name,
        email: email,
        password: password,
        addedDate: new Date().toISOString(),
        addedBy: currentAdmin
    };

    authorizedUsers.push(newUser);
    saveAuthorizedUsers();
    renderAuthorizedUsersList();

    // Clear form and reset password to default
    document.getElementById('addEmailForm').reset();
    document.getElementById('newUserPassword').value = DEFAULT_PASSWORD;

    showToast(`${name} has been added to authorized users`, 'success');
}

// Search authorized emails
function searchAuthorizedEmails() {
    const searchTerm = document.getElementById('searchEmails').value.toLowerCase();

    let filtered = authorizedUsers.filter(user => {
        return user.name.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm);
    });

    renderAuthorizedUsersList(filtered);
}

// Open Edit User Modal
function openEditUserModal(userId) {
    const user = authorizedUsers.find(u => u.id === userId);
    if (!user) return;

    userToEdit = user;

    // Populate form
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserName').value = user.name;
    document.getElementById('editUserEmail').value = user.email;
    document.getElementById('editUserPassword').value = '';
    document.getElementById('editUserPassword').placeholder = 'Leave empty to keep current';

    document.getElementById('editUserModal').classList.add('active');
}

// Close Edit User Modal
function closeEditUserModal() {
    document.getElementById('editUserModal').classList.remove('active');
    userToEdit = null;
    document.getElementById('editUserForm').reset();
}

// Save Edited User
function saveEditedUser(event) {
    event.preventDefault();

    const userId = document.getElementById('editUserId').value;
    const name = document.getElementById('editUserName').value.trim();
    const email = document.getElementById('editUserEmail').value.trim().toLowerCase();
    const password = document.getElementById('editUserPassword').value;

    if (!name || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    // Check for duplicate email (excluding current user)
    if (authorizedUsers.some(user => user.email.toLowerCase() === email && user.id !== userId)) {
        showToast('This email is already in use by another user', 'error');
        return;
    }

    // Find and update user
    const userIndex = authorizedUsers.findIndex(u => u.id === userId);
    if (userIndex >= 0) {
        authorizedUsers[userIndex] = {
            ...authorizedUsers[userIndex],
            name: name,
            email: email,
            password: password || authorizedUsers[userIndex].password // Keep old password if empty
        };

        saveAuthorizedUsers();
        renderAuthorizedUsersList();
        closeEditUserModal();
        showToast('User updated successfully', 'success');
    }
}

// Prompt delete confirmation
function promptDeleteUser(userId) {
    const user = authorizedUsers.find(u => u.id === userId);
    if (!user) return;

    // Prevent deleting yourself
    if (user.name === currentAdmin) {
        showToast('You cannot remove yourself from the system', 'error');
        return;
    }

    userToDelete = user;

    // Populate delete confirmation modal
    document.getElementById('userToDeleteInfo').innerHTML = `
        <div class="delete-user-preview">
            <div class="email-avatar">
                ${getInitials(user.name)}
            </div>
            <div class="delete-user-details">
                <span class="delete-user-name">${user.name}</span>
                <span class="delete-user-email">${user.email}</span>
            </div>
        </div>
    `;

    document.getElementById('deleteUserConfirmModal').classList.add('active');
}

// Close delete confirmation modal
function closeDeleteConfirmModal() {
    document.getElementById('deleteUserConfirmModal').classList.remove('active');
    userToDelete = null;
}

// Confirm delete user
function confirmDeleteUser() {
    if (!userToDelete) return;

    const userName = userToDelete.name;

    authorizedUsers = authorizedUsers.filter(u => u.id !== userToDelete.id);
    saveAuthorizedUsers();
    renderAuthorizedUsersList();

    showToast(`${userName} has been removed from authorized users`, 'success');

    closeDeleteConfirmModal();
}

// Check if email is authorized (use this during login)
function isEmailAuthorized(email) {
    return authorizedUsers.some(user => user.email.toLowerCase() === email.toLowerCase());
}

// Validate login credentials
function validateLoginCredentials(email, password) {
    const user = authorizedUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        return { success: false, message: 'Email not authorized' };
    }
    if (user.password !== password) {
        return { success: false, message: 'Invalid password' };
    }
    return { success: true, user: user };
}

// Get user details by email
function getAuthorizedUserByEmail(email) {
    return authorizedUsers.find(user => user.email.toLowerCase() === email.toLowerCase());
}