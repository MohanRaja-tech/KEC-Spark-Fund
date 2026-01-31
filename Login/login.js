/**
 * Login Page Script
 * Handles user authentication with Flask backend
 */

// ===========================
// DOM Elements
// ===========================
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const togglePasswordBtn = document.getElementById('togglePassword');
const rememberMeCheckbox = document.getElementById('rememberMe');
const submitBtn = document.querySelector('.submit-btn');

// ===========================
// Initialization
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in
    if (API.isAuthenticated()) {
        redirectToDashboard();
        return;
    }

    // Load remembered email
    loadRememberedEmail();

    // Setup event listeners
    setupEventListeners();
});

// ===========================
// Event Listeners
// ===========================
function setupEventListeners() {
    // Form submission
    loginForm.addEventListener('submit', handleLogin);

    // Password toggle
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
    }

    // Enter key on inputs
    emailInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            passwordInput.focus();
        }
    });

    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleLogin(e);
        }
    });
}

// ===========================
// Login Handler
// ===========================
async function handleLogin(event) {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Validation
    if (!email) {
        showError('Please enter your email address');
        emailInput.focus();
        return;
    }

    if (!password) {
        showError('Please enter your password');
        passwordInput.focus();
        return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showError('Please enter a valid email address');
        emailInput.focus();
        return;
    }

    // Show loading state
    setLoadingState(true);

    try {
        // Call API
        const response = await API.auth.login(email, password);

        if (response.success) {
            // Remember email if checked
            if (rememberMeCheckbox && rememberMeCheckbox.checked) {
                localStorage.setItem('sparkfund_remembered_email', email);
            } else {
                localStorage.removeItem('sparkfund_remembered_email');
            }

            showSuccess('Login successful! Redirecting...');

            // Redirect after short delay
            setTimeout(() => {
                redirectToDashboard();
            }, 1000);

        } else {
            showError(response.message || 'Login failed. Please try again.');
        }

    } catch (error) {
        console.error('Login error:', error);
        showError('An error occurred. Please try again.');
    } finally {
        setLoadingState(false);
    }
}

// ===========================
// Redirect Logic
// ===========================
function redirectToDashboard() {
    const user = API.getUser();

    if (user && user.role === 'admin') {
        window.location.href = '../Admin/admin_dashboard.html';
    } else if (user && ['faculty', 'hod', 'reviewer'].includes(user.role)) {
        window.location.href = '../Faculty/faculty_dashboard.html';
    } else {
        window.location.href = '../User/user.html';
    }
}

// ===========================
// Password Toggle
// ===========================
function togglePasswordVisibility() {
    const icon = togglePasswordBtn.querySelector('i');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// ===========================
// Remember Email
// ===========================
function loadRememberedEmail() {
    const rememberedEmail = localStorage.getItem('sparkfund_remembered_email');
    if (rememberedEmail) {
        emailInput.value = rememberedEmail;
        if (rememberMeCheckbox) {
            rememberMeCheckbox.checked = true;
        }
    }
}

// ===========================
// Loading State
// ===========================
function setLoadingState(isLoading) {
    if (isLoading) {
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
    } else {
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
    }
}

// ===========================
// Notifications
// ===========================
function showError(message) {
    showNotification(message, 'error');
}

function showSuccess(message) {
    showNotification(message, 'success');
}

function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.login-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `login-notification login-notification-${type}`;
    notification.innerHTML = `
        <div class="notification-icon">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        </div>
        <span class="notification-message">${message}</span>
    `;

    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 16px 24px;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
        color: white;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 12px;
        animation: slideDown 0.3s ease-out;
        font-family: 'Poppins', sans-serif;
        font-size: 0.95rem;
        font-weight: 500;
    `;

    // Add animation keyframes
    if (!document.querySelector('#login-notification-styles')) {
        const style = document.createElement('style');
        style.id = 'login-notification-styles';
        style.textContent = `
            @keyframes slideDown {
                from {
                    opacity: 0;
                    transform: translateX(-50%) translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateX(-50%) translateY(0);
                }
            }
            @keyframes slideUp {
                from {
                    opacity: 1;
                    transform: translateX(-50%) translateY(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(-50%) translateY(-20px);
                }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // Auto remove after 4 seconds
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}