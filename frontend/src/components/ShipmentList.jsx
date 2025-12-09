import React from 'react';

const ShipmentList = ({ shipments }) => {
  if (!shipments || shipments.length === 0) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Shipment Status</h2>
        <p className="text-gray-500">No shipments to display.</p>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered': return 'bg-green-500';
      case 'delayed': return 'bg-red-500';
      case 'in_transit': return 'bg-yellow-500';
      case 'on_time': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered': return '✓';
      case 'delayed': return '⚠';
      case 'in_transit': return '🚛';
      case 'on_time': return '→';
      default: return '?';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md mb-6">
      <h2 className="text-xl font-bold text-gray-800 mb-4">
        Shipment Status <span className="text-sm font-normal text-gray-500 ml-2">({shipments.length} total)</span>
      </h2>
      <div className="hidden md:block overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shipment ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">From</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">To</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product (Qty)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expected Delivery</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actual Delivery</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {shipments.map((shipment) => (
              <tr key={shipment.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#{shipment.id}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{shipment.from_entity_type.charAt(0).toUpperCase() + shipment.from_entity_type.slice(1)}: {shipment.from_entity_name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{shipment.to_entity_type.charAt(0).toUpperCase() + shipment.to_entity_type.slice(1)}: {shipment.to_entity_name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{shipment.product_name} ({shipment.quantity})</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full text-white ${getStatusColor(shipment.status)}`}>
                    <span className="mr-1">{getStatusIcon(shipment.status)}</span>
                    {shipment.status.replace('_', ' ').toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(shipment.expected_delivery_date)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(shipment.actual_delivery_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden space-y-4">
        {shipments.map((shipment) => (
          <div key={shipment.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-semibold text-gray-800">Shipment #{shipment.id}</h3>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full text-white ${getStatusColor(shipment.status)}`}>
                {getStatusIcon(shipment.status)} {shipment.status.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="space-y-1 text-sm text-gray-600">
              <div><strong>From:</strong> {shipment.from_entity_type.charAt(0).toUpperCase() + shipment.from_entity_type.slice(1)}: {shipment.from_entity_name}</div>
              <div><strong>To:</strong> {shipment.to_entity_type.charAt(0).toUpperCase() + shipment.to_entity_type.slice(1)}: {shipment.to_entity_name}</div>
              <div><strong>Product:</strong> {shipment.product_name} ({shipment.quantity})</div>
              <div><strong>Expected:</strong> {formatDate(shipment.expected_delivery_date)}</div>
              {shipment.actual_delivery_date && (
                <div><strong>Delivered:</strong> {formatDate(shipment.actual_delivery_date)}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShipmentList;