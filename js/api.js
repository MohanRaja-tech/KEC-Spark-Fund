/**
 * Spark Fund API Helper
 * Handles all API calls to the Flask backend
 */

const API = {
    // Base URL - Change this if your backend runs on different port/host
    BASE_URL: 'http://127.0.0.1:5000/api',
    
    // Token storage keys
    ACCESS_TOKEN_KEY: 'sparkfund_access_token',
    REFRESH_TOKEN_KEY: 'sparkfund_refresh_token',
    USER_KEY: 'sparkfund_user',
    
    // ===========================
    // Token Management
    // ===========================
    
    /**
     * Get stored access token
     */
    getAccessToken() {
        return localStorage.getItem(this.ACCESS_TOKEN_KEY);
    },
    
    /**
     * Get stored refresh token
     */
    getRefreshToken() {
        return localStorage.getItem(this.REFRESH_TOKEN_KEY);
    },
    
    /**
     * Store tokens after login
     */
    setTokens(accessToken, refreshToken) {
        localStorage.setItem(this.ACCESS_TOKEN_KEY, accessToken);
        if (refreshToken) {
            localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
        }
    },
    
    /**
     * Store user data
     */
    setUser(user) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    },
    
    /**
     * Get stored user data
     */
    getUser() {
        const user = localStorage.getItem(this.USER_KEY);
        return user ? JSON.parse(user) : null;
    },
    
    /**
     * Clear all stored data (logout)
     */
    clearAuth() {
        localStorage.removeItem(this.ACCESS_TOKEN_KEY);
        localStorage.removeItem(this.REFRESH_TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
    },
    
    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return !!this.getAccessToken();
    },
    
    // ===========================
    // HTTP Request Helper
    // ===========================
    
    /**
     * Make an API request
     */
    async request(endpoint, options = {}) {
        const url = `${this.BASE_URL}${endpoint}`;
        
        // Default headers
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        
        // Add authorization header if token exists
        const token = this.getAccessToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        // Build request config
        const config = {
            method: options.method || 'GET',
            headers,
            ...options
        };
        
        // Add body for POST/PUT requests
        if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
            config.body = JSON.stringify(options.body);
        } else if (options.body) {
            config.body = options.body;
            // Remove Content-Type for FormData (browser will set it)
            if (options.body instanceof FormData) {
                delete headers['Content-Type'];
            }
        }
        
        try {
            const response = await fetch(url, config);
            
            // Handle 401 Unauthorized - try to refresh token
            if (response.status === 401) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    // Retry the original request with new token
                    headers['Authorization'] = `Bearer ${this.getAccessToken()}`;
                    const retryResponse = await fetch(url, { ...config, headers });
                    return await retryResponse.json();
                } else {
                    // Redirect to login
                    this.clearAuth();
                    window.location.href = '../Login/login.html';
                    return { success: false, message: 'Session expired' };
                }
            }
            
            const data = await response.json();
            return data;
            
        } catch (error) {
            console.error('API Request Error:', error);
            return {
                success: false,
                message: error.message || 'Network error. Please check your connection.'
            };
        }
    },
    
    /**
     * Refresh access token
     */
    async refreshToken() {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) return false;
        
        try {
            const response = await fetch(`${this.BASE_URL}/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${refreshToken}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.access_token) {
                    this.setTokens(data.access_token, null);
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('Token refresh error:', error);
            return false;
        }
    },
    
    // ===========================
    // Authentication API
    // ===========================
    
    auth: {
        /**
         * Login user
         */
        async login(email, password) {
            const response = await API.request('/auth/login', {
                method: 'POST',
                body: { email, password }
            });
            
            if (response.success) {
                API.setTokens(response.access_token, response.refresh_token);
                API.setUser(response.user);
            }
            
            return response;
        },
        
        /**
         * Get current user
         */
        async getCurrentUser() {
            return await API.request('/auth/me');
        },
        
        /**
         * Change password
         */
        async changePassword(currentPassword, newPassword) {
            return await API.request('/auth/change-password', {
                method: 'POST',
                body: { current_password: currentPassword, new_password: newPassword }
            });
        },
        
        /**
         * Logout
         */
        async logout() {
            await API.request('/auth/logout', { method: 'POST' });
            API.clearAuth();
        }
    },
    
    // ===========================
    // Teams API
    // ===========================
    
    teams: {
        /**
         * Get all teams
         */
        async getAll() {
            return await API.request('/teams');
        },
        
        /**
         * Get single team
         */
        async getById(teamId) {
            return await API.request(`/teams/${teamId}`);
        },
        
        /**
         * Register new team
         */
        async register(teamData) {
            return await API.request('/teams', {
                method: 'POST',
                body: teamData
            });
        },
        
        /**
         * Update team
         */
        async update(teamId, updateData) {
            return await API.request(`/teams/${teamId}`, {
                method: 'PUT',
                body: updateData
            });
        },
        
        /**
         * Delete team
         */
        async delete(teamId) {
            return await API.request(`/teams/${teamId}`, {
                method: 'DELETE'
            });
        },
        
        /**
         * Add team member
         */
        async addMember(teamId, memberData) {
            return await API.request(`/teams/${teamId}/members`, {
                method: 'POST',
                body: memberData
            });
        },
        
        /**
         * Get team statistics
         */
        async getStats() {
            return await API.request('/teams/stats');
        }
    },
    
    // ===========================
    // Reviews API
    // ===========================
    
    reviews: {
        /**
         * Get all reviews
         */
        async getAll() {
            return await API.request('/reviews');
        },
        
        /**
         * Get single review
         */
        async getById(reviewId) {
            return await API.request(`/reviews/${reviewId}`);
        },
        
        /**
         * Create new review
         */
        async create(reviewData) {
            return await API.request('/reviews', {
                method: 'POST',
                body: reviewData
            });
        },
        
        /**
         * Delete review
         */
        async delete(reviewId) {
            return await API.request(`/reviews/${reviewId}`, {
                method: 'DELETE'
            });
        },
        
        /**
         * Get comments for a team's review
         */
        async getComments(reviewId, teamId) {
            return await API.request(`/reviews/${reviewId}/teams/${teamId}/comments`);
        },
        
        /**
         * Add/Update review comment
         */
        async addComment(reviewId, teamId, commentData) {
            return await API.request(`/reviews/${reviewId}/teams/${teamId}/comments`, {
                method: 'POST',
                body: commentData
            });
        },
        
        /**
         * Delete comment
         */
        async deleteComment(commentId) {
            return await API.request(`/reviews/comments/${commentId}`, {
                method: 'DELETE'
            });
        },
        
        /**
         * Get consolidated report
         */
        async getConsolidatedReport(reviewId, teamId) {
            return await API.request(`/reviews/${reviewId}/teams/${teamId}/consolidated`);
        },
        
        /**
         * Save consolidated report
         */
        async saveConsolidatedReport(reviewId, teamId, reportData) {
            return await API.request(`/reviews/${reviewId}/teams/${teamId}/consolidated`, {
                method: 'POST',
                body: reportData
            });
        },
        
        /**
         * Get team review history
         */
        async getTeamHistory(teamId) {
            return await API.request(`/reviews/teams/${teamId}/history`);
        }
    },
    
    // ===========================
    // Submissions API
    // ===========================
    
    submissions: {
        /**
         * Get team submissions
         */
        async getByTeam(teamId) {
            return await API.request(`/submissions/team/${teamId}`);
        },
        
        /**
         * Upload PPT file
         */
        async upload(teamId, file, reviewPhase = 'Review 1', reviewId = null) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('team_id', teamId);
            formData.append('review_phase', reviewPhase);
            if (reviewId) {
                formData.append('review_id', reviewId);
            }
            
            return await API.request('/submissions/upload', {
                method: 'POST',
                body: formData
            });
        },
        
        /**
         * Submit Google Drive link
         */
        async submitDriveLink(teamId, driveLink, reviewPhase = 'Review 1', reviewId = null) {
            const data = {
                team_id: teamId,
                drive_link: driveLink,
                review_phase: reviewPhase
            };
            
            if (reviewId) {
                data.review_id = reviewId;
            }
            
            return await API.request('/submissions/submit-drive-link', {
                method: 'POST',
                body: data
            });
        },
        
        /**
         * Get download URL
         */
        getDownloadUrl(submissionId) {
            return `${API.BASE_URL}/submissions/download/${submissionId}`;
        },
        
        /**
         * Delete submission
         */
        async delete(submissionId) {
            return await API.request(`/submissions/${submissionId}`, {
                method: 'DELETE'
            });
        }
    },
    
    // ===========================
    // Admin API
    // ===========================
    
    admin: {
        /**
         * Get all users
         */
        async getUsers() {
            return await API.request('/admin/users');
        },
        
        /**
         * Add new user
         */
        async addUser(userData) {
            return await API.request('/admin/users', {
                method: 'POST',
                body: userData
            });
        },
        
        /**
         * Update user
         */
        async updateUser(userId, updateData) {
            return await API.request(`/admin/users/${userId}`, {
                method: 'PUT',
                body: updateData
            });
        },
        
        /**
         * Delete user
         */
        async deleteUser(userId) {
            return await API.request(`/admin/users/${userId}`, {
                method: 'DELETE'
            });
        },
        
        /**
         * Reset user password
         */
        async resetPassword(userId) {
            return await API.request(`/admin/users/${userId}/reset-password`, {
                method: 'POST'
            });
        },
        
        /**
         * Get dashboard statistics
         */
        async getDashboardStats() {
            return await API.request('/admin/dashboard-stats');
        },
        
        /**
         * Global search
         */
        async search(query) {
            return await API.request(`/admin/search?q=${encodeURIComponent(query)}`);
        }
    }
};

// Make API globally available
window.API = API;