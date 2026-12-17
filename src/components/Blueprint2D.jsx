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
import { GRILL_PATTERNS, WELDING_PAINTS } from '../data/presets';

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
    onUpdateGate,
    onUpdateSump,
    onUpdateWelding,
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
    } else if (dragState.mode === 'gate' && onUpdateGate) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const isHoriz = dragState.side === 'front' || dragState.side === 'back';
      const totalLen = isHoriz ? project.plot.width : project.plot.depth;
      const pct = Math.max(10, Math.min(90, Math.round(((isHoriz ? pos.xFt : pos.zFt) / totalLen) * 100)));
      onUpdateGate(dragState.id, { offsetPct: pct });
    } else if (dragState.mode === 'sump' && onUpdateSump) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const nx = Math.max(2, Math.min(project.plot.width - 2, pos.xFt));
      const nz = Math.max(2, Math.min(project.plot.depth - 2, pos.zFt));
      onUpdateSump({ x: nx, z: nz });
    } else if (dragState.mode === 'light' && onUpdateRoom) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const rm = project.rooms.find((r) => r.id === dragState.roomId);
      if (rm) {
        const lx = Math.max(0.08, Math.min(0.92, (pos.xFt - rm.x) / rm.width));
        const lz = Math.max(0.08, Math.min(0.92, (pos.zFt - rm.z) / rm.depth));
        const nextPts = [...dragState.pts];
        nextPts[dragState.idx] = { x: Number(lx.toFixed(2)), z: Number(lz.toFixed(2)) };
        onUpdateRoom(rm.id, {
          electrical: { ...rm.electrical, lightPositions: nextPts },
        });
      }
    } else if ((dragState.mode === 'door' || dragState.mode === 'window') && onUpdateRoom) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const rm = project.rooms.find((r) => r.id === dragState.roomId);
      if (rm) {
        const dFront = Math.abs(pos.zFt - (rm.z + rm.depth));
        const dBack = Math.abs(pos.zFt - rm.z);
        const dLeft = Math.abs(pos.xFt - rm.x);
        const dRight = Math.abs(pos.xFt - (rm.x + rm.width));
        const minD = Math.min(dFront, dBack, dLeft, dRight);
        const wall =
          minD === dFront ? 'front' : minD === dBack ? 'back' : minD === dLeft ? 'left' : 'right';
        const isHoriz = wall === 'front' || wall === 'back';
        const offsetPct = Math.max(
          8,
          Math.min(
            92,
            Math.round(
              (isHoriz ? (pos.xFt - rm.x) / rm.width : (pos.zFt - rm.z) / rm.depth) * 100
            )
          )
        );
        const key = dragState.mode === 'door' ? 'doors' : 'windows';
        const list = (rm.fixtures?.[key] || []).map((item) =>
          item.id === dragState.itemId ? { ...item, wall, offsetPct } : item
        );
        onUpdateRoom(rm.id, { fixtures: { ...rm.fixtures, [key]: list } });
      }
    } else if (dragState.mode === 'wardrobe' && onUpdateRoom) {
      const pos = clientToSvgFt(e.clientX, e.clientY, 0.5);
      const rm = project.rooms.find((r) => r.id === dragState.roomId);
      if (rm) {
        const dFront = Math.abs(pos.zFt - (rm.z + rm.depth));
        const dBack = Math.abs(pos.zFt - rm.z);
        const dLeft = Math.abs(pos.xFt - rm.x);
        const dRight = Math.abs(pos.xFt - (rm.x + rm.width));
        const minD = Math.min(dFront, dBack, dLeft, dRight);
        const wall =
          minD === dFront ? 'front' : minD === dBack ? 'back' : minD === dLeft ? 'left' : 'right';
        const isHoriz = wall === 'front' || wall === 'back';
        const offsetPct = Math.max(
          15,
          Math.min(
            85,
            Math.round(
              (isHoriz ? (pos.xFt - rm.x) / rm.width : (pos.zFt - rm.z) / rm.depth) * 100
            )
          )
        );
        const list = (rm.fixtures?.wardrobes || []).map((wb) =>
          wb.id === dragState.itemId ? { ...wb, wall, offsetPct } : wb
        );
        onUpdateRoom(rm.id, { fixtures: { ...rm.fixtures, wardrobes: list } });
      }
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

        {activePart === 'welding' && onUpdateWelding && (
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/90 backdrop-blur-md border border-slate-700/70 rounded-xl p-1.5 shadow-xl pointer-events-auto">
            <span className="text-[10px] font-semibold text-amber-300 px-1.5">2D Grill Edit:</span>
            <select
              value={welding.grillPattern || 'vertical'}
              onChange={(e) => onUpdateWelding({ grillPattern: e.target.value })}
              className="bg-slate-900 text-xs text-slate-200 rounded-lg px-2 py-1 border border-slate-700 focus:outline-none"
            >
              {GRILL_PATTERNS.map((gp) => (
                <option key={gp.id} value={gp.id}>
                  {gp.name}
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                onUpdateWelding({
                  barSpacingIn: Math.max(2.5, Number(((welding.barSpacingIn || 5) - 0.5).toFixed(1))),
                })
              }
              className="px-2 py-1 text-[11px] rounded-lg bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400 cursor-pointer"
              title="Tighter bar spacing"
            >
              -Gap
            </button>
            <span className="text-[10px] font-mono-cad text-amber-300 px-0.5">{welding.barSpacingIn}&quot;</span>
            <button
              onClick={() =>
                onUpdateWelding({
                  barSpacingIn: Math.min(24, Number(((welding.barSpacingIn || 5) + 0.5).toFixed(1))),
                })
              }
              className="px-2 py-1 text-[11px] rounded-lg bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400 cursor-pointer"
              title="Wider bar spacing"
            >
              +Gap
            </button>
            <div className="flex items-center gap-1 pl-1">
              {WELDING_PAINTS.slice(0, 5).map((wp) => (
                <button
                  key={wp.id}
                  onClick={() => onUpdateWelding({ paintId: wp.id })}
                  title={wp.name}
                  className={`w-4 h-4 rounded-full border cursor-pointer ${
                    welding.paintId === wp.id ? 'border-amber-400 scale-110' : 'border-slate-500'
                  }`}
                  style={{ backgroundColor: wp.hex }}
                />
              ))}
            </div>
          </div>
        )}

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

            {/* Underground Sump Tank (Draggable on 2D Sheet) */}
            {project.structure.undergroundTank?.enabled && (activeFloorNum === 0 || activeFloorNum === -1) && (
              <g
                className="cursor-move"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragState({ mode: 'sump' });
                }}
              >
                <rect
                  x={(project.structure.undergroundTank.x - (project.structure.undergroundTank.widthFt || 7) / 2) * PX_PER_FT}
                  y={(project.structure.undergroundTank.z - (project.structure.undergroundTank.depthFt || 5.5) / 2) * PX_PER_FT}
                  width={(project.structure.undergroundTank.widthFt || 7) * PX_PER_FT}
                  height={(project.structure.undergroundTank.depthFt || 5.5) * PX_PER_FT}
                  fill="#0284c7"
                  fillOpacity={0.25}
                  stroke="#0284c7"
                  strokeDasharray="4 2"
                  strokeWidth={1.6}
                />
                <text x={project.structure.undergroundTank.x * PX_PER_FT} y={project.structure.undergroundTank.z * PX_PER_FT} fill="#0284c7" fontSize="8" fontWeight="bold" textAnchor="middle">
                  SUMP {project.structure.undergroundTank.capacityLiters}L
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

                  {/* Dynamic Doors & Windows on Front / Back / Left / Right Walls */}
                  {room.type !== 'balcony' && room.type !== 'parking' && room.type !== 'pool' && room.type !== 'shed' && room.type !== 'veranda' && (
                    <g>
                      {(room.fixtures?.windows || [{ id: 'w-def', wall: 'front', widthFt: 4.5, offsetPct: 68 }]).map((w) => {
                        const ww = Math.min(rw * 0.7, (w.widthFt || 4) * PX_PER_FT);
                        const wd = Math.min(rd * 0.7, (w.widthFt || 4) * PX_PER_FT);
                        const pct = (w.offsetPct ?? 65) / 100;
                        const onDragWin = (e) => {
                          e.stopPropagation();
                          onSelectItem?.({ kind: 'room', id: room.id });
                          setDragState({ mode: 'window', roomId: room.id, itemId: w.id });
                        };
                        if (w.wall === 'front' || w.wall === 'back') {
                          const wx = rx + Math.max(4, Math.min(rw - ww - 4, pct * rw - ww / 2));
                          const wy = w.wall === 'front' ? rz + rd - 2.5 : rz - 2.5;
                          return (
                            <g key={w.id} className="cursor-move" onPointerDown={onDragWin}>
                              <rect x={wx} y={wy - 3} width={ww} height={11} fill="transparent" />
                              <rect x={wx} y={wy} width={ww} height={5} fill={bg} stroke="#38bdf8" strokeWidth={1.3} />
                              <line x1={wx} y1={wy + 2.5} x2={wx + ww} y2={wy + 2.5} stroke={lineDim} strokeWidth={1.3} />
                            </g>
                          );
                        }
                        const wy = rz + Math.max(4, Math.min(rd - wd - 4, pct * rd - wd / 2));
                        const wx = w.wall === 'left' ? rx - 2.5 : rx + rw - 2.5;
                        return (
                          <g key={w.id} className="cursor-move" onPointerDown={onDragWin}>
                            <rect x={wx - 3} y={wy} width={11} height={wd} fill="transparent" />
                            <rect x={wx} y={wy} width={5} height={wd} fill={bg} stroke="#38bdf8" strokeWidth={1.3} />
                            <line x1={wx + 2.5} y1={wy} x2={wx + 2.5} y2={wy + wd} stroke={lineDim} strokeWidth={1.3} />
                          </g>
                        );
                      })}

                      {(room.fixtures?.doors || [{ id: 'd-def', wall: 'front', widthFt: 3.5, offsetPct: 24 }]).map((d) => {
                        const dw = Math.min(28, Math.max(14, (d.widthFt || 3.5) * PX_PER_FT * 0.65));
                        const pct = (d.offsetPct ?? 25) / 100;
                        const onDragDoor = (e) => {
                          e.stopPropagation();
                          onSelectItem?.({ kind: 'room', id: room.id });
                          setDragState({ mode: 'door', roomId: room.id, itemId: d.id });
                        };
                        if (d.wall === 'front') {
                          const dx = rx + Math.max(6, Math.min(rw - dw - 6, pct * rw - dw / 2));
                          return (
                            <g key={d.id} className="cursor-move" onPointerDown={onDragDoor}>
                              <rect x={dx - 2} y={rz + rd - dw} width={dw + 4} height={dw + 4} fill="transparent" />
                              <path d={`M ${dx} ${rz + rd} L ${dx} ${rz + rd - dw} A ${dw} ${dw} 0 0 1 ${dx + dw} ${rz + rd}`} fill="none" stroke={accentGold} strokeDasharray="2.5 2" strokeWidth={1.3} />
                              <line x1={dx} y1={rz + rd} x2={dx} y2={rz + rd - dw} stroke={accentGold} strokeWidth={2} />
                            </g>
                          );
                        }
                        if (d.wall === 'back') {
                          const dx = rx + Math.max(6, Math.min(rw - dw - 6, pct * rw - dw / 2));
                          return (
                            <g key={d.id} className="cursor-move" onPointerDown={onDragDoor}>
                              <rect x={dx - 2} y={rz - 2} width={dw + 4} height={dw + 4} fill="transparent" />
                              <path d={`M ${dx} ${rz} L ${dx} ${rz + dw} A ${dw} ${dw} 0 0 0 ${dx + dw} ${rz}`} fill="none" stroke={accentGold} strokeDasharray="2.5 2" strokeWidth={1.3} />
                              <line x1={dx} y1={rz} x2={dx} y2={rz + dw} stroke={accentGold} strokeWidth={2} />
                            </g>
                          );
                        }
                        if (d.wall === 'left') {
                          const dy = rz + Math.max(6, Math.min(rd - dw - 6, pct * rd - dw / 2));
                          return (
                            <g key={d.id} className="cursor-move" onPointerDown={onDragDoor}>
                              <rect x={rx - 2} y={dy - 2} width={dw + 4} height={dw + 4} fill="transparent" />
                              <path d={`M ${rx} ${dy} L ${rx + dw} ${dy} A ${dw} ${dw} 0 0 1 ${rx} ${dy + dw}`} fill="none" stroke={accentGold} strokeDasharray="2.5 2" strokeWidth={1.3} />
                              <line x1={rx} y1={dy} x2={rx + dw} y2={dy} stroke={accentGold} strokeWidth={2} />
                            </g>
                          );
                        }
                        const dy = rz + Math.max(6, Math.min(rd - dw - 6, pct * rd - dw / 2));
                        return (
                          <g key={d.id} className="cursor-move" onPointerDown={onDragDoor}>
                            <rect x={rx + rw - dw - 2} y={dy - 2} width={dw + 4} height={dw + 4} fill="transparent" />
                            <path d={`M ${rx + rw} ${dy} L ${rx + rw - dw} ${dy} A ${dw} ${dw} 0 0 0 ${rx + rw} ${dy + dw}`} fill="none" stroke={accentGold} strokeDasharray="2.5 2" strokeWidth={1.3} />
                            <line x1={rx + rw} y1={dy} x2={rx + rw - dw} y2={dy} stroke={accentGold} strokeWidth={2} />
                          </g>
                        );
                      })}
                    </g>
                  )}

                  {/* Carpenter Wardrobes / Walltroops (Draggable along room walls) */}
                  {(room.fixtures?.wardrobes || []).map((wb) => {
                    const wLen = Math.min((wb.wall === 'front' || wb.wall === 'back' ? rw : rd) * 0.72, (wb.widthFt || 6) * PX_PER_FT);
                    const depthPx = 11;
                    const pct = (wb.offsetPct ?? 50) / 100;
                    const isHoriz = wb.wall === 'front' || wb.wall === 'back';
                    const wx = isHoriz
                      ? rx + Math.max(5, Math.min(rw - wLen - 5, pct * rw - wLen / 2))
                      : wb.wall === 'left'
                      ? rx + 4
                      : rx + rw - depthPx - 4;
                    const wy = isHoriz
                      ? wb.wall === 'back'
                        ? rz + 4
                        : rz + rd - depthPx - 4
                      : rz + Math.max(5, Math.min(rd - wLen - 5, pct * rd - wLen / 2));
                    const ww = isHoriz ? wLen : depthPx;
                    const wh = isHoriz ? depthPx : wLen;
                    return (
                      <g
                        key={wb.id}
                        className="cursor-move"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onSelectItem?.({ kind: 'room', id: room.id });
                          setDragState({ mode: 'wardrobe', roomId: room.id, itemId: wb.id });
                        }}
                      >
                        <rect x={wx} y={wy} width={ww} height={wh} fill="#78350f" fillOpacity={0.7} stroke="#d97706" strokeWidth={1.3} rx={1.5} />
                        <line x1={wx} y1={wy} x2={wx + ww} y2={wy + wh} stroke="#fbbf24" strokeWidth={0.7} strokeOpacity={0.6} />
                      </g>
                    );
                  })}

                  {/* Furniture Blocks */}
                  {(room.type === 'living' || room.type === 'hall' || room.type === 'empty') && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      {(room.type !== 'empty'
                        ? (room.fixtures?.showcaseStyle || 'modern-tv-wall') !== 'none'
                        : Boolean(room.fixtures?.showcaseStyle && room.fixtures.showcaseStyle !== 'none')) && (
                        <rect x={rx + rw * 0.25} y={rz + 8} width={rw * 0.5} height={5} fill={accentGold} fillOpacity={0.65} />
                      )}
                      {(room.type !== 'empty'
                        ? (room.fixtures?.sofaCount ?? 1) > 0
                        : (room.fixtures?.sofaCount || 0) > 0) && (
                        <>
                          <rect x={rx + rw * 0.2} y={rz + rd * 0.56} width={rw * 0.58} height={rd * 0.18} rx={2} />
                          <rect x={rx + rw * 0.36} y={rz + rd * 0.38} width={rw * 0.28} height={rd * 0.12} />
                          {(room.fixtures?.sofaStyle === 'L-Shape' || (room.fixtures?.sofaCount || 0) >= 2) && (
                            <rect x={rx + rw * 0.14} y={rz + rd * 0.36} width={14} height={rd * 0.36} rx={2} />
                          )}
                        </>
                      )}
                    </g>
                  )}
                  {(room.type === 'dining' || (room.type === 'empty' && (room.fixtures?.diningSeats || 0) > 0)) && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      <rect x={rx + rw * 0.28} y={rz + rd * 0.32} width={rw * 0.44} height={rd * 0.34} rx={3} />
                      <circle cx={rx + rw * 0.38} cy={rz + rd * 0.25} r={4} />
                      <circle cx={rx + rw * 0.62} cy={rz + rd * 0.25} r={4} />
                      <circle cx={rx + rw * 0.38} cy={rz + rd * 0.72} r={4} />
                      <circle cx={rx + rw * 0.62} cy={rz + rd * 0.72} r={4} />
                    </g>
                  )}
                  {room.type === 'veranda' && (
                    <g stroke={textMuted} strokeWidth={1} fill="none">
                      <rect x={rx + 12} y={rz + rd * 0.35} width={28} height={14} rx={3} />
                      <circle cx={rx + rw * 0.65} cy={rz + rd * 0.5} r={9} />
                    </g>
                  )}
                  {room.type === 'shed' && (
                    <g stroke={textMuted} strokeWidth={1} strokeDasharray="4 3">
                      <line x1={rx} y1={rz} x2={rx + rw} y2={rz + rd} />
                      <line x1={rx + rw} y1={rz} x2={rx} y2={rz + rd} />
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
                      {room.fixtures?.shower !== false && (
                        <rect x={rx + rw - 36} y={rz + rd - 34} width={30} height={28} strokeDasharray="3 2" />
                      )}
                    </g>
                  )}
                  {(room.type === 'bedroom' || (room.type === 'empty' && (room.fixtures?.bedCount || 0) > 0)) && (
                    <g stroke={textMuted} strokeWidth={1.1} fill="none">
                      {(room.type === 'bedroom' ? (room.fixtures?.bedCount ?? 1) >= 1 : (room.fixtures?.bedCount || 0) >= 1) && (
                        <>
                          <rect x={rx + rw * 0.26} y={rz + 8} width={rw * 0.48} height={rd * 0.48} rx={2} />
                          <rect x={rx + rw * 0.29} y={rz + 11} width={rw * 0.19} height={9} rx={1.5} />
                          <rect x={rx + rw * 0.52} y={rz + 11} width={rw * 0.19} height={9} rx={1.5} />
                        </>
                      )}
                      {room.type === 'bedroom' && (room.fixtures?.wardrobeCount ?? 1) >= 1 && (
                        <rect x={rx + 5} y={rz + rd * 0.25} width={14} height={rd * 0.48} />
                      )}
                      {room.type === 'bedroom' && (room.fixtures?.wardrobeCount ?? 1) >= 2 && (
                        <rect x={rx + rw - 19} y={rz + rd * 0.25} width={14} height={rd * 0.48} />
                      )}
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

                  {/* Universal Appliances & Special Items (Fridge, Wash Machine, Aquarium, Bird Cage, Fans) */}
                  {room.fixtures?.fridge && (
                    <g>
                      <rect x={rx + 8} y={rz + 8} width={14} height={14} fill="#94a3b8" fillOpacity={0.5} stroke={linePrimary} strokeWidth={1} />
                      <text x={rx + 15} y={rz + 18} fill={textPrimary} fontSize="7" fontWeight="bold" textAnchor="middle">FR</text>
                    </g>
                  )}
                  {room.fixtures?.washingMachine && (
                    <g>
                      <rect x={rx + rw - 22} y={rz + 8} width={14} height={14} fill="#e2e8f0" stroke={linePrimary} strokeWidth={1} />
                      <circle cx={rx + rw - 15} cy={rz + 15} r={4} fill="none" stroke={lineDim} strokeWidth={1} />
                    </g>
                  )}
                  {room.fixtures?.aquarium && (
                    <g>
                      <rect x={rx + rw - 38} y={rz + 6} width={28} height={10} fill="#06b6d4" fillOpacity={0.6} stroke="#0284c7" strokeWidth={1.2} />
                      <text x={rx + rw - 24} y={rz + 14} fill="#0f172a" fontSize="6.5" fontWeight="bold" textAnchor="middle">AQUA</text>
                    </g>
                  )}
                  {room.fixtures?.birdCage && (
                    <g>
                      <circle cx={rx + 18} cy={rz + rd - 18} r={7} fill="#f59e0b" fillOpacity={0.45} stroke="#d97706" strokeWidth={1.2} />
                      <text x={rx + 18} y={rz + rd - 15.5} fill={textPrimary} fontSize="6.5" fontWeight="bold" textAnchor="middle">BC</text>
                    </g>
                  )}
                  {(room.electrical?.fans || 0) > 0 &&
                    Array.from({ length: Math.min(3, room.electrical.fans) }).map((_, fi) => {
                      const fx = rx + ((fi + 1) / (Math.min(3, room.electrical.fans) + 1)) * rw;
                      const fy = rz + rd * 0.5;
                      return (
                        <g key={`fan-${fi}`} stroke={lineDim} strokeWidth={1} opacity={0.75}>
                          <line x1={fx - 6} y1={fy - 6} x2={fx + 6} y2={fy + 6} />
                          <line x1={fx + 6} y1={fy - 6} x2={fx - 6} y2={fy + 6} />
                          <circle cx={fx} cy={fy} r={2} fill={bg} />
                        </g>
                      );
                    })}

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
                      <rect x={rx + 7} y={rz + 6} width={10} height={7} fill="#f59e0b" rx={1} />
                      {(() => {
                        const count = Math.min(12, room.electrical?.lights || 2);
                        const pts =
                          Array.isArray(room.electrical?.lightPositions) && room.electrical.lightPositions.length > 0
                            ? room.electrical.lightPositions
                            : Array.from({ length: count }).map((_, li) => {
                                const cols = count > 2 ? 2 : 1;
                                const rows = Math.ceil(count / cols);
                                return {
                                  x: ((li % cols) + 1) / (cols + 1),
                                  z: (Math.floor(li / cols) + 1) / (rows + 1),
                                };
                              });
                        return pts.map((pt, li) => {
                          const lx = rx + pt.x * rw;
                          const ly = rz + pt.z * rd;
                          return (
                            <g key={`lt-${li}`}>
                              <line x1={rx + 12} y1={rz + 10} x2={lx} y2={ly} stroke="#d97706" strokeWidth={1.1} strokeDasharray="3 2" />
                              <circle
                                cx={lx}
                                cy={ly}
                                r={5}
                                fill="#facc15"
                                stroke="#0f172a"
                                strokeWidth={1}
                                className="cursor-move"
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  onSelectItem?.({ kind: 'room', id: room.id });
                                  setDragState({ mode: 'light', roomId: room.id, idx: li, pts });
                                }}
                              />
                            </g>
                          );
                        });
                      })()}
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

            {/* Draggable Compound Gates on 2D Sheet */}
            {project.compound?.enabled !== false &&
              (project.compound?.gates || []).map((g) => {
                const isHoriz = g.side === 'front' || g.side === 'back';
                const totalLen = isHoriz ? project.plot.width : project.plot.depth;
                const gw = Math.min(totalLen - 2, Math.max(3, g.widthFt || 12));
                const center = Math.max(gw / 2 + 1, Math.min(totalLen - gw / 2 - 1, ((g.offsetPct ?? 50) / 100) * totalLen));
                const gx = isHoriz ? (center - gw / 2) * PX_PER_FT : (g.side === 'left' ? -4 : project.plot.width * PX_PER_FT - 4);
                const gy = isHoriz ? (g.side === 'back' ? -4 : project.plot.depth * PX_PER_FT - 4) : (center - gw / 2) * PX_PER_FT;
                return (
                  <g
                    key={g.id}
                    className="cursor-move"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDragState({ mode: 'gate', id: g.id, side: g.side });
                    }}
                  >
                    <rect
                      x={gx}
                      y={gy}
                      width={isHoriz ? gw * PX_PER_FT : 8}
                      height={isHoriz ? 8 : gw * PX_PER_FT}
                      fill="#f59e0b"
                      stroke="#0f172a"
                      strokeWidth={1.4}
                      rx={2}
                    />
                    <text
                      x={isHoriz ? gx + (gw * PX_PER_FT) / 2 : gx + 12}
                      y={isHoriz ? gy - 5 : gy + (gw * PX_PER_FT) / 2}
                      fill={accentGold}
                      fontSize="8"
                      fontWeight="bold"
                      textAnchor={isHoriz ? 'middle' : 'start'}
                    >
                      GATE ({g.widthFt}ft)
                    </text>
                  </g>
                );
              })}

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
                    <g>
                      {(welding.grillPattern || 'vertical') === 'horizontal' ? (
                        Array.from({ length: Math.max(3, Math.floor(H / spacing)) - 1 }).map((_, idx) => {
                          const by = ((idx + 1) * H) / Math.max(3, Math.floor(H / spacing));
                          return <line key={idx} x1={5} y1={by} x2={W - 5} y2={by} stroke={linePrimary} strokeWidth={1.8} />;
                        })
                      ) : welding.grillPattern === 'diamond' ? (
                        <>
                          {Array.from({ length: bars - 1 }).map((_, idx) => {
                            const x1 = ((idx + 1) * W) / bars;
                            return (
                              <g key={idx}>
                                <line x1={x1} y1={5} x2={Math.min(W - 5, x1 + W / bars)} y2={H - 5} stroke={linePrimary} strokeWidth={1.5} />
                                <line x1={x1} y1={H - 5} x2={Math.min(W - 5, x1 + W / bars)} y2={5} stroke={accentGold} strokeWidth={1.3} />
                              </g>
                            );
                          })}
                        </>
                      ) : welding.grillPattern === 'geometric' ? (
                        <>
                          {Array.from({ length: bars - 1 }).map((_, idx) => {
                            const bx = ((idx + 1) * W) / bars;
                            return <line key={idx} x1={bx} y1={5} x2={bx} y2={H - 5} stroke={linePrimary} strokeWidth={1.5} />;
                          })}
                          {Array.from({ length: 3 }).map((_, r) => {
                            const rx0 = W * (0.18 + r * 0.25);
                            return <rect key={r} x={rx0} y={H * 0.22} width={W * 0.14} height={H * 0.56} fill="none" stroke={accentGold} strokeWidth={2} />;
                          })}
                        </>
                      ) : (
                        <>
                          {Array.from({ length: bars - 1 }).map((_, idx) => {
                            const bx = ((idx + 1) * W) / bars;
                            return <line key={idx} x1={bx} y1={5} x2={bx} y2={H - 5} stroke={linePrimary} strokeWidth={1.6} />;
                          })}
                          <line x1={0} y1={H * 0.48} x2={W} y2={H * 0.48} stroke={accentGold} strokeWidth={2.5} />
                        </>
                      )}
                    </g>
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
                        WELD SPEC: 4mm FILLET ALL JOINTS • PATTERN: {(welding.grillPattern || 'vertical').toUpperCase()} • SPACING @ {welding.barSpacingIn}&quot; O.C. • COATING: {weldingCalc.paint.name}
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
