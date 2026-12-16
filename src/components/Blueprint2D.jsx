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
    onUpdatePillar,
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
  // 'arch' = Architectural Magazine Sheet (Images 5 & 6), 'blueprint' = Dark Navy CAD
  const [sheetStyle, setSheetStyle] = useState('arch');
  const [showDims, setShowDims] = useState(true);
  const [dragState, setDragState] = useState(null);

  useImperativeHandle(ref, () => ({
    getSvgElement: () => svgRef.current,
  }));

  const activeFloorNum = visibleFloor === 'all' ? 0 : Number(visibleFloor);
  const unit = project.unit || 'ft';
  const isArch = sheetStyle === 'arch';

  const bg = isArch ? '#f6f4ee' : '#061224';
  const gridMinor = isArch ? 'rgba(100,116,139,0.12)' : 'rgba(56,189,248,0.08)';
  const gridMajor = isArch ? 'rgba(71,85,105,0.22)' : 'rgba(56,189,248,0.18)';
  const linePrimary = isArch ? '#111827' : '#e0f2fe';
  const lineDim = isArch ? '#0369a1' : '#38bdf8';
  const accentGold = isArch ? '#b45309' : '#f59e0b';
  const textPrimary = isArch ? '#0f172a' : '#f1f5f9';
  const textMuted = isArch ? '#475569' : '#94a3b8';

  const pad = 75;
  const legendExtraW = activePart === 'construction' && isArch ? 210 : 0;
  const vbWidth =
    activePart === 'construction'
      ? project.plot.width * PX_PER_FT + pad * 2 + legendExtraW
      : Math.max(24, (welding.widthFt || 14) + 12) * PX_PER_FT + pad * 2;
  const vbHeight =
    activePart === 'construction'
      ? project.plot.depth * PX_PER_FT + pad * 2 + 50
      : Math.max(16, (welding.heightFt || 8) + 12) * PX_PER_FT + pad * 2;

  const clientToSvgFt = (clientX, clientY, snap = 1) => {
    const svg = svgRef.current;
    if (!svg) return { xFt: 0, zFt: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = vbWidth / zoom / rect.width;
    const scaleY = vbHeight / zoom / rect.height;
    const vbX = (clientX - rect.left) * scaleX - pan.x;
    const vbY = (clientY - rect.top) * scaleY - pan.y;
    const rawX = (vbX - pad) / PX_PER_FT;
    const rawZ = (vbY - pad) / PX_PER_FT;
    return {
      xFt: Math.round(rawX / snap) * snap,
      zFt: Math.round(rawZ / snap) * snap,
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
      const pos = clientToSvgFt(e.clientX, e.clientY, 1);
      const nx = Math.max(0, Math.min(project.plot.width - dragState.w, pos.xFt - dragState.offX));
      const nz = Math.max(0, Math.min(project.plot.depth - dragState.d, pos.zFt - dragState.offZ));
      onUpdateRoom(dragState.id, { x: nx, z: nz });
    } else if (dragState.mode === 'resize-room' && onUpdateRoom) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const nw = Math.max(4, Math.min(project.plot.width - dragState.origX, pos.xFt - dragState.origX));
      const nd = Math.max(4, Math.min(project.plot.depth - dragState.origZ, pos.zFt - dragState.origZ));
      onUpdateRoom(dragState.id, { width: nw, depth: nd });
    } else if (dragState.mode === 'pillar' && onUpdatePillar) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const nx = Math.max(0, Math.min(project.plot.width, pos.xFt));
      const nz = Math.max(0, Math.min(project.plot.depth, pos.zFt));
      onUpdatePillar(dragState.id, { x: nx, z: nz });
    } else if (dragState.mode === 'pot' && onUpdatePot) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 1);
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

  const floorRooms = project.rooms.filter((r) => r.floor === activeFloorNum);
  const floorLabel =
    activeFloorNum === -1
      ? 'BASEMENT FLOOR PLAN'
      : activeFloorNum === 0
      ? 'GROUND FLOOR PLAN'
      : `FLOOR ${activeFloorNum} PLAN`;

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
            onClick={() => setSheetStyle((s) => (s === 'arch' ? 'blueprint' : 'arch'))}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
              isArch ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isArch ? 'Architect Sheet' : 'Blueprint Dark'}</span>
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
            {/* Plot Boundary */}
            <rect
              data-bg="true"
              x={0}
              y={0}
              width={project.plot.width * PX_PER_FT}
              height={project.plot.depth * PX_PER_FT}
              fill={isArch ? '#ebe8df' : 'rgba(15,23,42,0.45)'}
              stroke={linePrimary}
              strokeWidth={1.8}
            />

            {/* Setback Dashed Envelope */}
            <rect
              data-bg="true"
              x={project.plot.setbackLeft * PX_PER_FT}
              y={project.plot.setbackBack * PX_PER_FT}
              width={Math.max(0, project.plot.width - project.plot.setbackLeft - project.plot.setbackRight) * PX_PER_FT}
              height={Math.max(0, project.plot.depth - project.plot.setbackFront - project.plot.setbackBack) * PX_PER_FT}
              fill="none"
              stroke="#ef4444"
              strokeOpacity={0.55}
              strokeDasharray="6 4"
              strokeWidth={1}
            />

            {/* Underground Sump Tank */}
            {project.structure.undergroundTank?.enabled && (activeFloorNum === 0 || activeFloorNum === -1) && (
              <g>
                <rect
                  x={(project.structure.undergroundTank.x - (project.structure.undergroundTank.widthFt || 7) / 2) * PX_PER_FT}
                  y={(project.structure.undergroundTank.z - (project.structure.undergroundTank.depthFt || 5.5) / 2) * PX_PER_FT}
                  width={(project.structure.undergroundTank.widthFt || 7) * PX_PER_FT}
                  height={(project.structure.undergroundTank.depthFt || 5.5) * PX_PER_FT}
                  fill="#0284c7"
                  fillOpacity={0.2}
                  stroke="#0284c7"
                  strokeDasharray="4 2"
                />
                <text x={project.structure.undergroundTank.x * PX_PER_FT} y={project.structure.undergroundTank.z * PX_PER_FT} fill="#0284c7" fontSize="8" fontWeight="bold" textAnchor="middle">
                  UG SUMP {project.structure.undergroundTank.capacityLiters}L
                </text>
              </g>
            )}

            {/* Structural Grid Axes */}
            {showStructure && (
              <g>
                {structural.xAxes.map((ax, i) => (
                  <g key={`ax-${i}`}>
                    <line x1={ax * PX_PER_FT} y1={-22} x2={ax * PX_PER_FT} y2={project.plot.depth * PX_PER_FT + 18} stroke={lineDim} strokeDasharray="4 4" strokeOpacity={0.4} strokeWidth={0.85} />
                    <circle cx={ax * PX_PER_FT} cy={-28} r={9} fill={bg} stroke={lineDim} strokeWidth={1.2} />
                    <text x={ax * PX_PER_FT} y={-24.5} fill={lineDim} fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      {String.fromCharCode(65 + i)}
                    </text>
                  </g>
                ))}
                {structural.zAxes.map((az, j) => (
                  <g key={`az-${j}`}>
                    <line x1={-22} y1={az * PX_PER_FT} x2={project.plot.width * PX_PER_FT + 18} y2={az * PX_PER_FT} stroke={lineDim} strokeDasharray="4 4" strokeOpacity={0.4} strokeWidth={0.85} />
                    <circle cx={-28} cy={az * PX_PER_FT} r={9} fill={bg} stroke={lineDim} strokeWidth={1.2} />
                    <text x={-28} y={az * PX_PER_FT + 3.5} fill={lineDim} fontSize="9.5" fontWeight="bold" textAnchor="middle">
                      {j + 1}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Rooms with Thick Solid Poiché Walls (Images 5 & 6) + Door Swings + Resize Handle */}
            {floorRooms.map((room, rIdx) => {
              const rx = room.x * PX_PER_FT;
              const rz = room.z * PX_PER_FT;
              const rw = room.width * PX_PER_FT;
              const rd = room.depth * PX_PER_FT;
              const isSelected = selectedItem?.kind === 'room' && selectedItem?.id === room.id;
              const { primary } = getRoomPaint(room, project.paintConfig);
              const wallPx = isArch ? 5.5 : 2.5;
              const roomFill =
                room.type === 'pool'
                  ? '#67e8f9'
                  : isArch
                  ? room.type === 'balcony'
                    ? '#d9e5d6'
                    : room.type === 'parking'
                    ? '#d6d3cd'
                    : '#f9f8f4'
                  : primary.hex;

              return (
                <g
                  key={room.id}
                  className="cursor-move"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectItem?.({ kind: 'room', id: room.id });
                    const pos = clientToSvgFt(e.clientX, e.clientY, 1);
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
                    fill={roomFill}
                    fillOpacity={isArch ? 0.92 : 0.16}
                    stroke={isSelected ? accentGold : linePrimary}
                    strokeWidth={isSelected ? 4 : room.type === 'balcony' || room.type === 'pool' ? 1.5 : wallPx}
                  />

                  {/* Architectural Window Double-Line & Dotted Door Swing Arc */}
                  {room.type !== 'balcony' && room.type !== 'parking' && room.type !== 'pool' && (
                    <g>
                      {/* Window bar on front wall */}
                      <rect x={rx + rw * 0.35} y={rz + rd - 2.5} width={rw * 0.3} height={5} fill={bg} stroke={linePrimary} strokeWidth={1} />
                      <line x1={rx + rw * 0.35} y1={rz + rd} x2={rx + rw * 0.65} y2={rz + rd} stroke={lineDim} strokeWidth={1.2} />
                      {/* Door Swing Arc */}
                      <path
                        d={`M ${rx + 10} ${rz + rd} L ${rx + 10} ${rz + rd - 22} A 22 22 0 0 1 ${rx + 32} ${rz + rd}`}
                        fill="none"
                        stroke={textMuted}
                        strokeDasharray="2.5 2"
                        strokeWidth={1}
                      />
                    </g>
                  )}

                  {/* Furniture Blocks */}
                  {(room.type === 'living' || room.type === 'hall') && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      <rect x={rx + rw * 0.25} y={rz + 8} width={rw * 0.5} height={5} fill={accentGold} fillOpacity={0.65} />
                      <rect x={rx + rw * 0.2} y={rz + rd * 0.56} width={rw * 0.58} height={rd * 0.2} rx={2} />
                      <rect x={rx + rw * 0.36} y={rz + rd * 0.38} width={rw * 0.28} height={rd * 0.12} />
                    </g>
                  )}
                  {room.type === 'kitchen' && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      <path d={`M ${rx + 5} ${rz + 5} H ${rx + rw - 5} V ${rz + rd * 0.72} H ${rx + rw - 24} V ${rz + 24} H ${rx + 5} Z`} />
                      <circle cx={rx + rw * 0.5} cy={rz + 14} r={4} />
                      <circle cx={rx + rw * 0.62} cy={rz + 14} r={4} />
                      {room.fixtures?.island && (
                        <rect x={rx + rw * 0.28} y={rz + rd * 0.52} width={rw * 0.4} height={rd * 0.16} rx={2} />
                      )}
                    </g>
                  )}
                  {room.type === 'washroom' && (
                    <g stroke={textMuted} strokeWidth={1} fill="none">
                      <rect x={rx + 6} y={rz + 6} width={rw * 0.45} height={14} rx={2} />
                      <ellipse cx={rx + rw - 16} cy={rz + 18} rx={7} ry={10} />
                      <rect x={rx + rw - 36} y={rz + rd - 34} width={30} height={28} strokeDasharray="3 2" />
                    </g>
                  )}
                  {room.type === 'bedroom' && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      <rect x={rx + rw * 0.26} y={rz + 8} width={rw * 0.48} height={rd * 0.48} rx={2} />
                      <rect x={rx + rw * 0.29} y={rz + 11} width={rw * 0.19} height={9} rx={1.5} />
                      <rect x={rx + rw * 0.52} y={rz + 11} width={rw * 0.19} height={9} rx={1.5} />
                      {/* Wardrobe ticks on left wall */}
                      <rect x={rx + 5} y={rz + rd * 0.25} width={14} height={rd * 0.48} />
                    </g>
                  )}
                  {room.type === 'parking' && (
                    <g stroke={textMuted} strokeWidth={1.2} fill="none" strokeDasharray="4 3">
                      <rect x={rx + rw * 0.14} y={rz + 16} width={rw * 0.32} height={rd - 32} rx={8} />
                      {(room.fixtures?.vehicleCount || 1) >= 2 && (
                        <rect x={rx + rw * 0.54} y={rz + 16} width={rw * 0.32} height={rd - 32} rx={8} />
                      )}
                    </g>
                  )}
                  {room.type === 'staircase' && (
                    <g stroke={textMuted} strokeWidth={1}>
                      {Array.from({ length: 9 }).map((_, s) => (
                        <line key={s} x1={rx + 6} y1={rz + 10 + s * ((rd - 20) / 9)} x2={rx + rw - 6} y2={rz + 10 + s * ((rd - 20) / 9)} />
                      ))}
                    </g>
                  )}

                  {/* Numbered Room Circle Badge (Images 5 & 6) */}
                  <circle cx={rx + rw / 2} cy={rz + rd / 2 - 14} r={9} fill={bg} stroke={linePrimary} strokeWidth={1.2} />
                  <text x={rx + rw / 2} y={rz + rd / 2 - 10.5} fill={textPrimary} fontSize="9.5" fontWeight="bold" textAnchor="middle">
                    {rIdx + 1}
                  </text>
                  <text x={rx + rw / 2} y={rz + rd / 2 + 4} fill={textPrimary} fontSize="9.5" fontWeight="700" textAnchor="middle">
                    {room.name}
                  </text>
                  <text x={rx + rw / 2} y={rz + rd / 2 + 16} fill={accentGold} fontSize="8.8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                    {formatLen(room.width, unit)} × {formatLen(room.depth, unit)}
                  </text>

                  {/* Corner Resize Handle when Room is Selected */}
                  {isSelected && (
                    <g
                      className="cursor-nwse-resize"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setDragState({
                          mode: 'resize-room',
                          id: room.id,
                          origX: room.x,
                          origZ: room.z,
                        });
                      }}
                    >
                      <rect x={rx + rw - 7} y={rz + rd - 7} width={14} height={14} rx={3} fill={accentGold} stroke="#ffffff" strokeWidth={1.5} />
                    </g>
                  )}

                  {showElectrical && (
                    <g>
                      <line x1={rx + rw / 2} y1={rz + rd * 0.28} x2={rx + 12} y2={rz + 10} stroke="#d97706" strokeWidth={1.3} strokeDasharray="4 2" />
                      <line x1={rx + rw / 2} y1={rz + rd * 0.28} x2={rx + rw - 10} y2={rz + rd / 2} stroke="#d97706" strokeWidth={1.3} strokeDasharray="4 2" />
                      <rect x={rx + 7} y={rz + 6} width={10} height={7} fill="#f59e0b" rx={1} />
                      <circle cx={rx + rw / 2} cy={rz + rd * 0.28} r={4.5} fill="#facc15" stroke="#0f172a" strokeWidth={0.8} />
                      {(room.electrical?.ac || 0) > 0 && (
                        <rect x={rx + rw - 24} y={rz + 5} width={18} height={7} fill="#0284c7" rx={1} />
                      )}
                    </g>
                  )}
                </g>
              );
            })}

            {/* Main Electrical DB & Home-Run Conduits */}
            {showElectrical && (
              <g>
                <rect x={(structural.bounds.minX + 1.5) * PX_PER_FT - 10} y={(structural.bounds.maxZ - 0.8) * PX_PER_FT - 6} width={22} height={12} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.2} />
                <text x={(structural.bounds.minX + 1.5) * PX_PER_FT} y={(structural.bounds.maxZ - 0.8) * PX_PER_FT + 3} fill="#0f172a" fontSize="8" fontWeight="bold" textAnchor="middle">
                  DB
                </text>
                {floorRooms.map((r) => (
                  <line
                    key={`ec-${r.id}`}
                    x1={(structural.bounds.minX + 1.5) * PX_PER_FT}
                    y1={(structural.bounds.maxZ - 0.8) * PX_PER_FT}
                    x2={(r.x + r.width / 2) * PX_PER_FT}
                    y2={(r.z + r.depth * 0.28) * PX_PER_FT}
                    stroke="#d97706"
                    strokeOpacity={0.55}
                    strokeWidth={1.2}
                    strokeDasharray="6 3"
                  />
                ))}
              </g>
            )}

            {/* Plumbing, Sewer Manholes & Roof Gutters */}
            {showPlumbing && (
              <g>
                <rect x={structural.bounds.minX * PX_PER_FT - 4} y={structural.bounds.minZ * PX_PER_FT - 4} width={structural.bounds.spanW * PX_PER_FT + 8} height={structural.bounds.spanD * PX_PER_FT + 8} fill="none" stroke="#06b6d4" strokeWidth={2} strokeDasharray="8 4" />
                {(() => {
                  const sewerX = Math.max(1.2, structural.bounds.minX - 1.2) * PX_PER_FT;
                  const rtX = (project.structure.rooftopTank?.offsetX ?? project.plot.width * 0.72) * PX_PER_FT;
                  const rtZ = (project.structure.rooftopTank?.offsetZ ?? project.plot.depth * 0.22) * PX_PER_FT;
                  return (
                    <>
                      <line x1={sewerX} y1={structural.bounds.minZ * PX_PER_FT} x2={sewerX} y2={project.plot.depth * PX_PER_FT} stroke="#10b981" strokeWidth={3} />
                      <circle cx={rtX} cy={rtZ} r={10} fill="#0ea5e9" fillOpacity={0.3} stroke="#0284c7" strokeWidth={1.8} />
                      <text x={rtX} y={rtZ + 3} fill="#0284c7" fontSize="7.5" fontWeight="bold" textAnchor="middle">TANK</text>
                      {floorRooms
                        .filter((r) => r.type === 'washroom' || r.type === 'kitchen')
                        .map((r) => {
                          const cx = (r.x + r.width / 2) * PX_PER_FT;
                          const cz = (r.z + r.depth / 2) * PX_PER_FT;
                          return (
                            <g key={`pl-${r.id}`}>
                              <line x1={rtX} y1={rtZ} x2={cx} y2={cz} stroke="#0284c7" strokeWidth={1.6} />
                              <line x1={r.x * PX_PER_FT} y1={cz} x2={sewerX} y2={cz} stroke="#10b981" strokeWidth={2.2} />
                              <rect x={sewerX - 5} y={cz - 5} width={10} height={10} fill="#10b981" stroke="#0f172a" />
                            </g>
                          );
                        })}
                    </>
                  );
                })()}
              </g>
            )}

            {/* Draggable / Touchable Structural Pillars */}
            {showStructure &&
              structural.pillars.map((p) => {
                const ps = Math.max(9, p.sizeFt * PX_PER_FT);
                const isPSel = selectedItem?.kind === 'pillar' && selectedItem?.id === p.id;
                return (
                  <g
                    key={p.id}
                    className="cursor-move"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectItem?.({ kind: 'pillar', id: p.id });
                      setDragState({ mode: 'pillar', id: p.id });
                    }}
                  >
                    <rect
                      x={p.x * PX_PER_FT - ps / 2}
                      y={p.z * PX_PER_FT - ps / 2}
                      width={ps}
                      height={ps}
                      fill={isPSel ? '#ef4444' : accentGold}
                      stroke={isPSel ? '#ffffff' : '#0f172a'}
                      strokeWidth={isPSel ? 2 : 1.2}
                    />
                    <text
                      x={p.x * PX_PER_FT + ps / 2 + 3}
                      y={p.z * PX_PER_FT - ps / 2 + 2}
                      fill={isPSel ? '#ef4444' : accentGold}
                      fontSize="8.5"
                      fontWeight="bold"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {p.gridLabel}
                    </text>
                  </g>
                );
              })}

            {/* Planter Pots & Soft Green Trees (Images 5 & 6) */}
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
                      <circle cx={pot.x * PX_PER_FT} cy={pot.z * PX_PER_FT} r={pot.size === 'lg' ? 12 : pot.size === 'sm' ? 6.5 : 9} fill="#4d7c0f" fillOpacity={0.42} stroke={isSel ? accentGold : '#3f6212'} strokeWidth={isSel ? 2.5 : 1.4} />
                      <circle cx={pot.x * PX_PER_FT} cy={pot.z * PX_PER_FT} r={3} fill={pot.potColor || '#c26d4a'} />
                    </g>
                  );
                })}

            {/* North Compass & Architectural Title Block (Images 5 & 6) */}
            <g transform={`translate(0, ${project.plot.depth * PX_PER_FT + 55})`}>
              {/* North Arrow */}
              <circle cx={18} cy={0} r={14} fill="none" stroke={linePrimary} strokeWidth={1.3} />
              <polygon points="18,-12 13,4 18,0 23,4" fill={linePrimary} />
              <text x={38} y={4} fill={textPrimary} fontSize="11" fontWeight="bold" fontFamily="Space Grotesk, sans-serif">
                N • {floorLabel}
              </text>
              <text x={38} y={18} fill={textMuted} fontSize="9" fontFamily="JetBrains Mono, monospace">
                {project.projectName} • {structural.pillarCount} RCC Pillars • Drag Pillars/Rooms to Edit
              </text>
            </g>

            {/* Right-Side Magazine Numbered Room Legend (Images 5 & 6) */}
            {isArch && (
              <g transform={`translate(${project.plot.width * PX_PER_FT + 45}, 10)`}>
                <text x={0} y={12} fill={textPrimary} fontSize="11" fontWeight="bold" fontFamily="Space Grotesk, sans-serif">
                  SPACE SCHEDULE
                </text>
                <line x1={0} y1={18} x2={155} y2={18} stroke={linePrimary} strokeWidth={1.2} />
                {floorRooms.map((rm, idx) => (
                  <g key={`leg-${rm.id}`} transform={`translate(0, ${34 + idx * 20})`}>
                    <text x={0} y={0} fill={accentGold} fontSize="9.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                      {String(idx + 1).padStart(2, '0')}.
                    </text>
                    <text x={22} y={0} fill={textPrimary} fontSize="9.5" fontWeight="600">
                      {rm.name.slice(0, 18)}
                    </text>
                    <text x={22} y={10} fill={textMuted} fontSize="8" fontFamily="JetBrains Mono, monospace">
                      {formatLen(rm.width, unit)} × {formatLen(rm.depth, unit)}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Dimension Chains */}
            {showDims && (
              <g>
                <line x1={0} y1={project.plot.depth * PX_PER_FT + 26} x2={project.plot.width * PX_PER_FT} y2={project.plot.depth * PX_PER_FT + 26} stroke={lineDim} strokeWidth={1.4} />
                <text x={(project.plot.width * PX_PER_FT) / 2} y={project.plot.depth * PX_PER_FT + 40} fill={lineDim} fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  STREET FRONT • WIDTH: {formatLen(project.plot.width, unit)}
                </text>
                <line x1={project.plot.width * PX_PER_FT + 22} y1={0} x2={project.plot.width * PX_PER_FT + 22} y2={project.plot.depth * PX_PER_FT} stroke={lineDim} strokeWidth={1.4} />
                <text
                  x={project.plot.width * PX_PER_FT + 34}
                  y={(project.plot.depth * PX_PER_FT) / 2}
                  fill={lineDim}
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  transform={`rotate(-90 ${project.plot.width * PX_PER_FT + 34} ${(project.plot.depth * PX_PER_FT) / 2})`}
                >
                  DEPTH: {formatLen(project.plot.depth, unit)}
                </text>
              </g>
            )}
          </g>
        ) : (
          /* PART 2: WELDING 2D SHOP DRAWING */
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
            ? 'Drag Rooms, Corner Resize Handle, or Pillars directly on sheet • Scroll to Zoom'
            : 'Orthographic Shop Drawing with Millimeter & Feet Callouts'}
        </span>
      </div>
    </div>
  );
});

export default Blueprint2D;
