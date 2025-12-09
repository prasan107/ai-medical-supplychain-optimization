import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, AlertTriangle, CheckCircle } from 'lucide-react';

const OptimizationInsights = ({ optimizationData = [], loading = false, darkMode = false }) => {
  const cardClass = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const textClass = darkMode ? 'text-gray-200' : 'text-gray-800';

  const getRouteIcon = (strategy) => {
    switch (strategy) {
      case 'cost_optimized_route': return '💰';
      case 'time_optimized_route': return '⚡';
      case 'reliability_optimized_route': return '🛡️';
      case 'hybrid_optimized_route': return '⚖️';
      default: return '📊';
    }
  };

  const getRouteLabel = (strategy) => {
    switch (strategy) {
      case 'cost_optimized_route': return 'Cost Optimized';
      case 'time_optimized_route': return 'Time Optimized';
      case 'reliability_optimized_route': return 'Reliability Optimized';
      case 'hybrid_optimized_route': return 'Hybrid Optimized';
      default: return strategy.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const getRouteColor = (strategy) => {
    switch (strategy) {
      case 'cost_optimized_route': return darkMode ? 'border-green-700 bg-green-900/30' : 'border-green-200 bg-green-50';
      case 'time_optimized_route': return darkMode ? 'border-blue-700 bg-blue-900/30' : 'border-blue-200 bg-blue-50';
      case 'reliability_optimized_route': return darkMode ? 'border-purple-700 bg-purple-900/30' : 'border-purple-200 bg-purple-50';
      case 'hybrid_optimized_route': return darkMode ? 'border-orange-700 bg-orange-900/30' : 'border-orange-200 bg-orange-50';
      default: return darkMode ? 'border-gray-700 bg-gray-900/30' : 'border-gray-200 bg-gray-50';
    }
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`${cardClass} rounded-xl shadow-lg p-8 border text-center`}
      >
        <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
        <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'} mt-4 text-lg font-semibold`}>
          Generating Optimization Insights...
        </p>
      </motion.div>
    );
  }

  if (!optimizationData || optimizationData.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`${cardClass} rounded-xl shadow-lg p-8 border text-center`}
      >
        <Zap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className={`text-xl font-semibold ${textClass} mb-2`}>No Optimization Insights</h3>
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
          No recommendations available at this time
        </p>
      </motion.div>
    );
  }

  // Handle supplier_analysis or message as a fallback
  const supplierAnalysis = optimizationData.supplier_analysis || optimizationData.message;

  // Filter route-related recommendations
  const routeRecommendations = Array.isArray(optimizationData)
    ? optimizationData.filter(item => item.strategy && item.strategy.includes('_route'))
    : Object.entries(optimizationData)
        .filter(([key]) => key.includes('_route'))
        .map(([strategy, recommendation]) => ({ strategy, recommendation }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`${cardClass} rounded-xl shadow-lg p-6 border overflow-hidden`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className={`text-2xl font-bold ${textClass} flex items-center gap-2`}>
          <Zap className="w-7 h-7 text-purple-600" />
          AI Optimization Insights
        </h2>
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
          {routeRecommendations.length} Recommendations
        </p>
      </div>

      {/* Supplier Analysis Section */}
      {supplierAnalysis && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <h3 className={`text-lg font-semibold ${textClass} mb-3 flex items-center`}>
            <span className="mr-2">🏭</span>
            Supplier Analysis
          </h3>
          <div className={`${darkMode ? 'border-blue-700 bg-blue-900/30' : 'border-blue-200 bg-blue-50'} rounded-lg p-4 border`}>
            <div className={`text-sm ${darkMode ? 'text-blue-300' : 'text-blue-800'}`}>
              {supplierAnalysis}
            </div>
          </div>
        </motion.div>
      )}

      {/* Route Optimization Section */}
      <AnimatePresence>
        {routeRecommendations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <h3 className={`text-lg font-semibold ${textClass} mb-4 flex items-center`}>
              <span className="mr-2">🛣️</span>
              Route Optimization Strategies
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routeRecommendations.map((insight, index) => {
                const isCritical = insight.priority === 'high';
                const Icon = isCritical ? AlertTriangle : CheckCircle;
                const strategy = insight.strategy || 'default';

                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 + 0.3 }}
                    className={`border-l-4 ${getRouteColor(strategy)} p-4 rounded-lg`}
                  >
                    <div className="flex items-center mb-2">
                      <span className="text-lg mr-2">{getRouteIcon(strategy)}</span>
                      <h4 className={`font-semibold ${textClass}`}>
                        {getRouteLabel(strategy)}
                      </h4>
                      {insight.priority && (
                        <span
                          className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${
                            isCritical
                              ? darkMode
                                ? 'bg-red-700 text-red-200'
                                : 'bg-red-100 text-red-800'
                              : darkMode
                                ? 'bg-green-700 text-green-200'
                                : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {insight.priority.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                      {insight.recommendation || insight.description || 'No additional details provided.'}
                    </p>
                    {insight.affected_entity && (
                      <div className="mt-2 text-sm">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                          Entity: {insight.affected_entity_type}: {insight.affected_entity}
                        </span>
                      </div>
                    )}
                    {insight.estimated_impact && (
                      <div className="mt-2 text-sm">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                          Estimated Impact: {insight.estimated_impact}
                        </span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optimization Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className={`mt-6 p-4 rounded-lg border ${darkMode ? 'border-gray-700 bg-gray-900/30' : 'border-gray-200 bg-gray-50'}`}
      >
        <h4 className={`font-semibold ${textClass} mb-2`}>Optimization Summary</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-green-600">{routeRecommendations.length}</div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Routes Analyzed</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">AI</div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Powered</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-purple-600">Multi</div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Strategy</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-orange-600">Real-time</div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Analysis</div>
          </div>
        </div>
      </motion.div>

      {/* Performance Indicators */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-4 flex flex-wrap gap-2"
      >
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${darkMode ? 'bg-green-700 text-green-200' : 'bg-green-100 text-green-700'}`}>
          Performance Scoring Active
        </span>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${darkMode ? 'bg-blue-700 text-blue-200' : 'bg-blue-100 text-blue-700'}`}>
          Historical Data Analysis
        </span>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${darkMode ? 'bg-purple-700 text-purple-200' : 'bg-purple-100 text-purple-700'}`}>
          Multi-Criteria Optimization
        </span>
      </motion.div>
    </motion.div>
  );
};

export default OptimizationInsights;