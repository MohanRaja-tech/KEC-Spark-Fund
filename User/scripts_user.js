/**
 * User Dashboard Script
 * Integrated with Flask Backend & MongoDB Atlas via API
 */

// ===========================
// Global Variables
// ===========================
let publishedReviewCount = 0;
let selectedFile = null;
let currentTeam = null;
let currentUser = null;  // Store current logged-in user
let allReviews = []; // Store all reviews from the system

// ===========================
// Initialization
// ===========================
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    if (!API.isAuthenticated()) {
        window.location.href = '../Login/login.html';
        return;
    }

    // Load user details
    await loadCurrentUser();

    // Load dashboard data if on dashboard page
    await loadDashboardData();
    setupDragDrop();

    // Setup registration form if on registration page
    if (document.getElementById('registrationForm')) {
        // We might want to pre-fill user details if we had them easily available or from previous failed attempt?
        // For now, clean slate is fine.
        // Actually, we should check if they already have a team, if so redirect to dashboard
        await checkRegistrationStatus();
    }
});

// ===========================
// User Loading
// ===========================
async function loadCurrentUser() {
    try {
        const response = await API.auth.getCurrentUser();
        if (response.success) {
            currentUser = response.user;  // Store user globally
            updateUserUI(response.user);

            // Auto-fill leader email on registration form with logged-in user's email
            const leaderEmailField = document.getElementById('teamLeadEmail');
            if (leaderEmailField && currentUser.email) {
                leaderEmailField.value = currentUser.email;
                leaderEmailField.readOnly = true;  // Make it read-only so user can't change it
            }
        } else {
            console.error('Failed to load user:', response.message);
            API.clearAuth();
            window.location.href = '../Login/login.html';
        }
    } catch (error) {
        console.error('Error loading user:', error);
    }
}

function updateUserUI(user) {
    const userNameElement = document.getElementById('userName');
    const userAvatarElement = document.getElementById('userAvatar');

    if (userNameElement) userNameElement.textContent = user.name;
    if (userAvatarElement) userAvatarElement.textContent = user.initials || getInitials(user.name);
}

