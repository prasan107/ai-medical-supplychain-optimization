import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  AlertCircle, TrendingUp, Package, Activity, Clock,
  AlertTriangle, CheckCircle, Zap, X, RotateCcw, ZoomIn, ZoomOut, Download, Maximize2,
  // === CRITICAL FIX: ADD Search and Filter ===
  Search, Filter
} from 'lucide-react';
import * as d3 from 'd3';
// 1. IMPORT THE NotificationSystem COMPONENT
import NotificationSystem from './NotificationSystem';
// Add these imports at the top of your dashboard.jsx
import SrmVecLogo from './Srm_vec_logo.jpg';
import ProjectLogo from './Gemini_Generated_Image_mj7uqlmj7uqlmj7u.png';

const ProductSelector = ({ products, selectedProduct, onSelectProduct }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredProducts = products.filter(p =>
    p.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        background: 'rgba(139,92,246,.1)',
        border: '1px solid rgba(139,92,246,.3)',
        borderRadius: 10,
        padding: 12,
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Package size={18} color="#8b5cf6" />
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>
            Product Filter:
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="🔍 Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setIsOpen(true)}
              style={{
                width: '100%',
                padding: '8px 35px 8px 12px',
                background: 'rgba(255,255,255,.1)',
                border: '1px solid rgba(255,255,255,.2)',
                borderRadius: 8,
                color: '#fff',
                fontSize: 13
              }}
            />
            <Search
              size={16}
              color="rgba(255,255,255,.5)"
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
          </div>

          {isOpen && filteredProducts.length > 0 && (
            <>
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                onClick={() => setIsOpen(false)}
              />
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                marginTop: 4,
                background: 'rgba(30,41,59,.98)',
                border: '1px solid rgba(139,92,246,.5)',
                borderRadius: 8,
                maxHeight: 250,
                overflowY: 'auto',
                zIndex: 100,
                boxShadow: '0 8px 32px rgba(0,0,0,.5)'
              }}>
                <button
                  onClick={() => {
                    onSelectProduct(null);
                    setSearchTerm('');
                    setIsOpen(false);
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: !selectedProduct ? 'rgba(139,92,246,.3)' : 'transparent',
                    border: 'none',
                    borderBottom: '1px solid rgba(255,255,255,.1)',
                    color: '#fff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: !selectedProduct ? 600 : 400
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = !selectedProduct ? 'rgba(139,92,246,.3)' : 'transparent'}
                >
                  📦 All Products ({products.length})
                </button>

                {filteredProducts.map((product, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      onSelectProduct(product);
                      setSearchTerm('');
                      setIsOpen(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: selectedProduct === product ? 'rgba(139,92,246,.3)' : 'transparent',
                      border: 'none',
                      borderBottom: idx < filteredProducts.length - 1 ? '1px solid rgba(255,255,255,.1)' : 'none',
                      color: '#fff',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: selectedProduct === product ? 600 : 400,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = selectedProduct === product ? 'rgba(139,92,246,.3)' : 'transparent'}
                  >
                    {selectedProduct === product && <CheckCircle size={14} color="#10b981" />}
                    {product}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {selectedProduct && (
          <button
            onClick={() => onSelectProduct(null)}
            style={{
              padding: '6px 12px',
              background: 'rgba(239,68,68,.2)',
              border: '1px solid rgba(239,68,68,.4)',
              borderRadius: 8,
              color: '#fff',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {selectedProduct && (
        <div style={{
          marginTop: 8,
          padding: 8,
          background: 'rgba(139,92,246,.15)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <Filter size={14} color="#a78bfa" />
          <span style={{ color: '#a78bfa', fontSize: 12, fontWeight: 600 }}>
            Filtering: {selectedProduct}
          </span>
        </div>
      )}
    </div>
  );
};

// ========== NEW: Product Forecast Summary ==========
const ProductForecastSummary = ({ data, selectedProduct, timeRange }) => {
  if (!selectedProduct || !data) return null;

  let totalDemand = 0;
  let dataPoints = 0;
  let peakDemand = 0;
  let firstDayDemand = 0;
  let lastDayDemand = 0;

  data.demand_forecast?.forecasts_by_hospital?.forEach(hospital => {
    hospital.forecast_data.slice(0, timeRange).forEach((day, idx) => {
      const productData = day.products.find(p => p.product_name === selectedProduct);
      if (productData) {
        const qty = productData.quantity;
        totalDemand += qty;
        dataPoints++;
        peakDemand = Math.max(peakDemand, qty);

        if (idx === 0) firstDayDemand += qty;
        if (idx === Math.min(timeRange, hospital.forecast_data.length) - 1) lastDayDemand += qty;
      }
    });
  });

  const avgDemand = dataPoints > 0 ? totalDemand / dataPoints : 0;
  const trendPercent = firstDayDemand > 0 ? ((lastDayDemand - firstDayDemand) / firstDayDemand) * 100 : 0;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
      gap: 12,
      marginBottom: 16,
      padding: 12,
      background: 'rgba(59,130,246,.1)',
      border: '1px solid rgba(59,130,246,.3)',
      borderRadius: 8
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#3b82f6' }}>
          {totalDemand.toLocaleString()}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.7)' }}>Total Demand</div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#10b981' }}>
          {avgDemand.toFixed(0)}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.7)' }}>Avg/Day</div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f59e0b' }}>
          {peakDemand}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.7)' }}>Peak Day</div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 20,
          fontWeight: 'bold',
          color: trendPercent > 0 ? '#10b981' : trendPercent < 0 ? '#ef4444' : '#6b7280'
        }}>
          {trendPercent > 0 ? '↗' : trendPercent < 0 ? '↘' : '→'} {Math.abs(trendPercent).toFixed(1)}%
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.7)' }}>Trend</div>
      </div>
    </div>
  );
};

// --- START: UPDATED DashboardHeader COMPONENT ---

// Header Component
// Header Component
// Header Component
// Header Component
// Header Component
const DashboardHeader = () => {
  // Assuming these imports are correct at the top of your file:
  const COLLEGE_LOGO_SRC = SrmVecLogo;
  const PROJECT_LOGO_SRC = ProjectLogo;

  const COLLEGE_NAME = 'SRM VALLIAMMAI ENGINEERING COLLEGE';
  const COLLEGE_GROUP = '(A Member of SRM Group of Institutions)';
  const COLLEGE_DEPT = 'Department of Artificial Intelligence and Data Science';
  
  const PROJECT_TITLE = 'AI-DRIVEN OPTIMIZATION OF RIPPLE EFFECTS';
  const PROJECT_SUBTITLE = 'IN MEDICAL SUPPLY CHAIN';
  
  // NOTE: We increased the logo container size to 90px for better visibility.

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #1e3a8a 100%)',
      padding: '20px 30px', /* Increased Padding */
      borderRadius: '12px',
      marginBottom: '24px',
      boxShadow: '0 8px 32px rgba(0,0,0,.3)',
      border: '2px solid rgba(139,92,246,.3)',
      animation: 'fadeIn 0.6s ease-out'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* LEFT CORNER: Project Logo only */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          minWidth: '90px',
        }}>
          <div style={{
            width: '90px', /* Increased Size */
            height: '90px', /* Increased Size */
            background: 'white',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px', /* Increased Inner Padding */
            boxShadow: '0 4px 12px rgba(0,0,0,.2)'
          }}>
            {/* Project Logo */}
            <img 
              src={PROJECT_LOGO_SRC} 
              alt="Project Logo" 
              style={{ width: '100%', height: '100%', borderRadius: '8px', objectFit: 'contain' }} 
            />
          </div>
        </div>

        {/* Center: College Name & Dept + Project Title (Simplified Block) */}
        <div style={{
          flex: '1',
          textAlign: 'center',
          minWidth: '350px'
        }}>
          {/* College Name & Department (Top) */}
          <div style={{
            fontSize: '14px',
            color: 'white',
            fontWeight: 'bold',
            marginBottom: '2px'
          }}>
            {COLLEGE_NAME}
          </div>
          <div style={{
            fontSize: '11px',
            color: 'rgba(255,255,255,0.8)',
            fontStyle: 'italic',
            marginBottom: '4px'
          }}>
            {COLLEGE_GROUP}
          </div>
          <div style={{
            fontSize: '13px',
            color: 'rgba(255,255,255,0.9)',
            fontWeight: '500',
            marginBottom: '10px'
          }}>
            {COLLEGE_DEPT}
          </div>
          
          <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.3)', margin: '10px auto' }} />

          {/* Project Title (Main Heading) */}
          <h1 style={{
            fontSize: '22px',
            fontWeight: 'bold',
            color: '#fbbf24', /* Highlighted color for project focus */
            margin: '0 0 4px 0',
            textShadow: '0 2px 8px rgba(0,0,0,.3)',
            letterSpacing: '0.5px'
          }}>
            {PROJECT_TITLE}
          </h1>
          <h2 style={{
            fontSize: '18px',
            fontWeight: '600',
            color: 'rgba(255,255,255,0.95)',
            margin: '0', 
            textShadow: '0 2px 8px rgba(0,0,0,.3)'
          }}>
            {PROJECT_SUBTITLE}
          </h2>
        </div>

        {/* RIGHT CORNER: College Logo only */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          minWidth: '90px',
          justifyContent: 'flex-end'
        }}>
          <div style={{
            width: '90px', /* Increased Size */
            height: '90px', /* Increased Size */
            background: 'white',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px', /* Increased Inner Padding */
            boxShadow: '0 4px 12px rgba(0,0,0,.2)'
          }}>
            {/* College Logo */}
            <img 
              src={COLLEGE_LOGO_SRC} 
              alt="College Logo" 
              style={{ width: '100%', height: '100%', borderRadius: '8px', objectFit: 'contain' }} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const PremiumDashboard = () => {
  const [data, setData] = useState(null);

  const AtRiskHospitalsModal = ({ hospitals, onClose }) => (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24, animation: 'fadeIn 0.3s ease-out' }} onClick={onClose}>
      <div style={{ background: 'linear-gradient(135deg, #1e293b, #7e22ce)', borderRadius: 16, padding: 24, maxWidth: 600, width: '100%', maxHeight: '80vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,.5)', border: '1px solid rgba(255,255,255,.2)', animation: 'slideIn 0.4s ease-out' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 24, fontWeight: 'bold', color: '#fff', display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertTriangle color="#ef4444" size={28} /> At-Risk Hospitals ({hospitals.length})
          </h2>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,.1)', border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer', color: '#fff', transition: 'all .3s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.2)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,.1)'}>
            <X size={20} />
          </button>
        </div>
        {hospitals.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'rgba(255,255,255,.6)', padding: '40px 0' }}>✅ No hospitals at risk</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {hospitals.map((h, i) => (
              <div key={i} style={{
                background: 'rgba(239,68,68,.15)',
                border: '2px solid rgba(239,68,68,.4)',
                borderRadius: 12,
                padding: 16,
                backdropFilter: 'blur(10px)',
                animation: `fadeIn ${0.3 + i * 0.1}s ease-out`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                  <h3 style={{ fontSize: 18, fontWeight: '600', color: '#fff' }}>🏥 {h.name}</h3>
                  <span style={{ background: '#ef4444', color: '#fff', padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: '600', animation: 'pulse 2s infinite' }}>
                    {(h.impactScore * 100).toFixed(0)}% Impact
                  </span>
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', marginBottom: 8 }}>🚨 {h.alerts.length} Critical Alert{h.alerts.length > 1 ? 's' : ''}</p>
                <div style={{ maxHeight: 150, overflowY: 'auto', paddingRight: 8 }}>
                  {h.alerts.map((alert, j) => (
                    <div key={j} style={{ background: 'rgba(0,0,0,.2)', borderRadius: 6, padding: 8, marginBottom: 6, fontSize: 12, color: 'rgba(255,255,255,.9)' }}>
                      {alert.alert_message || 'Supply chain disruption'}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const GlassCard = ({ title, children }) => (
    <div style={{
      background: 'rgba(255,255,255,.1)',
      backdropFilter: 'blur(10px)',
      borderRadius: 16,
      padding: 24,
      border: '1px solid rgba(255,255,255,.2)',
      boxShadow: '0 8px 32px rgba(0,0,0,.3)',
      animation: 'fadeIn 0.6s ease-out'
    }}>
      <h2 style={{ fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 16 }}>{title}</h2>
      {children}
    </div>
  );

  const KPICard = ({ title, value, icon, color, onClick, hint, delay }) => {
    const [showHint, setShowHint] = useState(false);
    return (
      <div onClick={onClick} onMouseEnter={() => setShowHint(true)} onMouseLeave={() => setShowHint(false)}
        style={{
          background: `linear-gradient(135deg, ${color}dd, ${color}aa)`,
          borderRadius: 16,
          padding: 24,
          boxShadow: '0 8px 24px rgba(0,0,0,.2)',
          transition: 'all .3s',
          cursor: 'pointer',
          position: 'relative',
          overflow: 'hidden',
          animation: `slideIn ${0.4 + delay}s ease-out`
        }}
        onMouseMove={e => {
          e.currentTarget.style.transform = 'scale(1.05) translateY(-4px) rotateX(-5deg)';
          e.currentTarget.style.boxShadow = `0 12px 32px ${color}66`;
        }}
        onMouseOut={e => {
          e.currentTarget.style.transform = 'scale(1) translateY(0) rotateX(0deg)';
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,.2)';
        }}>
        <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, background: 'rgba(255,255,255,.1)', borderRadius: '50%', animation: 'float 3s ease-in-out infinite' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, position: 'relative' }}>
          <div style={{ color: 'rgba(255,255,255,.9)' }}>{icon}</div>
          <div style={{ fontSize: 32, fontWeight: 'bold', color: '#fff' }}>{value}</div>
        </div>
        <p style={{ color: 'rgba(255,255,255,.95)', fontWeight: 500, position: 'relative' }}>{title}</p>
        {showHint && hint && (
          <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(0,0,0,.6)', padding: '4px 8px', borderRadius: 6, fontSize: 11, color: '#fff', backdropFilter: 'blur(4px)', animation: 'fadeIn 0.3s ease-in' }}>
            👆 {hint}
          </div>
        )}
      </div>
    );
  };

  const SectionTab = ({ active, onClick, children }) => (
    <button onClick={onClick} style={{
      padding: '12px 24px',
      borderRadius: 12,
      fontWeight: 600,
      border: 'none',
      cursor: 'pointer',
      transition: 'all .3s',
      background: active ? '#8b5cf6' : 'rgba(255,255,255,.1)',
      color: '#fff',
      fontSize: 16,
      boxShadow: active ? '0 4px 12px rgba(139,92,246,.5)' : 'none',
      transform: active ? 'scale(1.05)' : 'scale(1)'
    }}>{children}</button>
  );

  const TabButton = ({ active, onClick, children }) => (
    <button onClick={onClick} style={{ padding: '8px 16px', borderRadius: 8, fontWeight: 500, border: 'none', cursor: 'pointer', transition: 'all .3s', background: active ? '#8b5cf6' : 'rgba(255,255,255,.1)', color: '#fff', boxShadow: active ? '0 4px 12px rgba(139,92,246,.5)' : 'none' }}>{children}</button>
  );

  const FilterButton = ({ active, onClick, children, disabled }) => (
    <button onClick={onClick} disabled={disabled} style={{ padding: '6px 12px', borderRadius: 8, fontSize: 14, fontWeight: 500, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all .3s', background: active ? '#06b6d4' : 'rgba(255,255,255,.1)', color: disabled ? 'rgba(255,255,255,.4)' : '#fff', opacity: disabled ? .5 : 1 }}>{children}</button>
  );

  const AlertItem = ({ alert, type, index }) => {
    const styles = {
      red: { border: '#ef4444', bg: 'rgba(239,68,68,.2)', icon: <AlertCircle color="#ef4444" size={20} /> },
      yellow: { border: '#f59e0b', bg: 'rgba(245,158,11,.2)', icon: <AlertTriangle color="#f59e0b" size={20} /> },
      green: { border: '#10b981', bg: 'rgba(16,185,129,.2)', icon: <CheckCircle color="#10b981" size={20} /> }
    };
    const s = styles[type];
    return (
      <div style={{
        borderLeft: `4px solid ${s.border}`,
        background: s.bg,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        backdropFilter: 'blur(5px)',
        animation: `fadeIn ${0.3 + index * 0.05}s ease-out, ${type === 'red' ? 'breathe 3s ease-in-out infinite' : 'none'}`
      }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'start' }}>
          {s.icon}
          <div style={{ flex: 1 }}>
            <p style={{ color: '#fff', fontWeight: 500, fontSize: 13, marginBottom: 6 }}>{alert.alert_message || alert.description || 'Supply chain disruption'}</p>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,.7)' }}>
              <p>Impact: {((alert.impact_score ?? 0) * 100).toFixed(0)}%</p>
              <p>Affected: {alert.affected_entity_name || 'Multiple nodes'}</p>
              {alert.timestamp && <p>Time: {new Date(alert.timestamp).toLocaleString()}</p>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ShipmentsView = ({ shipments }) => {
    const pie = [
      { name: 'Delivered', value: shipments.delivered.length, color: '#10b981' },
      { name: 'Delayed', value: shipments.delayed.length, color: '#ef4444' },
      { name: 'In Transit', value: shipments.inTransit.length, color: '#3b82f6' }
    ];
    return (
      <div>
        <div style={{ height: 200, marginBottom: 24 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pie} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={e => `${e.name}: ${e.value}`} animationDuration={800}>
                {pie.map((e, i) => <Cell key={`c-${i}`} fill={e.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {[...shipments.delayed, ...shipments.inTransit, ...shipments.delivered.slice(0, 5)].map((s, idx) => (
            <div key={s.id} style={{
              background: 'rgba(255,255,255,.05)',
              borderRadius: 8,
              padding: 12,
              marginBottom: 8,
              borderLeft: `4px solid ${s.status === 'delivered' ? '#10b981' : s.status === 'delayed' ? '#ef4444' : '#3b82f6'}`,
              animation: `fadeIn ${0.3 + idx * 0.05}s ease-out`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
                <p style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{s.product_name}</p>
                <span style={{ background: s.status === 'delivered' ? '#10b981' : s.status === 'delayed' ? '#ef4444' : '#3b82f6', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>{s.status.toUpperCase()}</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 12 }}>From: {s.from_entity_name} → To: {s.to_entity_name}</p>
              <p style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, marginTop: 4 }}>Qty: {s.quantity} | Expected: {s.expected_delivery_date}{s.actual_delivery_date && ` | Delivered: ${s.actual_delivery_date}`}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };


const OptimizationAnalysis = ({ data }) => {
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  
  const analysis = data?.optimization_analysis;
  if (!analysis) return <p style={{ color: 'rgba(255,255,255,.6)' }}>No optimization data available</p>;
  
  const recommendations = analysis.recommendations || [];
  const metrics = analysis.metrics || {};
  const supplierAnalysis = analysis.supplier_analysis || analysis.message;
  const riskAssessment = analysis.risk_assessment || {};
  
  const routeOptimizations = Object.entries(analysis)
    .filter(([key]) => key.includes('_route'))
    .map(([strategy, recommendation]) => ({ 
      strategy, 
      recommendation: typeof recommendation === 'string' ? recommendation : recommendation?.description || 'Optimize route' 
    }));
  
  const getRouteIcon = (strategy) => 
    strategy.includes('cost') ? '💰' : 
    strategy.includes('time') ? '⚡' : 
    strategy.includes('reliability') ? '🛡️' : 
    strategy.includes('hybrid') ? '⚖️' : '📊';
  
  const getRouteColor = (strategy) => 
    strategy.includes('cost') ? '#10b981' : 
    strategy.includes('time') ? '#3b82f6' : 
    strategy.includes('reliability') ? '#8b5cf6' : 
    strategy.includes('hybrid') ? '#f59e0b' : '#6b7280';

  // What-If Scenario Details for each strategy
  const getStrategyDetails = (strategy) => {
    const details = {
      cost_optimized_route: {
        method: 'Linear Programming (LP) - Cost Minimization',
        objective: 'Minimize total transportation and sourcing costs',
        constraints: ['Capacity limits', 'Demand fulfillment', 'Lead time requirements'],
        algorithm: 'Simplex Method / Interior Point Algorithm',
        whatIf: {
          scenario: 'Cost Reduction Focus',
          before: { totalCost: '$284,500', avgLeadTime: '5.2 days', reliability: '92%' },
          after: { totalCost: '$261,200', avgLeadTime: '6.1 days', reliability: '89%' },
          impact: {
            costSaving: '-8.2%',
            leadTimeChange: '+17.3%',
            reliabilityChange: '-3.3%',
            supplierShift: 'Burton Group allocation increased'
          }
        },
        alerts: [
          'Cost variance detected: -$23,300 savings',
          'Lead time increased by 0.9 days',
          'Monitor service level agreements'
        ],
        decision: 'Trade-off: Accept slightly longer delivery times for 8.2% cost savings. Best for non-urgent supplies.',
        actionable: [
          'Negotiate volume discounts with Burton Group',
          'Set up safety stock buffer (+15%) for critical items',
          'Monitor lead time performance weekly',
          'Review quarterly to ensure SLA compliance'
        ]
      },
      time_optimized_route: {
        method: 'Shortest Path Algorithm + Time Window Optimization',
        objective: 'Minimize total delivery time and maximize delivery speed',
        constraints: ['Route availability', 'Express shipping costs', 'Operating hours'],
        algorithm: "Dijkstra's Algorithm with Dynamic Time Windows",
        whatIf: {
          scenario: 'Speed Priority (Express Delivery)',
          before: { avgLeadTime: '5.2 days', totalCost: '$284,500', onTime: '87%' },
          after: { avgLeadTime: '3.8 days', totalCost: '$312,400', onTime: '96%' },
          impact: {
            timeReduction: '-26.9%',
            costIncrease: '+9.8%',
            onTimeImprovement: '+10.3%',
            routeChange: 'Holmes Ltd → Taylor Ltd → Baird-Wright (express)'
          }
        },
        alerts: [
          'Fast-track routes activated',
          'Premium shipping cost: +$27,900',
          'On-time delivery improved to 96%'
        ],
        decision: 'Trade-off: Pay 9.8% more for 27% faster delivery. Recommended for critical/emergency supplies.',
        actionable: [
          'Use express routes only for urgent medical supplies',
          'Implement dynamic routing based on priority levels',
          'Monitor weather and traffic delays in real-time',
          'Negotiate express shipping contracts for better rates'
        ]
      },
      reliability_optimized_route: {
        method: 'Risk-Adjusted Multi-Criteria Decision Analysis (MCDA)',
        objective: 'Maximize on-time delivery rate and minimize disruption risk',
        constraints: ['Supplier reliability scores', 'Historical performance', 'Backup availability'],
        algorithm: 'Weighted Score Method with Risk Penalties',
        whatIf: {
          scenario: 'Maximum Reliability',
          before: { onTimeRate: '87%', riskScore: '0.34', avgLeadTime: '5.2 days' },
          after: { onTimeRate: '97%', riskScore: '0.12', avgLeadTime: '5.5 days' },
          impact: {
            reliabilityGain: '+11.5%',
            riskReduction: '-64.7%',
            slightTimeIncrease: '+5.8%',
            diversification: 'Added 2 backup suppliers (Sexton-Garza, Baird-Wright)'
          }
        },
        alerts: [
          'Backup supplier routes established',
          'Supplier diversification complete',
          'Risk score reduced from 0.34 to 0.12'
        ],
        decision: 'Trade-off: Slightly longer lead time for 97% on-time delivery guarantee. Best for essential medical supplies.',
        actionable: [
          'Maintain active relationships with backup suppliers',
          'Implement real-time shipment tracking',
          'Set up early warning system for disruptions',
          'Conduct quarterly supplier performance reviews'
        ]
      },
      hybrid_optimized_route: {
        method: 'Pareto Multi-Objective Optimization',
        objective: 'Balance cost, time, and reliability using weighted scoring',
        constraints: ['Budget constraints', 'SLA requirements', 'Risk tolerance thresholds'],
        algorithm: 'Weighted Sum Method + Pareto Frontier Analysis',
        whatIf: {
          scenario: 'Balanced Approach (All KPIs)',
          before: { totalCost: '$284,500', leadTime: '5.2 days', reliability: '92%', risk: '0.28' },
          after: { totalCost: '$273,100', leadTime: '4.6 days', reliability: '95%', risk: '0.15' },
          impact: {
            costSaving: '-4.0%',
            timeReduction: '-11.5%',
            reliabilityGain: '+3.3%',
            riskReduction: '-46.4%',
            optimalMix: 'Cost: 35%, Time: 30%, Reliability: 35%'
          }
        },
        alerts: [
          'Optimal balance achieved across all metrics',
          'All KPIs improved from baseline',
          'Recommended as default strategy'
        ],
        decision: 'Best of all worlds: Reduced cost, faster delivery, AND higher reliability. Recommended baseline strategy.',
        actionable: [
          'Adopt this as your standard routing strategy',
          'Adjust weight parameters seasonally (peak vs normal)',
          'Review performance quarterly',
          'Use specialized strategies (cost/time/reliability) only when needed'
        ]
      }
    };
    return details[strategy] || null;
  };

  return (
    <div>
      {/* Supplier Analysis */}
      {supplierAnalysis && (
        <div style={{ marginBottom: 24, background: 'rgba(59,130,246,.1)', border: '1px solid rgba(59,130,246,.3)', borderRadius: 8, padding: 16, animation: 'fadeIn 0.6s ease-out' }}>
          <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🏭</span> Supplier Analysis
          </h3>
          <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14 }}>{supplierAnalysis}</p>
        </div>
      )}

      {/* Risk Assessment Metrics */}
      {Object.keys(riskAssessment).length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16, marginBottom: 24 }}>
          {Object.entries(riskAssessment).map(([key, value], idx) => (
            <div key={key} style={{
              background: 'rgba(239,68,68,.1)',
              border: '1px solid rgba(239,68,68,.3)',
              borderRadius: 8,
              padding: 12,
              animation: `fadeIn ${0.4 + idx * 0.1}s ease-out`
            }}>
              <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, marginBottom: 4 }}>
                {key.replace(/_/g, ' ').toUpperCase()}
              </p>
              <p style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>
                {typeof value === 'number' ? value.toFixed(3) : value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Additional Metrics */}
      {Object.keys(metrics).length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16, marginBottom: 24 }}>
          {Object.entries(metrics).map(([key, value], idx) => (
            <div key={key} style={{
              background: 'rgba(139,92,246,.1)',
              border: '1px solid rgba(139,92,246,.3)',
              borderRadius: 8,
              padding: 12,
              animation: `fadeIn ${0.4 + idx * 0.1}s ease-out`
            }}>
              <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, marginBottom: 4 }}>
                {key.replace(/_/g, ' ').toUpperCase()}
              </p>
              <p style={{ color: '#fff', fontSize: 20, fontWeight: 'bold' }}>
                {typeof value === 'number' ? value.toFixed(2) : value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Route Optimization Strategies - CLICKABLE */}
      {routeOptimizations.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🛣️</span> Route Optimization Strategies
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
            {routeOptimizations.map((route, idx) => (
              <div 
                key={idx}
                onClick={() => setSelectedStrategy(selectedStrategy === route.strategy ? null : route.strategy)}
                style={{
                  background: selectedStrategy === route.strategy ? 'rgba(139,92,246,.25)' : 'rgba(139,92,246,.1)',
                  border: `2px solid ${getRouteColor(route.strategy)}`,
                  borderRadius: 8,
                  padding: 12,
                  animation: `fadeIn ${0.5 + idx * 0.1}s ease-out`,
                  transition: 'all 0.3s ease',
                  cursor: 'pointer'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 20 }}>{getRouteIcon(route.strategy)}</span>
                  <h4 style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
                    {route.strategy.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </h4>
                </div>
                <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, marginBottom: 8 }}>
                  {route.recommendation}
                </p>
                <p style={{ color: '#a78bfa', fontSize: 11, fontWeight: 600 }}>
                  👆 Click for detailed What-If analysis
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WHAT-IF ANALYSIS PANEL */}
      {selectedStrategy && (() => {
        const details = getStrategyDetails(selectedStrategy);
        if (!details) return null;

        return (
          <div style={{ 
            background: 'linear-gradient(135deg, rgba(139,92,246,.15), rgba(59,130,246,.15))', 
            border: '2px solid rgba(139,92,246,.5)', 
            borderRadius: 12, 
            padding: 24, 
            marginBottom: 24,
            animation: 'fadeIn 0.5s ease-out',
            boxShadow: '0 8px 32px rgba(0,0,0,.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 20 }}>
              <h3 style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 28 }}>{getRouteIcon(selectedStrategy)}</span>
                {selectedStrategy.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} - What-If Analysis
              </h3>
              <button 
                onClick={() => setSelectedStrategy(null)} 
                style={{
                  background: 'rgba(255,255,255,.1)',
                  border: 'none',
                  borderRadius: 8,
                  padding: 8,
                  cursor: 'pointer',
                  color: '#fff',
                  transition: 'all .3s'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* 1. Optimization Method Explanation */}
            <div style={{ marginBottom: 20, background: 'rgba(59,130,246,.15)', borderRadius: 10, padding: 16, border: '1px solid rgba(59,130,246,.4)' }}>
              <h4 style={{ color: '#3b82f6', fontSize: 15, fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📐</span> Optimization Method
              </h4>
              <p style={{ color: '#fff', fontSize: 14, marginBottom: 8 }}>
                <strong>Algorithm:</strong> {details.method}
              </p>
              <p style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, marginBottom: 8 }}>
                <strong>Objective:</strong> {details.objective}
              </p>
              <p style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, marginBottom: 8 }}>
                <strong>Technique:</strong> {details.algorithm}
              </p>
              <div style={{ marginTop: 10 }}>
                <p style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, marginBottom: 6 }}>
                  <strong>Constraints:</strong>
                </p>
                <ul style={{ margin: 0, paddingLeft: 20, color: 'rgba(255,255,255,.7)', fontSize: 12 }}>
                  {details.constraints.map((c, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 2. Before/After Comparison */}
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ color: '#fbbf24', fontSize: 15, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📊</span> Scenario: {details.whatIf.scenario}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: 'rgba(239,68,68,.15)', border: '1px solid rgba(239,68,68,.4)', borderRadius: 8, padding: 14 }}>
                  <h5 style={{ color: '#ef4444', fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
                    ❌ Before Optimization
                  </h5>
                  {Object.entries(details.whatIf.before).map(([key, value]) => (
                    <p key={key} style={{ color: 'rgba(255,255,255,.8)', fontSize: 12, marginBottom: 6 }}>
                      <strong>{key.replace(/([A-Z])/g, ' $1').trim()}:</strong> {value}
                    </p>
                  ))}
                </div>
                <div style={{ background: 'rgba(16,185,129,.15)', border: '1px solid rgba(16,185,129,.4)', borderRadius: 8, padding: 14 }}>
                  <h5 style={{ color: '#10b981', fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
                    ✅ After Optimization
                  </h5>
                  {Object.entries(details.whatIf.after).map(([key, value]) => (
                    <p key={key} style={{ color: 'rgba(255,255,255,.8)', fontSize: 12, marginBottom: 6 }}>
                      <strong>{key.replace(/([A-Z])/g, ' $1').trim()}:</strong> {value}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Impact Analysis */}
            <div style={{ marginBottom: 20, background: 'rgba(245,158,11,.15)', borderRadius: 10, padding: 16, border: '1px solid rgba(245,158,11,.4)' }}>
              <h4 style={{ color: '#f59e0b', fontSize: 15, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>💥</span> Impact Analysis
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                {Object.entries(details.whatIf.impact).map(([key, value]) => (
                  <div key={key} style={{ background: 'rgba(0,0,0,.2)', borderRadius: 6, padding: 10 }}>
                    <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 11, marginBottom: 4 }}>
                      {key.replace(/([A-Z])/g, ' $1').trim().toUpperCase()}
                    </p>
                    <p style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Alert Mapping */}
            <div style={{ marginBottom: 20, background: 'rgba(139,92,246,.15)', borderRadius: 10, padding: 16, border: '1px solid rgba(139,92,246,.4)' }}>
              <h4 style={{ color: '#8b5cf6', fontSize: 15, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🚨</span> Related Alerts (from this optimization)
              </h4>
              {details.alerts.map((alert, i) => (
                <div key={i} style={{ 
                  background: 'rgba(139,92,246,.1)', 
                  border: '1px solid rgba(139,92,246,.3)', 
                  borderRadius: 6, 
                  padding: 10, 
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}>
                  <span style={{ fontSize: 18 }}>⚠️</span>
                  <p style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, margin: 0 }}>{alert}</p>
                </div>
              ))}
            </div>

            {/* 5. Decision Improvement */}
            <div style={{ marginBottom: 20, background: 'rgba(16,185,129,.15)', borderRadius: 10, padding: 16, border: '1px solid rgba(16,185,129,.4)' }}>
              <h4 style={{ color: '#10b981', fontSize: 15, fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>💡</span> Decision Improvement Explanation
              </h4>
              <p style={{ color: 'rgba(255,255,255,.9)', fontSize: 14, lineHeight: 1.6 }}>
                {details.decision}
              </p>
            </div>

            {/* 6. Actionable Insights */}
            <div style={{ background: 'rgba(251,191,36,.15)', borderRadius: 10, padding: 16, border: '1px solid rgba(251,191,36,.4)' }}>
              <h4 style={{ color: '#fbbf24', fontSize: 15, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🎯</span> Actionable Insights & Recommendations
              </h4>
              {details.actionable.map((action, i) => (
                <div key={i} style={{ 
                  background: 'rgba(251,191,36,.1)', 
                  border: '1px solid rgba(251,191,36,.3)', 
                  borderRadius: 6, 
                  padding: 12, 
                  marginBottom: 10,
                  display: 'flex',
                  alignItems: 'start',
                  gap: 10
                }}>
                  <span style={{ fontSize: 20, minWidth: 24 }}>✓</span>
                  <p style={{ color: 'rgba(255,255,255,.9)', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                    {action}
                  </p>
                </div>
              ))}
            </div>

            {/* 7. Push Notification Integration Info */}
            <div style={{ marginTop: 20, padding: 12, background: 'rgba(139,92,246,.1)', borderRadius: 8, border: '1px dashed rgba(139,92,246,.5)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24 }}>🔔</span>
              <div style={{ flex: 1 }}>
                <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>
                  Push Notification Enabled
                </p>
                <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 11, margin: '4px 0 0 0' }}>
                  You'll receive alerts when optimization impact crosses thresholds (Cost ±5%, Allocation ±10%, Lead Time ±15%)
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* General Recommendations */}
      {recommendations.length > 0 && (
        <div>
          <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap color="#8b5cf6" size={20} /> General Recommendations
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16 }}>
            {recommendations.slice(0, 6).map((rec, idx) => (
              <div 
                key={idx} 
                style={{
                  background: 'rgba(139,92,246,.1)',
                  border: '1px solid rgba(139,92,246,.3)',
                  borderRadius: 8,
                  padding: 16,
                  animation: `fadeIn ${0.6 + idx * 0.1}s ease-out`,
                  transition: 'transform 0.3s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Zap color="#8b5cf6" size={20} />
                  <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600 }}>
                    Recommendation {idx + 1}
                  </h3>
                </div>
                <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14 }}>
                  {rec.description || rec.recommendation || rec.action || 'Optimize supply chain efficiency'}
                </p>
                {rec.priority && (
                  <span style={{ 
                    display: 'inline-block',
                    marginTop: 8,
                    padding: '4px 10px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    background: rec.priority === 'high' ? 'rgba(239,68,68,.2)' : 'rgba(245,158,11,.2)',
                    color: rec.priority === 'high' ? '#ef4444' : '#f59e0b',
                    border: `1px solid ${rec.priority === 'high' ? 'rgba(239,68,68,.4)' : 'rgba(245,158,11,.4)'}`
                  }}>
                    {rec.priority.toUpperCase()} PRIORITY
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary Statistics */}
      <div style={{ marginTop: 24, padding: 16, borderRadius: 8, background: 'rgba(139,92,246,.05)', border: '1px solid rgba(139,92,246,.2)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 16, textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#10b981' }}>
              {routeOptimizations.length + recommendations.length}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>Total Insights</div>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#3b82f6' }}>AI</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>Powered</div>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#8b5cf6' }}>Multi</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>Strategy</div>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#f59e0b' }}>Real-time</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>Analysis</div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState(0);
  const [viewMode, setViewMode] = useState('per-hospital');
  const [timeRange, setTimeRange] = useState(7);
  const [activeSection, setActiveSection] = useState('forecasts');
  const [alertFilter, setAlertFilter] = useState('all');
  const [showAtRiskModal, setShowAtRiskModal] = useState(false);
  const [animatedKPIs, setAnimatedKPIs] = useState({ totalDemand: 0, atRiskHospitals: 0, optimizationScore: 0 });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [availableProducts, setAvailableProducts] = useState([]);

  const forecastsRef = useRef(null);
  const shipmentsRef = useRef(null);
  const optimizationRef = useRef(null);
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const timestamp = new Date().getTime();
      const url = `http://127.0.0.1:8000/api/orchestration-dashboard/?days=30&_t=${timestamp}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      const productsSet = new Set();
      json.demand_forecast?.forecasts_by_hospital?.forEach(hospital => {
        hospital.forecast_data.forEach(day => {
          day.products.forEach(product => {
            productsSet.add(product.product_name);
          });
        });
      });
      setAvailableProducts(Array.from(productsSet).sort());
    } catch (e) {
      console.error('❌ Fetch error:', e);
      alert(`Failed to load data: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  useEffect(() => {
    if (!data) return;

    const hospitalRiskMap = new Map();
    data.ripple_alerts?.forEach((a) => {
      if ((a.impact_score ?? 0) >= 0.7 || a.priority === 3) {
        if (a.affected_entity_type === 'hospital') {
          const id = a.affected_entity_id;
          const name = a.affected_entity_name || `Hospital ${id}`;
          if (!hospitalRiskMap.has(id)) {
            hospitalRiskMap.set(id, { id, name, alerts: [], impactScore: 0 });
          }
          const entry = hospitalRiskMap.get(id);
          entry.alerts.push(a);
          entry.impactScore = Math.max(entry.impactScore, a.impact_score ?? 0);
        } else if (['supplier', 'manufacturer', 'distributor'].includes(a.affected_entity_type)) {
          const affectedId = a.affected_entity_id;
          data.shipments?.forEach(s => {
            if (s.from_entity_id === affectedId && s.to_entity_type === 'hospital') {
              const hospId = s.to_entity_id;
              const hospName = s.to_entity_name;
              if (!hospitalRiskMap.has(hospId)) {
                hospitalRiskMap.set(hospId, { id: hospId, name: hospName, alerts: [], impactScore: 0 });
              }
              const entry = hospitalRiskMap.get(hospId);
              if (!entry.alerts.some(al => al.id === a.id)) {
                entry.alerts.push(a);
                entry.impactScore = Math.max(entry.impactScore, a.impact_score ?? 0);
              }
            }
          });
        }
      }
    });
    const atRiskCount = hospitalRiskMap.size;

    const hospitals = data.demand_forecast?.forecasts_by_hospital ?? [];
    const totalDemand = hospitals.reduce((sum, h) =>
      sum + h.forecast_data.slice(0, timeRange).reduce((s, d) =>
        s + d.products.reduce((ps, p) => ps + p.quantity, 0), 0), 0);
    const delayed = data.shipments?.filter((s) => s.status === 'delayed').length ?? 0;
    const total = data.shipments?.length ?? 1;
    const optimizationScore = Math.round(((total - delayed) / total) * 100);

    const animateValue = (start, end, duration, key) => {
      const startTime = performance.now();
      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(start + (end - start) * easeOut);

        setAnimatedKPIs(prev => ({ ...prev, [key]: current }));

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    };
    animateValue(0, totalDemand, 1200, 'totalDemand');
    animateValue(0, atRiskCount, 800, 'atRiskHospitals');
    animateValue(0, optimizationScore, 1000, 'optimizationScore');
  }, [data, timeRange]);

  const handleTimeRangeChange = (days) => {
    setChartLoading(true);
    setTimeout(() => {
      setTimeRange(days);
      setChartLoading(false);
    }, 150);
  };
  const scrollToSection = (ref) => {
    ref?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const processChartData = () => {
    if (!data?.demand_forecast?.forecasts_by_hospital) return [];
    const hospitals = data.demand_forecast.forecasts_by_hospital;
    const available = hospitals[0]?.forecast_data?.length ?? 7;
    const days = Math.min(timeRange, available);

    if (viewMode === 'per-hospital') {
      const h = hospitals[selectedHospital] ?? hospitals[0];
      if (!h) return [];

      return h.forecast_data.slice(0, days).map((d) => {
        const base = {
          date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          total: 0
        };

        // ========== NEW: Filter products if selected ==========
        const productsToShow = selectedProduct
          ? d.products.filter(p => p.product_name === selectedProduct)
          : d.products;

        base.total = productsToShow.reduce((s, p) => s + p.quantity, 0);

        productsToShow.forEach((p, i) => {
          base[`product${i + 1}`] = p.quantity;
          base[`product${i + 1}_name`] = p.product_name;
        });

        return base;
      });
    }

    if (viewMode === 'aggregated') {
      const map = new Map();
      hospitals.forEach((h) => {
        h.forecast_data.slice(0, days).forEach((d) => {
          const key = new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

          // ========== NEW: Filter products ==========
          const productsToShow = selectedProduct
            ? d.products.filter(p => p.product_name === selectedProduct)
            : d.products;

          const total = productsToShow.reduce((s, p) => s + p.quantity, 0);

          if (!map.has(key)) map.set(key, { date: key, total: 0, hospitals: 0 });
          const e = map.get(key);
          e.total += total;
          e.hospitals += 1;
        });
      });
      return Array.from(map.values());
    }

    if (viewMode === 'by-product') {
      const map = new Map();
      const h = hospitals[selectedHospital] ?? hospitals[0];
      h.forecast_data.slice(0, days).forEach((d) => {
        // ========== NEW: Filter products ==========
        const productsToShow = selectedProduct
          ? d.products.filter(p => p.product_name === selectedProduct)
          : d.products;

        productsToShow.forEach((p) => {
          map.set(p.product_name, (map.get(p.product_name) ?? 0) + p.quantity);
        });
      });
      return Array.from(map.entries())
        .map(([name, quantity]) => ({ name, quantity }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);
    }

    return [];
  };
  const getAffectedHospitalAlerts = (hospitalId) => {
    const alerts = data?.ripple_alerts || [];
    const direct = alerts.filter(a =>
      a.affected_entity_type === 'hospital' && a.affected_entity_id === hospitalId
    );
    const upstream = alerts.filter(a => {
      if (!['supplier', 'manufacturer', 'distributor'].includes(a.affected_entity_type)) return false;
      const affectedId = a.affected_entity_id;
      return data?.shipments?.some(s => {
        const fromMatches = s.from_entity_id === affectedId;
        const toIsHospital = s.to_entity_type === 'hospital';
        const toIsTarget = s.to_entity_id === hospitalId;
        return fromMatches && toIsHospital && toIsTarget;
      });
    });
    return [...direct, ...upstream];
  };
  const getRippleAlerts = () => {
    let list = data?.ripple_alerts || [];
    if (alertFilter !== 'all') {
      list = getAffectedHospitalAlerts(Number(alertFilter));
    }
    const cat = { red: [], yellow: [], green: [] };
    list.forEach((a) => {
      const score = a.impact_score ?? 0;
      if (score >= 0.7 || a.priority === 3) cat.red.push(a);
      else if (score >= 0.4 || a.priority === 2) cat.yellow.push(a);
      else cat.green.push(a);
    });
    return cat;
  };
  const getShipmentStats = () => {
    if (!data?.shipments) return { delivered: [], delayed: [], inTransit: [] };
    return {
      delivered: data.shipments.filter((s) => s.status === 'delivered'),
      delayed: data.shipments.filter((s) => s.status === 'delayed'),
      inTransit: data.shipments.filter((s) => s.status === 'in_transit')
    };
  };
  const getAtRiskHospitalsList = () => {
    if (!data) return [];
    const hospitalRiskMap = new Map();
    data.ripple_alerts?.forEach((a) => {
      if ((a.impact_score ?? 0) >= 0.7 || a.priority === 3) {
        if (a.affected_entity_type === 'hospital') {
          const id = a.affected_entity_id;
          const name = a.affected_entity_name || `Hospital ${id}`;
          if (!hospitalRiskMap.has(id)) {
            hospitalRiskMap.set(id, { id, name, alerts: [], impactScore: 0 });
          }
          const entry = hospitalRiskMap.get(id);
          entry.alerts.push(a);
          entry.impactScore = Math.max(entry.impactScore, a.impact_score ?? 0);
        } else if (['supplier', 'manufacturer', 'distributor'].includes(a.affected_entity_type)) {
          const affectedId = a.affected_entity_id;
          data.shipments?.forEach(s => {
            if (s.from_entity_id === affectedId && s.to_entity_type === 'hospital') {
              const hospId = s.to_entity_id;
              const hospName = s.to_entity_name;
              if (!hospitalRiskMap.has(hospId)) {
                hospitalRiskMap.set(hospId, { id: hospId, name: hospName, alerts: [], impactScore: 0 });
              }
              const entry = hospitalRiskMap.get(hospId);
              if (!entry.alerts.some(al => al.id === a.id)) {
                entry.alerts.push(a);
                entry.impactScore = Math.max(entry.impactScore, a.impact_score ?? 0);
              }
            }
          });
        }
      }
    });
    return Array.from(hospitalRiskMap.values()).sort((a, b) => b.impactScore - a.impactScore);
  };
  const calculateKPIs = () => {
    if (!data) return { totalDemand: 0, atRiskHospitals: 0, avgLeadTime: 0, optimizationScore: 0 };
    const hospitals = data.demand_forecast?.forecasts_by_hospital ?? [];
    const totalDemand = hospitals.reduce((sum, h) =>
      sum + h.forecast_data.slice(0, timeRange).reduce((s, d) =>
        s + d.products.reduce((ps, p) => ps + p.quantity, 0), 0), 0);
    const atRiskCount = getAtRiskHospitalsList().length;
    const delayed = data.shipments?.filter((s) => s.status === 'delayed').length ?? 0;
    const total = data.shipments?.length ?? 1;
    const optimizationScore = Math.round(((total - delayed) / total) * 100);
    return { totalDemand, atRiskHospitals: atRiskCount, avgLeadTime: '5.0', optimizationScore };
  };
  const chartData = processChartData();
  const alerts = getRippleAlerts();
  const shipments = getShipmentStats();
  const kpis = calculateKPIs();
  const availableDays = 30;
  const atRiskHospitalsList = getAtRiskHospitalsList();
  const productColors = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#14b8a6', '#f97316', '#a855f7'];
  
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1e293b 0%, #7e22ce 50%, #1e293b 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-block', width: 64, height: 64, border: '4px solid rgba(139,92,246,.3)', borderTopColor: '#8b5cf6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: 16, color: '#fff', fontSize: 18 }}>Loading Dashboard...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1e293b 0%, #7e22ce 50%, #1e293b 100%)', padding: 24, overflow: 'hidden', position: 'relative' }}>
      <ParticleBackground />
      <NotificationSystem />

      <div style={{ maxWidth: 1400, margin: '0 auto', position: 'relative', zIndex: 10 }}>
        <DashboardHeader />

        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 36, fontWeight: 'bold', color: '#fff', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, animation: 'slideIn 0.6s ease-out' }}>
            <Activity style={{ color: '#a78bfa' }} size={40} />
            Supply Chain Command Center
          </h1>
          <p style={{ color: '#c4b5fd', animation: 'slideIn 0.8s ease-out' }}>Real-time analytics & predictive insights • {timeRange} days</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px,1fr))', gap: 24, marginBottom: 32 }}>
          <KPICard title="Total Demand" value={animatedKPIs.totalDemand.toLocaleString()} icon={<Package />} color="#3b82f6"
            onClick={() => { setActiveSection('forecasts'); setTimeout(() => scrollToSection(forecastsRef), 100); }}
            hint="Click to view forecasts" delay={0} />
          <KPICard title="At-Risk Hospitals" value={animatedKPIs.atRiskHospitals} icon={<AlertTriangle />} color="#ef4444"
            onClick={() => setShowAtRiskModal(true)} hint="Click to view details" delay={0.1} />
          <KPICard title="Avg Lead Time" value={`${kpis.avgLeadTime} days`} icon={<Clock />} color="#f59e0b"
            onClick={() => { setActiveSection('shipments'); setTimeout(() => scrollToSection(shipmentsRef), 100); }}
            hint="Click to view shipments" delay={0.2} />
          <KPICard title="Optimization Score" value={`${animatedKPIs.optimizationScore}%`} icon={<TrendingUp />} color="#10b981"
            onClick={() => scrollToSection(optimizationRef)} hint="Click to view analysis" delay={0.3} />
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <SectionTab active={activeSection === 'forecasts'} onClick={() => setActiveSection('forecasts')}>📊 Demand Forecasts</SectionTab>
          <SectionTab active={activeSection === 'network'} onClick={() => setActiveSection('network')}>🗺️ Network Graph</SectionTab>
          <SectionTab active={activeSection === 'shipments'} onClick={() => setActiveSection('shipments')}>🚚 Shipments ({data?.shipments?.length ?? 0})</SectionTab>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: activeSection === 'network' ? '1fr' : '2fr 1fr', gap: 24, marginBottom: 24 }}>
          <div ref={forecastsRef}>
            {activeSection === 'forecasts' && (
              <GlassCard title="📊 Demand Forecasting">
                {/* ========== NEW: Product Selector ========== */}
                <ProductSelector
                  products={availableProducts}
                  selectedProduct={selectedProduct}
                  onSelectProduct={setSelectedProduct}
                />

                {/* ========== NEW: Product Summary ========== */}
                <ProductForecastSummary
                  data={data}
                  selectedProduct={selectedProduct}
                  timeRange={timeRange}
                />

                <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                  <TabButton active={viewMode === 'per-hospital'} onClick={() => setViewMode('per-hospital')}>Per Hospital</TabButton>
                  <TabButton active={viewMode === 'aggregated'} onClick={() => setViewMode('aggregated')}>Aggregated</TabButton>
                  <TabButton active={viewMode === 'by-product'} onClick={() => setViewMode('by-product')}>By Product</TabButton>
                </div>

                <select value={selectedHospital} onChange={e => setSelectedHospital(Number(e.target.value))}
                  style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', borderRadius: 8, padding: '8px 16px', marginBottom: 16, width: '100%' }}>
                  {data?.demand_forecast?.forecasts_by_hospital?.map((h, i) => (
                    <option key={h.hospital_id} value={i} style={{ background: '#1e293b' }}>{h.hospital_name}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[1, 7, 14, 30].map(d => (
                    <FilterButton key={d} active={timeRange === d} onClick={() => handleTimeRangeChange(d)} disabled={d > availableDays}>
                      {d === 1 ? 'Today' : `${d} days`}
                    </FilterButton>
                  ))}
                </div>

                <div style={{ height: 320, position: 'relative', marginTop: 24 }}>
                  {chartLoading && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(30,41,59,.9)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, borderRadius: 8 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-block', width: 48, height: 48, border: '3px solid rgba(139,92,246,.3)', borderTopColor: '#8b5cf6', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                        <p style={{ marginTop: 12, color: '#fff', fontSize: 14 }}>Updating...</p>
                      </div>
                    </div>
                  )}
                  {chartData.length === 0 ? (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <p style={{ color: 'rgba(255,255,255,.6)' }}>
                        {selectedProduct ? `No data for ${selectedProduct}` : 'No forecast data'}
                      </p>
                    </div>
                  ) : viewMode === 'by-product' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.1)" />
                        <XAxis dataKey="name" stroke="#fff" angle={-45} textAnchor="end" height={100} tick={{ fontSize: 12 }} />
                        <YAxis stroke="#fff" />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                        <Bar dataKey="quantity" fill="#8b5cf6" radius={[8, 8, 0, 0]} animationDuration={500} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.1)" />
                        <XAxis dataKey="date" stroke="#fff" />
                        <YAxis stroke="#fff" />
                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 12, maxHeight: 100, overflowY: 'auto' }} />
                        {viewMode === 'per-hospital' && chartData[0] && Object.keys(chartData[0])
                          .filter(k => k.startsWith('product') && !k.includes('_name'))
                          .map(key => {
                            const idx = parseInt(key.replace('product', '')) - 1;
                            const name = chartData[0][`${key}_name`] ?? key;
                            return <Line key={key} type="monotone" dataKey={key} stroke={productColors[idx % productColors.length]} strokeWidth={2} dot={{ r: 4 }} name={name} animationDuration={500} />;
                          })}
                        {viewMode === 'aggregated' && (
                          <Line type="monotone" dataKey="total" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 5 }} name={selectedProduct || "Total Demand"} animationDuration={500} />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </GlassCard>
            )}

            {activeSection === 'network' && (
              <GlassCard title="🗺️ Supply Chain Network - Horizontal Flow">
                <NetworkGraph data={data} alerts={alerts} />
              </GlassCard>
            )}

            {activeSection === 'shipments' && (
              <div ref={shipmentsRef}>
                <GlassCard title="🚚 Shipments Overview"><ShipmentsView shipments={shipments} /></GlassCard>
              </div>
            )}
          </div>

          {activeSection !== 'network' && (
            <GlassCard title="🚨 Ripple Alerts">
              <div style={{ marginBottom: 16 }}>
                <select value={alertFilter === 'all' ? 'all' : alertFilter}
                  onChange={e => setAlertFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', borderRadius: 8, padding: '6px 12px', width: '100%', fontSize: 13 }}>
                  <option value="all" style={{ background: '#1e293b' }}>All Hospitals ({data?.ripple_alerts?.length ?? 0} alerts)</option>
                  {data?.demand_forecast?.forecasts_by_hospital?.map((h) => {
                    const count = getAffectedHospitalAlerts(h.hospital_id).length;
                    return <option key={h.hospital_id} value={h.hospital_id} style={{ background: '#1e293b' }}>{h.hospital_name} ({count})</option>;
                  })}
                </select>
              </div>
              <div style={{ maxHeight: 500, overflowY: 'auto' }}>
                {alerts.red.map((a, i) => <AlertItem key={`red-${i}`} alert={a} type="red" index={i} />)}
                {alerts.yellow.map((a, i) => <AlertItem key={`yellow-${i}`} alert={a} type="yellow" index={i} />)}
                {alerts.green.map((a, i) => <AlertItem key={`green-${i}`} alert={a} type="green" index={i} />)}
                {alerts.red.length + alerts.yellow.length + alerts.green.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'rgba(255,255,255,.6)', padding: '32px 0' }}>
                    {alertFilter === 'all' ? 'No alerts' : 'No alerts for this hospital'}
                  </p>
                )}
              </div>
            </GlassCard>
          )}
        </div>

        <div ref={optimizationRef}>
          <GlassCard title="⚡ Optimization Analysis"><OptimizationAnalysis data={data} /></GlassCard>
        </div>
      </div>

      {showAtRiskModal && (
        <AtRiskHospitalsModal hospitals={atRiskHospitalsList} onClose={() => setShowAtRiskModal(false)} />
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
        @keyframes breathe { 0%, 100% { box-shadow: 0 0 20px rgba(239,68,68,0.5); } 50% { box-shadow: 0 0 40px rgba(239,68,68,0.8); } }
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        @keyframes flowParticle { from { offset-distance: 0%; opacity: 1; } to { offset-distance: 100%; opacity: 0; } }
      `}</style>
    </div>
  );
};

const ParticleBackground = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    const particleCount = 50;
    const symbols = ['💊', '⚕️', '🏥', '➕', '⭐'];
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
        opacity: Math.random() * 0.3 + 0.1,
        size: Math.random() * 10 + 10
      });
    }
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.font = `${p.size}px Arial`;
        ctx.globalAlpha = p.opacity;
        ctx.fillText(p.symbol, p.x, p.y);
      });
      requestAnimationFrame(animate);
    };
    animate();
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return <canvas ref={canvasRef} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1, opacity: 0.3 }} />;
};

const NetworkGraph = ({ data, alerts }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const minimapRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [filters, setFilters] = useState({
    showSuppliers: true,
    showManufacturers: true,
    showDistributors: true,
    showHospitals: true
  });
  const [alertLevel, setAlertLevel] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [transform, setTransform] = useState({ k: 1, x: 0, y: 0 });
  const [pathNodes, setPathNodes] = useState([]);
  const [highlightedPath, setHighlightedPath] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [showMinimap, setShowMinimap] = useState(true);
  const zoomBehaviorRef = useRef(null);
  const simulationRef = useRef(null);
  const nodesDataRef = useRef([]);
  const linksDataRef = useRef([]);

  // Search handling with horizontal layout
  useEffect(() => {
    if (!data) return;
    if (searchTerm.trim() === '') {
      setSearchResults([]);
      return;
    }
    const nodes = new Map();
    data.shipments?.forEach(s => {
      const fromKey = `${s.from_entity_type}-${s.from_entity_id}`;
      const toKey = `${s.to_entity_type}-${s.to_entity_id}`;
      if (!nodes.has(fromKey)) {
        nodes.set(fromKey, {
          id: fromKey,
          name: s.from_entity_name,
          type: s.from_entity_type,
          entityId: s.from_entity_id
        });
      }
      if (!nodes.has(toKey)) {
        nodes.set(toKey, {
          id: toKey,
          name: s.to_entity_name,
          type: s.to_entity_type,
          entityId: s.to_entity_id
        });
      }
    });
    const results = Array.from(nodes.values()).filter(n =>
      n.name.toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 10);
    setSearchResults(results);
  }, [searchTerm, data]);

  // Path finding algorithm (BFS)
  const findPath = useCallback((startId, endId, nodesArray, linksArray) => {
    const graph = new Map();
    linksArray.forEach(l => {
      const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
      const targetId = typeof l.target === 'object' ? l.target.id : l.target;
      if (!graph.has(sourceId)) graph.set(sourceId, []);
      if (!graph.has(targetId)) graph.set(targetId, []);
      graph.get(sourceId).push({ node: targetId, link: l });
      graph.get(targetId).push({ node: sourceId, link: l });
    });
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];
      if (current === endId) {
        return path;
      }
      const neighbors = graph.get(current) || [];
      for (const { node } of neighbors) {
        if (!visited.has(node)) {
          visited.add(node);
          queue.push([...path, node]);
        }
      }
    }
    return null;
  }, []);

  // Handle node click for path highlighting
  const handleNodeClick = useCallback((nodeId) => {
    if (pathNodes.length === 0) {
      setPathNodes([nodeId]);
    } else if (pathNodes.length === 1) {
      if (pathNodes[0] === nodeId) {
        setPathNodes([]);
        setHighlightedPath(null);
      } else {
        const path = findPath(pathNodes[0], nodeId, nodesDataRef.current, linksDataRef.current);
        if (path) {
          setHighlightedPath(path);
          setPathNodes([]);
        } else {
          alert('No path found between these nodes');
          setPathNodes([]);
        }
      }
    } else {
      setPathNodes([nodeId]);
      setHighlightedPath(null);
    }
  }, [pathNodes, findPath]);

  // Export graph as PNG or SVG
  const exportGraph = (format) => {
    const svg = svgRef.current;
    if (!svg) return;
    if (format === 'svg') {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'supply-chain-network.svg';
      link.click();
      URL.revokeObjectURL(url);
    } else if (format === 'png') {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        canvas.width = 1200;
        canvas.height = 700;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.drawImage(img, 0, 0);

        canvas.toBlob(blob => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'supply-chain-network.png';
          link.click();
          URL.revokeObjectURL(url);
        });
      };

      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
    }
  };

  // Zoom controls
  const handleZoom = (direction) => {
    if (!zoomBehaviorRef.current || !svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const currentTransform = d3.zoomTransform(svg.node());
    const scaleFactor = direction === 'in' ? 1.3 : 0.7;
    const newK = Math.max(0.3, Math.min(3, currentTransform.k * scaleFactor));

    svg.transition().duration(300).call(
      zoomBehaviorRef.current.transform,
      d3.zoomIdentity.translate(currentTransform.x, currentTransform.y).scale(newK)
    );
  };

  useEffect(() => {
    if (!data || !svgRef.current) return;
    const width = 1200;
    const height = 700;
    const nodes = new Map();
    const links = [];
    data.shipments?.forEach(s => {
      const fromKey = `${s.from_entity_type}-${s.from_entity_id}`;
      const toKey = `${s.to_entity_type}-${s.to_entity_id}`;
      if (!nodes.has(fromKey)) {
        nodes.set(fromKey, {
          id: fromKey,
          name: s.from_entity_name,
          type: s.from_entity_type,
          entityId: s.from_entity_id
        });
      }
      if (!nodes.has(toKey)) {
        nodes.set(toKey, {
          id: toKey,
          name: s.to_entity_name,
          type: s.to_entity_type,
          entityId: s.to_entity_id
        });
      }
      links.push({
        source: fromKey,
        target: toKey,
        status: s.status,
        product: s.product_name,
        quantity: s.quantity
      });
    });
    let nodesArray = Array.from(nodes.values()).filter(n => {
      if (n.type === 'supplier' && !filters.showSuppliers) return false;
      if (n.type === 'manufacturer' && !filters.showManufacturers) return false;
      if (n.type === 'distributor' && !filters.showDistributors) return false;
      if (n.type === 'hospital' && !filters.showHospitals) return false;
      if (searchTerm && !n.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    });

    //
    // Build an alert map that:
    //  - marks direct affected nodes (supplier/manufacturer/distributor/hospital)
    //  - **propagates** upstream alerts to hospitals that receive shipments from the affected upstream entity
    //
    const alertMap = new Map();
    const fullAlerts = data?.ripple_alerts || [];

    fullAlerts.forEach(a => {
      const level = (a.impact_score ?? 0) >= 0.7 || a.priority === 3 ? 'critical'
        : (a.impact_score ?? 0) >= 0.4 || a.priority === 2 ? 'warning'
        : 'info';

      // direct entity key
      const directKey = `${a.affected_entity_type}-${a.affected_entity_id}`;
      // if alert level passes the requested alertLevel filter, add it
      if (alertLevel === 'critical' && level !== 'critical') {
        // skip
      } else if (alertLevel === 'warning' && level === 'info') {
        // skip
      } else {
        // set direct
        if (!alertMap.has(directKey)) {
          alertMap.set(directKey, level);
        } else {
          // escalate if needed
          const existing = alertMap.get(directKey);
          if (existing !== 'critical' && level === 'critical') alertMap.set(directKey, level);
        }

        // propagate to hospitals that receive shipments from this affected upstream entity
        if (['supplier', 'manufacturer', 'distributor'].includes(a.affected_entity_type)) {
          const affectedId = a.affected_entity_id;
          data.shipments?.forEach(s => {
            if (s.from_entity_id === affectedId && s.to_entity_type === 'hospital') {
              const hospKey = `hospital-${s.to_entity_id}`;
              if (!alertMap.has(hospKey)) {
                alertMap.set(hospKey, level);
              } else {
                const existing = alertMap.get(hospKey);
                if (existing !== 'critical' && level === 'critical') alertMap.set(hospKey, level);
              }
            }
          });
        }
      }
    });

    if (alertLevel !== 'all') {
      nodesArray = nodesArray.filter(n => alertMap.has(n.id));
    }

    const visibleNodeIds = new Set(nodesArray.map(n => n.id));
    const filteredLinks = links.filter(l =>
      visibleNodeIds.has(typeof l.source === 'object' ? l.source.id : l.source) &&
      visibleNodeIds.has(typeof l.target === 'object' ? l.target.id : l.target)
    );

    nodesDataRef.current = nodesArray;
    linksDataRef.current = filteredLinks;

    d3.select(svgRef.current).selectAll('*').remove();
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [0, 0, width, height]);
    const g = svg.append('g');
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setTransform({ k: event.transform.k, x: event.transform.x, y: event.transform.y });
        updateMinimap(event.transform);
      });
    svg.call(zoom);
    zoomBehaviorRef.current = zoom;
    svg.append('defs').selectAll('marker')
      .data(['delivered', 'delayed', 'in_transit'])
      .enter().append('marker')
      .attr('id', d => `arrow-${d}`)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 30)
      .attr('refY', 0)
      .attr('markerWidth', 8)
      .attr('markerHeight', 8)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', d => d === 'delivered' ? '#10b981' : d === 'delayed' ? '#ef4444' : '#3b82f6');

    const simulation = d3.forceSimulation(nodesArray)
      .force('link', d3.forceLink(filteredLinks).id(d => d.id).distance(200))
      .force('charge', d3.forceManyBody().strength(-1200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => d.type === 'hospital' ? 40 : 35))
      .force('x', d3.forceX().strength(0.3).x(d => {
        if (d.type === 'hospital') return width * 0.85;
        if (d.type === 'distributor') return width * 0.55;
        if (d.type === 'manufacturer') return width * 0.35;
        return width * 0.15;
      }))
      .force('y', d3.forceY().strength(0.05).y(height / 2));
    simulationRef.current = simulation;

    const link = g.append('g')
      .selectAll('line')
      .data(filteredLinks)
      .enter().append('line')
      .attr('stroke', d => {
        if (highlightedPath) {
          const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
          const targetId = typeof d.target === 'object' ? d.target.id : d.target;
          const isInPath = highlightedPath.some((nodeId, idx) =>
            idx < highlightedPath.length - 1 &&
            ((highlightedPath[idx] === sourceId && highlightedPath[idx + 1] === targetId) ||
             (highlightedPath[idx] === targetId && highlightedPath[idx + 1] === sourceId))
          );
          return isInPath ? '#fbbf24' : 'rgba(100,100,100,0.2)';
        }
        return d.status === 'delivered' ? '#10b981' : d.status === 'delayed' ? '#ef4444' : '#3b82f6';
      })
      .attr('stroke-width', d => {
        if (highlightedPath) {
          const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
          const targetId = typeof d.target === 'object' ? d.target.id : d.target;
          const isInPath = highlightedPath.some((nodeId, idx) =>
            idx < highlightedPath.length - 1 &&
            ((highlightedPath[idx] === sourceId && highlightedPath[idx + 1] === targetId) ||
             (highlightedPath[idx] === targetId && highlightedPath[idx + 1] === sourceId))
          );
          return isInPath ? 4 : 1;
        }
        return 2;
      })
      .attr('stroke-opacity', d => {
        if (highlightedPath) {
          const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
          const targetId = typeof d.target === 'object' ? d.target.id : d.target;
          const isInPath = highlightedPath.some((nodeId, idx) =>
            idx < highlightedPath.length - 1 &&
            ((highlightedPath[idx] === sourceId && highlightedPath[idx + 1] === targetId) ||
             (highlightedPath[idx] === targetId && highlightedPath[idx + 1] === sourceId))
          );
          return isInPath ? 1 : 0.2;
        }
        return 0.6;
      })
      .attr('marker-end', d => `url(#arrow-${d.status})`);

    // Animated flow particles
    if (filteredLinks.length > 0 && filteredLinks.length < 50) {
      const particleGroup = g.append('g').attr('class', 'particles');

      const animateParticles = () => {
        const particles = particleGroup.selectAll('circle').data(filteredLinks.slice(0, 20));

        particles.enter()
          .append('circle')
          .attr('r', 3)
          .attr('fill', d => d.status === 'delivered' ? '#10b981' : d.status === 'delayed' ? '#ef4444' : '#3b82f6')
          .merge(particles)
          .attr('opacity', 0.8)
          .transition()
          .duration(3000)
          .ease(d3.easeLinear)
          .attrTween('cx', d => {
            return t => {
              const source = d.source;
              const target = d.target;
              return source.x + (target.x - source.x) * t;
            };
          })
          .attrTween('cy', d => {
            return t => {
              const source = d.source;
              const target = d.target;
              return source.y + (target.y - source.y) * t;
            };
          })
          .attr('opacity', 0)
          .on('end', function() { d3.select(this).remove(); });
      };
      const particleInterval = setInterval(() => {
        if (simulation.alpha() < 0.05) {
          animateParticles();
        }
      }, 1000);
      // clean up on unmount/refresh
      return () => clearInterval(particleInterval);
    }

    const node = g.append('g')
      .selectAll('g')
      .data(nodesArray)
      .enter().append('g')
      .style('cursor', 'pointer')
      .call(d3.drag()
        .on('start', dragStarted)
        .on('drag', dragged)
        .on('end', dragEnded));

    node.append('circle')
      .attr('r', d => d.type === 'hospital' ? 32 : 24)
      .attr('fill', d => {
        // priority: highlighted path -> path selected -> alertMap level -> default neutral color
        if (highlightedPath && highlightedPath.includes(d.id)) {
          return '#fbbf24';
        }
        if (pathNodes.includes(d.id)) {
          return '#a78bfa';
        }
        const level = alertMap.get(d.id);
        if (level === 'critical') return '#ef4444';
        if (level === 'warning') return '#f59e0b';
        // default colors (changed hospital default from red to neutral)
        return d.type === 'hospital' ? '#8b5cf6' :
               d.type === 'supplier' ? '#3b82f6' :
               d.type === 'manufacturer' ? '#10b981' : '#f59e0b';
      })
      .attr('stroke', d => {
        if (highlightedPath && highlightedPath.includes(d.id)) return '#fbbf24';
        if (pathNodes.includes(d.id)) return '#a78bfa';
        return '#fff';
      })
      .attr('stroke-width', d => {
        if (highlightedPath && highlightedPath.includes(d.id)) return 5;
        if (pathNodes.includes(d.id)) return 4;
        return 3;
      })
      .style('filter', d => {
        if (highlightedPath && highlightedPath.includes(d.id)) {
          return 'drop-shadow(0 0 12px rgba(251,191,36,0.9))';
        }
        if (alertMap.get(d.id) === 'critical') {
          return 'drop-shadow(0 0 18px rgba(239,68,68,0.9))';
        }
        return 'none';
      });

    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', 7)
      .attr('font-size', d => d.type === 'hospital' ? '28px' : '22px')
      .text(d => d.type === 'hospital' ? '🏥' :
               d.type === 'supplier' ? '🏭' :
               d.type === 'manufacturer' ? '🏭' : '🚚');

    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', d => d.type === 'hospital' ? 50 : 42)
      .attr('font-size', '12px')
      .attr('fill', '#fff')
      .attr('font-weight', 'bold')
      .text(d => d.name.length > 12 ? d.name.substring(0, 12) + '...' : d.name);

    node.on('mouseover', function(event, d) {
      d3.select(this).select('circle')
        .transition().duration(200)
        .attr('r', d.type === 'hospital' ? 38 : 28)
        .attr('stroke-width', 5);
    })
    .on('mouseout', function(event, d) {
      d3.select(this).select('circle')
        .transition().duration(200)
        .attr('r', d.type === 'hospital' ? 32 : 24)
        .attr('stroke-width', d => {
          if (highlightedPath && highlightedPath.includes(d.id)) return 5;
          if (pathNodes.includes(d.id)) return 4;
          return 3;
        });
    })
    .on('click', (event, d) => {
      event.stopPropagation();
      handleNodeClick(d.id);

      // collect node shipments (same as before)
      const nodeShipments = data.shipments?.filter(s =>
        (s.from_entity_id === d.entityId && s.from_entity_type === d.type) ||
        (s.to_entity_id === d.entityId && s.to_entity_type === d.type)
      ) || [];

      // gather alerts directly affecting this node
      const rawAlerts = data?.ripple_alerts || [];

      // compute node alerts: direct alerts + upstream alerts that affect this node via shipments
      const nodeAlerts = rawAlerts.filter(a => {
        // direct match
        if (a.affected_entity_id === d.entityId && a.affected_entity_type === d.type) return true;
        // upstream: alert on supplier/manufacturer/distributor which sends shipments to this hospital
        if (d.type === 'hospital' && ['supplier', 'manufacturer', 'distributor'].includes(a.affected_entity_type)) {
          // find shipments from affected upstream to this hospital
          return data.shipments?.some(s =>
            s.from_entity_id === a.affected_entity_id &&
            s.to_entity_type === 'hospital' &&
            s.to_entity_id === d.entityId
          );
        }
        return false;
      });

      setSelectedNode({ ...d, shipments: nodeShipments, alerts: nodeAlerts });
    });

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);
      node.attr('transform', d => `translate(${d.x},${d.y})`);

      updateMinimap(d3.zoomTransform(svg.node()));
    });

    function dragStarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }
    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }
    function dragEnded(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    const updateMinimap = (transform) => {
      if (!minimapRef.current || !showMinimap) return;

      const minimapSvg = d3.select(minimapRef.current);
      minimapSvg.selectAll('*').remove();

      const minimapWidth = 200;
      const minimapHeight = 140;
      const scale = 0.15;

      minimapSvg.attr('width', minimapWidth).attr('height', minimapHeight);

      const minimapG = minimapSvg.append('g').attr('transform', `scale(${scale})`);

      minimapG.selectAll('line')
        .data(filteredLinks)
        .enter().append('line')
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y)
        .attr('stroke', '#666')
        .attr('stroke-width', 2);

      minimapG.selectAll('circle')
        .data(nodesArray)
        .enter().append('circle')
        .attr('cx', d => d.x)
        .attr('cy', d => d.y)
        .attr('r', 8)
        .attr('fill', d => {
          const level = alertMap.get(d.id);
          if (level === 'critical') return '#ef4444';
          if (level === 'warning') return '#f59e0b';
          return d.type === 'hospital' ? '#8b5cf6' :
                 d.type === 'supplier' ? '#3b82f6' :
                 d.type === 'manufacturer' ? '#10b981' : '#f59e0b';
        });

      const viewportWidth = width / transform.k;
      const viewportHeight = height / transform.k;
      const viewportX = -transform.x / transform.k;
      const viewportY = -transform.y / transform.k;

      minimapSvg.append('rect')
        .attr('x', viewportX * scale)
        .attr('y', viewportY * scale)
        .attr('width', viewportWidth * scale)
        .attr('height', viewportHeight * scale)
        .attr('fill', 'none')
        .attr('stroke', '#fbbf24')
        .attr('stroke-width', 2);
    };

    const resetZoom = () => {
      svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity);
    };
    containerRef.current.resetZoom = resetZoom;

    // cleanup: stop simulation on effect rerun/unmount
    return () => {
      simulation.stop();
    };
  }, [data, alerts, filters, alertLevel, searchTerm, highlightedPath, pathNodes, showMinimap, handleNodeClick]);

  const toggleFilter = (key) => {
    setFilters(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const handleReset = () => {
    if (containerRef.current?.resetZoom) {
      containerRef.current.resetZoom();
    }
    setHighlightedPath(null);
    setPathNodes([]);
  };
  const clearPath = () => {
    setHighlightedPath(null);
    setPathNodes([]);
  };
  const focusOnNode = (nodeId) => {
    const node = nodesDataRef.current.find(n => n.id === nodeId);
    if (!node || !zoomBehaviorRef.current || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const scale = 1.5;
    const x = 600 - node.x * scale;
    const y = 350 - node.y * scale;

    svg.transition().duration(750).call(
      zoomBehaviorRef.current.transform,
      d3.zoomIdentity.translate(x, y).scale(scale)
    );

    setSearchTerm('');
    setSearchResults([]);
  };
  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <input
            type="text"
            placeholder="🔍 Search entities..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 14px',
              background: 'rgba(255,255,255,.1)',
              border: '1px solid rgba(255,255,255,.2)',
              borderRadius: 8,
              color: '#fff',
              fontSize: 14
            }}
          />
          {searchResults.length > 0 && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              marginTop: 4,
              background: 'rgba(30,41,59,.95)',
              border: '1px solid rgba(139,92,246,.4)',
              borderRadius: 8,
              padding: 8,
              maxHeight: 120,
              overflowY: 'auto',
              overflowX: 'auto',
              zIndex: 100,
              backdropFilter: 'blur(10px)',
              display: 'flex',
              flexDirection: 'row',
              gap: 8,
              flexWrap: 'nowrap'
            }}>
              {searchResults.map((result, idx) => (
                <button
                  key={idx}
                  onClick={() => focusOnNode(result.id)}
                  style={{
                    padding: '8px 12px',
                    background: 'rgba(139,92,246,.2)',
                    border: '1px solid rgba(139,92,246,.4)',
                    borderRadius: 6,
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,.4)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}
                >
                  {result.type === 'hospital' ? '🏥' : result.type === 'distributor' ? '🚚' : '🏭'} {result.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => handleZoom('in')} style={{
            padding: '10px',
            background: 'rgba(139,92,246,.2)',
            border: '1px solid rgba(139,92,246,.4)',
            borderRadius: 8,
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            transition: 'all 0.3s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,.3)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}>
            <ZoomIn size={18} />
          </button>

          <button onClick={() => handleZoom('out')} style={{
            padding: '10px',
            background: 'rgba(139,92,246,.2)',
            border: '1px solid rgba(139,92,246,.4)',
            borderRadius: 8,
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            transition: 'all 0.3s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,.3)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}>
            <ZoomOut size={18} />
          </button>
          <button onClick={handleReset} style={{
            padding: '10px 16px',
            background: 'rgba(139,92,246,.2)',
            border: '1px solid rgba(139,92,246,.4)',
            borderRadius: 8,
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 14,
            fontWeight: 500,
            transition: 'all 0.3s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,.3)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,.2)'}>
            <RotateCcw size={16} /> Reset
          </button>
          <button onClick={() => setShowMinimap(!showMinimap)} style={{
            padding: '10px 16px',
            background: showMinimap ? 'rgba(139,92,246,.3)' : 'rgba(139,92,246,.2)',
            border: '1px solid rgba(139,92,246,.4)',
            borderRadius: 8,
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 14,
            fontWeight: 500,
            transition: 'all 0.3s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,.4)'}
          onMouseLeave={e => e.currentTarget.style.background = showMinimap ? 'rgba(139,92,246,.3)' : 'rgba(139,92,246,.2)'}>
            <Maximize2 size={16} /> Map
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer', padding: '6px 12px', background: filters.showSuppliers ? 'rgba(59,130,246,.2)' : 'transparent', borderRadius: 8, border: '1px solid rgba(59,130,246,.3)' }}>
          <input type="checkbox" checked={filters.showSuppliers} onChange={() => toggleFilter('showSuppliers')} />
          🏭 Suppliers
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer', padding: '6px 12px', background: filters.showManufacturers ? 'rgba(16,185,129,.2)' : 'transparent', borderRadius: 8, border: '1px solid rgba(16,185,129,.3)' }}>
          <input type="checkbox" checked={filters.showManufacturers} onChange={() => toggleFilter('showManufacturers')} />
          🏭 Manufacturers
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer', padding: '6px 12px', background: filters.showDistributors ? 'rgba(245,158,11,.2)' : 'transparent', borderRadius: 8, border: '1px solid rgba(245,158,11,.3)' }}>
          <input type="checkbox" checked={filters.showDistributors} onChange={() => toggleFilter('showDistributors')} />
          🚚 Distributors
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer', padding: '6px 12px', background: filters.showHospitals ? 'rgba(239,68,68,.2)' : 'transparent', borderRadius: 8, border: '1px solid rgba(239,68,68,.3)' }}>
          <input type="checkbox" checked={filters.showHospitals} onChange={() => toggleFilter('showHospitals')} />
          🏥 Hospitals
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', background: 'rgba(0,0,0,.2)', padding: '8px 12px', borderRadius: 8, flexWrap: 'wrap' }}>
        <span style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>Alert Level:</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer' }}>
          <input type="radio" name="alertLevel" checked={alertLevel === 'all'} onChange={() => setAlertLevel('all')} />
          All
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer' }}>
          <input type="radio" name="alertLevel" checked={alertLevel === 'critical'} onChange={() => setAlertLevel('critical')} />
          Critical Only
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontSize: 13, cursor: 'pointer' }}>
          <input type="radio" name="alertLevel" checked={alertLevel === 'warning'} onChange={() => setAlertLevel('warning')} />
          Warning+
        </label>

        {(highlightedPath || pathNodes.length > 0) && (
          <>
            <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,.3)', margin: '0 8px' }} />
            <button onClick={clearPath} style={{
              padding: '6px 12px',
              background: 'rgba(251,191,36,.2)',
              border: '1px solid rgba(251,191,36,.4)',
              borderRadius: 6,
              color: '#fbbf24',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}>
              <X size={14} /> Clear Path
            </button>
            {pathNodes.length === 1 && (
              <span style={{ color: '#a78bfa', fontSize: 12, fontWeight: 600 }}>
                Select another node to find path
              </span>
            )}
            {highlightedPath && (
              <span style={{ color: '#fbbf24', fontSize: 12, fontWeight: 600 }}>
                Path: {highlightedPath.length} nodes
              </span>
            )}
          </>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button onClick={() => exportGraph('png')} style={{
            padding: '6px 12px',
            background: 'rgba(16,185,129,.2)',
            border: '1px solid rgba(16,185,129,.4)',
            borderRadius: 6,
            color: '#10b981',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}>
            <Download size={14} /> SVG
          </button>
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 12, background: 'rgba(0,0,0,.2)', padding: '10px 14px', borderRadius: 8 }}>
        <span style={{ fontWeight: 600 }}>Flow: 🏭 Suppliers → 🏭 Manufacturers → 🚚 Distributors → 🏥 Hospitals</span>
        <span style={{ marginLeft: 'auto' }}>🟢 Healthy | 🟡 Warning | 🔴 Critical</span>
      </div>

      <div style={{ background: 'rgba(0,0,0,.4)', borderRadius: 12, overflow: 'hidden', position: 'relative', border: '2px solid rgba(139,92,246,.3)' }}>
        <svg ref={svgRef} style={{ width: '100%', height: 700, display: 'block', background: 'rgba(0,0,0,.2)' }} />

        {showMinimap && (
          <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(30,41,59,.95)', padding: 8, borderRadius: 8, border: '1px solid rgba(139,92,246,.4)', backdropFilter: 'blur(10px)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: '#fff', fontWeight: 600 }}>Navigator</span>
                <button onClick={() => setShowMinimap(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,.6)', cursor: 'pointer', padding: 0, fontSize: 16 }}>×</button>
              </div>
              <svg ref={minimapRef} style={{ display: 'block', border: '1px solid rgba(139,92,246,.3)', borderRadius: 4 }} />
          </div>
        )}

        <div style={{ position: 'absolute', bottom: 16, right: 16, background: 'rgba(30,41,59,.9)', padding: '8px 12px', borderRadius: 8, fontSize: 12, color: 'rgba(255,255,255,.8)', border: '1px solid rgba(255,255,255,.2)' }}>
          Zoom: {transform.k.toFixed(2)}x | Scroll to zoom • Drag to pan
        </div>
      </div>

      <p style={{ marginTop: 12, fontSize: 12, color: 'rgba(255,255,255,.6)', fontStyle: 'italic', textAlign: 'center' }}>
        💡 Click 2 nodes to highlight path • Scroll wheel to zoom • Drag canvas to pan • Drag nodes to rearrange • Click nodes for details • Animated flow particles
      </p>
      {selectedNode && (
        <NodeDetailsModal node={selectedNode} onClose={() => setSelectedNode(null)} />
      )}
    </div>
  );
};

const NodeDetailsModal = ({ node, onClose }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.8)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 24, animation: 'fadeIn 0.3s ease-out' }} onClick={onClose}>
    <div style={{ background: 'linear-gradient(135deg, #1e293b, #7e22ce)', borderRadius: 16, padding: 28, maxWidth: 600, width: '100%', maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 25px 80px rgba(0,0,0,.8)', border: '2px solid rgba(139,92,246,.4)', animation: 'slideIn 0.4s ease-out' }} onClick={e => e.stopPropagation()}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 20 }}>
        <h3 style={{ color: '#fff', fontSize: 22, fontWeight: 'bold', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          {node.type === 'hospital' ? '🏥' : node.type === 'distributor' ? '🚚' : '🏭'}
          {node.name}
        </h3>
        <button onClick={onClose}
          style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 8, padding: 8, color: '#fff', cursor: 'pointer', transition: 'all 0.3s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.25)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,.15)'}>
          <X size={20} />
        </button>
      </div>

      <div style={{ color: 'rgba(255,255,255,.9)', fontSize: 14, lineHeight: 1.7 }}>
        <div style={{ marginBottom: 16, padding: 14, background: 'rgba(139,92,246,.2)', borderRadius: 10, border: '1px solid rgba(139,92,246,.4)' }}>
          <p style={{ margin: '6px 0' }}><strong>Type:</strong> {node.type}</p>
          <p style={{ margin: '6px 0' }}><strong>ID:</strong> {node.entityId}</p>
          <p style={{ margin: '6px 0' }}>
            <strong>Status:</strong>{' '}
            {node.alerts?.some(a => (a.impact_score ?? 0) >= 0.7) ?
              <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: 16 }}>🔴 CRITICAL</span> :
              node.alerts?.length > 0 ?
              <span style={{ color: '#f59e0b', fontWeight: 'bold', fontSize: 16 }}>🟡 WARNING</span> :
              <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: 16 }}>🟢 HEALTHY</span>
            }
          </p>
        </div>
        {node.alerts && node.alerts.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>
              🚨 Active Alerts: {node.alerts.length}
            </h4>
            <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {node.alerts.map((alert, idx) => (
                <div key={idx} style={{
                  background: (alert.impact_score ?? 0) >= 0.7 ? 'rgba(239,68,68,.2)' : 'rgba(245,158,11,.2)',
                  border: `2px solid ${(alert.impact_score ?? 0) >= 0.7 ? 'rgba(239,68,68,.5)' : 'rgba(245,158,11,.5)'}`,
                  borderRadius: 8,
                  padding: 10,
                  fontSize: 13
                }}>
                  <p style={{ margin: 0, fontWeight: 600, color: '#fff' }}>{alert.alert_message || 'Supply chain disruption'}</p>
                  <p style={{ margin: '6px 0 0 0', color: 'rgba(255,255,255,.8)' }}>Impact: <strong>{((alert.impact_score ?? 0) * 100).toFixed(0)}%</strong></p>
                </div>
              ))}
            </div>
          </div>
        )}
        {node.shipments && node.shipments.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>
              📦 Shipments: {node.shipments.length}
            </h4>
            <div style={{ maxHeight: 250, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {node.shipments.slice(0, 15).map((ship, idx) => (
                <div key={idx} style={{
                  background: 'rgba(59,130,246,.15)',
                  border: '1px solid rgba(59,130,246,.4)',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 13
                }}>
                  <p style={{ margin: 0, fontWeight: 600, color: '#fff', fontSize: 14 }}>
                    {ship.to_entity_type === node.type ? '⬅️' : '➡️'} {ship.product_name}
                  </p>
                  <p style={{ margin: '6px 0 0 0', color: 'rgba(255,255,255,.85)' }}>
                    {ship.to_entity_type === node.type ?
                      `From: ${ship.from_entity_name}` :
                      `To: ${ship.to_entity_name}`}
                  </p>
                  <p style={{ margin: '6px 0 0 0', color: 'rgba(255,255,255,.75)' }}>
                    Qty: <strong>{ship.quantity}</strong> | Status:{' '}
                    <span style={{
                      color: ship.status === 'delivered' ? '#10b981' : ship.status === 'delayed' ? '#ef4444' : '#3b82f6',
                      fontWeight: 'bold'
                    }}>
                      {ship.status.toUpperCase()}
                    </span>
                  </p>
                  {ship.status === 'delayed' && (
                    <p style={{ margin: '6px 0 0 0', color: '#ef4444', fontSize: 12, fontWeight: 600 }}>
                      ⚠️ Expected: {ship.expected_delivery_date}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {node.type === 'hospital' && node.shipments && (
          <div style={{
            marginTop: 18,
            padding: 14,
            background: 'rgba(139,92,246,.15)',
            borderRadius: 10,
            border: '1px solid rgba(139,92,246,.4)'
          }}>
            <h4 style={{ color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>
              💊 Product Status
            </h4>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,.85)' }}>
              {node.shipments.filter(s => s.status === 'delayed').length > 0 ? (
                node.shipments
                  .filter(s => s.status === 'delayed')
                  .slice(0, 5)
                  .map((s, idx) => (
                    <p key={idx} style={{ margin: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'rgba(239,68,68,.1)', borderRadius: 6 }}>
                      <span>• {s.product_name}</span>
                      <span style={{
                        background: 'rgba(239,68,68,.3)',
                        color: '#fff',
                        padding: '3px 10px',
                        borderRadius: 5,
                        fontSize: 11,
                        fontWeight: 'bold'
                      }}>
                        AT RISK
                      </span>
                    </p>
                  ))
              ) : (
                <p style={{ margin: 0, color: 'rgba(255,255,255,.7)', textAlign: 'center', padding: '12px 0' }}>✅ All products on track</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);

export default PremiumDashboard;