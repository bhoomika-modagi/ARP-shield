import React, { useState, useRef, useMemo } from 'react';
import { Device } from '../../types';
import { useAsync } from '../../hooks/useAsync';
import { topologyService } from '../../services/topologyService';
import { deviceService } from '../../services/deviceService';
import { EmptyState, ErrorState, TableSkeleton } from '../common/StateViews';
import { GridNode, layoutTopology } from '../../utils/topologyLayout';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Globe,
  Router,
  Laptop,
  Smartphone,
  Tv,
  Speaker,
  Printer,
  HardDrive,
  Gamepad2,
  Camera,
  Wifi,
  HelpCircle,
  AlertTriangle,
  Cpu,
  Tablet,
} from 'lucide-react';
import { DeviceDrawer } from './DeviceDrawer';
import { useRealtime } from '../../context/RealtimeContext';

export const TopologyMap: React.FC = () => {
  const { liveAlertCount } = useRealtime();
  const [zoom, setZoom] = useState(0.85);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Everything drawn comes from the real device inventory (and open alerts); nothing is hardcoded.
  const topo = useAsync(() => topologyService.get(), [liveAlertCount]);
  const layout = useMemo(() => (topo.data ? layoutTopology(topo.data) : null), [topo.data]);
  const topologyNodes: GridNode[] = layout?.nodes ?? [];

  // Specific cross/inter-device threat links from screenshot
  const threatLinks = layout?.threatLinks ?? [];

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 1.8));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.45));
  const handleReset = () => {
    setZoom(0.85);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleNodeClick = (node: GridNode) => {
    if (node.isInternet) return; // generic upstream symbol, not a monitored device
    deviceService
      .get(node.id)
      .then((device) => device && setSelectedDevice(device))
      .catch(() => undefined);
  };

  const renderIcon = (type: string, isSuspicious: boolean) => {
    const iconClass = isSuspicious ? 'text-red-400' : 'text-slate-300';
    switch (type) {
      case 'Internet':
        return <Globe className="w-4 h-4 text-cyan-400" />;
      case 'Router':
        return <Router className="w-4 h-4 text-cyan-400" />;
      case 'Laptop':
        return <Laptop className={`w-4 h-4 ${iconClass}`} />;
      case 'Mobile':
        return <Smartphone className={`w-4 h-4 ${iconClass}`} />;
      case 'Tablet':
        return <Tablet className={`w-4 h-4 ${iconClass}`} />;
      case 'IoT':
      case 'Tv':
        return <Tv className={`w-4 h-4 ${iconClass}`} />;
      case 'Speaker':
        return <Speaker className={`w-4 h-4 ${iconClass}`} />;
      case 'Printer':
        return <Printer className={`w-4 h-4 ${iconClass}`} />;
      case 'Server':
        return <HardDrive className={`w-4 h-4 ${iconClass}`} />;
      case 'Gamepad':
        return <Gamepad2 className={`w-4 h-4 ${iconClass}`} />;
      case 'Camera':
        return <Camera className={`w-4 h-4 ${iconClass}`} />;
      case 'Wifi':
        return <Wifi className={`w-4 h-4 ${iconClass}`} />;
      case 'Cpu':
        return <Cpu className={`w-4 h-4 ${iconClass}`} />;
      default:
        return <HelpCircle className={`w-4 h-4 ${iconClass}`} />;
    }
  };

  const gatewayNode = topologyNodes.find((n) => n.isGateway);
  const internetNode = topologyNodes.find((n) => n.isInternet);
  const deviceNodes = topologyNodes.filter((n) => !n.isGateway && !n.isInternet);

  if (topo.loading && !topo.data) return <TableSkeleton rows={6} />;
  if (topo.error || !layout) return <ErrorState message={topo.error ?? 'No topology data.'} onRetry={topo.reload} />;
  if (!gatewayNode || !internetNode) {
    return (
      <EmptyState
        title="No gateway identified yet"
        message="The map is built from observed devices. Set GATEWAY_IP on the backend and start monitoring, or open Devices to review what has been seen so far."
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl bg-[#04070d] border border-cyan-500/20 shadow-[0_0_50px_-10px_rgba(14,165,233,0.15)] overflow-hidden select-none flex flex-col ${
        isFullscreen ? 'fixed inset-2 z-50 h-[calc(100vh-16px)]' : 'h-[720px]'
      }`}
    >
      {/* Dark Premium High-Tech Grid & Ambient Glow Canvas */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing bg-[#04070d]"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 900px 550px at 50% 120px, rgba(14, 165, 233, 0.12), transparent 75%),
            radial-gradient(ellipse 500px 350px at 85% 420px, rgba(239, 68, 68, 0.08), transparent 70%),
            radial-gradient(rgba(56, 189, 248, 0.12) 1px, transparent 1px),
            linear-gradient(to right, rgba(255, 255, 255, 0.02) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.02) 1px, transparent 1px)
          `,
          backgroundSize: '100% 100%, 100% 100%, 24px 24px, 24px 24px, 24px 24px',
        }}
      >
        <div
          className="w-full h-full origin-top-left transition-transform duration-75 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <svg className="w-[1250px] h-[780px]" viewBox="0 0 1250 780">
            <defs>
              {/* Radial Cyan Glow for Gateway Node */}
              <radialGradient id="gatewayGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Gateway Ambient Pulse Halo */}
            <circle
              cx={gatewayNode.x}
              cy={gatewayNode.y}
              r={90}
              fill="url(#gatewayGlow)"
              className="animate-pulse"
            />

            {/* CONNECTING BEZIER EDGES */}
            <g id="edges-layer">
              {/* Internet to Gateway Line */}
              <path
                d={`M ${internetNode.x} ${internetNode.y + 20} L ${gatewayNode.x} ${gatewayNode.y - 20}`}
                stroke="#0ea5e9"
                strokeWidth={1.5}
                strokeDasharray="4,4"
                className="animate-pulse"
              />

              {/* Gateway to Devices Curved Bezier Lines */}
              {deviceNodes.map((node) => {
                const isSuspicious = node.status === 'Suspicious';
                const isHovered = hoveredNodeId === node.id;

                // Gateway bottom anchor
                const startX = gatewayNode.x;
                const startY = gatewayNode.y + 24;

                // Node top anchor
                const endX = node.x;
                const endY = node.y - 24;

                // Smooth control points
                const deltaY = endY - startY;
                const controlY1 = startY + deltaY * 0.45;
                const controlY2 = startY + deltaY * 0.55;

                const pathData = `M ${startX} ${startY} C ${startX} ${controlY1}, ${endX} ${controlY2}, ${endX} ${endY}`;

                return (
                  <g key={`edge_${node.id}`}>
                    <path
                      d={pathData}
                      fill="none"
                      stroke={
                        isSuspicious
                          ? '#ef4444'
                          : isHovered
                          ? '#38bdf8'
                          : '#1e293b'
                      }
                      strokeWidth={isSuspicious ? 1.8 : isHovered ? 2 : 1.2}
                      strokeDasharray={isSuspicious ? '4,4' : undefined}
                      strokeOpacity={isSuspicious ? 0.95 : isHovered ? 1 : 0.65}
                      className={isSuspicious ? 'animate-pulse' : ''}
                    />
                  </g>
                );
              })}

              {/* Cross Threat Links */}
              {threatLinks.map((link, idx) => {
                const fromNode = topologyNodes.find((n) => n.id === link.from);
                const toNode = topologyNodes.find((n) => n.id === link.to);
                if (!fromNode || !toNode) return null;

                const pathData = `M ${fromNode.x} ${fromNode.y} C ${
                  (fromNode.x + toNode.x) / 2
                } ${fromNode.y + 30}, ${(fromNode.x + toNode.x) / 2} ${
                  toNode.y - 30
                }, ${toNode.x} ${toNode.y}`;

                return (
                  <path
                    key={`threat_link_${idx}`}
                    d={pathData}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth={1.5}
                    strokeDasharray="3,3"
                    className="animate-pulse"
                  />
                );
              })}
            </g>

            {/* NODES LAYER */}
            <g id="nodes-layer">
              {/* INTERNET NODE */}
              <g
                transform={`translate(${internetNode.x - 65}, ${internetNode.y - 20})`}
                onClick={() => handleNodeClick(internetNode)}
                className="cursor-pointer group"
              >
                <rect
                  width={130}
                  height={40}
                  rx={10}
                  className="fill-[#0c121e] stroke-slate-800 hover:stroke-cyan-500 transition-colors"
                  strokeWidth={1}
                />
                <foreignObject width={130} height={40}>
                  <div className="w-full h-full flex items-center justify-center gap-2 px-2 text-center">
                    <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                    <div>
                      <div className="text-[11px] font-bold text-slate-200 leading-tight">
                        Internet
                      </div>
                      <div className="text-[9px] font-mono text-slate-400">
                        not monitored
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>

              {/* GATEWAY NODE */}
              <g
                transform={`translate(${gatewayNode.x - 70}, ${gatewayNode.y - 22})`}
                onClick={() => handleNodeClick(gatewayNode)}
                className="cursor-pointer group"
              >
                <rect
                  width={140}
                  height={44}
                  rx={10}
                  className="fill-[#09101d] stroke-cyan-500 shadow-lg shadow-cyan-950/50"
                  strokeWidth={1.5}
                />
                {/* Top and Bottom Cyan Connector Dots */}
                <circle cx={70} cy={0} r={3} className="fill-cyan-400" />
                <circle cx={70} cy={44} r={3} className="fill-cyan-400" />

                <foreignObject width={140} height={44}>
                  <div className="w-full h-full flex items-center justify-center gap-2.5 px-3">
                    <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                      <Router className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-100 leading-tight truncate">
                        {gatewayNode.label}
                      </div>
                      <div className="text-[9px] font-mono text-cyan-400 truncate">
                        {gatewayNode.ip}
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>

              {/* DEVICE NODES */}
              {deviceNodes.map((node) => {
                const isSuspicious = node.status === 'Suspicious';
                const isOffline = node.status === 'Offline';
                const isUnknown = node.status === 'Unknown';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x - 70}, ${node.y - 24})`}
                    onClick={() => handleNodeClick(node)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className="cursor-pointer group"
                  >
                    {/* Background Card */}
                    <rect
                      width={140}
                      height={48}
                      rx={8}
                      className={`${
                        isSuspicious
                          ? 'fill-[#170a0d] stroke-red-500/80 shadow-md shadow-red-950/50'
                          : isOffline
                          ? 'fill-[#090d14] stroke-slate-800/60 opacity-60'
                          : 'fill-[#0b0f17] stroke-slate-800/80 hover:stroke-cyan-500/50 hover:fill-[#0d131f]'
                      } transition-colors`}
                      strokeWidth={isSuspicious ? 1.5 : 1}
                    />

                    {/* Content */}
                    <foreignObject width={140} height={48}>
                      <div className="w-full h-full p-2 flex flex-col justify-between">
                        {/* Top Line: Icon + Label & IP */}
                        <div className="flex items-center gap-2 min-w-0">
                          {isSuspicious ? (
                            <div className="w-4 h-4 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center font-bold text-[9px] shrink-0">
                              ?
                            </div>
                          ) : (
                            <div className="shrink-0">
                              {renderIcon(node.type, isSuspicious)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold text-slate-200 truncate leading-tight">
                              {node.label}
                            </div>
                            <div className="text-[9px] font-mono text-slate-400 truncate">
                              {node.ip}
                            </div>
                          </div>
                        </div>

                        {/* Bottom Line: Status Badge + Risk Score */}
                        <div className="flex items-center justify-between text-[9px] font-mono font-bold leading-none mt-1">
                          {isSuspicious ? (
                            <span className="text-red-400">SUSPICIOUS</span>
                          ) : isOffline ? (
                            <span className="text-slate-500">OFFLINE</span>
                          ) : isUnknown ? (
                            <span className="text-amber-400">UNKNOWN</span>
                          ) : (
                            <span className="text-emerald-400">TRUSTED</span>
                          )}

                          <span
                            className={
                              isSuspicious ? 'text-red-400' : 'text-slate-500'
                            }
                          >
                            R{node.riskScore}
                          </span>
                        </div>
                      </div>
                    </foreignObject>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Floating Bottom-Left Controls Overlay */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800 backdrop-blur-md shadow-xl z-20">
        <button
          onClick={handleZoomIn}
          className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleReset}
          className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
          title="Reset Center"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Selected Node Details Slideout Drawer */}
      <DeviceDrawer
        device={selectedDevice}
        isOpen={!!selectedDevice}
        onClose={() => setSelectedDevice(null)}
      />
    </div>
  );
};
