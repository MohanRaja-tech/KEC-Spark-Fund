// ===========================
// Global Variables
// ===========================
let selectedFile = null;

// ===========================
// Initialization
// ===========================
window.onload = function () {
    initializeApp();
};

function initializeApp() {
    // Initialize user avatar
    initializeUserAvatar();

    // Load dashboard data if on dashboard page
    if (document.getElementById('reviewsTimeline')) {
        loadDashboardData();
        displayUploadHistory();
        setupDragDrop();
    }

    // Setup registration form if on registration page
    if (document.getElementById('registrationForm')) {
        loadExistingRegistration();
    }
}

// ===========================
// User Avatar Initialization
// ===========================
function initializeUserAvatar() {
    const userName = document.getElementById('userName');
    const userAvatar = document.getElementById('userAvatar');

    if (userName && userAvatar) {
        const name = userName.textContent || 'Student User';
        userAvatar.textContent = getInitials(name);
    }
}

function getInitials(name) {
    if (!name) return 'SU';
    return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}

// ===========================
// Dashboard Data Loading
// ===========================
function loadDashboardData() {
    const registration = JSON.parse(localStorage.getItem('teamRegistration') || 'null');

    // Update registration status
    const statusElement = document.getElementById('registrationStatus');
    const statusBadge = document.getElementById('statusBadge');

    if (registration) {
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

        // Update team info
        updateElementText('projectNameDisplay', registration.projectName);
        updateElementText('teamNameDisplay', registration.teamName);
        updateElementText('teamLeadDisplay', registration.teamLeadName);
        updateElementText('mentorDisplay', registration.mentorName);
    }

    // Update reviews progress
    updateReviewsProgress();
}

function updateElementText(id, value) {
    const element = document.getElementById(id);
    if (element && value) {
        element.textContent = value;
    }
}

function updateReviewsProgress() {
    const completedReviews = document.querySelectorAll('.timeline-item.completed').length;
    const totalReviews = 4;
    const percentage = (completedReviews / totalReviews) * 100;

    const completedElement = document.getElementById('completedReviews');
    const progressBar = document.getElementById('reviewProgress');

    if (completedElement) completedElement.textContent = completedReviews;
    if (progressBar) progressBar.style.width = `${percentage}%`;
}

// ===========================
// Registration Form Handling
// ===========================
function loadExistingRegistration() {
    const registration = JSON.parse(localStorage.getItem('teamRegistration') || 'null');

    if (registration) {
        // Populate form with existing data
        setFormValue('projectName', registration.projectName);
        setFormValue('teamName', registration.teamName);
        setFormValue('teamLeadName', registration.teamLeadName);
        setFormValue('teamLeadRoll', registration.teamLeadRoll);
        setFormValue('teamLeadEmail', registration.teamLeadEmail);
        setFormValue('teamLeadPhone', registration.teamLeadPhone);
        setFormValue('mentorName', registration.mentorName);
        setFormValue('mentorContact', registration.mentorContact);
    }
}

function setFormValue(id, value) {
    const element = document.getElementById(id);
    if (element && value) {
        element.value = value;
    }
}

function handleRegistration(event) {
    event.preventDefault();

    const form = event.target;

    // Collect form data
    const registration = {
        projectName: form.projectName.value,
        teamName: form.teamName.value,
        teamLeadName: form.teamLeadName.value,
        teamLeadRoll: form.teamLeadRoll.value,
        teamLeadEmail: form.teamLeadEmail.value,
        teamLeadPhone: form.teamLeadPhone.value,
        mentorName: form.mentorName.value,
        mentorContact: form.mentorContact.value,
        registrationDate: new Date().toISOString()
    };

    // Save to localStorage
    localStorage.setItem('teamRegistration', JSON.stringify(registration));

    // Show success message
    showToast('Team registration completed successfully!', 'success');

    // Redirect to dashboard after delay
    setTimeout(() => {
        window.location.href = 'user.html';
    }, 1500);
}

