// frontend/src/components/NotificationSystem.jsx - WITH OPTIMIZATION INTEGRATION

import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, Check, AlertTriangle, Info, AlertCircle, Search, Zap } from 'lucide-react';
import {
  fetchNotifications,
  markNotificationRead,
  acknowledgeNotification,
  markAllNotificationsRead
} from '../api';

const NotificationSystem = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [criticalModal, setCriticalModal] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Track which critical notifications we've already shown
  const [shownCriticalIds, setShownCriticalIds] = useState(new Set());

  // Load notifications with useCallback to fix exhaustive-deps warning
  const loadNotifications = useCallback(async () => {
    try {
      const data = await fetchNotifications();
      const notificationList = data.results || data || [];
      
      // Check for new critical alerts that we haven't shown yet
      const newCritical = notificationList.find(
        n => n.notification_type === 'critical' && 
             !n.is_acknowledged && 
             !criticalModal &&
             n.impact_score >= 0.7 &&
             !shownCriticalIds.has(n.id)
      );
      
      if (newCritical) {
        setCriticalModal(newCritical);
        setShownCriticalIds(prev => new Set([...prev, newCritical.id]));
      }
      
      setNotifications(notificationList);
      const unread = notificationList.filter(n => !n.is_read).length;
      setUnreadCount(unread);
      
      console.log(`🔔 Loaded ${notificationList.length} notifications (${unread} unread)`);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }, [criticalModal, shownCriticalIds]);

  // Fetch notifications on mount and every 30 seconds
  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  // Mark notification as read
  const handleMarkRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  // Acknowledge critical notification
  const handleAcknowledge = async (notificationId) => {
    try {
      await acknowledgeNotification(notificationId);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_acknowledged: true } : n)
      );
      if (criticalModal?.id === notificationId) {
        setCriticalModal(null);
      }
    } catch (error) {
      console.error('Failed to acknowledge notification:', error);
    }
  };

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      setLoading(true);
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(n => {
    if (searchTerm && !n.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !n.message.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (filterType !== 'all' && n.notification_type !== filterType) {
      return false;
    }
    if (showUnreadOnly && n.is_read) {
      return false;
    }
    return true;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'critical':
        return <AlertCircle color="#ef4444" size={20} />;
      case 'warning':
        return <AlertTriangle color="#f59e0b" size={20} />;
      default:
        return <Info color="#3b82f6" size={20} />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'critical':
        return { bg: 'rgba(239,68,68,.15)', border: 'rgba(239,68,68,.4)' };
      case 'warning':
        return { bg: 'rgba(245,158,11,.15)', border: 'rgba(245,158,11,.4)' };
      default:
        return { bg: 'rgba(59,130,246,.15)', border: 'rgba(59,130,246,.4)' };
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getCategoryBadge = (category) => {
    const badges = {
      stockout: { emoji: '🚨', label: 'Stockout', color: '#ef4444' },
      shipment_delay: { emoji: '⏱️', label: 'Delay', color: '#f59e0b' },
      optimization: { emoji: '⚡', label: 'Optimization', color: '#10b981' },
      forecast: { emoji: '📈', label: 'Forecast', color: '#3b82f6' },
      system: { emoji: '🔔', label: 'System', color: '#8b5cf6' }
    };
    return badges[category] || badges.system;
  };

  return (
    <>
      {/* Notification Bell Icon */}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 999 }}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          style={{
            background: unreadCount > 0 ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'rgba(139,92,246,.2)',
            border: '1px solid rgba(139,92,246,.4)',
            borderRadius: '50%',
            width: 56,
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            position: 'relative',
            transition: 'all 0.3s',
            boxShadow: unreadCount > 0 ? '0 8px 24px rgba(239,68,68,0.4)' : '0 4px 12px rgba(0,0,0,0.3)',
            animation: unreadCount > 0 && notifications.some(n => n.notification_type === 'critical' && !n.is_read) ? 'shake 0.5s infinite' : 'none'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'scale(1.1)';
            e.currentTarget.style.boxShadow = '0 12px 32px rgba(139,92,246,0.5)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = unreadCount > 0 ? '0 8px 24px rgba(239,68,68,0.4)' : '0 4px 12px rgba(0,0,0,0.3)';
          }}
        >
          <Bell color="#fff" size={28} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: -6,
              right: -6,
              background: '#fff',
              color: '#ef4444',
              borderRadius: '50%',
              width: 28,
              height: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 'bold',
              border: '3px solid #1e293b',
              animation: 'pulse 2s infinite'
            }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Notification Panel */}
        {isOpen && (
          <div style={{
            position: 'absolute',
            top: 70,
            right: 0,
            width: 450,
            maxHeight: 650,
            background: 'linear-gradient(135deg, #1e293b, #7e22ce)',
            borderRadius: 16,
            boxShadow: '0 20px 60px rgba(0,0,0,.8)',
            border: '1px solid rgba(139,92,246,.4)',
            animation: 'slideDown 0.3s ease-out',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(255,255,255,.1)',
              background: 'rgba(0,0,0,.2)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bell size={24} />
                  Notifications
                  {unreadCount > 0 && (
                    <span style={{ background: '#ef4444', color: '#fff', padding: '2px 10px', borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                      {unreadCount}
                    </span>
                  )}
                </h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      disabled={loading}
                      style={{
                        background: 'rgba(139,92,246,.3)',
                        border: 'none',
                        borderRadius: 8,
                        padding: '8px 14px',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: loading ? 'wait' : 'pointer',
                        opacity: loading ? 0.6 : 1,
                        transition: 'all 0.3s'
                      }}
                      onMouseEnter={e => !loading && (e.currentTarget.style.background = 'rgba(139,92,246,.5)')}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,.3)'}
                    >
                      {loading ? 'Marking...' : 'Mark all read'}
                    </button>
                  )}
                  <button
                    onClick={() => setIsOpen(false)}
                    style={{
                      background: 'rgba(255,255,255,.1)',
                      border: 'none',
                      borderRadius: 8,
                      padding: 8,
                      cursor: 'pointer',
                      color: '#fff',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,.1)'}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div style={{ position: 'relative', marginBottom: 12 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,.5)' }} />
                <input
                  type="text"
                  placeholder="Search notifications..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 40px',
                    background: 'rgba(0,0,0,.3)',
                    border: '1px solid rgba(255,255,255,.2)',
                    borderRadius: 8,
                    color: '#fff',
                    fontSize: 13,
                    outline: 'none'
                  }}
                />
              </div>

              {/* Filters */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <FilterButton active={filterType === 'all'} onClick={() => setFilterType('all')}>All</FilterButton>
                <FilterButton active={filterType === 'critical'} onClick={() => setFilterType('critical')}>🔴 Critical</FilterButton>
                <FilterButton active={filterType === 'warning'} onClick={() => setFilterType('warning')}>🟡 Warning</FilterButton>
                <FilterButton active={filterType === 'info'} onClick={() => setFilterType('info')}>🔵 Info</FilterButton>
                <FilterButton active={showUnreadOnly} onClick={() => setShowUnreadOnly(!showUnreadOnly)}>Unread Only</FilterButton>
              </div>
            </div>

            {/* Notifications List */}
            <div style={{ maxHeight: 450, overflowY: 'auto', padding: '8px 0' }}>
              {filteredNotifications.length === 0 ? (
                <div style={{ padding: '60px 20px', textAlign: 'center', color: 'rgba(255,255,255,.6)' }}>
                  <Bell size={56} style={{ opacity: 0.3, marginBottom: 16 }} />
                  <p style={{ fontSize: 15, fontWeight: 500 }}>
                    {searchTerm || filterType !== 'all' || showUnreadOnly
                      ? 'No notifications match your filters'
                      : 'No notifications yet'}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notification, idx) => {
                  const colors = getNotificationColor(notification.notification_type);
                  const badge = getCategoryBadge(notification.category);
                  
                  return (
                    <div
                      key={notification.id}
                      onClick={() => !notification.is_read && handleMarkRead(notification.id)}
                      style={{
                        padding: '14px 24px',
                        borderBottom: idx < filteredNotifications.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        background: notification.is_read ? 'transparent' : colors.bg,
                        borderLeft: `4px solid ${notification.is_read ? 'transparent' : colors.border}`,
                        animation: `fadeIn ${0.3 + idx * 0.05}s ease-out`
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.08)'}
                      onMouseLeave={e => e.currentTarget.style.background = notification.is_read ? 'transparent' : colors.bg}
                    >
                      <div style={{ display: 'flex', gap: 12, alignItems: 'start' }}>
                        <div style={{ flexShrink: 0, marginTop: 2 }}>
                          {getNotificationIcon(notification.notification_type)}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
                            <h4 style={{ color: '#fff', fontSize: 14, fontWeight: notification.is_read ? 500 : 700, margin: 0, flex: 1 }}>
                              {notification.title}
                            </h4>
                            {!notification.is_read && (
                              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6', flexShrink: 0, marginLeft: 8, marginTop: 4 }} />
                            )}
                          </div>
                          
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', background: `${badge.color}22`, border: `1px solid ${badge.color}66`, borderRadius: 6, marginBottom: 8 }}>
                            <span style={{ fontSize: 11 }}>{badge.emoji}</span>
                            <span style={{ fontSize: 11, color: badge.color, fontWeight: 600 }}>{badge.label}</span>
                          </div>

                          <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 13, margin: '6px 0', lineHeight: 1.5 }}>
                            {notification.message}
                          </p>
                          
                          {/* OPTIMIZATION IMPACT DETAILS */}
                          {notification.category === 'optimization' && notification.optimization_details && (
                            <div style={{ 
                              marginTop: 10, 
                              padding: 10, 
                              background: 'rgba(16,185,129,.1)', 
                              border: '1px solid rgba(16,185,129,.3)', 
                              borderRadius: 6 
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                                <Zap size={14} color="#10b981" />
                                <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>
                                  {notification.optimization_details.strategy || 'Optimization Impact'}
                                </span>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11 }}>
                                {notification.optimization_details.cost_change && (
                                  <div>
                                    <span style={{ color: 'rgba(255,255,255,.6)' }}>Cost: </span>
                                    <span style={{ 
                                      color: notification.optimization_details.cost_change < 0 ? '#10b981' : '#ef4444',
                                      fontWeight: 600 
                                    }}>
                                      {notification.optimization_details.cost_change > 0 ? '+' : ''}
                                      {notification.optimization_details.cost_change}%
                                    </span>
                                  </div>
                                )}
                                {notification.optimization_details.time_change && (
                                  <div>
                                    <span style={{ color: 'rgba(255,255,255,.6)' }}>Time: </span>
                                    <span style={{ 
                                      color: notification.optimization_details.time_change < 0 ? '#10b981' : '#f59e0b',
                                      fontWeight: 600 
                                    }}>
                                      {notification.optimization_details.time_change > 0 ? '+' : ''}
                                      {notification.optimization_details.time_change}%
                                    </span>
                                  </div>
                                )}
                                {notification.optimization_details.reliability_change && (
                                  <div>
                                    <span style={{ color: 'rgba(255,255,255,.6)' }}>Reliability: </span>
                                    <span style={{ 
                                      color: notification.optimization_details.reliability_change > 0 ? '#10b981' : '#ef4444',
                                      fontWeight: 600 
                                    }}>
                                      {notification.optimization_details.reliability_change > 0 ? '+' : ''}
                                      {notification.optimization_details.reliability_change}%
                                    </span>
                                  </div>
                                )}
                                {notification.optimization_details.allocation_shift && (
                                  <div style={{ gridColumn: '1 / -1' }}>
                                    <span style={{ color: 'rgba(255,255,255,.6)' }}>Allocation: </span>
                                    <span style={{ color: '#fff', fontWeight: 600 }}>
                                      {notification.optimization_details.allocation_shift}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                            <span style={{ color: 'rgba(255,255,255,.5)', fontSize: 11 }}>
                              {formatTimestamp(notification.created_at)}
                            </span>
                            
                            {notification.notification_type === 'critical' && !notification.is_acknowledged && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAcknowledge(notification.id);
                                }}
                                style={{
                                  background: 'rgba(239,68,68,.3)',
                                  border: '1px solid rgba(239,68,68,.5)',
                                  borderRadius: 6,
                                  padding: '5px 12px',
                                  color: '#fff',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  transition: 'all 0.3s'
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,.5)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,.3)'}
                              >
                                <Check size={12} /> Acknowledge
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Critical Alert Modal */}
      {criticalModal && (
        <CriticalAlertModal
          notification={criticalModal}
          onAcknowledge={() => handleAcknowledge(criticalModal.id)}
          onLater={() => setCriticalModal(null)}
        />
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
      `}</style>
    </>
  );
};

// Filter Button Component
const FilterButton = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    style={{
      padding: '6px 12px',
      borderRadius: 8,
      fontSize: 12,
      fontWeight: 600,
      border: 'none',
      cursor: 'pointer',
      transition: 'all 0.3s',
      background: active ? '#8b5cf6' : 'rgba(255,255,255,.1)',
      color: '#fff',
      boxShadow: active ? '0 4px 12px rgba(139,92,246,.4)' : 'none'
    }}
    onMouseEnter={e => !active && (e.currentTarget.style.background = 'rgba(255,255,255,.15)')}
    onMouseLeave={e => !active && (e.currentTarget.style.background = 'rgba(255,255,255,.1)')}
  >
    {children}
  </button>
);

// Critical Alert Modal Component
const CriticalAlertModal = ({ notification, onAcknowledge, onLater }) => (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,.85)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    padding: 24,
    animation: 'fadeIn 0.3s ease-out'
  }}>
    <div style={{
      background: 'linear-gradient(135deg, #7f1d1d, #991b1b)',
      borderRadius: 20,
      padding: 32,
      maxWidth: 550,
      width: '100%',
      boxShadow: '0 25px 80px rgba(239,68,68,.6)',
      border: '3px solid rgba(239,68,68,.6)',
      animation: 'breathe 2s ease-in-out infinite'
    }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{
          width: 80,
          height: 80,
          background: 'rgba(239,68,68,.3)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
          animation: 'pulse 1.5s infinite'
        }}>
          <AlertCircle color="#fff" size={48} />
        </div>
        <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 'bold', marginBottom: 8 }}>
          🚨 Critical Alert
        </h2>
        <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14 }}>
          Immediate action required
        </p>
      </div>

      <div style={{ background: 'rgba(0,0,0,.3)', borderRadius: 12, padding: 20, marginBottom: 24 }}>
        <h3 style={{ color: '#fff', fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
          {notification.title}
        </h3>
        <p style={{ color: 'rgba(255,255,255,.9)', fontSize: 15, lineHeight: 1.6, marginBottom: 16 }}>
          {notification.message}
        </p>
        <div style={{ display: 'flex', gap: 16, fontSize: 13, flexWrap: 'wrap' }}>
          <div>
            <span style={{ color: 'rgba(255,255,255,.6)' }}>Impact Score:</span>
            <span style={{ color: '#fff', fontWeight: 700, marginLeft: 8 }}>
              {(notification.impact_score * 100).toFixed(0)}%
            </span>
          </div>
          {notification.hospital && (
            <div>
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Hospital:</span>
              <span style={{ color: '#fff', fontWeight: 600, marginLeft: 8 }}>
                {notification.hospital.name || 'N/A'}
              </span>
            </div>
          )}
          {notification.category === 'optimization' && (
            <div style={{ width: '100%', marginTop: 8 }}>
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Category:</span>
              <span style={{ color: '#10b981', fontWeight: 600, marginLeft: 8 }}>
                ⚡ Optimization Alert
              </span>
            </div>
          )}
        </div>

        {/* Optimization Details in Modal */}
        {notification.optimization_details && (
          <div style={{ 
            marginTop: 16, 
            padding: 12, 
            background: 'rgba(16,185,129,.15)', 
            border: '1px solid rgba(16,185,129,.3)', 
            borderRadius: 8 
          }}>
            <h4 style={{ color: '#10b981', fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
              Optimization Impact Details
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
              {notification.optimization_details.cost_change && (
                <div>
                  <span style={{ color: 'rgba(255,255,255,.7)' }}>Cost Change: </span>
                  <span style={{ 
                    color: notification.optimization_details.cost_change < 0 ? '#10b981' : '#ef4444',
                    fontWeight: 700 
                  }}>
                    {notification.optimization_details.cost_change > 0 ? '+' : ''}
                    {notification.optimization_details.cost_change}%
                  </span>
                </div>
              )}
              {notification.optimization_details.time_change && (
                <div>
                  <span style={{ color: 'rgba(255,255,255,.7)' }}>Time Change: </span>
                  <span style={{ 
                    color: notification.optimization_details.time_change < 0 ? '#10b981' : '#f59e0b',
                    fontWeight: 700 
                  }}>
                    {notification.optimization_details.time_change > 0 ? '+' : ''}
                    {notification.optimization_details.time_change}%
                  </span>
                </div>
              )}
              {notification.optimization_details.reliability_change && (
                <div>
                  <span style={{ color: 'rgba(255,255,255,.7)' }}>Reliability: </span>
                  <span style={{ 
                    color: notification.optimization_details.reliability_change > 0 ? '#10b981' : '#ef4444',
                    fontWeight: 700 
                  }}>
                    {notification.optimization_details.reliability_change > 0 ? '+' : ''}
                    {notification.optimization_details.reliability_change}%
                  </span>
                </div>
              )}
              {notification.optimization_details.allocation_shift && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <span style={{ color: 'rgba(255,255,255,.7)' }}>Allocation Shift: </span>
                  <span style={{ color: '#fff', fontWeight: 600 }}>
                    {notification.optimization_details.allocation_shift}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button
          onClick={onAcknowledge}
          style={{
            flex: 1,
            padding: '14px 24px',
            background: '#ef4444',
            border: 'none',
            borderRadius: 12,
            color: '#fff',
            fontSize: 16,
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.3s',
            boxShadow: '0 4px 16px rgba(239,68,68,.4)'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = '#dc2626';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(239,68,68,.6)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#ef4444';
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(239,68,68,.4)';
          }}
        >
          <Check size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          Acknowledge & Dismiss
        </button>
        <button
          onClick={onLater}
          style={{
            padding: '14px 24px',
            background: 'rgba(255,255,255,.1)',
            border: '1px solid rgba(255,255,255,.3)',
            borderRadius: 12,
            color: '#fff',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.3s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.15)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,.1)'}
        >
          Later
        </button>
      </div>
    </div>

    <style>{`
      @keyframes breathe {
        0%, 100% { box-shadow: 0 25px 80px rgba(239,68,68,.6); }
        50% { box-shadow: 0 25px 100px rgba(239,68,68,.9); }
      }
    `}</style>
  </div>
);

export default NotificationSystem;