/**
 * Admin Dashboard Script
 * Integrated with Flask Backend & MongoDB Atlas
 */

// ===========================
// Global State
// ===========================
let currentAdmin = null;
let currentReviewTeamId = null;
let currentReviewId = null;
let currentActionTeamId = null;
let allReviewsHistoryExpanded = false;
let isEditingReview = false;
let userToDelete = null;
let userToEdit = null;

// Data stores
let teams = [];
let reviews = [];
let authorizedUsers = [];

// ===========================
// Initialization
// ===========================
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    if (!API.isAuthenticated()) {
        window.location.href = '../Login/login.html';
        return;
    }

    // Load current user
    await loadCurrentUser();

    // Load all data
    await loadDashboardData();

    // Setup date input
    setupDateInput();
});

// ===========================
// Load Current User
// ===========================
async function loadCurrentUser() {
    try {
        const response = await API.auth.getCurrentUser();

        if (response.success) {
            currentAdmin = response.user.name;

            // Update UI
            document.getElementById('adminName').textContent = currentAdmin;
            document.getElementById('adminInitials').textContent = response.user.initials;
        } else {
            console.error('Failed to load user:', response.message);
            window.location.href = '../Login/login.html';
        }
    } catch (error) {
        console.error('Error loading user:', error);
    }
}

// ===========================
// Load Dashboard Data
// ===========================
async function loadDashboardData() {
    showLoading(true);

    try {
        // Load teams
        await loadTeams();

        // Load reviews
        await loadReviews();

        // Load users
        await loadAuthorizedUsers();

        // Update statistics
        updateStatistics();

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast('Failed to load dashboard data', 'error');
    } finally {
        showLoading(false);
    }
}

// ===========================
// Load Teams
// ===========================
async function loadTeams() {
    try {
        const response = await API.teams.getAll();

        if (response.success) {
            teams = response.teams;
            renderTeamsGrid();
        } else {
            showToast(response.message || 'Failed to load teams', 'error');
        }
    } catch (error) {
        console.error('Error loading teams:', error);
    }
}

// ===========================
// Load Reviews
// ===========================
async function loadReviews() {
    try {
        const response = await API.reviews.getAll();

        if (response.success) {
            reviews = response.reviews;
            renderReviewsList();
        } else {
            showToast(response.message || 'Failed to load reviews', 'error');
        }
    } catch (error) {
        console.error('Error loading reviews:', error);
    }
}

