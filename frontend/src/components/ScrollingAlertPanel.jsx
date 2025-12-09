import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, CheckCircle, TrendingUp } from 'lucide-react';

const ScrollingAlertPanel = ({ alerts = [] }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const scrollRef = useRef(null);

  // Auto-scroll animation
  useEffect(() => {
    if (!scrollRef.current || alerts.length === 0 || !isExpanded) return;
    
    const scrollInterval = setInterval(() => {
      if (scrollRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        if (scrollTop + clientHeight >= scrollHeight - 10) {
          scrollRef.current.scrollTop = 0;
        } else {
          scrollRef.current.scrollTop += 1;
        }
      }
    }, 50);

    return () => clearInterval(scrollInterval);
  }, [alerts, isExpanded]);

  // Priority classification
  const classifyAlert = (alert) => {
    const message = alert.alert_message?.toLowerCase() || '';
    if (message.includes('critical') || message.includes('urgent')) {
      return { priority: 'RED', color: 'red', icon: AlertTriangle, score: 0.9 };
    } else if (message.includes('delayed') || message.includes('shortage')) {
      return { priority: 'YELLOW', color: 'yellow', icon: AlertCircle, score: 0.5 };
    }
    return { priority: 'GREEN', color: 'green', icon: CheckCircle, score: 0.2 };
  };

  const sortedAlerts = [...alerts].sort((a, b) => {
    const priorityOrder = { RED: 3, YELLOW: 2, GREEN: 1 };
    const aPriority = classifyAlert(a).priority;
    const bPriority = classifyAlert(b).priority;
    return priorityOrder[bPriority] - priorityOrder[aPriority];
  });

  const priorityCounts = sortedAlerts.reduce((acc, alert) => {
    const { priority } = classifyAlert(alert);
    acc[priority] = (acc[priority] || 0) + 1;
    return acc;
  }, {});

  if (alerts.length === 0) {
    return (
      <div className="w-full h-full flex items-start justify-center pt-8">
        <div className="w-80 bg-gradient-to-br from-emerald-900/90 to-teal-900/90 backdrop-blur-xl rounded-2xl shadow-2xl border-2 border-emerald-500/30">
          <div className="p-8 text-center">
            <CheckCircle className="w-20 h-20 text-emerald-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white">All Systems Operational</h3>
            <p className="text-sm text-emerald-200 mt-3">No active alerts detected</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-start justify-center pt-0 px-4">
      <div
        className={`${isExpanded ? 'w-full' : 'w-20'} bg-gradient-to-br from-slate-900/95 via-purple-900/95 to-slate-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-purple-500/30 overflow-hidden transition-all duration-300`}
        style={{ maxHeight: 'calc(100vh - 120px)' }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 p-5 flex items-center justify-between shadow-xl">
          <div className={`flex items-center gap-3 ${!isExpanded && 'hidden'}`}>
            <AlertTriangle className="w-6 h-6 text-white animate-pulse drop-shadow-lg" />
            <h3 className="text-white font-bold text-xl">Priority Alerts</h3>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-white hover:bg-white/20 rounded-xl p-3 transition-all transform hover:scale-110"
          >
            {isExpanded ? '→' : '←'}
          </button>
        </div>

        {isExpanded && (
          <>
            {/* Priority Summary */}
            <div className="bg-gradient-to-br from-slate-800 to-purple-900/50 p-4 grid grid-cols-3 gap-3 border-b border-purple-500/30">
              <div className="text-center bg-red-900/30 rounded-xl p-3 border border-red-500/30">
                <div className="text-3xl font-bold text-red-400">{priorityCounts.RED || 0}</div>
                <div className="text-xs text-red-300 mt-1">Critical</div>
              </div>
              <div className="text-center bg-amber-900/30 rounded-xl p-3 border border-amber-500/30">
                <div className="text-3xl font-bold text-amber-400">{priorityCounts.YELLOW || 0}</div>
                <div className="text-xs text-amber-300 mt-1">Warning</div>
              </div>
              <div className="text-center bg-emerald-900/30 rounded-xl p-3 border border-emerald-500/30">
                <div className="text-3xl font-bold text-emerald-400">{priorityCounts.GREEN || 0}</div>
                <div className="text-xs text-emerald-300 mt-1">Normal</div>
              </div>
            </div>

            {/* Scrolling Alert List */}
            <div
              ref={scrollRef}
              className="overflow-y-auto scroll-smooth"
              style={{ maxHeight: 'calc(100vh - 280px)' }}
            >
              <AnimatePresence>
                {sortedAlerts.map((alert, index) => {
                  const { priority, color, icon: Icon, score } = classifyAlert(alert);

                  const colorClasses = {
                    red: 'border-l-red-500 bg-red-950/30',
                    yellow: 'border-l-yellow-500 bg-yellow-950/30',
                    green: 'border-l-green-500 bg-green-950/30',
                  };

                  const textColors = {
                    red: 'text-red-400',
                    yellow: 'text-yellow-400',
                    green: 'text-green-400',
                  };

                  return (
                    <div
                      key={alert.id || index}
                      className={`border-l-4 ${colorClasses[color]} p-4 m-2 rounded-lg hover:bg-slate-700/50 transition-colors cursor-pointer`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className={`w-5 h-5 ${textColors[color]} flex-shrink-0 mt-1`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xs font-bold ${textColors[color]} uppercase`}>
                              {priority}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(alert.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-300 leading-tight">
                            {alert.alert_message}
                          </p>

                          {/* Risk Score Bar */}
                          <div className="mt-2 bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full bg-gradient-to-r ${
                                priority === 'RED'
                                  ? 'from-red-600 to-red-400'
                                  : priority === 'YELLOW'
                                  ? 'from-yellow-600 to-yellow-400'
                                  : 'from-green-600 to-green-400'
                              }`}
                              style={{ width: `${score * 100}%` }}
                            />
                          </div>

                          {/* Entity Badge */}
                          {alert.affected_entity_type && (
                            <div className="mt-2 inline-block px-2 py-1 bg-slate-700 rounded text-xs text-gray-400">
                              {alert.affected_entity_type}: {alert.affected_entity_name}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Footer Stats */}
            <div className="bg-slate-800 p-3 border-t border-slate-700">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Last updated: {new Date().toLocaleTimeString()}</span>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  <span>{alerts.length} total</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ScrollingAlertPanel;
