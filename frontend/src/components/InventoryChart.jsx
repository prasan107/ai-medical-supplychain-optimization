import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp, Hospital } from 'lucide-react';

const InventoryChart = ({ forecastData, darkMode = true }) => {
  const [selectedDays, setSelectedDays] = useState(7);
  const [selectedHospital, setSelectedHospital] = useState('all');

  // ADD DEBUG LOGGING
  console.log('=== InventoryChart Debug ===');
  console.log('forecastData received:', forecastData);
  console.log('forecasts_by_hospital:', forecastData?.forecasts_by_hospital);
  console.log('Number of hospitals:', forecastData?.forecasts_by_hospital?.length);

  // Product color mapping (consistent colors)
  const productColors = {
    'Ventilator': '#8b5cf6',
    'Defibrillator': '#10b981',
    'ECG Machine': '#ef4444',
    'Infusion Pump': '#f59e0b',
    'Syringe Pump': '#3b82f6',
    'Patient Monitor': '#ec4899',
    'Ultrasound Machine': '#14b8a6',
    'X-Ray Machine': '#f97316',
    'Surgical Table': '#06b6d4',
    'Anesthesia Machine': '#84cc16',
    'Oxygen Concentrator': '#a855f7',
    'Blood Pressure Monitor': '#22c55e',
    'Pulse Oximeter': '#eab308',
    'Thermometer': '#6366f1',
    'Stethoscope': '#d946ef',
    'Surgical Instruments': '#0ea5e9',
    'IV Stand': '#f59e0b',
    'Wheelchair': '#10b981',
    'Hospital Bed': '#8b5cf6',
    'Surgical Mask': '#ef4444'
  };

  // ALWAYS call useMemo - handle null data inside
  const filteredData = useMemo(() => {
    if (!forecastData?.forecasts_by_hospital) {
      console.warn('⚠️ No forecasts_by_hospital in data');
      return [];
    }
    
    const hospitals = forecastData.forecasts_by_hospital;
    console.log('✅ Processing', hospitals.length, 'hospitals');
    
    if (selectedHospital !== 'all') {
      const filtered = hospitals.filter(h => h.hospital_id === parseInt(selectedHospital));
      return filtered.map(hospital => ({
        ...hospital,
        forecast_data: hospital.forecast_data?.slice(0, selectedDays) || []
      }));
    }
    
    return hospitals.map(hospital => ({
      ...hospital,
      forecast_data: hospital.forecast_data?.slice(0, selectedDays) || []
    }));
  }, [forecastData, selectedDays, selectedHospital]);

  // ALWAYS call useMemo - handle empty data inside
  const allProducts = useMemo(() => {
    if (!filteredData || filteredData.length === 0 || !filteredData[0]?.forecast_data || filteredData[0].forecast_data.length === 0) {
      console.warn('⚠️ No filtered data for products');
      return [];
    }
    
    const productsSet = new Set();
    filteredData[0].forecast_data.forEach(dayData => {
      if (dayData?.products) {
        dayData.products.forEach(p => productsSet.add(p.product_name));
      }
    });
    
    console.log('✅ Found', productsSet.size, 'unique products');
    return Array.from(productsSet);
  }, [filteredData]);

  // Transform data for Recharts
  const getChartData = (hospitalData) => {
    if (!hospitalData?.forecast_data) {
      console.warn('⚠️ No forecast_data for hospital');
      return [];
    }
    
    return hospitalData.forecast_data.map(dayData => {
      const dataPoint = { 
        date: new Date(dayData.date).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric' 
        }) 
      };
      
      if (dayData?.products) {
        dayData.products.forEach(product => {
          dataPoint[product.product_name] = product.quantity;
        });
      }
      
      return dataPoint;
    });
  };

  const dayOptions = [
    { value: 1, label: '1 Day' },
    { value: 7, label: '7 Days' },
    { value: 14, label: '14 Days' },
    { value: 30, label: '30 Days' }
  ];

  // Early return checks AFTER all hooks
  if (!forecastData) {
    console.error('❌ No forecastData provided');
    return (
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-xl p-8 text-center`}>
        <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>No forecast data received from backend</p>
        <p className="text-sm text-gray-500 mt-2">Check backend logs</p>
      </div>
    );
  }

  if (!forecastData.forecasts_by_hospital || forecastData.forecasts_by_hospital.length === 0) {
    console.error('❌ No hospitals in forecast data');
    return (
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-xl p-8 text-center`}>
        <Hospital className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>No hospitals found in forecast data</p>
        <p className="text-sm text-gray-500 mt-2">Data keys: {JSON.stringify(Object.keys(forecastData))}</p>
      </div>
    );
  }

  if (filteredData.length === 0) {
    console.error('❌ Filtered data is empty');
    return (
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-xl p-8 text-center`}>
        <Hospital className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>No data for selected filters</p>
        <p className="text-sm text-gray-500 mt-2">Try selecting different options above</p>
      </div>
    );
  }

  console.log('✅ Rendering', filteredData.length, 'hospital charts');

  return (
    <div className={`${darkMode ? 'bg-gradient-to-br from-gray-900 to-purple-900' : 'bg-white'} rounded-2xl shadow-2xl border ${darkMode ? 'border-purple-500/30' : 'border-gray-200'} overflow-hidden`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white flex items-center gap-3">
              <TrendingUp className="w-8 h-8" />
              AI Demand Forecasting
            </h2>
            <p className="text-purple-100 mt-2">Multi-hospital predictive analysis with confidence intervals</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-3">
            <div className="text-white text-center">
              <div className="text-3xl font-bold">{Math.round((forecastData.summary?.avg_confidence || 0.7) * 100)}%</div>
              <div className="text-xs text-purple-100">Avg Confidence</div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-gray-50'} p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex flex-wrap gap-4 items-center justify-between">
          {/* Day Filter */}
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-purple-400" />
            <span className={`font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Time Range:</span>
            <div className="flex gap-2">
              {dayOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setSelectedDays(option.value)}
                  className={`px-5 py-2 rounded-xl font-semibold transition-all ${
                    selectedDays === option.value
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                      : darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hospital Filter */}
          <div className="flex items-center gap-3">
            <Hospital className="w-5 h-5 text-pink-400" />
            <select
              value={selectedHospital}
              onChange={(e) => setSelectedHospital(e.target.value)}
              className={`px-4 py-2 rounded-xl border font-semibold ${
                darkMode 
                  ? 'bg-gray-700 border-gray-600 text-gray-200' 
                  : 'bg-white border-gray-300 text-gray-700'
              }`}
            >
              <option value="all">All Hospitals ({forecastData.forecasts_by_hospital?.length || 0})</option>
              {forecastData.forecasts_by_hospital?.map(hospital => (
                <option key={hospital.hospital_id} value={hospital.hospital_id}>
                  {hospital.hospital_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Charts Container */}
      <div className={`p-6 ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[800px] overflow-y-auto`}>
        {filteredData.map((hospital, index) => {
          const chartData = getChartData(hospital);
          
          if (chartData.length === 0) {
            console.warn(`⚠️ No chart data for hospital: ${hospital.hospital_name}`);
            return null;
          }
          
          return (
            <div key={hospital.hospital_id} className="mb-10 last:mb-0">
              {/* Hospital Title */}
              <div className={`flex items-center gap-3 mb-4 pb-3 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <Hospital className="w-6 h-6 text-purple-400" />
                <h3 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                  {hospital.hospital_name} – {selectedDays} Day Forecast
                </h3>
              </div>

              {/* Chart */}
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                  <XAxis 
                    dataKey="date" 
                    stroke={darkMode ? '#9ca3af' : '#6b7280'}
                    style={{ fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <YAxis 
                    stroke={darkMode ? '#9ca3af' : '#6b7280'}
                    style={{ fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                      border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                      borderRadius: '12px',
                      padding: '12px'
                    }}
                    labelStyle={{ color: darkMode ? '#ffffff' : '#000000', fontWeight: 'bold' }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '20px' }}
                    iconType="circle"
                  />
                  {allProducts.map(productName => (
                    <Bar 
                      key={productName}
                      dataKey={productName} 
                      fill={productColors[productName] || '#6366f1'}
                      radius={[8, 8, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>

              {/* Divider between hospitals */}
              {index < filteredData.length - 1 && (
                <div className={`mt-8 border-t-2 ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}></div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Summary */}
      <div className={`p-6 border-t ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className={`text-2xl font-bold ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>
              {(forecastData.summary?.total_demand || 0).toLocaleString()}
            </div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Demand</div>
          </div>
          <div>
            <div className={`text-2xl font-bold ${darkMode ? 'text-pink-400' : 'text-pink-600'}`}>
              {forecastData.summary?.hospitals_count || 0}
            </div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Hospitals</div>
          </div>
          <div>
            <div className={`text-2xl font-bold ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
              {forecastData.summary?.products_count || 0}
            </div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Products</div>
          </div>
          <div>
            <div className={`text-2xl font-bold ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {forecastData.summary?.total_forecasts || 0}
            </div>
            <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Data Points</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryChart;