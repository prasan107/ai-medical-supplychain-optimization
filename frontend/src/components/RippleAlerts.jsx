import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, CheckCircle, ChevronDown, ChevronUp, Clock, MapPin } from 'lucide-react';

const RippleAlerts = ({ alerts = [], darkMode = false }) => {
  const [expandedAlert, setExpandedAlert] = useState(null);
  const [filterPriority, setFilterPriority] = useState('all');

  // Classify alert priority
  const classifyAlert = (alert) => {
    const message = alert.alert_message?.toLowerCase() || '';
    
    if (message.includes('critical') || message.includes('urgent')) {
      return { priority: 'HIGH', color: 'red', icon: AlertTriangle, score: 0.9 };
    } else if (message.includes('delayed') || message.includes('shortage')) {
      return { priority: 'MEDIUM', color: 'yellow', icon: AlertCircle, score: 0.5 };
    }
    return { priority: 'LOW', color: 'green', icon: CheckCircle, score: 0.2 };
  };

  // Filter and sort alerts
  const filteredAlerts = alerts
    .filter(alert => {
      if (filterPriority === 'all') return true;
      return classifyAlert(alert).priority === filterPriority;
    })
    .sort((a, b) => {
      const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return priorityOrder[classifyAlert(b).priority] - priorityOrder[classifyAlert(a).priority];
    });

  const priorityCounts = alerts.reduce((acc, alert) => {
    const { priority } = classifyAlert(alert);
    acc[priority] = (acc[priority] || 0) + 1;
    return acc;
  }, { HIGH: 0, MEDIUM: 0, LOW: 0 });

  const cardClass = darkMode 
    ? 'bg-gray-800 border-gray-700' 
    : 'bg-white border-gray-200';

  const textClass = darkMode ? 'text-gray-200' : 'text-gray-800';

  if (alerts.length === 0) {
    return (
      <div className={`${cardClass} rounded-xl shadow-lg p-8 border text-center`}>
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className={`text-xl font-semibold ${textClass} mb-2`}>All Clear!</h3>
        <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          No ripple effect alerts detected in the supply chain
        </p>
      </div>
    );
  }

  return (
    <div className={`${cardClass} rounded-xl shadow-lg border overflow-hidden`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 to-orange-600 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-7 h-7" />
              Ripple Effect Alerts
            </h2>
            <p className="text-red-100 mt-1 text-sm">Real-time supply chain disruption monitoring</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
            <div className="text-3xl font-bold text-white">{alerts.length}</div>
            <div className="text-xs text-red-100">Total Alerts</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className={`flex gap-2 p-4 border-b ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
        {[
          { id: 'all', label: 'All', count: alerts.length },
          { id: 'HIGH', label: 'Critical', count: priorityCounts.HIGH, color: 'red' },
          { id: 'MEDIUM', label: 'Warning', count: priorityCounts.MEDIUM, color: 'yellow' },
          { id: 'LOW', label: 'Info', count: priorityCounts.LOW, color: 'green' }
        ].map(filter => (
          <button
            key={filter.id}
            onClick={() => setFilterPriority(filter.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
              filterPriority === filter.id
                ? `bg-${filter.color || 'blue'}-500 text-white shadow-lg`
                : darkMode 
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                  : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            <span>{filter.label}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              filterPriority === filter.id
                ? 'bg-white/30'
                : darkMode ? 'bg-gray-600' : 'bg-gray-200'
            }`}>
              {filter.count}
            </span>
          </button>
        ))}
      </div>

      {/* Alert List */}
      <div className="max-h-[600px] overflow-y-auto">
        <AnimatePresence>
          {filteredAlerts.length === 0 ? (
            <div className="p-8 text-center">
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                No alerts found for this filter
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert, index) => {
              const { priority, color, icon: Icon, score } = classifyAlert(alert);
              const isExpanded = expandedAlert === alert.id;

              const colorClasses = {
                red: {
                  bg: darkMode ? 'bg-red-900/30' : 'bg-red-50',
                  border: 'border-red-500',
                  text: 'text-red-600',
                  badge: 'bg-red-100 text-red-800'
                },
                yellow: {
                  bg: darkMode ? 'bg-yellow-900/30' : 'bg-yellow-50',
                  border: 'border-yellow-500',
                  text: 'text-yellow-600',
                  badge: 'bg-yellow-100 text-yellow-800'
                },
                green: {
                  bg: darkMode ? 'bg-green-900/30' : 'bg-green-50',
                  border: 'border-green-500',
                  text: 'text-green-600',
                  badge: 'bg-green-100 text-green-800'
                }
              };

              const styles = colorClasses[color];

              return (
                <div
                  key={alert.id || index}
                  className={`border-l-4 ${styles.border} ${styles.bg} p-5 m-4 rounded-lg hover:shadow-md transition-all cursor-pointer`}
                  onClick={() => setExpandedAlert(isExpanded ? null : alert.id)}
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${styles.badge} flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${styles.text}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${styles.badge} mb-2`}>
                            {priority} PRIORITY
                          </span>
                          <h3 className={`font-semibold ${textClass} text-lg leading-tight`}>
                            {alert.alert_message}
                          </h3>
                        </div>
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                      </div>

                      {/* Impact Score Bar */}
                      <div className="mb-3">
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Impact Score</span>
                          <span className="font-semibold">{Math.round(score * 100)}%</span>
                        </div>
                        <div className={`${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-2 overflow-hidden`}>
                          <div 
                            className={`h-full transition-all duration-500 ${
                              priority === 'HIGH' ? 'bg-gradient-to-r from-red-600 to-red-400' :
                              priority === 'MEDIUM' ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' :
                              'bg-gradient-to-r from-green-600 to-green-400'
                            }`}
                            style={{ width: `${score * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Quick Info */}
                      <div className="flex gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                            {new Date(alert.timestamp).toLocaleString()}
                          </span>
                        </div>
                        {alert.affected_entity_type && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                              {alert.affected_entity_type}: {alert.affected_entity_name}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Expanded Details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <span className={`font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Alert ID:</span>
                                <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>#{alert.id}</p>
                              </div>
                              <div>
                                <span className={`font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Shipment:</span>
                                <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>#{alert.shipment_id}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className={`p-4 border-t ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'} flex justify-between items-center text-sm`}>
        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
          Showing {filteredAlerts.length} of {alerts.length} alerts
        </span>
        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
          Auto-refreshing every 30 seconds
        </span>
      </div>
    </div>
  );
};

export default RippleAlerts;