// ===========================
// Drag and Drop Setup
// ===========================
function setupDragDrop() {
    const uploadZone = document.getElementById('uploadZone');

    if (!uploadZone) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.remove('dragover');
        }, false);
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

    if (files.length > 0) {
        const file = files[0];
        processFile(file);
    }
}

// ===========================
// File Handling
// ===========================
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        processFile(file);
    }
}

function processFile(file) {
    // Validate file type
    const validTypes = ['.ppt', '.pptx', 'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(fileExtension) && !validTypes.includes(file.type)) {
        showToast('Please upload a valid PPT or PPTX file', 'error');
        return;
    }

    // Check file size (100MB limit)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
        showToast('File size exceeds 100MB limit', 'error');
        return;
    }

    // Store file and show preview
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

    const uploadZone = document.getElementById('uploadZone');
    const filePreview = document.getElementById('filePreview');
    const fileInput = document.getElementById('pptFile');

    if (uploadZone) uploadZone.style.display = 'block';
    if (filePreview) filePreview.style.display = 'none';
    if (fileInput) fileInput.value = '';
}

function uploadFile() {
    if (!selectedFile) {
        showToast('Please select a file first', 'warning');
        return;
    }

    // Get current review phase
    const currentReviewBadge = document.getElementById('currentReviewBadge');
    const reviewPhase = currentReviewBadge ? currentReviewBadge.textContent : 'Review 1';

    // Create upload record
    const uploadRecord = {
        id: Date.now(),
        fileName: selectedFile.name,
        fileSize: formatFileSize(selectedFile.size),
        uploadDate: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }),
        reviewPhase: reviewPhase,
        version: getNextVersion()
    };

    // Save to upload history
    const history = JSON.parse(localStorage.getItem('uploadHistory') || '[]');
    history.push(uploadRecord);
    localStorage.setItem('uploadHistory', JSON.stringify(history));

    // Show success message
    showToast('Presentation uploaded successfully!', 'success');

    // Clear file and refresh history
    clearFile();
    displayUploadHistory();
}

function getNextVersion() {
    const history = JSON.parse(localStorage.getItem('uploadHistory') || '[]');
    return history.length + 1;
}

// ===========================
// Upload History Display
// ===========================
function displayUploadHistory() {
    const historyContainer = document.getElementById('uploadHistory');
    const historyCount = document.getElementById('historyCount');

    if (!historyContainer) return;

    const history = JSON.parse(localStorage.getItem('uploadHistory') || '[]');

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

    // Sort by latest first
    const sortedHistory = [...history].reverse();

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
                    <h4>${item.fileName}</h4>
                    <span class="history-meta">
                        ${item.uploadDate} • ${item.fileSize} • ${item.reviewPhase}
                    </span>
                </div>
            </div>
            ${index === 0 ? '<span class="history-badge">Latest</span>' : ''}
        </div>
    `).join('');
}

// ===========================
// Toast Notification System
// ===========================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');

    if (!toast || !toastMessage || !toastIcon) return;

    toastMessage.textContent = message;
    toastIcon.className = `toast-icon ${type}`;

    const icons = {
        success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>`,
        error: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>`,
        warning: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>`,
        info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>`
    };

    toastIcon.innerHTML = icons[type] || icons.info;
    toast.classList.add('active');

    setTimeout(() => {
        hideToast();
    }, 4000);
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
function handleLogout() {
    const confirmLogout = confirm('Are you sure you want to logout?');
    if (confirmLogout) {
        showToast('Logging out...', 'info');
        setTimeout(() => {
            sessionStorage.clear();
            window.location.href = '../Login/login.html';
        }, 1000);
    }
}

// ===========================
// Utility Functions
// ===========================
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// ===========================
// Keyboard Shortcuts
// ===========================
document.addEventListener('keydown', function (e) {
    // ESC to close toast
    if (e.key === 'Escape') {
        hideToast();
    }
});