function getInitials(name) {
    if (!name) return 'SU';
    return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

// ===========================
// Dashboard Data Loading
// ===========================
async function loadDashboardData() {
    try {
        // First, fetch all reviews from the system
        await loadAllReviews();

        updateNextReviewCard();   // 🔥 ADD THIS

        // Fetch My Team
        const response = await API.request('/teams/my-team');

        if (response.success && response.team) {
            currentTeam = response.team;
            updateDashboardUI(currentTeam);

            // If team exists, fetch submissions history
            if (response.team.has_submission) {
                await loadUploadHistory(currentTeam.id);
            }

            // Load published feedback for the team
            await loadPublishedFeedback(currentTeam.id);
        } else {
            // No team found - UI remains in "Not Registered" state (default HTML)
            console.log('No team registered for this user.');
            // Still show the reviews timeline even if not registered

        }

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast('Failed to load dashboard data', 'error');
    }
}

async function loadAllReviews() {
    try {
        const response = await API.reviews.getPublicList();
        if (response.success) {
            allReviews = response.reviews || [];
            console.log('Loaded reviews:', allReviews);
        }
    } catch (error) {
        console.error('Error loading reviews:', error);
        allReviews = [];
    }
}
function updateNextReviewCard() {
    const nextReviewDateEl = document.getElementById('nextReviewDate');
    const nextReviewNameEl = document.getElementById('nextReviewName');

    if (!nextReviewDateEl || !nextReviewNameEl) return;

    if (!allReviews || allReviews.length === 0) {
        nextReviewDateEl.textContent = '-';
        nextReviewNameEl.textContent = 'No reviews scheduled';
        return;
    }

    // Remove completed reviews (published consolidated reports)
    const completedReviewNames = new Set();

    if (Array.isArray(window.publishedReviewCount) === false) {
        // publishedReviewCount is a number, not array → skip name filtering
    }

    // Filter only upcoming reviews
    const upcomingReviews = allReviews.filter(review => {
        if (!review.review_date) return false;
        return new Date(review.review_date) >= new Date();
    });

    if (upcomingReviews.length === 0) {
        nextReviewDateEl.textContent = '-';
        nextReviewNameEl.textContent = 'All reviews completed';
        return;
    }

    // Sort by nearest date
    upcomingReviews.sort(
        (a, b) => new Date(a.review_date) - new Date(b.review_date)
    );

    const nextReview = upcomingReviews[0];

    nextReviewDateEl.textContent = formatDate(nextReview.review_date);
    nextReviewNameEl.textContent = nextReview.name || 'Upcoming Review';
}


function updateDashboardUI(team) {
    // Update Registration Status
    const statusElement = document.getElementById('registrationStatus');
    const statusBadge = document.getElementById('statusBadge');

    if (statusElement) statusElement.textContent = 'Registered';
    if (statusBadge) {
        statusBadge.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>Active</span>
        `;
        statusBadge.classList.add('registered');
    }

    // Update Team Info
    updateElementText('projectNameDisplay', team.project_name);
    updateElementText('teamNameDisplay', team.team_name);
    updateElementText('teamLeadDisplay', team.leader.name);
    updateElementText('mentorDisplay', team.mentor.name);

    // Update Submissions/Reviews Progress
    // Use the submissions array from the team data
    const submissions = team.submissions || [];
    updateReviewsProgress(submissions);
}

function updateElementText(id, value) {
    const element = document.getElementById(id);
    if (element && value) {
        element.textContent = value;
    }
}

function updateReviewsProgress(submissions) {
    // Count completed reviews based on actual reviews in the system
    const completedReviews = submissions.length;
    const totalReviews = allReviews.length;
    const percentage = totalReviews > 0 ? Math.min((completedReviews / totalReviews) * 100, 100) : 0;

    const completedElement = document.getElementById('completedReviews');
    const progressBar = document.getElementById('reviewProgress');

    if (completedElement) completedElement.textContent = completedReviews;
    if (progressBar) progressBar.style.width = `${percentage}%`;

    // Populate the timeline
}

function populateReviewsTimeline(submissions) {
    const timelineContainer = document.getElementById('reviewsTimeline');

    if (!timelineContainer) return;

    // Check if there are any reviews in the system
    if (!allReviews || allReviews.length === 0) {
        timelineContainer.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
                <p>No reviews created yet</p>
                <span>Review phases will appear here once created by admin</span>
            </div>
        `;
        return;
    }

    // Map submissions by review_id for quick lookup
    const submissionMap = {};
    submissions.forEach(sub => {
        const reviewId = sub.review_id;
        if (reviewId && !submissionMap[reviewId]) {
            submissionMap[reviewId] = sub;
        }
    });

    // Generate timeline HTML using actual reviews
    const timelineHTML = allReviews.map((review, index) => {
        const submission = submissionMap[review.id];
        const isCompleted = !!submission;

        return `
            <div class="timeline-item ${isCompleted ? 'completed' : ''}">
                <div class="timeline-marker">
                    ${isCompleted ? `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    ` : `<span>${index + 1}</span>`}
                </div>
                <div class="timeline-content">
                    <div class="timeline-header">
                        <h4>${review.name}</h4>
                        <span class="timeline-status ${isCompleted ? 'completed' : 'upcoming'}">
                            ${isCompleted ? 'Completed' : 'Upcoming'}
                        </span>
                    </div>
                    ${isCompleted ? `
                        <div class="timeline-details">
                            <div class="timeline-meta">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                                Submitted on ${formatDate(submission.uploaded_at)}
                            </div>
                            <div class="timeline-meta">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                    <polyline points="14 2 14 8 20 8"></polyline>
                                </svg>
                                ${submission.file_name || 'Google Drive Link'}
                            </div>
                        </div>
                    ` : `
                        <p class="timeline-description">Not yet submitted</p>
                    `}
                </div>
            </div>
        `;
    }).join('');

    timelineContainer.innerHTML = timelineHTML;
}

// ===========================
// Upload History
// ===========================
async function loadUploadHistory(teamId) {
    // We already have submissions in currentTeam.submissions if they were included.
    // But let's verify or fetch again to be safe/consistent if we want separate call.
    // The `my-team` endpoint includes them.

    const submissions = currentTeam.submissions || [];
    displayUploadHistory(submissions);
}

function displayUploadHistory(history) {
    const historyContainer = document.getElementById('uploadHistory');
    const historyCount = document.getElementById('historyCount');

    if (!historyContainer) return;

    // Update count
    if (historyCount) {
        historyCount.textContent = `${history.length} file${history.length !== 1 ? 's' : ''}`;
    }

    if (history.length === 0) {
        historyContainer.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                </svg>
                <p>No uploads yet</p>
                <span>Your uploaded files will appear here</span>
            </div>
        `;
        return;
    }

    // Sort by latest first (assuming backend sends them sorted or we sort here)
    // Backend sorts desc? `submissions.py` doesn't explicitly sort but usually Append order.
    // Let's sort by uploaded_at desc
    const sortedHistory = [...history].sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));

    historyContainer.innerHTML = sortedHistory.map((item, index) => `
        <div class="history-item">
            <div class="history-info">
                <div class="history-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                    </svg>
                </div>
                <div class="history-details">
                    <h4>${item.file_name}</h4>
                    <span class="history-meta">
                        ${formatDate(item.uploaded_at)} • ${item.file_size} • ${item.review_phase || 'Review'}
                    </span>
                </div>
            </div>
            ${index === 0 ? '<span class="history-badge">Latest</span>' : ''}
             <button class="btn-icon" onclick="downloadSubmission('${item.id}')" title="Download">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
            </button>
        </div>
    `).join('');
}

// ===========================
// Published Feedback
// ===========================
async function loadPublishedFeedback(teamId) {
    console.log('Loading published feedback for team:', teamId);
    try {
        const response = await API.reviews.getPublishedFeedback(teamId);
        console.log('Published feedback response:', response);

        const feedbackCard = document.getElementById('feedbackCard');
        const feedbackList = document.getElementById('feedbackList');
        const feedbackCountBadge = document.getElementById('feedbackCountBadge');


        const reviewsStat = document.getElementById('reviewsStat');
        const progressBar = document.getElementById('reviewProgress');

        if (response.success && Array.isArray(response.feedback)) {


            publishedReviewCount = response.feedback.length;

            // 🔥 UPDATE HEADER "REVIEWS COMPLETED"
            if (reviewsStat) {
                const totalReviews = allReviews.length;  // Don't default to 1
                reviewsStat.textContent = `${publishedReviewCount}/${totalReviews}`;
            }

            // 🔥 UPDATE PROGRESS BAR
            if (progressBar) {
                const totalReviews = allReviews.length;
                const percentage = totalReviews > 0 ? Math.min((publishedReviewCount / totalReviews) * 100, 100) : 0;
                progressBar.style.width = `${percentage}%`;
            }

            // SHOW / HIDE FEEDBACK CARD
            if (publishedReviewCount > 0) {
                if (feedbackCard) feedbackCard.style.display = 'block';
                if (feedbackCountBadge) feedbackCountBadge.textContent = publishedReviewCount;

                // Render feedback items
                if (feedbackList) {
                    feedbackList.innerHTML = response.feedback.map(item => `
                        <div class="feedback-item">
                            <div class="feedback-header">
                                <span class="feedback-review-name">${item.review_name}</span>
                                <span class="feedback-date">${formatDate(item.updated_at)}</span>
                            </div>
                            <div class="feedback-content">${item.content}</div>
                            <div class="feedback-author">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" stroke-width="2">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="12" cy="7" r="4"></circle>
                                </svg>
                                By ${item.updated_by || 'Faculty'}
                            </div>
                        </div>
                    `).join('');
                }
            } else {
                // No published feedback
                if (feedbackCard) feedbackCard.style.display = 'none';
            }

        }
    } catch (error) {
        console.error('Error loading published feedback:', error);
    }
}


async function downloadSubmission(submissionId) {
    const downloadUrl = API.submissions.getDownloadUrl(submissionId);

    // Auth header trick for download
    try {
        const token = API.getAccessToken();
        const response = await fetch(downloadUrl, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const contentType = response.headers.get('content-type');

            // Check if it's a JSON response (Google Drive link)
            if (contentType && contentType.includes('application/json')) {
                const data = await response.json();
                if (data.type === 'drive_link' && data.drive_link) {
                    // Open Google Drive link in new tab
                    window.open(data.drive_link, '_blank');
                    showToast('Opening Google Drive link...', 'success');
                    return;
                }
            }

            // Otherwise, it's a file download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            // Try to get filename from Content-Disposition header or fallback
            const disposition = response.headers.get('content-disposition');
            let filename = 'presentation.pptx';
            if (disposition) {
                const filenameMatch = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            showToast('Download started...', 'success');
        } else {
            showToast('Failed to download file', 'error');
        }
    } catch (e) {
        console.error('Download error:', e);
        showToast('Download failed', 'error');
    }
}

// ===========================
// Registration Logic
// ===========================
async function checkRegistrationStatus() {
    try {
        const response = await API.request('/teams/my-team');
        if (response.success && response.team) {
            // Already registered, redirect to dashboard
            showToast('You are already registered!', 'info');
            setTimeout(() => {
                window.location.href = 'user.html';
            }, 1500);
        }
    } catch (e) {
        console.error(e);
    }
}

async function handleRegistration(event) {
    event.preventDefault();
    const form = event.target;
    const btn = form.querySelector('button[type="submit"]');

    // Disable button
    const originalBtnText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Registering...';

    // Collect Data - Use logged-in user's email to ensure team lookup works
    const formData = {
        project_name: form.projectName.value,
        team_name: form.teamName.value,
        leader_name: form.teamLeadName.value,
        leader_roll: form.teamLeadRoll.value,
        leader_email: currentUser ? currentUser.email : form.teamLeadEmail.value,  // Use logged-in user's email
        leader_phone: form.teamLeadPhone.value,
        mentor_name: form.mentorName.value,
        mentor_phone: form.mentorContact.value  // Mentor contact is just phone number
    };

    try {
        const response = await API.teams.register(formData);

        if (response.success) {
            showToast('Team registration completed successfully!', 'success');
            setTimeout(() => {
                window.location.href = 'user.html';
            }, 1500);
        } else {
            showToast(response.message || 'Registration failed', 'error');
            btn.disabled = false;
            btn.textContent = originalBtnText;
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('An error occurred during registration', 'error');
        btn.disabled = false;
        btn.textContent = originalBtnText;
    }
}


// ===========================
// Drag and Drop & Upload
// ===========================
function setupDragDrop() {
    const uploadZone = document.getElementById('uploadZone');
    if (!uploadZone) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.remove('dragover'), false);
    });

    uploadZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) processFile(files[0]);
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) processFile(file);
}

function processFile(file) {
    const validTypes = ['.ppt', '.pptx', 'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(fileExtension) && !validTypes.includes(file.type)) {
        showToast('Please upload a valid PPT or PPTX file', 'error');
        return;
    }

    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
        showToast('File size exceeds 100MB limit', 'error');
        return;
    }

    selectedFile = file;
    showFilePreview(file);
}

function showFilePreview(file) {
    const uploadZone = document.getElementById('uploadZone');
    const filePreview = document.getElementById('filePreview');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');

    if (uploadZone) uploadZone.style.display = 'none';
    if (filePreview) filePreview.style.display = 'flex';
    if (fileName) fileName.textContent = file.name;
    if (fileSize) fileSize.textContent = formatFileSize(file.size);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function clearFile() {
    selectedFile = null;
    document.getElementById('uploadZone').style.display = 'block';
    document.getElementById('filePreview').style.display = 'none';
    document.getElementById('pptFile').value = '';
}

async function uploadFile() {
    if (!selectedFile) {
        showToast('Please select a file first', 'warning');
        return;
    }

    if (!currentTeam) {
        showToast('You must have a registered team to upload files.', 'error');
        return;
    }

    // Get current review phase
    const currentReviewBadge = document.getElementById('currentReviewBadge');
    const reviewPhase = currentReviewBadge ? currentReviewBadge.textContent : 'Review 1';

    const btn = document.querySelector('#filePreview .btn-primary');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Uploading...';

    try {
        // API Upload
        const response = await API.submissions.upload(currentTeam.id, selectedFile, reviewPhase);

        if (response.success) {
            showToast('Presentation uploaded successfully!', 'success');
            clearFile();
            // Refresh data
            await loadDashboardData();
        } else {
            showToast(response.message || 'Upload failed', 'error');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('An error occurred during upload', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

// ===========================
// Upload Method Toggle
// ===========================
function switchUploadMethod(method) {
    const fileUploadToggle = document.getElementById('fileUploadToggle');
    const driveLinkToggle = document.getElementById('driveLinkToggle');
    const uploadZone = document.getElementById('uploadZone');
    const driveLinkZone = document.getElementById('driveLinkZone');
    const filePreview = document.getElementById('filePreview');

    if (method === 'file') {
        fileUploadToggle.classList.add('active');
        driveLinkToggle.classList.remove('active');
        uploadZone.style.display = 'block';
        driveLinkZone.style.display = 'none';
        if (filePreview) filePreview.style.display = 'none';
        // Clear drive link input
        const driveLinkInput = document.getElementById('driveLink');
        if (driveLinkInput) driveLinkInput.value = '';
    } else if (method === 'drive') {
        fileUploadToggle.classList.remove('active');
        driveLinkToggle.classList.add('active');
        uploadZone.style.display = 'none';
        driveLinkZone.style.display = 'block';
        if (filePreview) filePreview.style.display = 'none';
        // Clear file selection
        clearFile();
    }
}

// ===========================
// Google Drive Link Submission
// ===========================
async function submitDriveLink() {
    const driveLinkInput = document.getElementById('driveLink');
    const driveLink = driveLinkInput.value.trim();

    if (!driveLink) {
        showToast('Please enter a Google Drive link', 'warning');
        driveLinkInput.focus();
        return;
    }

    if (!currentTeam) {
        showToast('You must have a registered team to submit presentations.', 'error');
        return;
    }

    // Validate if it's a Google Drive link
    if (!driveLink.includes('drive.google.com') && !driveLink.includes('docs.google.com')) {
        showToast('Please enter a valid Google Drive or Google Docs link', 'error');
        driveLinkInput.focus();
        return;
    }

    // Get current review phase
    const currentReviewBadge = document.getElementById('currentReviewBadge');
    const reviewPhase = currentReviewBadge ? currentReviewBadge.textContent : 'Review 1';

    const btn = document.querySelector('.btn-drive-submit');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
        </svg>
        Submitting...
    `;

    try {
        // API Call to submit drive link
        const response = await API.submissions.submitDriveLink(currentTeam.id, driveLink, reviewPhase);

        if (response.success) {
            showToast('Google Drive link submitted successfully!', 'success');
            driveLinkInput.value = '';
            // Refresh data
            await loadDashboardData();
        } else {
            showToast(response.message || 'Failed to submit drive link', 'error');
        }
    } catch (error) {
        console.error('Drive link submission error:', error);
        showToast('An error occurred while submitting the drive link', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHTML;
    }
}


// ===========================
// Toast & Utilities
// ===========================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    if (!toast || !toastMessage || !toastIcon) return;

    toastMessage.textContent = message;
    toastIcon.className = `toast-icon ${type}`;

    // Icons (using simple text/emojis or SVG if kept from original)
    // improved to reuse SVGs from original logic potentially, or just simplified CSS classes
    // Assuming CSS handles icon colors.

    toast.classList.add('active');
    setTimeout(hideToast, 4000);
}

function hideToast() {
    const toast = document.getElementById('toast');
    if (toast) toast.classList.remove('active');
}

async function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        try {
            await API.auth.logout();
        } catch (error) {
            console.error('Logout error:', error);
            // Clear auth anyway even if API call fails
            API.clearAuth();
        }
        window.location.href = '../Login/login.html';
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}
