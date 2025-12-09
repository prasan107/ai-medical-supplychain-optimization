import React from 'react';
import { Activity, Package, AlertTriangle, TrendingUp, Clock, Truck, CheckCircle, XCircle } from 'lucide-react';

const EnhancedMetrics = ({ data, darkMode = false }) => {
  if (!data) return null;

  // Calculate metrics
  const shipments = data.shipments || [];
  const alerts = data.ripple_alerts || [];
  const forecasts = data.demand_forecast || [];

  const totalShipments = shipments.length;
  const onTimeShipments = shipments.filter(s => s.status === 'on_time' || s.status === 'delivered').length;
  const delayedShipments = shipments.filter(s => s.status === 'delayed').length;
  const inTransit = shipments.filter(s => s.status === 'in_transit').length;

  const onTimePercentage = totalShipments > 0 ? Math.round((onTimeShipments / totalShipments) * 100) : 0;
  const delayPercentage = totalShipments > 0 ? Math.round((delayedShipments / totalShipments) * 100) : 0;

  const criticalAlerts = alerts.filter(a => 
    a.alert_message?.toLowerCase().includes('critical') || 
    a.alert_message?.toLowerCase().includes('urgent')
  ).length;

  const avgForecastConfidence = forecasts.length > 0
    ? Math.round(forecasts.reduce((sum, f) => sum + (f.confidence || 0.5), 0) / forecasts.length * 100)
    : 0;

  // System health score
  let healthScore = 100;
  healthScore -= delayPercentage * 0.5;
  healthScore -= (criticalAlerts * 5);
  healthScore = Math.max(0, Math.min(100, Math.round(healthScore)));

  let healthStatus = 'Excellent';
  let healthColor = 'green';
  if (healthScore < 40) { healthStatus = 'Critical'; healthColor = 'red'; }
  else if (healthScore < 60) { healthStatus = 'Fair'; healthColor = 'yellow'; }
  else if (healthScore < 80) { healthStatus = 'Good'; healthColor = 'blue'; }

  const cardClass = darkMode 
    ? 'bg-gray-800 border-gray-700' 
    : 'bg-white border-gray-200';

  const metrics = [
    {
      label: 'Total Shipments',
      value: totalShipments,
      icon: Package,
      color: 'blue',
      bgClass: 'bg-blue-100 dark:bg-blue-900',
      textClass: 'text-blue-600',
      borderClass: 'border-blue-500',
      subtitle: `${inTransit} in transit`
    },
    {
      label: 'On-Time Delivery',
      value: `${onTimePercentage}%`,
      icon: CheckCircle,
      color: 'green',
      bgClass: 'bg-green-100 dark:bg-green-900',
      textClass: 'text-green-600',
      borderClass: 'border-green-500',
      subtitle: `${onTimeShipments} shipments`
    },
    {
      label: 'Delayed Shipments',
      value: delayedShipments,
      icon: XCircle,
      color: 'red',
      bgClass: 'bg-red-100 dark:bg-red-900',
      textClass: 'text-red-600',
      borderClass: 'border-red-500',
      subtitle: `${delayPercentage}% of total`
    },
    {
      label: 'Active Alerts',
      value: alerts.length,
      icon: AlertTriangle,
      color: 'orange',
      bgClass: 'bg-orange-100 dark:bg-orange-900',
      textClass: 'text-orange-600',
      borderClass: 'border-orange-500',
      subtitle: `${criticalAlerts} critical`
    },
    {
      label: 'AI Forecasts',
      value: forecasts.length,
      icon: TrendingUp,
      color: 'purple',
      bgClass: 'bg-purple-100 dark:bg-purple-900',
      textClass: 'text-purple-600',
      borderClass: 'border-purple-500',
      subtitle: `${avgForecastConfidence}% confidence`
    },
    {
      label: 'System Health',
      value: `${healthScore}%`,
      icon: Activity,
      color: healthColor,
      bgClass: `bg-${healthColor}-100 dark:bg-${healthColor}-900`,
      textClass: `text-${healthColor}-600`,
      borderClass: `border-${healthColor}-500`,
      subtitle: healthStatus
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {metrics.map((metric, index) => (
        <div
          key={index}
          className={`${cardClass} rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-5 border-l-4 ${metric.borderClass} transform hover:-translate-y-1 hover:scale-105`}
        >
          <div className="flex items-start justify-between mb-3">
            <div className={`p-3 rounded-xl ${metric.bgClass}`}>
              <metric.icon className={`w-6 h-6 ${metric.textClass}`} />
            </div>
            {metric.label === 'System Health' && (
              <div className={`px-2 py-1 rounded-full text-xs font-bold ${
                healthColor === 'green' ? 'bg-green-100 text-green-800' :
                healthColor === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
                healthColor === 'blue' ? 'bg-blue-100 text-blue-800' :
                'bg-red-100 text-red-800'
              }`}>
                {healthStatus}
              </div>
            )}
          </div>

          <div>
            <h3 className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
              {metric.label}
            </h3>
            <p className={`text-3xl font-bold ${metric.textClass} mb-1`}>
              {metric.value}
            </p>
            <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
              {metric.subtitle}
            </p>
          </div>

          {/* Progress Bar for percentage metrics */}
          {(metric.label === 'On-Time Delivery' || metric.label === 'System Health') && (
            <div className={`mt-3 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full h-1.5 overflow-hidden`}>
              <div
                className={`h-full transition-all duration-1000 ${
                  metric.color === 'green' ? 'bg-gradient-to-r from-green-600 to-green-400' :
                  metric.color === 'blue' ? 'bg-gradient-to-r from-blue-600 to-blue-400' :
                  metric.color === 'yellow' ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' :
                  'bg-gradient-to-r from-red-600 to-red-400'
                }`}
                style={{ width: metric.label === 'System Health' ? `${healthScore}%` : `${onTimePercentage}%` }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default EnhancedMetrics;