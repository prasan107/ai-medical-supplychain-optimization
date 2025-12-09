// frontend/src/api/index.js - ENHANCED VERSION

import axios from 'axios';

// Create an axios instance for centralized configuration
const API = axios.create({
  baseURL: 'http://127.0.0.1:8000/api/',
  timeout: 120000, // 120 seconds (2 minutes) to handle AI training
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for debugging
API.interceptors.request.use(
  config => {
    console.log('🔵 API Request:', config.method.toUpperCase(), config.url);
    console.log('⏱️  Timeout set to:', config.timeout / 1000, 'seconds');
    return config;
  },
  error => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for debugging
API.interceptors.response.use(
  response => {
    console.log('✅ API Response:', response.status, response.statusText);
    console.log('📊 Data received:', Object.keys(response.data));
    return response;
  },
  error => {
    console.error('❌ Response Error:', error.message);
    
    if (error.code === 'ECONNABORTED') {
      console.error('⏱️ Request timeout after', error.config.timeout / 1000, 'seconds');
      console.error('💡 Tip: Backend may still be training AI models');
    } else if (error.response) {
      console.error('📛 Server responded with:', error.response.status, error.response.statusText);
      console.error('📄 Error data:', error.response.data);
    } else if (error.request) {
      console.error('📡 No response received from server');
      console.error('🔍 Check if backend is running at:', error.config.baseURL);
    }
    
    return Promise.reject(error);
  }
);

// ===== DASHBOARD API =====
export const fetchDashboardData = async () => {
  try {
    console.log('📡 Fetching dashboard data...');
    const response = await API.get('orchestration-dashboard/');
    console.log('✅ Dashboard data fetched successfully!');
    return response.data;
  } catch (error) {
    console.error("❌ Error fetching dashboard data:", error.message);
    throw error;
  }
};

// ===== NOTIFICATION APIs =====

/**
 * Fetch all notifications (with optional filters)
 * @param {Object} params - Query parameters
 * @param {string} params.notification_type - Filter by type: 'critical', 'warning', 'info'
 * @param {string} params.category - Filter by category: 'stockout', 'shipment_delay', etc.
 * @param {boolean} params.is_read - Filter by read status
 * @param {number} params.hospital - Filter by hospital ID
 * @returns {Promise} Notification data
 */
export const fetchNotifications = async (params = {}) => {
  try {
    console.log('🔔 Fetching notifications with filters:', params);
    const response = await API.get('notifications/', { params });
    console.log(`✅ Fetched ${response.data.results?.length || response.data.length} notifications`);
    return response.data;
  } catch (error) {
    console.error("❌ Error fetching notifications:", error.message);
    throw error;
  }
};

/**
 * Mark a notification as read
 * @param {number} notificationId - Notification ID
 * @returns {Promise}
 */
export const markNotificationRead = async (notificationId) => {
  try {
    console.log(`📖 Marking notification ${notificationId} as read...`);
    const response = await API.post(`notifications/${notificationId}/mark_read/`);
    console.log('✅ Notification marked as read');
    return response.data;
  } catch (error) {
    console.error("❌ Error marking notification as read:", error.message);
    throw error;
  }
};

/**
 * Acknowledge a critical notification
 * @param {number} notificationId - Notification ID
 * @param {number} userId - User ID (default: 1 for demo)
 * @returns {Promise}
 */
export const acknowledgeNotification = async (notificationId, userId = 1) => {
  try {
    console.log(`✔️ Acknowledging notification ${notificationId}...`);
    const response = await API.post(`notifications/${notificationId}/acknowledge/`, { user_id: userId });
    console.log('✅ Notification acknowledged');
    return response.data;
  } catch (error) {
    console.error("❌ Error acknowledging notification:", error.message);
    throw error;
  }
};

/**
 * Mark all notifications as read
 * @returns {Promise}
 */
export const markAllNotificationsRead = async () => {
  try {
    console.log('📖 Marking all notifications as read...');
    const response = await API.post('notifications/mark_all_read/');
    console.log('✅ All notifications marked as read');
    return response.data;
  } catch (error) {
    console.error("❌ Error marking all notifications as read:", error.message);
    throw error;
  }
};

/**
 * Get unread notification count
 * @returns {Promise<number>}
 */
export const getUnreadCount = async () => {
  try {
    const response = await API.get('notifications/', { params: { is_read: false } });
    const count = response.data.results?.length || response.data.length || 0;
    console.log(`🔢 Unread notifications: ${count}`);
    return count;
  } catch (error) {
    console.error("❌ Error getting unread count:", error.message);
    return 0;
  }
};

// ===== OPTIMIZATION APIs =====

/**
 * Fetch optimization records
 * @param {Object} params - Query parameters
 * @returns {Promise}
 */
export const fetchOptimizations = async (params = {}) => {
  try {
    console.log('⚡ Fetching optimization records...');
    const response = await API.get('optimizations/', { params });
    console.log(`✅ Fetched ${response.data.results?.length || response.data.length} optimizations`);
    return response.data;
  } catch (error) {
    console.error("❌ Error fetching optimizations:", error.message);
    throw error;
  }
};

/**
 * Approve an optimization
 * @param {number} optimizationId - Optimization ID
 * @param {number} userId - User ID
 * @returns {Promise}
 */
export const approveOptimization = async (optimizationId, userId = 1) => {
  try {
    console.log(`✅ Approving optimization ${optimizationId}...`);
    const response = await API.post(`optimizations/${optimizationId}/approve/`, { user_id: userId });
    console.log('✅ Optimization approved');
    return response.data;
  } catch (error) {
    console.error("❌ Error approving optimization:", error.message);
    throw error;
  }
};

/**
 * Reject an optimization
 * @param {number} optimizationId - Optimization ID
 * @param {string} reason - Rejection reason
 * @returns {Promise}
 */
export const rejectOptimization = async (optimizationId, reason = '') => {
  try {
    console.log(`❌ Rejecting optimization ${optimizationId}...`);
    const response = await API.post(`optimizations/${optimizationId}/reject/`, { reason });
    console.log('✅ Optimization rejected');
    return response.data;
  } catch (error) {
    console.error("❌ Error rejecting optimization:", error.message);
    throw error;
  }
};

export default API;