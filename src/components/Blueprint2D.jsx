import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Droplets,
  Maximize2,
  Printer,
  Ruler,
  Zap,
  ZoomIn,
  ZoomOut,
} from './Icons';
import { formatLen, getRoomPaint } from '../utils/calculations';

const PX_PER_FT = 14;

const Blueprint2D = forwardRef(function Blueprint2D(
  {
    activePart,
    project,
    structural,
    welding,
    weldingCalc,
    selectedItem,
    onSelectItem,
    onUpdateRoom,
    onUpdatePot,
    visibleFloor,
    setVisibleFloor,
    showStructure,
    setShowStructure,
    showElectrical,
    setShowElectrical,
    showPlumbing,
    setShowPlumbing,
  },
  ref
) {
  const svgRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [printMode, setPrintMode] = useState(false);
  const [showDims, setShowDims] = useState(true);
  const [dragState, setDragState] = useState(null);

  useImperativeHandle(ref, () => ({
    getSvgElement: () => svgRef.current,
  }));

  const activeFloorNum = visibleFloor === 'all' ? 0 : Number(visibleFloor);
  const unit = project.unit || 'ft';

  const bg = printMode ? '#f8fafc' : '#061224';
  const gridMinor = printMode ? 'rgba(148,163,184,0.22)' : 'rgba(56,189,248,0.08)';
  const gridMajor = printMode ? 'rgba(100,116,139,0.4)' : 'rgba(56,189,248,0.18)';
  const linePrimary = printMode ? '#0f172a' : '#e0f2fe';
  const lineDim = printMode ? '#0284c7' : '#38bdf8';
  const accentGold = printMode ? '#b45309' : '#f59e0b';
  const textPrimary = printMode ? '#0f172a' : '#f1f5f9';
  const textMuted = printMode ? '#475569' : '#94a3b8';

  const pad = 70;
  const vbWidth =
    activePart === 'construction'
      ? project.plot.width * PX_PER_FT + pad * 2
      : Math.max(24, (welding.widthFt || 14) + 12) * PX_PER_FT + pad * 2;
  const vbHeight =
    activePart === 'construction'
      ? project.plot.depth * PX_PER_FT + pad * 2
      : Math.max(16, (welding.heightFt || 8) + 12) * PX_PER_FT + pad * 2;

  const clientToSvgFt = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { xFt: 0, zFt: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = vbWidth / zoom / rect.width;
    const scaleY = vbHeight / zoom / rect.height;
    const vbX = (clientX - rect.left) * scaleX - pan.x;
    const vbY = (clientY - rect.top) * scaleY - pan.y;
    return {
      xFt: Math.round((vbX - pad) / PX_PER_FT),
      zFt: Math.round((vbY - pad) / PX_PER_FT),
    };
  };

  const handlePointerDownCanvas = (e) => {
    if (e.target === svgRef.current || e.target.dataset?.bg) {
      setDragState({
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
    }
  };

  const handlePointerMove = (e) => {
    if (!dragState) return;
    if (dragState.mode === 'pan') {
      const dx = (e.clientX - dragState.startX) / zoom;
      const dy = (e.clientY - dragState.startY) / zoom;
      setPan({ x: dragState.origPanX + dx, y: dragState.origPanY + dy });
    } else if (dragState.mode === 'room' && onUpdateRoom) {
      const pos = clientToSvgFt(e.clientX, e.clientY);
      const nx = Math.max(0, Math.min(project.plot.width - dragState.w, pos.xFt - dragState.offX));
      const nz = Math.max(0, Math.min(project.plot.depth - dragState.d, pos.zFt - dragState.offZ));
      onUpdateRoom(dragState.id, { x: nx, z: nz });
    } else if (dragState.mode === 'pot' && onUpdatePot) {
      const pos = clientToSvgFt(e.clientX, e.clientY);
      const nx = Math.max(1, Math.min(project.plot.width - 1, pos.xFt));
      const nz = Math.max(1, Math.min(project.plot.depth - 1, pos.zFt));
      onUpdatePot(dragState.id, { x: nx, z: nz });
    }
  };

  const handlePointerUp = () => setDragState(null);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((z) => Math.max(0.5, Math.min(3.5, Number((z * delta).toFixed(2)))));
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col" style={{ background: bg }}>
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-1.5 shadow-xl pointer-events-auto">
          <button
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-amber-300 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono-cad text-slate-300 px-1">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-amber-300 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-amber-300 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-slate-700 mx-0.5" />
          <button
            onClick={() => setPrintMode((p) => !p)}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
              printMode ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{printMode ? 'Print White' : 'Blueprint'}</span>
          </button>
          <button
            onClick={() => setShowDims((d) => !d)}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
              showDims ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dims</span>
          </button>
        </div>

        {activePart === 'construction' && (
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-1.5 shadow-xl pointer-events-auto">
            <button
              onClick={() => setShowStructure((s) => !s)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                showStructure ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Pillars & Grid</span>
            </button>
            <button
              onClick={() => setShowElectrical((e) => !e)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                showElectrical ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Electric</span>
            </button>
            <button
              onClick={() => setShowPlumbing((p) => !p)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                showPlumbing ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>Plumb/Gutter</span>
            </button>
            <select
              value={String(activeFloorNum)}
              onChange={(e) => setVisibleFloor(e.target.value)}
              className="bg-slate-900 text-xs text-slate-200 rounded-lg px-2 py-1 border border-slate-700 focus:outline-none"
            >
              {project.structure.hasBasement && <option value="-1">Basement (-1) Plan</option>}
              {Array.from({ length: project.structure.floors }).map((_, f) => (
                <option key={f} value={String(f)}>
                  {f === 0 ? 'Ground Plan' : `Floor ${f} Plan`}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <svg
        ref={svgRef}
        className="w-full h-full cad-surface"
        viewBox={`${-pan.x} ${-pan.y} ${vbWidth / zoom} ${vbHeight / zoom}`}
        onPointerDown={handlePointerDownCanvas}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="cad-grid-minor" width={PX_PER_FT} height={PX_PER_FT} patternUnits="userSpaceOnUse">
            <path d={`M ${PX_PER_FT} 0 L 0 0 0 ${PX_PER_FT}`} fill="none" stroke={gridMinor} strokeWidth="0.6" />
          </pattern>
          <pattern id="cad-grid-major" width={PX_PER_FT * 5} height={PX_PER_FT * 5} patternUnits="userSpaceOnUse">
            <rect width={PX_PER_FT * 5} height={PX_PER_FT * 5} fill="url(#cad-grid-minor)" />
            <path d={`M ${PX_PER_FT * 5} 0 L 0 0 0 ${PX_PER_FT * 5}`} fill="none" stroke={gridMajor} strokeWidth="1" />
          </pattern>
        </defs>

        <rect data-bg="true" x={-2000} y={-2000} width={6000} height={6000} fill={bg} />
        <rect data-bg="true" x={-500} y={-500} width={vbWidth + 1000} height={vbHeight + 1000} fill="url(#cad-grid-major)" />

        {activePart === 'construction' ? (
          <g transform={`translate(${pad}, ${pad})`}>
            <rect
              data-bg="true"
              x={0}
              y={0}
              width={project.plot.width * PX_PER_FT}
              height={project.plot.depth * PX_PER_FT}
              fill={printMode ? 'rgba(226,232,240,0.28)' : 'rgba(15,23,42,0.45)'}
              stroke={linePrimary}
              strokeWidth={2.2}
            />

            <rect
              data-bg="true"
              x={project.plot.setbackLeft * PX_PER_FT}
              y={project.plot.setbackBack * PX_PER_FT}
              width={Math.max(0, project.plot.width - project.plot.setbackLeft - project.plot.setbackRight) * PX_PER_FT}
              height={Math.max(0, project.plot.depth - project.plot.setbackFront - project.plot.setbackBack) * PX_PER_FT}
              fill="none"
              stroke="#ef4444"
              strokeDasharray="6 4"
              strokeWidth={1.2}
            />

            {/* Underground Sump & Roof Tank Markers */}
            {project.structure.undergroundTank?.enabled && (activeFloorNum === 0 || activeFloorNum === -1) && (
              <g>
                <rect
                  x={(project.structure.undergroundTank.x - (project.structure.undergroundTank.widthFt || 7) / 2) * PX_PER_FT}
                  y={(project.structure.undergroundTank.z - (project.structure.undergroundTank.depthFt || 5.5) / 2) * PX_PER_FT}
                  width={(project.structure.undergroundTank.widthFt || 7) * PX_PER_FT}
                  height={(project.structure.undergroundTank.depthFt || 5.5) * PX_PER_FT}
                  fill="#0284c7"
                  fillOpacity={0.22}
                  stroke="#38bdf8"
                  strokeDasharray="4 2"
                />
                <text
                  x={project.structure.undergroundTank.x * PX_PER_FT}
                  y={project.structure.undergroundTank.z * PX_PER_FT}
                  fill="#38bdf8"
                  fontSize="8.5"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  UG TANK {project.structure.undergroundTank.capacityLiters}L
                </text>
              </g>
            )}

            {showStructure && (
              <g>
                {structural.xAxes.map((ax, i) => (
                  <g key={`ax-${i}`}>
                    <line
                      x1={ax * PX_PER_FT}
                      y1={-22}
                      x2={ax * PX_PER_FT}
                      y2={project.plot.depth * PX_PER_FT + 18}
                      stroke={lineDim}
                      strokeDasharray="4 4"
                      strokeOpacity={0.45}
                      strokeWidth={0.9}
                    />
                    <circle cx={ax * PX_PER_FT} cy={-28} r={10} fill={bg} stroke={lineDim} strokeWidth={1.2} />
                    <text x={ax * PX_PER_FT} y={-24} fill={lineDim} fontSize="10" fontWeight="bold" textAnchor="middle">
                      {String.fromCharCode(65 + i)}
                    </text>
                  </g>
                ))}
                {structural.zAxes.map((az, j) => (
                  <g key={`az-${j}`}>
                    <line
                      x1={-22}
                      y1={az * PX_PER_FT}
                      x2={project.plot.width * PX_PER_FT + 18}
                      y2={az * PX_PER_FT}
                      stroke={lineDim}
                      strokeDasharray="4 4"
                      strokeOpacity={0.45}
                      strokeWidth={0.9}
                    />
                    <circle cx={-28} cy={az * PX_PER_FT} r={10} fill={bg} stroke={lineDim} strokeWidth={1.2} />
                    <text x={-28} y={az * PX_PER_FT + 3.5} fill={lineDim} fontSize="10" fontWeight="bold" textAnchor="middle">
                      {j + 1}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {project.rooms
              .filter((r) => r.floor === activeFloorNum)
              .map((room) => {
                const rx = room.x * PX_PER_FT;
                const rz = room.z * PX_PER_FT;
                const rw = room.width * PX_PER_FT;
                const rd = room.depth * PX_PER_FT;
                const isSelected = selectedItem?.kind === 'room' && selectedItem?.id === room.id;
                const { primary } = getRoomPaint(room, project.paintConfig);

                return (
                  <g
                    key={room.id}
                    className="cursor-move"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectItem?.({ kind: 'room', id: room.id });
                      const pos = clientToSvgFt(e.clientX, e.clientY);
                      setDragState({
                        mode: 'room',
                        id: room.id,
                        w: room.width,
                        d: room.depth,
                        offX: pos.xFt - room.x,
                        offZ: pos.zFt - room.z,
                      });
                    }}
                  >
                    <rect
                      x={rx}
                      y={rz}
                      width={rw}
                      height={rd}
                      fill={primary.hex}
                      fillOpacity={printMode ? 0.35 : 0.16}
                      stroke={isSelected ? accentGold : linePrimary}
                      strokeWidth={isSelected ? 3 : 2.2}
                    />
                    {(room.type === 'living' || room.type === 'hall') && (
                      <g stroke={textMuted} strokeWidth={1.1} fill="none">
                        <rect x={rx + rw * 0.25} y={rz + 6} width={rw * 0.5} height={6} fill={accentGold} fillOpacity={0.5} />
                        <rect x={rx + rw * 0.2} y={rz + rd * 0.58} width={rw * 0.6} height={rd * 0.2} rx={3} />
                      </g>
                    )}
                    {room.type === 'kitchen' && (
                      <g stroke={textMuted} strokeWidth={1.1} fill="none">
                        <path d={`M ${rx + 4} ${rz + 4} H ${rx + rw - 4} V ${rz + rd * 0.7} H ${rx + rw - 24} V ${rz + 24} H ${rx + 4} Z`} />
                        {room.fixtures?.island && (
                          <rect x={rx + rw * 0.3} y={rz + rd * 0.5} width={rw * 0.38} height={rd * 0.18} rx={2} />
                        )}
                      </g>
                    )}
                    {room.type === 'washroom' && (
                      <g stroke={textMuted} strokeWidth={1} fill="none">
                        <rect x={rx + 6} y={rz + 6} width={rw * 0.45} height={14} rx={2} />
                        <ellipse cx={rx + rw - 16} cy={rz + 18} rx={8} ry={11} />
                        <rect x={rx + rw - 38} y={rz + rd - 36} width={32} height={30} strokeDasharray="3 2" />
                      </g>
                    )}
                    {room.type === 'bedroom' && (
                      <g stroke={textMuted} strokeWidth={1.1} fill="none">
                        <rect x={rx + rw * 0.25} y={rz + 8} width={rw * 0.5} height={rd * 0.48} rx={3} />
                        <rect x={rx + rw * 0.28} y={rz + 11} width={rw * 0.2} height={10} rx={2} />
                        <rect x={rx + rw * 0.52} y={rz + 11} width={rw * 0.2} height={10} rx={2} />
                      </g>
                    )}
                    {room.type === 'parking' && (
                      <g stroke={lineDim} strokeWidth={1.2} fill="none" strokeDasharray="4 3">
                        <rect x={rx + rw * 0.14} y={rz + 16} width={rw * 0.32} height={rd - 32} rx={8} />
                        {(room.fixtures?.vehicleCount || 1) >= 2 && (
                          <rect x={rx + rw * 0.54} y={rz + 16} width={rw * 0.32} height={rd - 32} rx={8} />
                        )}
                      </g>
                    )}
                    {room.type === 'staircase' && (
                      <g stroke={textMuted} strokeWidth={1}>
                        {Array.from({ length: 8 }).map((_, s) => (
                          <line key={s} x1={rx + 6} y1={rz + 10 + s * ((rd - 20) / 8)} x2={rx + rw - 6} y2={rz + 10 + s * ((rd - 20) / 8)} />
                        ))}
                      </g>
                    )}

                    <text x={rx + rw / 2} y={rz + rd / 2 - 4} fill={textPrimary} fontSize="11" fontWeight="700" textAnchor="middle">
                      {room.name}
                    </text>
                    <text x={rx + rw / 2} y={rz + rd / 2 + 10} fill={accentGold} fontSize="9.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                      {formatLen(room.width, unit)} × {formatLen(room.depth, unit)} ({Math.round(room.width * room.depth)} sf)
                    </text>

                    {showElectrical && (
                      <g>
                        {/* Electrical Conduit Pipe Lines from Ceiling Junction to Lights, Switchboard & Sockets */}
                        <line
                          x1={rx + rw / 2}
                          y1={rz + rd * 0.28}
                          x2={rx + 12}
                          y2={rz + 10}
                          stroke="#f59e0b"
                          strokeWidth={1.3}
                          strokeDasharray="4 2"
                        />
                        <line
                          x1={rx + rw / 2}
                          y1={rz + rd * 0.28}
                          x2={rx + rw - 10}
                          y2={rz + rd / 2}
                          stroke="#f59e0b"
                          strokeWidth={1.3}
                          strokeDasharray="4 2"
                        />
                        <rect x={rx + 7} y={rz + 6} width={10} height={7} fill="#f59e0b" rx={1} />
                        <text x={rx + 20} y={rz + 12} fill="#fbbf24" fontSize="7.5" fontWeight="bold">SB</text>
                        <circle cx={rx + rw / 2} cy={rz + rd * 0.28} r={5} fill="#facc15" fillOpacity={0.9} />
                        <text x={rx + rw / 2 + 8} y={rz + rd * 0.28 + 3} fill="#fde047" fontSize="8" fontWeight="bold">
                          L×{room.electrical?.lights || 2} S×{room.electrical?.sockets || 2}
                        </text>
                        {(room.electrical?.ac || 0) > 0 && (
                          <rect x={rx + rw - 24} y={rz + 5} width={18} height={7} fill="#38bdf8" rx={1} />
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

            {/* Main Electrical DB & Home-Run Conduits */}
            {showElectrical && (
              <g>
                <rect
                  x={(structural.bounds.minX + 1.5) * PX_PER_FT - 10}
                  y={(structural.bounds.maxZ - 0.8) * PX_PER_FT - 6}
                  width={22}
                  height={12}
                  fill="#f59e0b"
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
                <text
                  x={(structural.bounds.minX + 1.5) * PX_PER_FT}
                  y={(structural.bounds.maxZ - 0.8) * PX_PER_FT + 3}
                  fill="#0f172a"
                  fontSize="8"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  DB
                </text>
                {project.rooms
                  .filter((r) => r.floor === activeFloorNum)
                  .map((r) => (
                    <line
                      key={`ec-${r.id}`}
                      x1={(structural.bounds.minX + 1.5) * PX_PER_FT}
                      y1={(structural.bounds.maxZ - 0.8) * PX_PER_FT}
                      x2={(r.x + r.width / 2) * PX_PER_FT}
                      y2={(r.z + r.depth * 0.28) * PX_PER_FT}
                      stroke="#f59e0b"
                      strokeOpacity={0.55}
                      strokeWidth={1.2}
                      strokeDasharray="6 3"
                    />
                  ))}
              </g>
            )}

            {/* 2D Plumbing Water Supply Pipes, Sewer/Drainage Manholes & Roof Gutters */}
            {showPlumbing && (
              <g>
                {/* Roof Perimeter Rainwater Gutter & 4 Corner Downspouts */}
                <rect
                  x={structural.bounds.minX * PX_PER_FT - 4}
                  y={structural.bounds.minZ * PX_PER_FT - 4}
                  width={structural.bounds.spanW * PX_PER_FT + 8}
                  height={structural.bounds.spanD * PX_PER_FT + 8}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  strokeDasharray="8 4"
                />
                {[
                  [structural.bounds.minX, structural.bounds.minZ],
                  [structural.bounds.maxX, structural.bounds.minZ],
                  [structural.bounds.minX, structural.bounds.maxZ],
                  [structural.bounds.maxX, structural.bounds.maxZ],
                ].map(([dx, dz], idx) => (
                  <g key={`rwd-${idx}`}>
                    <circle cx={dx * PX_PER_FT} cy={dz * PX_PER_FT} r={5} fill="#22d3ee" stroke="#0f172a" />
                    <text x={dx * PX_PER_FT + 7} y={dz * PX_PER_FT + 3} fill="#22d3ee" fontSize="7.5" fontWeight="bold">
                      RWD
                    </text>
                  </g>
                ))}

                {/* Side Sewer Main Pipe */}
                {(() => {
                  const sewerX = Math.max(1.2, structural.bounds.minX - 1.2) * PX_PER_FT;
                  const rtX = (project.structure.rooftopTank?.offsetX ?? project.plot.width * 0.72) * PX_PER_FT;
                  const rtZ = (project.structure.rooftopTank?.offsetZ ?? project.plot.depth * 0.22) * PX_PER_FT;
                  return (
                    <>
                      <line
                        x1={sewerX}
                        y1={structural.bounds.minZ * PX_PER_FT}
                        x2={sewerX}
                        y2={project.plot.depth * PX_PER_FT}
                        stroke="#10b981"
                        strokeWidth={3}
                      />
                      <text x={sewerX - 6} y={project.plot.depth * PX_PER_FT - 8} fill="#10b981" fontSize="8" fontWeight="bold">
                        SEWER OUT
                      </text>
                      {/* Roof Tank Source */}
                      <circle cx={rtX} cy={rtZ} r={10} fill="#0ea5e9" fillOpacity={0.35} stroke="#0ea5e9" strokeWidth={1.8} />
                      <text x={rtX} y={rtZ + 3} fill="#38bdf8" fontSize="7.5" fontWeight="bold" textAnchor="middle">
                        TANK
                      </text>
                      {project.rooms
                        .filter((r) => (r.type === 'washroom' || r.type === 'kitchen') && r.floor === activeFloorNum)
                        .map((r) => {
                          const cx = (r.x + r.width / 2) * PX_PER_FT;
                          const cz = (r.z + r.depth / 2) * PX_PER_FT;
                          return (
                            <g key={`pl-${r.id}`}>
                              {/* Blue Water Supply Pipe */}
                              <line x1={rtX} y1={rtZ} x2={cx} y2={cz} stroke="#0ea5e9" strokeWidth={1.8} />
                              {/* Green Drain Pipe to Inspection Manhole */}
                              <line x1={r.x * PX_PER_FT} y1={cz} x2={sewerX} y2={cz} stroke="#10b981" strokeWidth={2.2} />
                              <rect x={sewerX - 5} y={cz - 5} width={10} height={10} fill="#10b981" stroke="#0f172a" />
                              <text x={sewerX - 18} y={cz + 3} fill="#34d399" fontSize="7.5" fontWeight="bold">IC</text>
                            </g>
                          );
                        })}
                    </>
                  );
                })()}
              </g>
            )}

            {showStructure &&
              structural.pillars.map((p) => {
                const ps = Math.max(8, p.sizeFt * PX_PER_FT);
                return (
                  <g key={p.id}>
                    <rect
                      x={p.x * PX_PER_FT - ps / 2}
                      y={p.z * PX_PER_FT - ps / 2}
                      width={ps}
                      height={ps}
                      fill={accentGold}
                      stroke="#0f172a"
                      strokeWidth={1.2}
                    />
                    <text x={p.x * PX_PER_FT + ps / 2 + 3} y={p.z * PX_PER_FT - ps / 2 + 2} fill={accentGold} fontSize="8" fontFamily="JetBrains Mono, monospace">
                      {p.gridLabel}
                    </text>
                  </g>
                );
              })}

            {project.facade?.hasGarden !== false &&
              (project.pots || [])
                .filter((p) => (p.floor || 0) === activeFloorNum)
                .map((pot) => {
                  const isSel = selectedItem?.kind === 'pot' && selectedItem?.id === pot.id;
                  return (
                    <g
                      key={pot.id}
                      className="cursor-move"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectItem?.({ kind: 'pot', id: pot.id });
                        setDragState({ mode: 'pot', id: pot.id });
                      }}
                    >
                      <circle
                        cx={pot.x * PX_PER_FT}
                        cy={pot.z * PX_PER_FT}
                        r={pot.size === 'lg' ? 11 : pot.size === 'sm' ? 6 : 8.5}
                        fill="#22c55e"
                        fillOpacity={0.38}
                        stroke={isSel ? accentGold : '#22c55e'}
                        strokeWidth={isSel ? 2.5 : 1.6}
                      />
                      <circle cx={pot.x * PX_PER_FT} cy={pot.z * PX_PER_FT} r={3} fill={pot.potColor || '#c26d4a'} />
                    </g>
                  );
                })}

            {showDims && (
              <g>
                <line x1={0} y1={project.plot.depth * PX_PER_FT + 28} x2={project.plot.width * PX_PER_FT} y2={project.plot.depth * PX_PER_FT + 28} stroke={lineDim} strokeWidth={1.4} />
                <text x={(project.plot.width * PX_PER_FT) / 2} y={project.plot.depth * PX_PER_FT + 44} fill={lineDim} fontSize="12" fontWeight="bold" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  STREET FRONT • WIDTH: {formatLen(project.plot.width, unit)}
                </text>
                <line x1={project.plot.width * PX_PER_FT + 24} y1={0} x2={project.plot.width * PX_PER_FT + 24} y2={project.plot.depth * PX_PER_FT} stroke={lineDim} strokeWidth={1.4} />
                <text
                  x={project.plot.width * PX_PER_FT + 36}
                  y={(project.plot.depth * PX_PER_FT) / 2}
                  fill={lineDim}
                  fontSize="12"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  transform={`rotate(-90 ${project.plot.width * PX_PER_FT + 36} ${(project.plot.depth * PX_PER_FT) / 2})`}
                >
                  PLOT DEPTH: {formatLen(project.plot.depth, unit)}
                </text>
              </g>
            )}
          </g>
        ) : (
          /* PART 2: WELDING 2D SHOP DRAWING (Supports Shutters, Collapsible, Truss, Railings, Gates, Windows) */
          <g transform={`translate(${pad + 30}, ${pad + 20})`}>
            {(() => {
              const W = (welding.widthFt || 12) * PX_PER_FT;
              const H = (welding.heightFt || 6) * PX_PER_FT;
              const spacing = Math.max(8, ((welding.barSpacingIn || 5) / 12) * PX_PER_FT);
              const bars = Math.max(3, Math.floor(W / spacing));
              const isShutter = welding.type === 'gear-rolling-shutter' || welding.type === 'rolling-shutter';
              const isCollapsible = welding.type === 'collapsible-gate';
              const isTruss = welding.type === 'truss-work';

              return (
                <>
                  <text x={0} y={-28} fill={accentGold} fontSize="13" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                    FABRICATION SHOP DRAWING — {welding.name.toUpperCase()}
                  </text>
                  <text x={0} y={-12} fill={textMuted} fontSize="10" fontFamily="JetBrains Mono, monospace">
                    FRAME: {weldingCalc.frameProfile.name} • INFILL: {weldingCalc.infillProfile.name} • TOTAL WT: {weldingCalc.totalWeightKg.toFixed(1)} kg
                  </text>

                  <rect x={0} y={0} width={W} height={H} fill="none" stroke={linePrimary} strokeWidth={4} />
                  <rect x={5} y={5} width={Math.max(4, W - 10)} height={Math.max(4, H - 10)} fill="none" stroke={lineDim} strokeWidth={1.2} />

                  {isShutter && (
                    <g>
                      <rect x={-4} y={-18} width={W + 8} height={18} fill={accentGold} fillOpacity={0.25} stroke={accentGold} strokeWidth={2} />
                      {Array.from({ length: Math.floor(H / 7) }).map((_, idx) => (
                        <line key={idx} x1={4} y1={idx * 7 + 4} x2={W - 4} y2={idx * 7 + 4} stroke={linePrimary} strokeWidth={1.1} />
                      ))}
                      {welding.type === 'gear-rolling-shutter' && (
                        <rect x={W + 4} y={-14} width={14} height={22} fill={lineDim} fillOpacity={0.35} stroke={lineDim} />
                      )}
                    </g>
                  )}

                  {isCollapsible && (
                    <g>
                      {Array.from({ length: bars - 1 }).map((_, idx) => {
                        const bx = ((idx + 1) * W) / bars;
                        const prevX = (idx * W) / bars;
                        return (
                          <g key={idx}>
                            <line x1={bx} y1={4} x2={bx} y2={H - 4} stroke={linePrimary} strokeWidth={2} />
                            <line x1={prevX} y1={10} x2={bx} y2={H * 0.45} stroke={accentGold} strokeWidth={1.2} />
                            <line x1={bx} y1={10} x2={prevX} y2={H * 0.45} stroke={accentGold} strokeWidth={1.2} />
                            <line x1={prevX} y1={H * 0.52} x2={bx} y2={H - 10} stroke={accentGold} strokeWidth={1.2} />
                            <line x1={bx} y1={H * 0.52} x2={prevX} y2={H - 10} stroke={accentGold} strokeWidth={1.2} />
                          </g>
                        );
                      })}
                    </g>
                  )}

                  {isTruss && (
                    <g>
                      <polygon points={`0,0 ${W / 2},-44 ${W},0`} fill="none" stroke={accentGold} strokeWidth={2.5} />
                      <line x1={W / 2} y1={-44} x2={W / 2} y2={0} stroke={lineDim} strokeWidth={1.8} />
                      {[0, 0.33, 0.66, 1].map((t, idx) => (
                        <line key={idx} x1={W * t} y1={0} x2={W * t} y2={H} stroke={accentGold} strokeWidth={3.5} />
                      ))}
                    </g>
                  )}

                  {!isShutter && !isCollapsible && !isTruss && (
                    <>
                      {Array.from({ length: bars - 1 }).map((_, idx) => {
                        const bx = ((idx + 1) * W) / bars;
                        return <line key={idx} x1={bx} y1={5} x2={bx} y2={H - 5} stroke={linePrimary} strokeWidth={1.6} />;
                      })}
                      <line x1={0} y1={H * 0.48} x2={W} y2={H * 0.48} stroke={accentGold} strokeWidth={2.5} />
                    </>
                  )}

                  {showDims && (
                    <g>
                      <line x1={0} y1={H + 22} x2={W} y2={H + 22} stroke={lineDim} strokeWidth={1.4} />
                      <text x={W / 2} y={H + 38} fill={lineDim} fontSize="12" fontWeight="bold" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                        OVERALL WIDTH: {welding.widthFt} ft ({Math.round(welding.widthFt * 304.8)} mm)
                      </text>
                      <line x1={W + 22} y1={0} x2={W + 22} y2={H} stroke={lineDim} strokeWidth={1.4} />
                      <text
                        x={W + 38}
                        y={H / 2}
                        fill={lineDim}
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                        transform={`rotate(-90 ${W + 38} ${H / 2})`}
                      >
                        HEIGHT: {welding.heightFt} ft ({Math.round(welding.heightFt * 304.8)} mm)
                      </text>
                      <text x={0} y={H + 62} fill={accentGold} fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                        WELD SPEC: 4mm FILLET ALL JOINTS • SPACING @ {welding.barSpacingIn}&quot; O.C. • COATING: {weldingCalc.paint.name}
                      </text>
                    </g>
                  )}
                </>
              );
            })()}
          </g>
        )}
      </svg>

      <div className="absolute bottom-3 left-3 z-10 hidden md:flex items-center gap-2 bg-slate-950/80 backdrop-blur-md border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] text-slate-400">
        <Compass className="w-3.5 h-3.5 text-sky-400" />
        <span>
          {activePart === 'construction'
            ? 'Drag Rooms or Pots directly on grid to reposition • Scroll to Zoom • Drag background to Pan'
            : 'Orthographic Shop Drawing with Millimeter & Feet Callouts'}
        </span>
      </div>
    </div>
  );
});

export default Blueprint2D;