// ===========================
// Load Authorized Users
// ===========================
async function loadAuthorizedUsers() {
    try {
        const response = await API.admin.getUsers();

        if (response.success) {
            authorizedUsers = response.users;
            updateAuthorizedUserCount();
        } else {
            console.error('Failed to load users:', response.message);
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// ===========================
// Statistics Functions
// ===========================
function updateStatistics() {
    const totalTeams = teams.length;
    const submittedTeams = teams.filter(t => t.has_submission).length;

    document.getElementById('totalTeams').textContent = totalTeams;
    document.getElementById('submittedTeams').textContent = submittedTeams;
    document.getElementById('authorizedUserCount').textContent = authorizedUsers.length;

    const submissionProgress = totalTeams > 0 ? (submittedTeams / totalTeams) * 100 : 0;
    document.getElementById('submissionProgress').style.width = `${submissionProgress}%`;
}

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

// ===========================
// Setup Date Input
// ===========================
function setupDateInput() {
    const today = new Date().toISOString().split('T')[0];
    const reviewDateInput = document.getElementById('reviewDate');
    if (reviewDateInput) {
        reviewDateInput.value = today;
        reviewDateInput.min = today;
    }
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
        const teamsReviewed = review.teams_reviewed || 0;
        const totalTeamsWithPPT = teams.filter(t => t.has_submission).length;

        return `
            <div class="review-item">
                <div class="review-item-header">
                    <div class="review-item-main">
                        <h4 class="review-item-name">${review.name}</h4>
                        ${review.description ? `<p class="review-item-description">${review.description}</p>` : ''}
                    </div>
                    <div class="review-item-meta">
                        <span class="review-item-date">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                            ${formatDate(review.date)}
                        </span>
                        <button class="review-delete-btn" onclick="deleteReview('${review.id}')" title="Delete Review">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function deleteReview(reviewId) {
    const review = reviews.find(r => r.id === reviewId);
    if (!review) return;

    if (!confirm(`Are you sure you want to delete "${review.name}"? This will also remove all associated team reviews.`)) {
        return;
    }

    try {
        const response = await API.reviews.delete(reviewId);

        if (response.success) {
            reviews = reviews.filter(r => r.id !== reviewId);
            renderReviewsList();
            renderTeamsGrid();
            showToast('Review deleted successfully', 'success');
        } else {
            showToast(response.message || 'Failed to delete review', 'error');
        }
    } catch (error) {
        console.error('Error deleting review:', error);
        showToast('Failed to delete review', 'error');
    }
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

async function handleCreateReview(event) {
    event.preventDefault();

    const name = document.getElementById('reviewName').value.trim();
    const date = document.getElementById('reviewDate').value;

    if (!name || !date) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    try {
        const response = await API.reviews.create({
            name,
            date
        });

        if (response.success) {
            reviews.push(response.review);
            renderReviewsList();
            renderTeamsGrid();
            closeCreateReviewModal();
            showToast(`Review "${name}" created successfully!`, 'success');
        } else {
            showToast(response.message || 'Failed to create review', 'error');
        }
    } catch (error) {
        console.error('Error creating review:', error);
        showToast('Failed to create review', 'error');
    }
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
        filteredTeams = teams.filter(t => t.has_submission);
    } else if (filter === 'not-submitted') {
        filteredTeams = teams.filter(t => !t.has_submission);
    }

    const searchValue = document.getElementById('searchTeams').value.toLowerCase();
    if (searchValue) {
        filteredTeams = filteredTeams.filter(t =>
            t.team_name.toLowerCase().includes(searchValue) ||
            t.project_name.toLowerCase().includes(searchValue) ||
            t.leader.name.toLowerCase().includes(searchValue) ||
            t.mentor.name.toLowerCase().includes(searchValue)
        );
    }

    container.innerHTML = filteredTeams.map((team, index) => {
        const teamNumber = teams.indexOf(team) + 1;
        return createTeamCard(team, teamNumber);
    }).join('');
}

function createTeamCard(team, teamNumber) {
    const hasSubmission = team.has_submission;
    const statusClass = hasSubmission ? 'submitted' : 'not-submitted';
    const statusText = hasSubmission ? 'PPT Submitted' : 'Not Submitted';

    return `
        <div class="team-card" onclick="openTeamActionsModal('${team.id}')" data-team-id="${team.id}">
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
                <h3 class="team-name">${team.team_name}</h3>
                <p class="project-name">${team.project_name}</p>
               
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

    const teamNumber = teams.indexOf(team) + 1;
    const hasSubmission = team.has_submission;

    document.getElementById('teamActionsAvatar').innerHTML = `<span>Team ${teamNumber}</span>`;
    document.getElementById('teamActionsName').textContent = team.team_name;
    document.getElementById('teamActionsProject').textContent = team.project_name;

    document.getElementById('teamActionsLead').textContent = team.leader.name;
    document.getElementById('teamActionsMentor').textContent = team.mentor.name;
    document.getElementById('teamActionsStatus').textContent = hasSubmission ? 'Submitted' : 'Not Submitted';

    const statusIcon = document.getElementById('teamActionsStatusIcon');
    if (hasSubmission) {
        statusIcon.classList.add('submitted');
    } else {
        statusIcon.classList.remove('submitted');
    }

    // Don't disable the button - let the viewPPT function check for submissions
    const pptBtn = document.getElementById('viewPPTBtn');
    // pptBtn.disabled = !hasSubmission; // Commented out to allow checking for submissions dynamically

    populateReviewButtons(team);

    document.getElementById('teamActionsModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeTeamActionsModal() {
    document.getElementById('teamActionsModal').classList.remove('active');
    document.body.style.overflow = '';
    currentActionTeamId = null;
}

async function populateReviewButtons(team) {
    const container = document.getElementById('teamActionsReviews');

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

    // Show loading state
    container.innerHTML = '<div class="loading-text">Checking submission status...</div>';

    // Check submission status for each review
    const reviewButtons = await Promise.all(reviews.map(async review => {
        // Check if team has submission uploaded AFTER this review was created
        let hasSubmissionForReview = false;
        try {
            const response = await API.submissions.getForReview(team.id, review.id);
            hasSubmissionForReview = response.success && response.has_submission;
        } catch (error) {
            console.error('Error checking submission for review:', error);
            // Fallback to general check if API fails
            hasSubmissionForReview = team.has_submission;
        }

        const statusClass = hasSubmissionForReview ? '' : 'no-submission';
        const statusBadge = hasSubmissionForReview
            ? '<span class="submission-status submitted">✓</span>'
            : '<span class="submission-status pending">No PPT</span>';

        return `
            <button class="btn-review-num ${statusClass}"
                    onclick="openReviewForTeam('${team.id}', '${review.id}')"
                    ${!hasSubmissionForReview ? 'disabled' : ''}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                ${review.name}
                ${statusBadge}
            </button>
        `;
    }));

    container.innerHTML = reviewButtons.join('');
}

function viewPPTFromActions() {
    console.log('=== VIEW PPT CLICKED ==='); // DEBUG
    console.log('currentActionTeamId:', currentActionTeamId); // DEBUG

    if (currentActionTeamId) {
        // Save the team ID before closing modal (which sets it to null)
        const teamId = currentActionTeamId;
        console.log('Saved teamId:', teamId); // DEBUG
        closeTeamActionsModal();
        console.log('Modal closed, now calling viewPPT with saved ID:', teamId); // DEBUG
        viewPPT(teamId);
    } else {
        console.error('No currentActionTeamId set!'); // DEBUG
        showToast('Unable to load team information', 'error');
    }
}

// ===========================
// Team Details Modal
// ===========================
function viewTeamDetails(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    closeTeamActionsModal();

    document.getElementById('modalTeamName').textContent = team.team_name;
    document.getElementById('modalProjectName').textContent = team.project_name;
    document.getElementById('modalRegDate').textContent = formatDate(team.registration_date);

    document.getElementById('modalLeaderName').textContent = team.leader.name;
    document.getElementById('leaderInitials').textContent = getInitials(team.leader.name);
    document.getElementById('modalLeaderRoll').textContent = team.leader.roll_number;
    document.getElementById('modalLeaderEmail').textContent = team.leader.email;
    document.getElementById('modalLeaderPhone').textContent = team.leader.phone;

    document.getElementById('modalMentorName').textContent = team.mentor.name;
    document.getElementById('mentorInitials').textContent = getInitials(team.mentor.name);
    document.getElementById('modalMentorPhone').textContent = team.mentor.phone || '-';

    const membersContainer = document.getElementById('modalMembers');
    membersContainer.innerHTML = '';

    if (!team.members || team.members.length === 0) {
        membersContainer.innerHTML = '<div class="empty-state">No additional team members</div>';
    } else {
        team.members.forEach(member => {
            const memberCard = document.createElement('div');
            memberCard.className = 'member-card';
            memberCard.innerHTML = `
                <div class="member-name">${member.name}</div>
                <div class="member-details">Roll: ${member.roll_number} | Email: ${member.email}</div>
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
async function viewPPT(teamId) {
    console.log('viewPPT called for team:', teamId); // DEBUG
    const team = teams.find(t => t.id === teamId);
    console.log('Found team:', team); // DEBUG

    if (!team) {
        showToast('Team not found', 'error');
        return;
    }

    // Remove the has_submission check - let's try to fetch anyway
    console.log('Team has_submission status:', team.has_submission); // DEBUG

    currentReviewTeamId = teamId;
    closeTeamActionsModal();

    try {
        console.log('Fetching submissions for team:', teamId); // DEBUG
        const response = await API.submissions.getByTeam(teamId);
        console.log('Submissions API response:', response); // DEBUG

        if (response.success && response.submissions && response.submissions.length > 0) {
            const latestSubmission = response.submissions[0];
            console.log('Latest submission full object:', JSON.stringify(latestSubmission, null, 2)); // DEBUG
            console.log('Submission type:', latestSubmission.submission_type); // DEBUG
            console.log('Drive link:', latestSubmission.drive_link); // DEBUG

            // Check if it's a Drive link submission
            if (latestSubmission.submission_type === 'drive_link' && latestSubmission.drive_link) {
                console.log('Detected drive link submission'); // DEBUG

                // Convert Drive link to preview/view mode
                let viewUrl = latestSubmission.drive_link;
                console.log('Original URL:', viewUrl); // DEBUG

                // For Google Slides: convert /edit to /preview
                if (viewUrl.includes('/presentation/d/')) {
                    viewUrl = viewUrl.replace('/edit', '/preview');
                    console.log('Converted Google Slides URL'); // DEBUG
                }
                // For Google Drive files: ensure it's in preview mode
                else if (viewUrl.includes('/file/d/')) {
                    // Keep /view or convert to /preview - both work
                    if (!viewUrl.includes('/preview')) {
                        viewUrl = viewUrl.replace('/view', '/preview');
                    }
                    console.log('Converted Google Drive file URL'); // DEBUG
                }

                console.log('Final preview URL:', viewUrl); // DEBUG

                // Use anchor click method which is more reliable than window.open
                const link = document.createElement('a');
                link.href = viewUrl;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                showToast(`Opening presentation for ${team.team_name}`, 'success');
                return;
            } else {
                console.log('Not a drive link submission, using modal'); // DEBUG
            }

            // Handle file upload submissions (existing logic)
            document.getElementById('pptModalTitle').textContent = `${team.team_name} - PPT`;
            document.getElementById('pptFileName').textContent = latestSubmission.file_name;
            document.getElementById('pptMeta').textContent =
                `Submitted: ${formatDateTime(latestSubmission.uploaded_at)} • Size: ${latestSubmission.file_size || 'N/A'}`;

            document.getElementById('viewPPTModal').classList.add('active');
            document.body.style.overflow = 'hidden';
        } else {
            console.log('No submissions found in response'); // DEBUG
            console.log('Response.success:', response.success);
            console.log('Response.submissions:', response.submissions);
            showToast('No PPT submission found for this team', 'error');
        }
    } catch (error) {
        console.error('Error loading submission:', error);
        console.error('Error stack:', error.stack);
        showToast('Failed to load submission: ' + error.message, 'error');
    }
}

// Show a modal with a clickable Drive link when popup is blocked
function showDriveLinkModal(url, teamName) {
    // Create modal HTML if it doesn't exist
    let modal = document.getElementById('driveLinkModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'driveLinkModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-overlay" onclick="closeDriveLinkModal()"></div>
            <div class="modal-container modal-sm">
                <div class="modal-header">
                    <div class="modal-title-group">
                        <h2 class="modal-title" id="driveLinkModalTitle">View Presentation</h2>
                    </div>
                    <button class="close-btn" onclick="closeDriveLinkModal()">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <div class="modal-body" style="text-align: center; padding: 30px;">
                    <p style="margin-bottom: 20px; color: #64748b;">
                        Popup was blocked. Click the link below to view the presentation:
                    </p>
                    <a id="driveLinkUrl" href="#" target="_blank" rel="noopener noreferrer" 
                       style="display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 500; transition: transform 0.2s, box-shadow 0.2s;"
                       onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 15px rgba(79, 70, 229, 0.4)';"
                       onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                        Open Presentation
                    </a>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Update title and link
    document.getElementById('driveLinkModalTitle').textContent = `${teamName} - Presentation`;
    const linkElement = document.getElementById('driveLinkUrl');
    linkElement.href = url;

    // Show the modal
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeDriveLinkModal() {
    const modal = document.getElementById('driveLinkModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function closeViewPPTModal() {
    document.getElementById('viewPPTModal').classList.remove('active');
    document.body.style.overflow = '';
}

async function downloadPPT() {
    try {
        const response = await API.submissions.getByTeam(currentReviewTeamId);

        if (response.success && response.submissions.length > 0) {
            const submission = response.submissions[0];

            // Handle Drive link submissions
            if (submission.submission_type === 'drive_link' && submission.drive_link) {
                // Open the Drive link in a new tab (user can download from there)
                window.open(submission.drive_link, '_blank');
                showToast('Opening Google Drive link...', 'info');
                return;
            }

            // Handle file upload submissions
            const downloadUrl = API.submissions.getDownloadUrl(submission.id);

            // Open download in new window
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.target = '_blank';
            link.download = submission.file_name;

            // Add auth header via fetch
            const token = API.getAccessToken();
            const fetchResponse = await fetch(downloadUrl, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (fetchResponse.ok) {
                const blob = await fetchResponse.blob();
                const url = window.URL.createObjectURL(blob);
                link.href = url;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                showToast(`Downloading ${submission.file_name}...`, 'info');
            } else {
                showToast('Failed to download file', 'error');
            }
        }
    } catch (error) {
        console.error('Error downloading:', error);
        showToast('Failed to download file', 'error');
    }
}

// ===========================
// Review Modal Functions
// ===========================
async function openReviewForTeam(teamId, reviewId) {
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

    if (!team.has_submission) {
        showToast('This team has not submitted their PPT yet', 'warning');
        return;
    }

    closeTeamActionsModal();

    // Populate header
    document.getElementById('reviewModalTeamName').textContent = team.team_name;
    document.getElementById('reviewNameBadge').textContent = review.name;

    // Populate team summary
    document.getElementById('reviewProjectName').textContent = team.project_name;
    document.getElementById('reviewTeamLead').textContent = team.leader.name;
    document.getElementById('reviewMentor').textContent = team.mentor.name;

    // Load submission details
    try {
        const subResponse = await API.submissions.getByTeam(teamId);
        if (subResponse.success && subResponse.submissions.length > 0) {
            const submission = subResponse.submissions[0];
            document.getElementById('reviewSubmitTime').textContent = formatDateTime(submission.uploaded_at);
        }
    } catch (error) {
        console.error('Error loading submission:', error);
    }

    // Load comments for this review
    await loadReviewComments(reviewId, teamId);

    // Load consolidated report if it exists
    await loadConsolidatedReport(reviewId, teamId);

    // Reset form
    hideSubmittedReview();
    clearReviewForm();
    resetHistoryToggle();

    // Check if current user is admin - hide the review form for admin
    const user = API.getUser();
    if (user && user.role === 'admin') {
        // Admin should NOT add individual comments, only consolidated report
        hideReviewForm();
        // Hide the "Your Submitted Review" and "Previous Reviews" sections as well
        document.getElementById('yourSubmittedReviewSection').style.display = 'none';
    } else {
        showReviewForm();
    }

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

async function loadReviewComments(reviewId, teamId) {
    try {
        const response = await API.reviews.getComments(reviewId, teamId);

        if (response.success) {
            const comments = response.comments;
            const user = API.getUser();

            console.log('Loaded review comments:', comments); // Debug

            // Find current user's comment
            const myComment = comments.find(c => c.user_id === user.id);

            if (myComment) {
                showSubmittedReview(myComment);
                hideReviewForm();
            }

            // Render ALL faculty comments (including your own)
            renderPreviousReviews(comments);
        }
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

// ===========================
// Show/Hide Review Sections
// ===========================
function showSubmittedReview(review) {
    const section = document.getElementById('yourSubmittedReviewSection');
    const card = document.getElementById('yourSubmittedReviewCard');

    card.innerHTML = `
        <div class="submitted-review-header">
            <div class="submitted-review-info">
                <div class="submitted-review-avatar">
                    ${review.reviewer_initials}
                </div>
                <div class="submitted-review-meta">
                    <span class="submitted-review-name">
                        ${review.reviewer_name}
                        <span class="you-badge">YOU</span>
                    </span>
                    <span class="submitted-review-time">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        ${formatDateTime(review.reviewed_at)}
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
                <button class="btn-delete" onclick="deleteMyReview('${review.id}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    Delete
                </button>
            </div>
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
        </div>
    `;

    section.style.display = 'block';
}

function hideSubmittedReview() {
    document.getElementById('yourSubmittedReviewSection').style.display = 'none';
}

function showReviewForm() {
    const section = document.getElementById('reviewFormSection');
    const content = document.getElementById('reviewFormContent');
    section.style.display = 'block';
    content.style.display = 'block';

    if (isEditingReview) {
        document.getElementById('reviewFormTitle').textContent = 'Edit Your Review';
        document.getElementById('submitBtnText').textContent = 'Update Review';
    } else {
        document.getElementById('reviewFormTitle').textContent = 'Add Your Review';
        document.getElementById('submitBtnText').textContent = 'Add Comments';
    }
}

function hideReviewForm() {
    // Only hide the form content, keep the section visible so consolidated report stays accessible
    const content = document.getElementById('reviewFormContent');
    if (content) {
        content.style.display = 'none';
    }
}

function clearReviewForm() {
    document.getElementById('reviewFeedback').value = '';
    document.getElementById('consolidatedFeedback').value = '';
    document.getElementById('publishToTeam').checked = false;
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
// Render Previous Reviews
// ===========================
function renderPreviousReviews(comments) {
    const section = document.getElementById('previousReviewsSection');
    const container = document.getElementById('previousReviewsContainer');
    const countBadge = document.getElementById('reviewCountBadge');

    console.log('Rendering previous reviews, count:', comments.length); // Debug

    if (!comments || comments.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    countBadge.textContent = `${comments.length} review${comments.length > 1 ? 's' : ''}`;

    const user = API.getUser();

    container.innerHTML = comments.map(review => {
        const isCurrentUser = review.user_id === user.id;

        return `
            <div class="previous-review-card ${isCurrentUser ? 'current-user-review' : ''}">
                <div class="previous-review-header">
                    <div class="reviewer-info">
                        <div class="reviewer-avatar">
                            ${review.reviewer_initials}
                        </div>
                        <div class="reviewer-details">
                            <span class="reviewer-name">
                                ${review.reviewer_name}
                                ${isCurrentUser ? '<span class="you-badge-small">YOU</span>' : ''}
                            </span>
                            <span class="review-timestamp">${formatDateTime(review.reviewed_at)}</span>
                        </div>
                    </div>
                    ${isCurrentUser ? `
                        <div class="review-actions-mini">
                            <button class="btn-icon-mini" onclick="editMyReview()" title="Edit">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                </svg>
                            </button>
                            <button class="btn-icon-mini btn-danger" onclick="deleteMyReview('${review.id}')" title="Delete">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="previous-review-content">
                    <div class="review-feedback-text">${review.feedback}</div>
                </div>
            </div>
        `;
    }).join('');
}

// ===========================
// Edit & Delete Review Functions
// ===========================
async function editMyReview() {
    isEditingReview = true;

    try {
        const response = await API.reviews.getComments(currentReviewId, currentReviewTeamId);

        if (response.success) {
            const user = API.getUser();
            const myComment = response.comments.find(c => c.user_id === user.id);

            if (myComment) {
                document.getElementById('reviewFeedback').value = myComment.feedback || '';
                hideSubmittedReview();
                showReviewForm();
                document.getElementById('reviewFormSection').scrollIntoView({ behavior: 'smooth' });
            }
        }
    } catch (error) {
        console.error('Error loading review for edit:', error);
    }
}

async function deleteMyReview(commentId) {
    if (!confirm('Are you sure you want to delete your review? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await API.reviews.deleteComment(commentId);

        if (response.success) {
            hideSubmittedReview();
            showReviewForm();
            clearReviewForm();
            showToast('Your review has been deleted', 'success');
        } else {
            showToast(response.message || 'Failed to delete review', 'error');
        }
    } catch (error) {
        console.error('Error deleting review:', error);
        showToast('Failed to delete review', 'error');
    }
}

function cancelReviewForm() {
    if (isEditingReview) {
        loadReviewComments(currentReviewId, currentReviewTeamId);
        isEditingReview = false;
    } else {
        closeReviewModal();
    }
}

// ===========================
// Submit Review
// ===========================
async function submitReview() {
    const feedback = document.getElementById('reviewFeedback').value.trim();

    if (!feedback) {
        showToast('Please enter your feedback', 'error');
        return;
    }

    try {
        const response = await API.reviews.addComment(currentReviewId, currentReviewTeamId, {
            feedback: feedback,
            status: 'Submitted'
        });

        if (response.success) {
            showToast(isEditingReview ? 'Your review has been updated!' : 'Review added successfully!', 'success');
            isEditingReview = false;

            // Reload comments
            await loadReviewComments(currentReviewId, currentReviewTeamId);

            // Reload reviews list
            await loadReviews();
        } else {
            showToast(response.message || 'Failed to submit review', 'error');
        }
    } catch (error) {
        console.error('Error submitting review:', error);
        showToast('Failed to submit review', 'error');
    }
}

// ===========================
// Consolidated Report
// ===========================
async function loadConsolidatedReport(reviewId, teamId) {
    try {
        const response = await API.reviews.getConsolidatedReport(reviewId, teamId);

        if (response.success && response.report) {
            // Populate the form with existing report (for editing)
            const feedbackTextarea = document.getElementById('consolidatedFeedback');
            const publishCheckbox = document.getElementById('publishToTeam');
            const publishedBadge = document.getElementById('publishedBadge');

            if (feedbackTextarea) feedbackTextarea.value = response.report.content || '';
            if (publishCheckbox) publishCheckbox.checked = response.report.is_published || false;
            if (publishedBadge) publishedBadge.style.display = response.report.is_published ? 'inline-block' : 'none';

            // Display the consolidated feedback in the viewing section
            displayConsolidatedFeedback(response.report);
        } else {
            // Clear the form for new report
            const feedbackTextarea = document.getElementById('consolidatedFeedback');
            const publishCheckbox = document.getElementById('publishToTeam');
            const publishedBadge = document.getElementById('publishedBadge');

            if (feedbackTextarea) feedbackTextarea.value = '';
            if (publishCheckbox) publishCheckbox.checked = false;
            if (publishedBadge) publishedBadge.style.display = 'none';

            // Hide the viewing section
            displayConsolidatedFeedback(null);
        }
    } catch (error) {
        console.error('Error loading consolidated report:', error);
        // Clear the form on error
        const feedbackTextarea = document.getElementById('consolidatedFeedback');
        const publishCheckbox = document.getElementById('publishToTeam');
        if (feedbackTextarea) feedbackTextarea.value = '';
        if (publishCheckbox) publishCheckbox.checked = false;
        displayConsolidatedFeedback(null);
    }
}

function displayConsolidatedFeedback(report) {
    const noFeedbackMsg = document.getElementById('noConsolidatedFeedback');
    const feedbackContent = document.getElementById('consolidatedFeedbackContent');
    const reportForm = document.querySelector('.consolidated-report-form');

    if (!report || !report.content) {
        // Show "no feedback" message and show the form
        if (noFeedbackMsg) noFeedbackMsg.style.display = 'block';
        if (feedbackContent) feedbackContent.style.display = 'none';
        if (reportForm) reportForm.style.display = 'block';
    } else {
        // Show the feedback content with edit/delete buttons, hide the form
        if (noFeedbackMsg) noFeedbackMsg.style.display = 'none';
        if (reportForm) reportForm.style.display = 'none';
        if (feedbackContent) {
            feedbackContent.style.display = 'block';
            feedbackContent.innerHTML = `
                <div class="consolidated-feedback-display">
                    <div class="consolidated-header">
                        <div class="feedback-meta">
                            <span class="feedback-author">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="12" cy="7" r="4"></circle>
                                </svg>
                                By ${report.updated_by || 'Admin'}
                            </span>
                            <span class="feedback-date">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                                ${formatDateTime(report.updated_at)}
                            </span>
                        </div>
                        <div class="consolidated-actions">
                            <button class="btn-icon btn-edit-report" onclick="editConsolidatedReport()" title="Edit Report">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                </svg>
                            </button>
                            <button class="btn-icon btn-delete-report" onclick="deleteConsolidatedReport()" title="Delete Report">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <p class="consolidated-text">${report.content.replace(/\n/g, '<br>')}</p>
                    ${report.is_published ? `
                        <div class="published-indicator">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                            Published to team
                        </div>
                    ` : ''}
                </div>
            `;
        }
    }
}

function editConsolidatedReport() {
    // Show the form for editing
    const reportForm = document.querySelector('.consolidated-report-form');
    const feedbackContent = document.getElementById('consolidatedFeedbackContent');

    if (reportForm) reportForm.style.display = 'block';
    if (feedbackContent) feedbackContent.style.display = 'none';

    // Focus on the textarea
    const textarea = document.getElementById('consolidatedFeedback');
    if (textarea) textarea.focus();
}

async function deleteConsolidatedReport() {
    if (!confirm('Are you sure you want to delete this consolidated report?')) {
        return;
    }

    if (!currentReviewId || !currentReviewTeamId) {
        showToast('Error: Review context not found.', 'error');
        return;
    }

    try {
        const response = await API.reviews.deleteConsolidatedReport(currentReviewId, currentReviewTeamId);

        if (response.success) {
            showToast('Consolidated report deleted successfully', 'success');

            // Clear the form and show it for new entry
            const feedbackTextarea = document.getElementById('consolidatedFeedback');
            const publishCheckbox = document.getElementById('publishToTeam');
            const reportForm = document.querySelector('.consolidated-report-form');
            const feedbackContent = document.getElementById('consolidatedFeedbackContent');
            const noFeedbackMsg = document.getElementById('noConsolidatedFeedback');

            if (feedbackTextarea) feedbackTextarea.value = '';
            if (publishCheckbox) publishCheckbox.checked = false;
            if (reportForm) reportForm.style.display = 'block';
            if (feedbackContent) feedbackContent.style.display = 'none';
            if (noFeedbackMsg) noFeedbackMsg.style.display = 'block';
        } else {
            showToast(response.message || 'Failed to delete report', 'error');
        }
    } catch (error) {
        console.error('Error deleting consolidated report:', error);
        showToast('Failed to delete report', 'error');
    }
}

async function saveConsolidatedReport() {
    const feedback = document.getElementById('consolidatedFeedback').value.trim();
    const publish = document.getElementById('publishToTeam').checked;

    if (!feedback) {
        showToast('Please enter content for the consolidated report', 'error');
        return;
    }

    // Validate that we have the required IDs
    if (!currentReviewId || !currentReviewTeamId) {
        console.error('Missing IDs - currentReviewId:', currentReviewId, 'currentReviewTeamId:', currentReviewTeamId);
        showToast('Error: Review context not found. Please reopen the review.', 'error');
        return;
    }

    try {
        console.log('Saving consolidated report:', { reviewId: currentReviewId, teamId: currentReviewTeamId, content: feedback, is_published: publish });

        const response = await API.reviews.saveConsolidatedReport(currentReviewId, currentReviewTeamId, {
            content: feedback,
            is_published: publish
        });

        console.log('Save report response:', response);

        if (response.success) {
            // If faculty chose to publish, show "comment added" and close the review card
            if (publish) {
                showToast('Comment added', 'success');

                const badge = document.getElementById('publishedBadge');
                if (badge) badge.style.display = 'inline-block';

                // Close the team review modal/card after publishing to team
                closeReviewModal();
            } else {
                // Normal save without publishing
                showToast('Consolidated report saved successfully!', 'success');

                // Reload the consolidated report to show the updated version (only if modal stays open)
                await loadConsolidatedReport(currentReviewId, currentReviewTeamId);
            }
        } else {
            showToast(response.message || 'Failed to save report', 'error');
        }
    } catch (error) {
        console.error('Error saving report:', error);
        showToast('Failed to save report', 'error');
    }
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
        // Save the team ID before closing the modal (closeReviewModal clears currentReviewTeamId)
        const teamId = currentReviewTeamId;
        closeReviewModal();
        viewPPT(teamId);
    }
}

// ===========================
// Authorized Users Management
// ===========================
function openAuthorizedUsersModal() {
    document.getElementById('authorizedUsersModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    renderAuthorizedUsersList();

    // Reset form
    document.getElementById('addEmailForm').reset();
    document.getElementById('newUserPassword').value = 'kecSparkfund-26';
}

function closeAuthorizedUsersModal() {
    document.getElementById('authorizedUsersModal').classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('addEmailForm').reset();
}

function renderAuthorizedUsersList(filteredUsers = null) {
    const container = document.getElementById('authorizedEmailsList');
    const emptyState = document.getElementById('emptyEmailsState');
    const users = filteredUsers || authorizedUsers;
    const currentUser = API.getUser();

    if (users.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }

    container.style.display = 'block';
    emptyState.style.display = 'none';

    container.innerHTML = users.map(user => {
        const isCurrentUser = user.id === currentUser?.id;

        return `
            <div class="email-item ${isCurrentUser ? 'current-user' : ''}" data-id="${user.id}">
                <div class="email-item-left">
                    <div class="email-avatar">
                        ${user.initials}
                    </div>
                    <div class="email-info">
                        <span class="email-name">
                            ${user.name}
                            ${isCurrentUser ? '<span class="you-tag">YOU</span>' : ''}
                        </span>
                        <span class="email-address">${user.email}</span>
                        <div class="email-meta">
                            <span class="role-badge ${user.role}">${user.role}</span>
                            <span class="added-date">Added ${formatDate(user.created_at)}</span>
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

async function addAuthorizedEmail(event) {
    event.preventDefault();

    const name = document.getElementById('newUserName').value.trim();
    const email = document.getElementById('newUserEmail').value.trim().toLowerCase();
    const password = document.getElementById('newUserPassword').value || 'kecSparkfund-26';
    const role = document.getElementById('newUserRole').value || 'faculty';

    if (!name || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }

    try {
        const response = await API.admin.addUser({
            name,
            email,
            password,
            role: role
        });

        if (response.success) {
            authorizedUsers.push(response.user);
            renderAuthorizedUsersList();
            updateStatistics();
            document.getElementById('addEmailForm').reset();
            document.getElementById('newUserPassword').value = 'kecSparkfund-26';
            showToast(`${name} has been added to authorized users`, 'success');
        } else {
            showToast(response.message || 'Failed to add user', 'error');
        }
    } catch (error) {
        console.error('Error adding user:', error);
        showToast('Failed to add user', 'error');
    }
}

function searchAuthorizedEmails() {
    const searchTerm = document.getElementById('searchEmails').value.toLowerCase();

    const filtered = authorizedUsers.filter(user => {
        return user.name.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm);
    });

    renderAuthorizedUsersList(filtered);
}

function openEditUserModal(userId) {
    const user = authorizedUsers.find(u => u.id === userId);
    if (!user) return;

    userToEdit = user;

    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserName').value = user.name;
    document.getElementById('editUserEmail').value = user.email;
    document.getElementById('editUserPassword').value = '';
    document.getElementById('editUserPassword').placeholder = 'Leave empty to keep current';

    document.getElementById('editUserModal').classList.add('active');
}

function closeEditUserModal() {
    document.getElementById('editUserModal').classList.remove('active');
    userToEdit = null;
    document.getElementById('editUserForm').reset();
}

async function saveEditedUser(event) {
    event.preventDefault();

    const userId = document.getElementById('editUserId').value;
    const name = document.getElementById('editUserName').value.trim();
    const email = document.getElementById('editUserEmail').value.trim().toLowerCase();
    const password = document.getElementById('editUserPassword').value;

    if (!name || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const updateData = { name, email };
    if (password) {
        updateData.password = password;
    }

    try {
        const response = await API.admin.updateUser(userId, updateData);

        if (response.success) {
            const index = authorizedUsers.findIndex(u => u.id === userId);
            if (index >= 0) {
                authorizedUsers[index] = response.user;
            }
            renderAuthorizedUsersList();
            closeEditUserModal();
            showToast('User updated successfully', 'success');
        } else {
            showToast(response.message || 'Failed to update user', 'error');
        }
    } catch (error) {
        console.error('Error updating user:', error);
        showToast('Failed to update user', 'error');
    }
}

function promptDeleteUser(userId) {
    const user = authorizedUsers.find(u => u.id === userId);
    if (!user) return;

    const currentUser = API.getUser();
    if (user.id === currentUser?.id) {
        showToast('You cannot remove yourself from the system', 'error');
        return;
    }

    userToDelete = user;

    document.getElementById('userToDeleteInfo').innerHTML = `
        <div class="delete-user-preview">
            <div class="email-avatar">
                ${user.initials}
            </div>
            <div class="delete-user-details">
                <span class="delete-user-name">${user.name}</span>
                <span class="delete-user-email">${user.email}</span>
            </div>
        </div>
    `;

    document.getElementById('deleteUserConfirmModal').classList.add('active');
}

function closeDeleteConfirmModal() {
    document.getElementById('deleteUserConfirmModal').classList.remove('active');
    userToDelete = null;
}

async function confirmDeleteUser() {
    if (!userToDelete) return;

    const userName = userToDelete.name;
    const userId = userToDelete.id;

    try {
        const response = await API.admin.deleteUser(userId);

        if (response.success) {
            authorizedUsers = authorizedUsers.filter(u => u.id !== userId);
            renderAuthorizedUsersList();
            updateStatistics();
            showToast(`${userName} has been removed from authorized users`, 'success');
            closeDeleteConfirmModal();
        } else {
            showToast(response.message || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showToast('Failed to delete user', 'error');
    }
}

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

function resetToDefaultPassword(inputId) {
    const input = document.getElementById(inputId);
    input.value = 'kecSparkfund-26';
    input.type = 'password';

    const wrapper = input.closest('.password-input-wrapper');
    if (wrapper) {
        const eyeOpen = wrapper.querySelector('.eye-open');
        const eyeClosed = wrapper.querySelector('.eye-closed');
        if (eyeOpen) eyeOpen.style.display = 'block';
        if (eyeClosed) eyeClosed.style.display = 'none';
    }

    showToast('Password reset to default', 'success');
}

// ===========================
// Utility Functions
// ===========================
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
    const date = new Date(dateTimeStr);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ===========================
// Loading State
// ===========================
function showLoading(show) {
    // You can add a loading overlay if needed
    const body = document.body;
    if (show) {
        body.style.cursor = 'wait';
    } else {
        body.style.cursor = 'default';
    }
}

// ===========================
// Toast Notification
// ===========================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    if (!toast || !toastMessage || !toastIcon) return;

    toastMessage.textContent = message;
    toastIcon.className = `toast-icon ${type}`;

    const icons = {
        success: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>`,
        error: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>`,
        info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>`
    };

    if (toastIcon) {
        toastIcon.innerHTML = icons[type] || icons.info;
    }

    if (toast) {
        toast.classList.add('active');

        // Auto hide
        setTimeout(() => {
            hideToast();
        }, 3000);
    }
}

function hideToast() {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.classList.remove('active');
    }
}

// ===========================
// Logout Handler
// ===========================
async function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        try {
            await API.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
            API.clearAuth();
        }
        window.location.href = '../Login/login.html';
    }
}