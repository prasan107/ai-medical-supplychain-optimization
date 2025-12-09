import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { ZoomIn, ZoomOut, Maximize2, Info } from 'lucide-react';

const RippleNetworkMap = ({ shipments = [], alerts = [] }) => {
  const svgRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [networkStats, setNetworkStats] = useState({ nodes: 0, edges: 0, alerts: 0 });

  useEffect(() => {
    if (!shipments.length || !svgRef.current) return;

    // Clear previous visualization
    d3.select(svgRef.current).selectAll('*').remove();

    // Extract network data
    const nodes = [];
    const links = [];
    const nodeMap = new Map();

    // Helper to add node
    const addNode = (id, name, type, location) => {
      if (!nodeMap.has(id)) {
        const node = { id, name, type, location, alerts: 0 };
        nodeMap.set(id, node);
        nodes.push(node);
      }
      return nodeMap.get(id);
    };

    // Build network from shipments
    shipments.forEach((shipment) => {
      const fromNode = addNode(
        `${shipment.from_entity_type}_${shipment.from_entity_id}`,
        shipment.from_entity_name,
        shipment.from_entity_type,
        'Unknown'
      );
      
      const toNode = addNode(
        `${shipment.to_entity_type}_${shipment.to_entity_id}`,
        shipment.to_entity_name,
        shipment.to_entity_type,
        'Unknown'
      );

      // Determine link severity based on status
      let severity = 'low';
      if (shipment.status === 'delayed') severity = 'high';
      else if (shipment.status === 'in_transit') severity = 'medium';

      links.push({
        source: fromNode.id,
        target: toNode.id,
        severity,
        product: shipment.product_name,
        quantity: shipment.quantity,
        status: shipment.status
      });
    });

    // Count alerts per node
    alerts.forEach((alert) => {
      const nodeId = `${alert.affected_entity_type}_${alert.affected_entity_id}`;
      const node = nodeMap.get(nodeId);
      if (node) node.alerts++;
    });

    setNetworkStats({ nodes: nodes.length, edges: links.length, alerts: alerts.length });

    // D3 Force Simulation
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // Add zoom behavior
    const g = svg.append('g');
    
    const zoom = d3.zoom()
      .scaleExtent([0.5, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Define arrow markers for links
    svg.append('defs').selectAll('marker')
      .data(['high', 'medium', 'low'])
      .enter().append('marker')
      .attr('id', d => `arrow-${d}`)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 20)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', d => {
        if (d === 'high') return '#ef4444';
        if (d === 'medium') return '#f59e0b';
        return '#10b981';
      });

    // Color scales
    const nodeColor = d3.scaleOrdinal()
      .domain(['Supplier', 'Manufacturer', 'Distributor', 'Hospital'])
      .range(['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444']);

    const linkColor = d3.scaleOrdinal()
      .domain(['high', 'medium', 'low'])
      .range(['#ef4444', '#f59e0b', '#10b981']);

    // Create force simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(150))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    // Create links
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .enter().append('line')
      .attr('stroke', d => linkColor(d.severity))
      .attr('stroke-width', d => d.severity === 'high' ? 3 : 2)
      .attr('stroke-opacity', 0.6)
      .attr('marker-end', d => `url(#arrow-${d.severity})`)
      .style('cursor', 'pointer');

    // Add link hover tooltips
    link.append('title')
      .text(d => `${d.product} (${d.quantity} units)\nStatus: ${d.status}`);

    // Create nodes
    const node = g.append('g')
      .selectAll('circle')
      .data(nodes)
      .enter().append('circle')
      .attr('r', d => d.alerts > 0 ? 20 : 15)
      .attr('fill', d => nodeColor(d.type))
      .attr('stroke', d => d.alerts > 0 ? '#fbbf24' : '#fff')
      .attr('stroke-width', d => d.alerts > 0 ? 4 : 2)
      .style('cursor', 'pointer')
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended))
      .on('click', (event, d) => {
        setSelectedNode(d);
      });

    // Add pulsing animation for nodes with alerts
    node.filter(d => d.alerts > 0)
      .append('animate')
      .attr('attributeName', 'r')
      .attr('values', '15;25;15')
      .attr('dur', '2s')
      .attr('repeatCount', 'indefinite');

    // Add labels
    const label = g.append('g')
      .selectAll('text')
      .data(nodes)
      .enter().append('text')
      .text(d => d.name)
      .attr('font-size', 12)
      .attr('font-weight', 'bold')
      .attr('fill', '#1f2937')
      .attr('text-anchor', 'middle')
      .attr('dy', 30)
      .style('pointer-events', 'none');

    // Add alert badges
    const badge = g.append('g')
      .selectAll('circle')
      .data(nodes.filter(d => d.alerts > 0))
      .enter().append('circle')
      .attr('r', 8)
      .attr('fill', '#ef4444')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .attr('cx', 12)
      .attr('cy', -12);

    const badgeText = g.append('g')
      .selectAll('text')
      .data(nodes.filter(d => d.alerts > 0))
      .enter().append('text')
      .text(d => d.alerts)
      .attr('font-size', 10)
      .attr('font-weight', 'bold')
      .attr('fill', '#fff')
      .attr('text-anchor', 'middle')
      .attr('dx', 12)
      .attr('dy', -8)
      .style('pointer-events', 'none');

    // Update positions on simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      label
        .attr('x', d => d.x)
        .attr('y', d => d.y);

      badge
        .attr('cx', d => d.x + 12)
        .attr('cy', d => d.y - 12);

      badgeText
        .attr('x', d => d.x + 12)
        .attr('y', d => d.y - 8);
    });

    // Drag functions
    function dragstarted(event) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [shipments, alerts]);

  const handleZoomIn = () => {
    d3.select(svgRef.current).transition().call(
      d3.zoom().scaleBy, 1.3
    );
  };

  const handleZoomOut = () => {
    d3.select(svgRef.current).transition().call(
      d3.zoom().scaleBy, 0.7
    );
  };

  const handleReset = () => {
    d3.select(svgRef.current).transition().call(
      d3.zoom().transform, d3.zoomIdentity
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <span className="text-3xl">🗺️</span> Supply Chain Network Map
          </h2>
          <div className="flex gap-4 mt-2 text-sm text-gray-600">
            <span>Nodes: <strong>{networkStats.nodes}</strong></span>
            <span>Connections: <strong>{networkStats.edges}</strong></span>
            <span>Active Alerts: <strong className="text-red-600">{networkStats.alerts}</strong></span>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={handleZoomIn} className="p-2 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors">
            <ZoomIn className="w-5 h-5 text-blue-600" />
          </button>
          <button onClick={handleZoomOut} className="p-2 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors">
            <ZoomOut className="w-5 h-5 text-blue-600" />
          </button>
          <button onClick={handleReset} className="p-2 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors">
            <Maximize2 className="w-5 h-5 text-blue-600" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-6 mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-blue-500"></div>
          <span>Supplier</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-purple-500"></div>
          <span>Manufacturer</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-pink-500"></div>
          <span>Distributor</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-red-500"></div>
          <span>Hospital</span>
        </div>
      </div>

      <div className="relative bg-gray-50 rounded-lg border-2 border-gray-200 overflow-hidden" style={{ height: '600px' }}>
        <svg ref={svgRef} className="w-full h-full"></svg>
        
        {selectedNode && (
          <div className="absolute top-4 left-4 bg-white rounded-lg shadow-xl p-4 max-w-xs border-2 border-blue-500">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-bold text-lg text-gray-800">{selectedNode.name}</h3>
              <button onClick={() => setSelectedNode(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-semibold">{selectedNode.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Alerts:</span>
                <span className={`font-bold ${selectedNode.alerts > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {selectedNode.alerts}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="absolute bottom-4 right-4 bg-blue-50 rounded-lg p-3 text-xs text-gray-600 flex items-start gap-2">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Tip:</strong> Drag nodes to reposition, click to view details, scroll to zoom
          </div>
        </div>
      </div>
    </div>
  );
};

export default RippleNetworkMap;