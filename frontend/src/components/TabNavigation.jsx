import React, { useState } from 'react';
import { Building2, Factory, Truck, Hospital, Package, MapPin } from 'lucide-react';

const TabNavigation = ({ data, darkMode = false }) => {
  const [activeEntity, setActiveEntity] = useState('all');

  if (!data) return null;

  // Extract unique entities from shipments
  const suppliers = new Set();
  const manufacturers = new Set();
  const distributors = new Set();
  const hospitals = new Set();

  data.shipments?.forEach(shipment => {
    if (shipment.from_entity_type === 'supplier') {
      suppliers.add(JSON.stringify({ id: shipment.from_entity_id, name: shipment.from_entity_name }));
    } else if (shipment.from_entity_type === 'manufacturer') {
      manufacturers.add(JSON.stringify({ id: shipment.from_entity_id, name: shipment.from_entity_name }));
    } else if (shipment.from_entity_type === 'distributor') {
      distributors.add(JSON.stringify({ id: shipment.from_entity_id, name: shipment.from_entity_name }));
    }

    if (shipment.to_entity_type === 'hospital') {
      hospitals.add(JSON.stringify({ id: shipment.to_entity_id, name: shipment.to_entity_name }));
    } else if (shipment.to_entity_type === 'distributor') {
      distributors.add(JSON.stringify({ id: shipment.to_entity_id, name: shipment.to_entity_name }));
    }
  });

  const entityCounts = {
    suppliers: suppliers.size,
    manufacturers: manufacturers.size,
    distributors: distributors.size,
    hospitals: hospitals.size
  };

  const tabs = [
    { id: 'all', label: 'All Entities', icon: Package, count: data.shipments?.length || 0 },
    { id: 'suppliers', label: 'Suppliers', icon: Building2, count: entityCounts.suppliers },
    { id: 'manufacturers', label: 'Manufacturers', icon: Factory, count: entityCounts.manufacturers },
    { id: 'distributors', label: 'Distributors', icon: Truck, count: entityCounts.distributors },
    { id: 'hospitals', label: 'Hospitals', icon: Hospital, count: entityCounts.hospitals }
  ];

  const cardClass = darkMode 
    ? 'bg-gray-800 border-gray-700' 
    : 'bg-white border-gray-200';

  const textClass = darkMode ? 'text-gray-200' : 'text-gray-800';

  // Filter shipments based on active entity
  const getFilteredShipments = () => {
    if (activeEntity === 'all') return data.shipments || [];
    
    return data.shipments?.filter(shipment => {
      return shipment.from_entity_type === activeEntity || shipment.to_entity_type === activeEntity;
    }) || [];
  };

  const filteredShipments = getFilteredShipments();

  // Get entity list
  const getEntityList = () => {
    if (activeEntity === 'all') return [];
    
    const entitySet = activeEntity === 'suppliers' ? suppliers :
                      activeEntity === 'manufacturers' ? manufacturers :
                      activeEntity === 'distributors' ? distributors :
                      hospitals;
    
    return Array.from(entitySet).map(e => JSON.parse(e));
  };

  const entities = getEntityList();

  return (
    <div className={`${cardClass} rounded-xl shadow-lg border overflow-hidden`}>
      {/* Tab Navigation */}
      <div className={`flex overflow-x-auto border-b ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveEntity(tab.id)}
            className={`flex items-center gap-3 px-6 py-4 font-semibold transition-all whitespace-nowrap ${
              activeEntity === tab.id
                ? 'border-b-4 border-blue-600 text-blue-600 bg-blue-50 dark:bg-blue-900/30'
                : darkMode 
                  ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            <span>{tab.label}</span>
            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
              activeEntity === tab.id
                ? 'bg-blue-600 text-white'
                : darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-700'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="p-6">
        {/* Entity List View */}
        {activeEntity !== 'all' ? (
          <div>
            <h3 className={`text-xl font-bold ${textClass} mb-4 flex items-center gap-2`}>
              <MapPin className="w-6 h-6 text-blue-600" />
              {activeEntity.charAt(0).toUpperCase() + activeEntity.slice(1)} ({entities.length})
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {entities.map((entity, index) => {
                const entityShipments = filteredShipments.filter(s => 
                  (s.from_entity_id === entity.id && s.from_entity_type === activeEntity) ||
                  (s.to_entity_id === entity.id && s.to_entity_type === activeEntity)
                );
                const delayedCount = entityShipments.filter(s => s.status === 'delayed').length;

                return (
                  <div
                    key={index}
                    className={`${cardClass} p-4 rounded-lg border-2 hover:border-blue-500 transition-all cursor-pointer`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className={`font-semibold ${textClass} text-lg`}>{entity.name}</h4>
                      {delayedCount > 0 && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full">
                          {delayedCount} delayed
                        </span>
                      )}
                    </div>
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Total Shipments:</span>
                        <span className="font-semibold text-blue-600">{entityShipments.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>On Time:</span>
                        <span className="font-semibold text-green-600">
                          {entityShipments.filter(s => s.status === 'on_time' || s.status === 'delivered').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>In Transit:</span>
                        <span className="font-semibold text-yellow-600">
                          {entityShipments.filter(s => s.status === 'in_transit').length}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Filtered Shipments Table */}
            <h3 className={`text-xl font-bold ${textClass} mb-4`}>
              Related Shipments ({filteredShipments.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={darkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                  <tr>
                    <th className={`text-left p-3 ${textClass}`}>Product</th>
                    <th className={`text-left p-3 ${textClass}`}>From</th>
                    <th className={`text-left p-3 ${textClass}`}>To</th>
                    <th className={`text-left p-3 ${textClass}`}>Quantity</th>
                    <th className={`text-left p-3 ${textClass}`}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShipments.slice(0, 10).map((shipment, index) => (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                      <td className={`p-3 ${textClass}`}>{shipment.product_name}</td>
                      <td className={`p-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
                        {shipment.from_entity_name}
                      </td>
                      <td className={`p-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
                        {shipment.to_entity_name}
                      </td>
                      <td className={`p-3 ${textClass} font-semibold`}>{shipment.quantity}</td>
                      <td className="p-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          shipment.status === 'on_time' ? 'bg-green-100 text-green-800' :
                          shipment.status === 'delayed' ? 'bg-red-100 text-red-800' :
                          shipment.status === 'in_transit' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {shipment.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredShipments.length > 10 && (
                <div className={`text-center p-4 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Showing 10 of {filteredShipments.length} shipments
                </div>
              )}
            </div>
          </div>
        ) : (
          /* All Entities Summary */
          <div>
            <h3 className={`text-xl font-bold ${textClass} mb-4`}>Supply Chain Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Suppliers', count: entityCounts.suppliers, icon: Building2, color: 'blue' },
                { label: 'Manufacturers', count: entityCounts.manufacturers, icon: Factory, color: 'purple' },
                { label: 'Distributors', count: entityCounts.distributors, icon: Truck, color: 'orange' },
                { label: 'Hospitals', count: entityCounts.hospitals, icon: Hospital, color: 'red' }
              ].map((item, index) => (
                <div
                  key={index}
                  className={`${cardClass} p-6 rounded-lg border-2 hover:border-${item.color}-500 transition-all cursor-pointer transform hover:-translate-y-1`}
                  onClick={() => setActiveEntity(item.label.toLowerCase())}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl bg-${item.color}-100 dark:bg-${item.color}-900`}>
                      <item.icon className={`w-8 h-8 text-${item.color}-600`} />
                    </div>
                    <div className="text-right">
                      <div className={`text-3xl font-bold text-${item.color}-600`}>{item.count}</div>
                      <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Active</div>
                    </div>
                  </div>
                  <h4 className={`text-lg font-semibold ${textClass}`}>{item.label}</h4>
                  <button className={`mt-3 w-full py-2 rounded-lg bg-${item.color}-500 text-white hover:bg-${item.color}-600 transition-colors font-semibold`}>
                    View Details →
                  </button>
                </div>
              ))}
            </div>

            {/* Recent Activity */}
            <div className="mt-8">
              <h3 className={`text-xl font-bold ${textClass} mb-4`}>Recent Shipments</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={darkMode ? 'bg-gray-700' : 'bg-gray-100'}>
                    <tr>
                      <th className={`text-left p-3 ${textClass}`}>Product</th>
                      <th className={`text-left p-3 ${textClass}`}>Route</th>
                      <th className={`text-left p-3 ${textClass}`}>Quantity</th>
                      <th className={`text-left p-3 ${textClass}`}>Status</th>
                      <th className={`text-left p-3 ${textClass}`}>Expected Delivery</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.shipments?.slice(0, 15).map((shipment, index) => (
                      <tr key={index} className={`border-b ${darkMode ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`p-3 ${textClass} font-semibold`}>{shipment.product_name}</td>
                        <td className={`p-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
                          {shipment.from_entity_name} → {shipment.to_entity_name}
                        </td>
                        <td className={`p-3 ${textClass}`}>{shipment.quantity} units</td>
                        <td className="p-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            shipment.status === 'on_time' ? 'bg-green-100 text-green-800' :
                            shipment.status === 'delayed' ? 'bg-red-100 text-red-800' :
                            shipment.status === 'in_transit' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {shipment.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className={`p-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
                          {new Date(shipment.expected_delivery_date).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TabNavigation;