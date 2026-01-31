/**
 * Faculty Dashboard Script
 * Integrated with Flask Backend & MongoDB Atlas
 * Faculty version - without admin-only features
 */

// ===========================
// Global State
// ===========================
let currentFaculty = null;
let currentReviewTeamId = null;
let currentReviewId = null;
let currentActionTeamId = null;
let allReviewsHistoryExpanded = false;
let isEditingReview = false;

// Data stores
let teams = [];
let reviews = [];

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
});

// ===========================
// Load Current User
// ===========================
async function loadCurrentUser() {
    try {
        const response = await API.auth.getCurrentUser();

        if (response.success) {
            currentFaculty = response.user.name;

            // Update UI
            document.getElementById('adminName').textContent = currentFaculty;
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
// Statistics Functions
// ===========================
function updateStatistics() {
    const totalTeams = teams.length;
    const submittedTeams = teams.filter(t => t.has_submission).length;

    document.getElementById('totalTeams').textContent = totalTeams;
    document.getElementById('submittedTeams').textContent = submittedTeams;

    const submissionProgress = totalTeams > 0 ? (submittedTeams / totalTeams) * 100 : 0;
    document.getElementById('submissionProgress').style.width = `${submissionProgress}%`;
}

// ===========================
// Reviews List Management (View Only for Faculty)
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
                    </div>
                </div>
            </div>
        `;
    }).join('');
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
                <p>No reviews created yet. Reviews will appear once Admin creates them.</p>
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
    if (currentActionTeamId) {
        const teamId = currentActionTeamId;
        closeTeamActionsModal();
        viewPPT(teamId);
    } else {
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
    const team = teams.find(t => t.id === teamId);

    if (!team) {
        showToast('Team not found', 'error');
        return;
    }

    currentReviewTeamId = teamId;
    closeTeamActionsModal();

    try {
        const response = await API.submissions.getByTeam(teamId);

        if (response.success && response.submissions && response.submissions.length > 0) {
            const latestSubmission = response.submissions[0];

            // Check if it's a Drive link submission
            if (latestSubmission.submission_type === 'drive_link' && latestSubmission.drive_link) {
                let viewUrl = latestSubmission.drive_link;

                // For Google Slides: convert /edit to /preview
                if (viewUrl.includes('/presentation/d/')) {
                    viewUrl = viewUrl.replace('/edit', '/preview');
                }
                // For Google Drive files: ensure it's in preview mode
                else if (viewUrl.includes('/file/d/')) {
                    if (!viewUrl.includes('/preview')) {
                        viewUrl = viewUrl.replace('/view', '/preview');
                    }
                }

                const link = document.createElement('a');
                link.href = viewUrl;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                showToast(`Opening presentation for ${team.team_name}`, 'success');
                return;
            }

            // Handle file upload submissions (existing logic)
            document.getElementById('pptModalTitle').textContent = `${team.team_name} - PPT`;
            document.getElementById('pptFileName').textContent = latestSubmission.file_name;
            document.getElementById('pptMeta').textContent =
                `Submitted: ${formatDateTime(latestSubmission.uploaded_at)} • Size: ${latestSubmission.file_size || 'N/A'}`;

            document.getElementById('viewPPTModal').classList.add('active');
            document.body.style.overflow = 'hidden';
        } else {
            showToast('No PPT submission found for this team', 'error');
        }
    } catch (error) {
        console.error('Error loading submission:', error);
        showToast('Failed to load submission: ' + error.message, 'error');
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
                window.open(submission.drive_link, '_blank');
                showToast('Opening Google Drive link...', 'info');
                return;
            }

            // Handle file upload submissions
            const downloadUrl = API.submissions.getDownloadUrl(submission.id);

            const link = document.createElement('a');
            link.href = downloadUrl;
            link.target = '_blank';
            link.download = submission.file_name;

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

    // Load consolidated report if it exists (read-only for faculty)
    await loadConsolidatedReport(reviewId, teamId);

    // Reset form
    hideSubmittedReview();
    showReviewForm();
    clearReviewForm();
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

async function loadReviewComments(reviewId, teamId) {
    try {
        const response = await API.reviews.getComments(reviewId, teamId);

        if (response.success) {
            const comments = response.comments;
            const user = API.getUser();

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
    const content = document.getElementById('reviewFormContent');
    if (content) {
        content.style.display = 'none';
    }
}

function clearReviewForm() {
    document.getElementById('reviewFeedback').value = '';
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

            // Reload comments
            await loadReviewComments(currentReviewId, currentReviewTeamId);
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
// Consolidated Report (Read Only for Faculty)
// ===========================
async function loadConsolidatedReport(reviewId, teamId) {
    try {
        const response = await API.reviews.getConsolidatedReport(reviewId, teamId);

        if (response.success && response.report) {
            displayConsolidatedFeedback(response.report);
        } else {
            displayConsolidatedFeedback(null);
        }
    } catch (error) {
        console.error('Error loading consolidated report:', error);
        displayConsolidatedFeedback(null);
    }
}

function displayConsolidatedFeedback(report) {
    const noFeedbackMsg = document.getElementById('noConsolidatedFeedback');
    const feedbackContent = document.getElementById('consolidatedFeedbackContent');
    const publishedBadge = document.getElementById('publishedBadge');

    if (!report || !report.content) {
        if (noFeedbackMsg) noFeedbackMsg.style.display = 'block';
        if (feedbackContent) feedbackContent.style.display = 'none';
        if (publishedBadge) publishedBadge.style.display = 'none';
    } else {
        if (noFeedbackMsg) noFeedbackMsg.style.display = 'none';
        if (publishedBadge) publishedBadge.style.display = report.is_published ? 'inline-block' : 'none';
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
                            <span class="feedback-time">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                                ${formatDateTime(report.updated_at)}
                            </span>
                        </div>
                    </div>
                    <div class="feedback-body">
                        <p>${report.content}</p>
                    </div>
                </div>
            `;
        }
    }
}

function openPPTFromReview() {
    if (currentReviewTeamId) {
        viewPPT(currentReviewTeamId);
    }
}

function toggleAllReviewsHistory() {
    const container = document.getElementById('allReviewsHistoryContainer');
    const toggleBtn = document.getElementById('toggleHistoryBtn');

    allReviewsHistoryExpanded = !allReviewsHistoryExpanded;

    if (allReviewsHistoryExpanded) {
        container.style.display = 'block';
        toggleBtn.classList.add('active');
        toggleBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
            Hide
        `;
    } else {
        container.style.display = 'none';
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
            Show All
        `;
    }
}

// ===========================
// Utility Functions
// ===========================
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getInitials(name) {
    if (!name) return '';
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

function showLoading(show) {
    // Could implement loading overlay
}

// ===========================
// Toast Notifications
// ===========================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    toast.className = `toast show toast-${type}`;
    toastMessage.textContent = message;

    let iconSvg = '';
    switch (type) {
        case 'success':
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
            break;
        case 'error':
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
            break;
        case 'warning':
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
            break;
        default:
            iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
    }
    toastIcon.innerHTML = iconSvg;

    setTimeout(() => {
        hideToast();
    }, 4000);
}

function hideToast() {
    const toast = document.getElementById('toast');
    toast.classList.remove('show');
}

// ===========================
// Logout
// ===========================
async function handleLogout() {
    try {
        await API.auth.logout();
        window.location.href = '../Login/login.html';
    } catch (error) {
        console.error('Logout error:', error);
        API.clearAuth();
        window.location.href = '../Login/login.html';
    }
}
