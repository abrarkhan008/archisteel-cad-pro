import React, { useState } from 'react';
import {
  Building2,
  Car,
  Eye,
  Flame,
  Flower2,
  Layers,
  Paintbrush,
  Plus,
  Ruler,
  Settings2,
  Trash2,
  Tv,
  Utensils,
  Warehouse,
  Zap,
} from './Icons';
import {
  CARPENTER_FINISHES,
  FACADE_STYLES,
  FLOOR_FINISHES,
  GRILL_PATTERNS,
  PAINT_PALETTE,
  ROOM_TYPES,
  STEEL_PROFILES,
  UNI_PAINT_THEMES,
  WELDING_PAINTS,
  WELDING_PRESETS,
} from '../data/presets';
import { formatArea, formatLen } from '../utils/calculations';
import NumInput from './NumInput';

export default function InspectorPanel({
  activePart,
  project,
  setProject,
  structural,
  siteMetrics,
  welding,
  setWelding,
  weldingCalc,
  selectedItem,
  onSelectItem,
  onUpdateRoom,
  onAddRoom,
  onDeleteRoom,
  onAddPot,
  onUpdatePot,
  onDeletePot,
  onDuplicateFloor,
  isolatedRoomId,
  setIsolatedRoomId,
  onUpdatePillar,
  onAddPillar,
  onDeletePillar,
  onResetPillars,
  onAutoGenerateHome,
  onAttachWeldingToHome,
  onRemoveAttachedWelding,
}) {
  const [tab, setTab] = useState('spaces');
  const [newRoomType, setNewRoomType] = useState('bedroom');
  const [newRoomFloor, setNewRoomFloor] = useState(0);
  const [autoCfg, setAutoCfg] = useState({
    plotWidth: project.plot.width,
    plotDepth: project.plot.depth,
    floors: project.structure.floors,
    hasBasement: Boolean(project.structure.hasBasement),
    bedrooms: 3,
    parkingCars: 2,
    hasGarden: true,
    hasRooftopShed: true,
    facadeStyle: project.facade?.style || 'luxury-louvers',
  });

  const selectedRoom =
    selectedItem?.kind === 'room'
      ? project.rooms.find((r) => r.id === selectedItem.id)
      : null;

  const selectedPillar =
    selectedItem?.kind === 'pillar'
      ? structural.pillars.find((p) => p.id === selectedItem.id)
      : null;

  const selectedPot =
    selectedItem?.kind === 'pot'
      ? project.pots.find((p) => p.id === selectedItem.id)
      : null;

  const unit = project.unit || 'ft';

  if (activePart === 'welding') {
    return (
      <div className="flex flex-col h-full bg-slate-950/95 text-slate-100">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-sky-400" />
            <h2 className="font-display font-semibold text-sm tracking-wide">
              WELDING & FABRICATION CAD
            </h2>
          </div>
          <span className="text-[11px] font-mono-cad px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
            {weldingCalc.totalWeightKg.toFixed(1)} kg
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-2">
              All Fabrication Types ({Object.keys(WELDING_PRESETS).length})
            </label>
            <div className="grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto pr-1">
              {Object.values(WELDING_PRESETS).map((wp) => (
                <button
                  key={wp.id}
                  onClick={() => setWelding({ ...wp })}
                  className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                    welding.type === wp.type
                      ? 'bg-sky-500/15 border-sky-400/60 text-sky-100'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-semibold">{wp.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {wp.widthFt}ft × {wp.heightFt}ft • {wp.type.replace(/-/g, ' ')}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Ruler className="w-3.5 h-3.5" />
              <span>Dimensions & Spacing</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Width (ft)</label>
                <NumInput
                  min={2}
                  max={60}
                  step={0.5}
                  value={welding.widthFt}
                  onChange={(v) => setWelding({ ...welding, widthFt: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Height (ft)</label>
                <NumInput
                  min={2}
                  max={25}
                  step={0.5}
                  value={welding.heightFt}
                  onChange={(v) => setWelding({ ...welding, heightFt: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              {(welding.type === 'truss-work' || welding.type === 'steel-stair') && (
                <>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      {welding.type === 'steel-stair' ? 'Stair Run Depth (ft)' : 'Truss Span Depth (ft)'}
                    </label>
                    <NumInput
                      min={4}
                      max={80}
                      step={1}
                      value={welding.depthFt}
                      onChange={(v) => setWelding({ ...welding, depthFt: v })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                    />
                  </div>
                  {welding.type === 'truss-work' && (
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Truss Pitch (°)</label>
                      <NumInput
                        min={5}
                        max={35}
                        value={welding.slopeDeg}
                        onChange={(v) => setWelding({ ...welding, slopeDeg: v })}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                      />
                    </div>
                  )}
                </>
              )}
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {welding.type === 'truss-work' ? 'Purlin Spacing (in)' : 'Bar / Channel Pitch (in)'}
                </label>
                <NumInput
                  min={2}
                  max={60}
                  step={0.5}
                  value={welding.barSpacingIn}
                  onChange={(v) => setWelding({ ...welding, barSpacingIn: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Fab Rate ($/kg)</label>
                <NumInput
                  min={0.5}
                  max={20}
                  step={0.1}
                  value={welding.laborRatePerKgUSD}
                  onChange={(v) => setWelding({ ...welding, laborRatePerKgUSD: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
            </div>

            {welding.type !== 'gear-rolling-shutter' && welding.type !== 'rolling-shutter' && welding.type !== 'truss-work' && (
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Front View Grill Pattern</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {GRILL_PATTERNS.map((gp) => (
                    <button
                      key={gp.id}
                      onClick={() => setWelding({ ...welding, grillPattern: gp.id })}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] text-left cursor-pointer transition ${
                        (welding.grillPattern || 'vertical') === gp.id
                          ? 'border-sky-400 bg-sky-500/15 text-sky-200 font-semibold'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {gp.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {(welding.type === 'sliding-gate' || welding.type === 'swing-gate' || welding.type === 'ss-railing') && (
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(welding.hasLaserPanel)}
                    onChange={(e) => setWelding({ ...welding, hasLaserPanel: e.target.checked })}
                    className="accent-sky-400"
                  />
                  {welding.type === 'ss-railing' ? 'Toughened Glass' : 'Laser Accent Panel'}
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(welding.hasSidePosts)}
                  onChange={(e) => setWelding({ ...welding, hasSidePosts: e.target.checked })}
                  className="accent-sky-400"
                />
                Side Jambs / Pillars
              </label>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">Steel Sections & Profiles</div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Main Frame / Guide / Post Section</label>
              <select
                value={welding.frameProfileId}
                onChange={(e) => setWelding({ ...welding, frameProfileId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs"
              >
                {STEEL_PROFILES.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.weightKgPerFt} kg/ft)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Infill Bars / Links / Purlin Section</label>
              <select
                value={welding.infillProfileId}
                onChange={(e) => setWelding({ ...welding, infillProfileId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs"
              >
                {STEEL_PROFILES.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.weightKgPerFt} kg/ft)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Welding Primer & Finish Paint</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {WELDING_PAINTS.map((wp) => (
                <button
                  key={wp.id}
                  onClick={() => setWelding({ ...welding, paintId: wp.id })}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left text-[11px] cursor-pointer transition ${
                    welding.paintId === wp.id
                      ? 'border-sky-400 bg-sky-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                    style={{ backgroundColor: wp.hex }}
                  />
                  <span className="truncate">{wp.name}</span>
                </button>
              ))}
            </div>
            <div className="pt-1 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">Accent Trim Coat:</span>
              <div className="flex items-center gap-1.5">
                {WELDING_PAINTS.map((wp) => (
                  <button
                    key={`acc-${wp.id}`}
                    onClick={() => setWelding({ ...welding, accentPaintId: wp.id })}
                    title={wp.name}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      welding.accentPaintId === wp.id ? 'border-amber-400 scale-115' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: wp.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Attach Welding Project Directly to Home Plan & Master Quote */}
          <div className="bg-gradient-to-br from-sky-500/15 to-slate-900 border border-sky-500/40 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-bold text-sky-300">Connect Welding to Home Construction</div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Attach this {welding.name} (Staircase, Gate, Door Mesh, Shed or Railing) directly into your Home Plan &amp; Master Quotation.
            </p>
            <button
              onClick={() => onAttachWeldingToHome?.(welding, weldingCalc)}
              className="w-full py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer transition"
            >
              + Attach to Home Plan &amp; Master Quote
            </button>
            {(project.weldingItems || []).length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Attached Welding Works ({project.weldingItems.length})
                </div>
                {project.weldingItems.map((wi) => (
                  <div key={wi.id} className="flex items-center justify-between bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800 text-[11px]">
                    <span className="truncate text-slate-200">{wi.name} ({wi.widthFt}×{wi.heightFt}ft)</span>
                    <button
                      onClick={() => onRemoveAttachedWelding?.(wi.id)}
                      className="text-rose-400 hover:text-rose-300 ml-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950/95 text-slate-100">
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/60 p-1 gap-1">
        {[
          { id: 'spaces', label: 'Rooms', icon: Layers },
          { id: 'site', label: 'Site/Base', icon: Building2 },
          { id: 'paint', label: 'Uni-Paint', icon: Paintbrush },
          { id: 'pots', label: 'Tanks/Shed', icon: Flower2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                active
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Selected Pillar Editor (visible whenever user taps a pillar in 3D or 2D!) */}
        {selectedPillar && (
          <div className="bg-slate-900/95 border border-rose-500/50 rounded-xl p-3 space-y-2.5 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-rose-400 font-semibold">
                  Selected Structural Pillar
                </div>
                <div className="text-sm font-bold text-white">
                  Column {selectedPillar.gridLabel} ({selectedPillar.sizeInch}&quot;×{selectedPillar.sizeInch}&quot;)
                </div>
              </div>
              <button
                onClick={() => onDeletePillar(selectedPillar.id)}
                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                title="Remove Pillar"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block">Pos X (ft)</label>
                <NumInput
                  min={0}
                  max={200}
                  step={0.5}
                  value={selectedPillar.x}
                  onChange={(v) => onUpdatePillar(selectedPillar.id, { x: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block">Pos Z (ft)</label>
                <NumInput
                  min={0}
                  max={200}
                  step={0.5}
                  value={selectedPillar.z}
                  onChange={(v) => onUpdatePillar(selectedPillar.id, { z: v })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block">Size (in)</label>
                <select
                  value={selectedPillar.sizeInch}
                  onChange={(e) => onUpdatePillar(selectedPillar.id, { sizeInch: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                >
                  {[9, 12, 15, 18, 24].map((sz) => (
                    <option key={sz} value={sz}>{sz}&quot;×{sz}&quot;</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-1.5 pt-1">
              <button
                onClick={onAddPillar}
                className="flex-1 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-semibold cursor-pointer"
              >
                + Add Pillar
              </button>
              <button
                onClick={onResetPillars}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
              >
                Reset Grid
              </button>
            </div>
          </div>
        )}

        {tab === 'spaces' && (
          <>
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-semibold text-amber-300 flex items-center justify-between">
                <span>Add Space / Room From Scratch</span>
                <span className="text-[10px] font-mono-cad text-slate-400">
                  {project.rooms.length} Spaces
                </span>
              </div>
              <div className="flex gap-1.5">
                <select
                  value={newRoomType}
                  onChange={(e) => setNewRoomType(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={newRoomFloor}
                  onChange={(e) => setNewRoomFloor(Number(e.target.value))}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                >
                  {project.structure.hasBasement && <option value={-1}>Basement</option>}
                  {Array.from({ length: project.structure.floors }).map((_, f) => (
                    <option key={f} value={f}>
                      {f === 0 ? 'Ground' : `Floor ${f}`}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onAddRoom(newRoomType, newRoomFloor)}
                  className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>

            {selectedRoom ? (
              <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-3.5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
                      Selected {selectedRoom.type} •{' '}
                      {selectedRoom.floor === -1
                        ? 'Basement (-1)'
                        : selectedRoom.floor === 0
                        ? 'Ground'
                        : `Floor ${selectedRoom.floor}`}
                    </div>
                    <input
                      type="text"
                      value={selectedRoom.name}
                      onChange={(e) => onUpdateRoom(selectedRoom.id, { name: e.target.value })}
                      className="bg-transparent border-b border-slate-700 focus:border-amber-400 text-sm font-semibold text-white outline-none w-full mt-0.5"
                    />
                  </div>
                  <button
                    onClick={() =>
                      setIsolatedRoomId((cur) => (cur === selectedRoom.id ? null : selectedRoom.id))
                    }
                    className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                      isolatedRoomId === selectedRoom.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-500/40 hover:bg-sky-500/30'
                    }`}
                    title="Inspect this single room alone in 3D"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isolatedRoomId === selectedRoom.id ? 'Exit Solo' : 'Solo 3D'}</span>
                  </button>
                  <button
                    onClick={() => onDeleteRoom(selectedRoom.id)}
                    className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer shrink-0"
                    title="Delete Room"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'width', label: 'Width (ft)', min: 4, max: 60 },
                    { key: 'depth', label: 'Depth (ft)', min: 4, max: 60 },
                    { key: 'height', label: 'Height (ft)', min: 8, max: 18 },
                    { key: 'x', label: 'Pos X (ft)', min: 0, max: project.plot.width },
                    { key: 'z', label: 'Pos Z (ft)', min: 0, max: project.plot.depth },
                  ].map((fld) => (
                    <div key={fld.key}>
                      <label className="text-[10px] text-slate-400 block mb-0.5">{fld.label}</label>
                      <NumInput
                        min={fld.min}
                        max={fld.max}
                        step={0.5}
                        value={selectedRoom[fld.key]}
                        onChange={(v) => onUpdateRoom(selectedRoom.id, { [fld.key]: v })}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Area</label>
                    <div className="bg-slate-950/60 border border-slate-800 rounded-lg px-2 py-1 text-xs font-mono-cad text-amber-300">
                      {formatArea(selectedRoom.width * selectedRoom.depth, unit)}
                    </div>
                  </div>
                </div>

                {(selectedRoom.type === 'living' || selectedRoom.type === 'hall' || selectedRoom.type === 'dining' || selectedRoom.type === 'empty') && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                      <Tv className="w-3.5 h-3.5" />
                      <span>TV Showcase, Sofa &amp; Dining Hall</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">TV Size</label>
                        <select
                          value={selectedRoom.fixtures?.tvSizeInch ?? (selectedRoom.type === 'empty' ? 0 : 75)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, tvSizeInch: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value={0}>No TV</option>
                          {[43, 55, 65, 75, 85, 98].map((sz) => (
                            <option key={sz} value={sz}>{sz}&quot; 4K OLED</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Showcase Design</label>
                        <select
                          value={selectedRoom.fixtures?.showcaseStyle || (selectedRoom.type === 'empty' ? 'none' : 'modern-tv-wall')}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, showcaseStyle: e.target.value },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value="none">No Showcase</option>
                          <option value="modern-tv-wall">Modern TV Wall</option>
                          <option value="wood-crockery">Wood Crockery Unit</option>
                          <option value="glass-display">Glass Display Unit</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Sofa Sets</label>
                        <select
                          value={selectedRoom.fixtures?.sofaCount ?? (selectedRoom.type === 'dining' || selectedRoom.type === 'empty' ? 0 : 1)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, sofaCount: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value={0}>No Sofa</option>
                          <option value={1}>1 Main Sofa</option>
                          <option value={2}>2 Sets (L-Shape)</option>
                          <option value={3}>3 Sets (Grand)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Dining Table Seats</label>
                        <select
                          value={selectedRoom.fixtures?.diningSeats ?? (selectedRoom.type === 'dining' ? 6 : 0)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, diningSeats: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value={0}>None</option>
                          <option value={4}>4 Seater</option>
                          <option value={6}>6 Seater</option>
                          <option value={8}>8 Seater Royal</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {(selectedRoom.type === 'bedroom' || selectedRoom.type === 'empty') && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="text-[11px] font-semibold text-violet-300">
                      Beds, Sleeping &amp; Room TV
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">No. of Beds</label>
                        <select
                          value={selectedRoom.fixtures?.bedCount ?? (selectedRoom.type === 'empty' ? 0 : 1)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, bedCount: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value={0}>0 (Empty)</option>
                          <option value={1}>1 Bed</option>
                          <option value={2}>2 Twin Beds</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Bed Size</label>
                        <select
                          value={selectedRoom.fixtures?.bedSize || 'King'}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, bedSize: e.target.value },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value="King">King</option>
                          <option value="Queen">Queen</option>
                          <option value="Single">Single</option>
                        </select>
                      </div>
                      {selectedRoom.type === 'bedroom' && (
                        <>
                          <div>
                            <label className="text-[10px] text-slate-400 block">Preset Wardrobes</label>
                            <select
                              value={selectedRoom.fixtures?.wardrobeCount ?? 1}
                              onChange={(e) =>
                                onUpdateRoom(selectedRoom.id, {
                                  fixtures: { ...selectedRoom.fixtures, wardrobeCount: Number(e.target.value) },
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                            >
                              <option value={0}>None</option>
                              <option value={1}>1 Wardrobe</option>
                              <option value={2}>2 Wardrobes</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block">Room TV</label>
                            <select
                              value={selectedRoom.fixtures?.tvSizeInch ?? 55}
                              onChange={(e) =>
                                onUpdateRoom(selectedRoom.id, {
                                  fixtures: { ...selectedRoom.fixtures, tvSizeInch: Number(e.target.value) },
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                            >
                              <option value={0}>No TV</option>
                              <option value={43}>43&quot;</option>
                              <option value={55}>55&quot;</option>
                              <option value={65}>65&quot;</option>
                            </select>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {selectedRoom.type === 'kitchen' && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                      <Utensils className="w-3.5 h-3.5" />
                      <span>Kitchen Counter & Island Specs</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Counter Depth (ft)</label>
                        <NumInput
                          min={1.8}
                          max={3.5}
                          step={0.1}
                          value={selectedRoom.fixtures?.counterDepth || 2.2}
                          onChange={(v) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, counterDepth: v },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-200 pt-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedRoom.fixtures?.island)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, island: e.target.checked },
                            })
                          }
                          className="accent-amber-400"
                        />
                        Center Island
                      </label>
                    </div>
                  </div>
                )}

                {selectedRoom.type === 'parking' && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <Car className="w-3.5 h-3.5" />
                      <span>Parking Bay Configuration</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Vehicles</label>
                        <select
                          value={selectedRoom.fixtures?.vehicleCount || 1}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, vehicleCount: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          <option value={1}>1 Car Bay</option>
                          <option value={2}>2 Cars Bay</option>
                          <option value={3}>3 Cars Stilt</option>
                        </select>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-200 pt-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedRoom.fixtures?.pergola)}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, pergola: e.target.checked },
                            })
                          }
                          className="accent-amber-400"
                        />
                        Pergola Roof
                      </label>
                    </div>
                  </div>
                )}

                {selectedRoom.type === 'washroom' && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-teal-300">Washroom Setup</span>
                      <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedRoom.fixtures?.isAttached !== false}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, isAttached: e.target.checked },
                            })
                          }
                          className="accent-teal-400"
                        />
                        {selectedRoom.fixtures?.isAttached !== false ? 'Attached Bath' : 'Common Bath'}
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Vanity Width (ft)</label>
                        <NumInput
                          min={2}
                          max={8}
                          step={0.5}
                          value={selectedRoom.fixtures?.vanityWidth || 3.5}
                          onChange={(v) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, vanityWidth: v },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-200 pt-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedRoom.fixtures?.shower !== false}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, shower: e.target.checked },
                            })
                          }
                          className="accent-teal-400"
                        />
                        Glass Shower
                      </label>
                    </div>
                  </div>
                )}

                {/* Carpenter Work: Wardrobes / Walltroops Placement & Edit */}
                {selectedRoom.type !== 'balcony' && selectedRoom.type !== 'parking' && selectedRoom.type !== 'pool' && selectedRoom.type !== 'shed' && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-amber-300">
                        Carpenter Wardrobes / Walltroops ({(selectedRoom.fixtures?.wardrobes || []).length})
                      </span>
                      <button
                        onClick={() => {
                          const cur = selectedRoom.fixtures?.wardrobes || [];
                          onUpdateRoom(selectedRoom.id, {
                            fixtures: {
                              ...selectedRoom.fixtures,
                              wardrobes: [
                                ...cur,
                                {
                                  id: `wb-${Date.now()}`,
                                  wall: 'left',
                                  widthFt: 6,
                                  heightFt: 7.5,
                                  offsetPct: 50,
                                  finishId: 'walnut',
                                },
                              ],
                            },
                          });
                        }}
                        className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] cursor-pointer"
                      >
                        + Add Wardrobe
                      </button>
                    </div>
                    {(selectedRoom.fixtures?.wardrobes || []).length === 0 ? (
                      <div className="text-[10px] text-slate-500">
                        No custom wardrobes added. Click + Add Wardrobe and drag on 2D sheet or choose wall below.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {(selectedRoom.fixtures?.wardrobes || []).map((wb, wi) => (
                          <div key={wb.id} className="bg-slate-950/75 border border-slate-800 rounded p-1.5 space-y-1 text-[10px]">
                            <div className="flex items-center justify-between">
                              <span className="text-amber-300 font-semibold">Wardrobe #{wi + 1}</span>
                              <button
                                onClick={() => {
                                  const next = (selectedRoom.fixtures?.wardrobes || []).filter((x) => x.id !== wb.id);
                                  onUpdateRoom(selectedRoom.id, {
                                    fixtures: { ...selectedRoom.fixtures, wardrobes: next },
                                  });
                                }}
                                className="text-rose-400 cursor-pointer"
                                title="Delete Wardrobe"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              <select
                                value={wb.wall || 'left'}
                                onChange={(e) => {
                                  const next = (selectedRoom.fixtures?.wardrobes || []).map((x) =>
                                    x.id === wb.id ? { ...x, wall: e.target.value } : x
                                  );
                                  onUpdateRoom(selectedRoom.id, {
                                    fixtures: { ...selectedRoom.fixtures, wardrobes: next },
                                  });
                                }}
                                className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5"
                              >
                                <option value="left">Left</option>
                                <option value="right">Right</option>
                                <option value="back">Back</option>
                                <option value="front">Front</option>
                              </select>
                              <NumInput
                                min={2}
                                max={20}
                                step={0.5}
                                value={wb.widthFt ?? 6}
                                onChange={(v) => {
                                  const next = (selectedRoom.fixtures?.wardrobes || []).map((x) =>
                                    x.id === wb.id ? { ...x, widthFt: v } : x
                                  );
                                  onUpdateRoom(selectedRoom.id, {
                                    fixtures: { ...selectedRoom.fixtures, wardrobes: next },
                                  });
                                }}
                                className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5 font-mono-cad"
                                title="Width ft"
                              />
                              <NumInput
                                min={4}
                                max={12}
                                step={0.5}
                                value={wb.heightFt ?? 7.5}
                                onChange={(v) => {
                                  const next = (selectedRoom.fixtures?.wardrobes || []).map((x) =>
                                    x.id === wb.id ? { ...x, heightFt: v } : x
                                  );
                                  onUpdateRoom(selectedRoom.id, {
                                    fixtures: { ...selectedRoom.fixtures, wardrobes: next },
                                  });
                                }}
                                className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5 font-mono-cad"
                                title="Height ft"
                              />
                              <select
                                value={wb.finishId || 'walnut'}
                                onChange={(e) => {
                                  const next = (selectedRoom.fixtures?.wardrobes || []).map((x) =>
                                    x.id === wb.id ? { ...x, finishId: e.target.value } : x
                                  );
                                  onUpdateRoom(selectedRoom.id, {
                                    fixtures: { ...selectedRoom.fixtures, wardrobes: next },
                                  });
                                }}
                                className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5"
                              >
                                {CARPENTER_FINISHES.map((cf) => (
                                  <option key={cf.id} value={cf.id}>
                                    {cf.name.split(' ')[0]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Floor Finish + Universal Appliances & Additions (Fridge, Washing Machine, Aquarium, Bird Cage) */}
                <div className="border-t border-slate-800 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-300">Appliances, Aquarium &amp; Bird Cage</span>
                    <select
                      value={selectedRoom.floorFinish}
                      onChange={(e) => onUpdateRoom(selectedRoom.id, { floorFinish: e.target.value })}
                      className="bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[10px]"
                    >
                      {FLOOR_FINISHES.map((ff) => (
                        <option key={ff.id} value={ff.id}>{ff.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {[
                      { k: 'fridge', label: 'Fridge' },
                      { k: 'washingMachine', label: 'Washing Machine' },
                      { k: 'aquarium', label: 'Aquarium Tank' },
                      { k: 'birdCage', label: 'Bird Cage' },
                    ].map((ap) => (
                      <label key={ap.k} className="flex items-center gap-1.5 bg-slate-950/70 px-2 py-1.5 rounded-lg border border-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedRoom.fixtures?.[ap.k])}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, [ap.k]: e.target.checked },
                            })
                          }
                          className="accent-amber-400"
                        />
                        <span>{ap.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Room Doors & Windows Manager */}
                {selectedRoom.type !== 'balcony' && selectedRoom.type !== 'parking' && selectedRoom.type !== 'pool' && selectedRoom.type !== 'shed' && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-sky-300">
                        Doors ({(selectedRoom.fixtures?.doors || [{ id: 'd' }]).length}) &amp; Windows ({(selectedRoom.fixtures?.windows || [{ id: 'w' }]).length})
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            const cur = selectedRoom.fixtures?.doors || [{ id: 'd-1', wall: 'front', widthFt: 3.5, offsetPct: 24, style: 'flush' }];
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: {
                                ...selectedRoom.fixtures,
                                doors: [...cur, { id: `d-${Date.now()}`, wall: 'left', widthFt: 3.5, offsetPct: 50, style: 'flush' }],
                              },
                            });
                          }}
                          className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] cursor-pointer"
                        >
                          +Door
                        </button>
                        <button
                          onClick={() => {
                            const cur = selectedRoom.fixtures?.windows || [{ id: 'w-1', wall: 'front', widthFt: 4.5, offsetPct: 68 }];
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: {
                                ...selectedRoom.fixtures,
                                windows: [...cur, { id: `w-${Date.now()}`, wall: 'right', widthFt: 4.5, offsetPct: 50 }],
                              },
                            });
                          }}
                          className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] cursor-pointer"
                        >
                          +Win
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1 max-h-28 overflow-y-auto">
                      {(selectedRoom.fixtures?.doors || [{ id: 'd-def', wall: 'front', widthFt: 3.5, offsetPct: 24, style: 'flush' }]).map((d, di) => (
                        <div key={d.id} className="flex items-center gap-1 bg-slate-950/70 px-1.5 py-1 rounded text-[10px]">
                          <span className="text-amber-300 w-7 shrink-0">D{di + 1}</span>
                          <select
                            value={d.wall}
                            onChange={(e) => {
                              const base = selectedRoom.fixtures?.doors || [d];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, doors: base.map((x) => (x.id === d.id ? { ...x, wall: e.target.value } : x)) },
                              });
                            }}
                            className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5"
                          >
                            <option value="front">Front</option>
                            <option value="back">Back</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                          </select>
                          <NumInput
                            min={2.5}
                            max={10}
                            step={0.5}
                            value={d.widthFt}
                            onChange={(v) => {
                              const base = selectedRoom.fixtures?.doors || [d];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, doors: base.map((x) => (x.id === d.id ? { ...x, widthFt: v } : x)) },
                              });
                            }}
                            className="w-11 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 font-mono-cad"
                            title="Width ft"
                          />
                          <button
                            onClick={() => {
                              const base = selectedRoom.fixtures?.doors || [];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, doors: base.filter((x) => x.id !== d.id) },
                              });
                            }}
                            className="ml-auto text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {(selectedRoom.fixtures?.windows || [{ id: 'w-def', wall: 'front', widthFt: 4.5, offsetPct: 68 }]).map((w, wi) => (
                        <div key={w.id} className="flex items-center gap-1 bg-slate-950/70 px-1.5 py-1 rounded text-[10px]">
                          <span className="text-sky-300 w-7 shrink-0">W{wi + 1}</span>
                          <select
                            value={w.wall}
                            onChange={(e) => {
                              const base = selectedRoom.fixtures?.windows || [w];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, windows: base.map((x) => (x.id === w.id ? { ...x, wall: e.target.value } : x)) },
                              });
                            }}
                            className="bg-slate-900 border border-slate-700 rounded px-1 py-0.5"
                          >
                            <option value="front">Front</option>
                            <option value="back">Back</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                          </select>
                          <NumInput
                            min={2}
                            max={14}
                            step={0.5}
                            value={w.widthFt}
                            onChange={(v) => {
                              const base = selectedRoom.fixtures?.windows || [w];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, windows: base.map((x) => (x.id === w.id ? { ...x, widthFt: v } : x)) },
                              });
                            }}
                            className="w-11 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 font-mono-cad"
                            title="Width ft"
                          />
                          <button
                            onClick={() => {
                              const base = selectedRoom.fixtures?.windows || [];
                              onUpdateRoom(selectedRoom.id, {
                                fixtures: { ...selectedRoom.fixtures, windows: base.filter((x) => x.id !== w.id) },
                              });
                            }}
                            className="ml-auto text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-800 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-yellow-300">
                    <span className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      Lights, Fans &amp; Electrical
                    </span>
                    <button
                      onClick={() =>
                        onUpdateRoom(selectedRoom.id, {
                          electrical: { ...selectedRoom.electrical, lightPositions: undefined },
                        })
                      }
                      className="text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer"
                    >
                      Reset Lights
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { k: 'lights', label: 'Lights' },
                      { k: 'fans', label: 'Fans' },
                      { k: 'sockets', label: 'Sockets' },
                      { k: 'ac', label: 'AC' },
                    ].map((ep) => (
                      <div key={ep.k}>
                        <label className="text-[10px] text-slate-400 block">{ep.label}</label>
                        <NumInput
                          min={0}
                          max={12}
                          value={selectedRoom.electrical?.[ep.k] ?? 0}
                          onChange={(v) =>
                            onUpdateRoom(selectedRoom.id, {
                              electrical: {
                                ...selectedRoom.electrical,
                                lightPositions: ep.k === 'lights' ? undefined : selectedRoom.electrical?.lightPositions,
                                [ep.k]: v,
                              },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 bg-slate-900/40 border border-dashed border-slate-800 rounded-xl p-3 text-center">
                Tap any room in 3D/2D or select below to preview Solo 3D, edit dimensions & paint.
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                All Building Spaces
              </div>
              {project.rooms.map((rm) => {
                const isSel = selectedRoom?.id === rm.id;
                return (
                  <button
                    key={rm.id}
                    onClick={() => onSelectItem({ kind: 'room', id: rm.id })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                      isSel
                        ? 'bg-amber-500/15 border-amber-500/50 text-white'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{rm.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {rm.floor === -1 ? 'Basement (-1)' : rm.floor === 0 ? 'Ground' : `Floor ${rm.floor}`} • {rm.type}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-cad text-amber-300 shrink-0 ml-2">
                      {formatLen(rm.width, unit)}×{formatLen(rm.depth, unit)}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'site' && (
          <div className="space-y-4">
            {/* Parametric Auto-Generate Home From Site Size */}
            <div className="bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-900 border border-amber-500/40 rounded-xl p-3.5 space-y-3">
              <div className="text-xs font-bold text-amber-300 flex items-center justify-between">
                <span>Auto-Generate Home From Site Size</span>
                <span className="text-[10px] font-mono-cad bg-amber-500/20 px-1.5 py-0.5 rounded">SMART CAD</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-300 block">Site Width (ft)</label>
                  <NumInput
                    min={20}
                    max={150}
                    value={autoCfg.plotWidth}
                    onChange={(v) => setAutoCfg({ ...autoCfg, plotWidth: v })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block">Site Depth (ft)</label>
                  <NumInput
                    min={25}
                    max={200}
                    value={autoCfg.plotDepth}
                    onChange={(v) => setAutoCfg({ ...autoCfg, plotDepth: v })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block">Floors</label>
                  <select
                    value={autoCfg.floors}
                    onChange={(e) => setAutoCfg({ ...autoCfg, floors: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                  >
                    {[1, 2, 3, 4].map((f) => (
                      <option key={f} value={f}>{f} {f === 1 ? 'Floor' : 'Floors'}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block">Bedrooms</label>
                  <select
                    value={autoCfg.bedrooms}
                    onChange={(e) => setAutoCfg({ ...autoCfg, bedrooms: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                  >
                    {[1, 2, 3, 4, 5].map((b) => (
                      <option key={b} value={b}>{b} Bedrooms</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block">Parking Cars</label>
                  <select
                    value={autoCfg.parkingCars}
                    onChange={(e) => setAutoCfg({ ...autoCfg, parkingCars: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                  >
                    {[0, 1, 2, 3].map((c) => (
                      <option key={c} value={c}>{c === 0 ? 'No Parking' : `${c} Car Bay`}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col justify-end gap-1 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCfg.hasBasement}
                      onChange={(e) => setAutoCfg({ ...autoCfg, hasBasement: e.target.checked })}
                      className="accent-amber-400"
                    />
                    Basement
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCfg.hasGarden}
                      onChange={(e) => setAutoCfg({ ...autoCfg, hasGarden: e.target.checked })}
                      className="accent-emerald-400"
                    />
                    Garden/Pots
                  </label>
                </div>
              </div>
              <button
                onClick={() => onAutoGenerateHome?.(autoCfg)}
                className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition shadow-lg shadow-amber-500/20"
              >
                Auto-Generate Complete Home Plan
              </button>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5" />
                <span>Site Plot & Setback Analysis</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { k: 'width', label: 'Plot Width (ft)' },
                  { k: 'depth', label: 'Plot Depth (ft)' },
                  { k: 'setbackFront', label: 'Front Setback' },
                  { k: 'setbackBack', label: 'Rear Setback' },
                  { k: 'setbackLeft', label: 'Left Setback' },
                  { k: 'setbackRight', label: 'Right Setback' },
                ].map((f) => (
                  <div key={f.k}>
                    <label className="text-[10px] text-slate-400 block mb-0.5">{f.label}</label>
                    <NumInput
                      min={0}
                      max={200}
                      value={project.plot[f.k]}
                      onChange={(v) =>
                        setProject((p) => ({
                          ...p,
                          plot: { ...p.plot, [f.k]: v },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800">
                  <div className="text-slate-400">Ground Coverage</div>
                  <div className="font-mono-cad text-emerald-300 font-semibold">
                    {siteMetrics.groundCoveragePct.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800">
                  <div className="text-slate-400">Achieved FAR/FSI</div>
                  <div className="font-mono-cad text-sky-300 font-semibold">
                    {siteMetrics.achievedFAR.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            {/* Basement + RCC Pillars + Floors */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="text-xs font-semibold text-sky-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Settings2 className="w-3.5 h-3.5" />
                  Basement, Pillars & Floors
                </span>
                <span className="font-mono-cad text-amber-300">{structural.pillarCount} Pillars</span>
              </div>

              <label className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2 text-xs cursor-pointer">
                <span className="font-semibold text-slate-200">Include Underground Basement (-1)</span>
                <input
                  type="checkbox"
                  checked={Boolean(project.structure.hasBasement)}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      structure: { ...p.structure, hasBasement: e.target.checked },
                    }))
                  }
                  className="accent-amber-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Above-Ground Floors</label>
                  <select
                    value={project.structure.floors}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, floors: Number(e.target.value) },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Story' : n === 2 ? 'Stories (Duplex)' : 'Stories'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Floor Height (ft)</label>
                  <NumInput
                    min={9}
                    max={16}
                    step={0.5}
                    value={project.structure.floorHeight}
                    onChange={(v) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, floorHeight: v },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Grid X (ft)</label>
                  <NumInput
                    min={8}
                    max={22}
                    value={project.structure.pillarGridX}
                    onChange={(v) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, pillarGridX: v },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Grid Z (ft)</label>
                  <NumInput
                    min={8}
                    max={22}
                    value={project.structure.pillarGridZ}
                    onChange={(v) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, pillarGridZ: v },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Size (inch)</label>
                  <select
                    value={project.structure.pillarSizeInch}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, pillarSizeInch: Number(e.target.value) },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                  >
                    {[9, 12, 15, 18].map((sz) => (
                      <option key={sz} value={sz}>{sz}&quot; × {sz}&quot; RCC</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Beam Depth (inch)</label>
                  <select
                    value={project.structure.beamDepthInch}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, beamDepthInch: Number(e.target.value) },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                  >
                    {[12, 15, 18, 21, 24].map((bd) => (
                      <option key={bd} value={bd}>{bd}&quot; Deep Beam</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-[11px] font-mono-cad text-slate-300 bg-slate-950/70 rounded-lg p-2.5 border border-slate-800">
                Concrete: <span className="text-sky-300">{structural.totalConcreteM3.toFixed(1)} m³</span> • Steel Rods: <span className="text-amber-300">{Math.round(structural.totalRebarKg).toLocaleString()} kg</span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={onAddPillar}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  + Add Custom Pillar
                </button>
                <button
                  onClick={onResetPillars}
                  className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                >
                  Reset Grid
                </button>
              </div>

              {project.structure.floors >= 2 && onDuplicateFloor && (
                <button
                  onClick={() => onDuplicateFloor(0, 1)}
                  className="w-full py-2 px-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold cursor-pointer transition"
                >
                  Clone Ground Floor Layout to Floor 1 (Duplex)
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'paint' && (
          <div className="space-y-4">
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="text-xs font-semibold text-amber-300">Paint Mode</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() =>
                    setProject((p) => ({
                      ...p,
                      paintConfig: { ...p.paintConfig, mode: 'uni' },
                    }))
                  }
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    project.paintConfig.mode === 'uni'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Uni-Paint (Whole Home)
                </button>
                <button
                  onClick={() =>
                    setProject((p) => ({
                      ...p,
                      paintConfig: { ...p.paintConfig, mode: 'custom' },
                    }))
                  }
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    project.paintConfig.mode === 'custom'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Per-Room Custom
                </button>
              </div>
            </div>

            {project.paintConfig.mode === 'uni' ? (
              <>
                <div className="space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Luxury Uni-Paint Palettes
                  </div>
                  {UNI_PAINT_THEMES.map((ut) => {
                    const p1 = PAINT_PALETTE.find((x) => x.id === ut.primary);
                    const p2 = PAINT_PALETTE.find((x) => x.id === ut.accent);
                    const p3 = PAINT_PALETTE.find((x) => x.id === ut.exterior);
                    const active = project.paintConfig.uniThemeId === ut.id;
                    return (
                      <button
                        key={ut.id}
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            paintConfig: {
                              ...p.paintConfig,
                              uniThemeId: ut.id,
                              primaryInteriorId: ut.primary,
                              accentPaintId: ut.accent,
                              exteriorPaintId: ut.exterior,
                              trimPaintId: ut.trim,
                            },
                          }))
                        }
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left cursor-pointer transition ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-xs font-semibold">{ut.name}</span>
                        <div className="flex items-center gap-1">
                          {[p1, p2, p3].map((sw, idx) => (
                            <span
                              key={idx}
                              className="w-4 h-4 rounded-full border border-white/25"
                              style={{ backgroundColor: sw?.hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-3">
                  {[
                    { key: 'primaryInteriorId', label: 'Primary Interior Walls' },
                    { key: 'accentPaintId', label: 'Feature / TV Accent Walls' },
                    { key: 'exteriorPaintId', label: 'Exterior Facade & Parking' },
                  ].map((slot) => (
                    <div key={slot.key}>
                      <div className="text-[11px] text-slate-400 mb-1.5">{slot.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {PAINT_PALETTE.map((sw) => (
                          <button
                            key={sw.id}
                            title={`${sw.name} (${sw.finish})`}
                            onClick={() =>
                              setProject((p) => ({
                                ...p,
                                paintConfig: { ...p.paintConfig, [slot.key]: sw.id },
                              }))
                            }
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                              project.paintConfig[slot.key] === sw.id
                                ? 'border-amber-400 scale-110'
                                : 'border-white/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-3">
                {selectedRoom ? (
                  <>
                    <div className="text-xs font-semibold text-amber-300">
                      Painting: {selectedRoom.name}
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5">Room Main Wall Paint</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PAINT_PALETTE.map((sw) => (
                          <button
                            key={sw.id}
                            onClick={() => onUpdateRoom(selectedRoom.id, { paintId: sw.id })}
                            className={`flex items-center gap-2 p-1.5 rounded-lg border text-[11px] cursor-pointer ${
                              selectedRoom.paintId === sw.id
                                ? 'border-amber-400 bg-amber-500/15 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-300'
                            }`}
                          >
                            <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20" style={{ backgroundColor: sw.hex }} />
                            <span className="truncate">{sw.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5">Room Feature Wall Accent</div>
                      <div className="flex flex-wrap gap-1.5">
                        {PAINT_PALETTE.map((sw) => (
                          <button
                            key={sw.id}
                            title={sw.name}
                            onClick={() => onUpdateRoom(selectedRoom.id, { accentPaintId: sw.id })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedRoom.accentPaintId === sw.id ? 'border-amber-400 scale-110' : 'border-white/20'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-400 text-center py-4">
                    Select any room in 3D or 2D to customize its individual wall paint.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COMPOUND & GATES, FRONT DESIGN, EDITABLE TANKS, SHED & GARDEN */}
        {tab === 'pots' && (
          <div className="space-y-4">
            {/* Compound Wall & Editable Gates */}
            <div className="bg-slate-900/75 border border-amber-500/30 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300">Compound Wall &amp; Gates</span>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.compound?.enabled !== false}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        compound: { ...(p.compound || { wallHeight: 5.5, gates: [] }), enabled: e.target.checked },
                      }))
                    }
                    className="accent-amber-400"
                  />
                  Show
                </label>
              </div>
              {project.compound?.enabled !== false && (
                <>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400">Compound Wall Height (ft)</span>
                    <NumInput
                      min={3}
                      max={10}
                      step={0.5}
                      value={project.compound?.wallHeight || 5.5}
                      onChange={(v) =>
                        setProject((p) => ({
                          ...p,
                          compound: { ...p.compound, wallHeight: v },
                        }))
                      }
                      className="w-16 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-cad"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-300 font-semibold">Gates ({(project.compound?.gates || []).length})</span>
                    <button
                      onClick={() =>
                        setProject((p) => ({
                          ...p,
                          compound: {
                            ...(p.compound || { enabled: true, wallHeight: 5.5 }),
                            gates: [
                              ...(p.compound?.gates || []),
                              { id: `gate-${Date.now()}`, label: 'Side Gate', side: 'left', offsetPct: 50, widthFt: 8, heightFt: 6, style: 'swing', color: '#1e293b' },
                            ],
                          },
                        }))
                      }
                      className="px-2 py-1 rounded bg-amber-500 text-slate-950 font-semibold text-[10px] cursor-pointer"
                    >
                      + Add Gate
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {(project.compound?.gates || []).map((g, gi) => (
                      <div key={g.id} className="bg-slate-950/70 border border-slate-800 rounded-lg p-2 space-y-1.5 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-amber-300">Gate {gi + 1}</span>
                          <button
                            onClick={() =>
                              setProject((p) => ({
                                ...p,
                                compound: { ...p.compound, gates: (p.compound?.gates || []).filter((x) => x.id !== g.id) },
                              }))
                            }
                            className="text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <select
                            value={g.side}
                            onChange={(e) =>
                              setProject((p) => ({
                                ...p,
                                compound: { ...p.compound, gates: p.compound.gates.map((x) => (x.id === g.id ? { ...x, side: e.target.value } : x)) },
                              }))
                            }
                            className="bg-slate-900 border border-slate-700 rounded px-1 py-1"
                          >
                            <option value="front">Front</option>
                            <option value="back">Back</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                          </select>
                          <NumInput
                            min={3}
                            max={30}
                            step={0.5}
                            value={g.widthFt}
                            onChange={(v) =>
                              setProject((p) => ({
                                ...p,
                                compound: { ...p.compound, gates: p.compound.gates.map((x) => (x.id === g.id ? { ...x, widthFt: v } : x)) },
                              }))
                            }
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 font-mono-cad"
                            title="Gate Width (ft)"
                          />
                          <NumInput
                            min={5}
                            max={95}
                            value={g.offsetPct}
                            onChange={(v) =>
                              setProject((p) => ({
                                ...p,
                                compound: { ...p.compound, gates: p.compound.gates.map((x) => (x.id === g.id ? { ...x, offsetPct: v } : x)) },
                              }))
                            }
                            className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 font-mono-cad"
                            title="Position %"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Front Facade & Garden Toggle */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-amber-300">Front Elevation & Garden Design</div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Front Facade Style</label>
                <select
                  value={project.facade?.style || 'modern-minimal'}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      facade: { ...p.facade, style: e.target.value },
                    }))
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
                >
                  {FACADE_STYLES.map((fs) => (
                    <option key={fs.id} value={fs.id}>{fs.name}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2 text-xs cursor-pointer">
                <span>Include Front Garden & Pots</span>
                <input
                  type="checkbox"
                  checked={project.facade?.hasGarden !== false}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      facade: { ...p.facade, hasGarden: e.target.checked },
                    }))
                  }
                  className="accent-emerald-400"
                />
              </label>
            </div>

            {/* Rooftop & Underground Water Tanks */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-sky-300">Water Tanks (Roof & Underground)</div>
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Top Overhead Water Tank</span>
                <input
                  type="checkbox"
                  checked={Boolean(project.structure.rooftopTank?.enabled)}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      structure: {
                        ...p.structure,
                        rooftopTank: { ...p.structure.rooftopTank, enabled: e.target.checked },
                      },
                    }))
                  }
                  className="accent-sky-400"
                />
              </label>
              {project.structure.rooftopTank?.enabled && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block">Capacity (Liters)</label>
                    <select
                      value={project.structure.rooftopTank.capacityLiters || 2000}
                      onChange={(e) =>
                        setProject((p) => ({
                          ...p,
                          structure: {
                            ...p.structure,
                            rooftopTank: { ...p.structure.rooftopTank, capacityLiters: Number(e.target.value) },
                          },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                    >
                      {[1000, 1500, 2000, 3000, 5000].map((cap) => (
                        <option key={cap} value={cap}>{cap} Liters</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Tower Height (ft)</label>
                    <NumInput
                      min={2}
                      max={12}
                      step={0.5}
                      value={project.structure.rooftopTank.towerHeightFt || 5}
                      onChange={(v) =>
                        setProject((p) => ({
                          ...p,
                          structure: {
                            ...p.structure,
                            rooftopTank: { ...p.structure.rooftopTank, towerHeightFt: v },
                          },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Pos X (ft)</label>
                    <NumInput
                      min={1}
                      max={100}
                      value={project.structure.rooftopTank.offsetX ?? 30}
                      onChange={(v) =>
                        setProject((p) => ({
                          ...p,
                          structure: {
                            ...p.structure,
                            rooftopTank: { ...p.structure.rooftopTank, offsetX: v },
                          },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Pos Z (ft)</label>
                    <NumInput
                      min={1}
                      max={100}
                      value={project.structure.rooftopTank.offsetZ ?? 10}
                      onChange={(v) =>
                        setProject((p) => ({
                          ...p,
                          structure: {
                            ...p.structure,
                            rooftopTank: { ...p.structure.rooftopTank, offsetZ: v },
                          },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between text-xs cursor-pointer pt-1 border-t border-slate-800">
                <span>Underground Sump Tank (Editable)</span>
                <input
                  type="checkbox"
                  checked={Boolean(project.structure.undergroundTank?.enabled)}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      structure: {
                        ...p.structure,
                        undergroundTank: { ...p.structure.undergroundTank, enabled: e.target.checked },
                      },
                    }))
                  }
                  className="accent-sky-400"
                />
              </label>
              {project.structure.undergroundTank?.enabled && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { k: 'capacityLiters', label: 'Capacity (L)' },
                    { k: 'widthFt', label: 'Sump W (ft)' },
                    { k: 'depthFt', label: 'Sump D (ft)' },
                    { k: 'x', label: 'Pos X (ft)' },
                    { k: 'z', label: 'Pos Z (ft)' },
                  ].map((sf) => (
                    <div key={sf.k}>
                      <label className="text-[10px] text-slate-400 block">{sf.label}</label>
                      <NumInput
                        min={0}
                        max={50000}
                        step={sf.k === 'capacityLiters' ? 500 : 0.5}
                        value={project.structure.undergroundTank[sf.k] ?? 6}
                        onChange={(v) =>
                          setProject((p) => ({
                            ...p,
                            structure: {
                              ...p.structure,
                              undergroundTank: { ...p.structure.undergroundTank, [sf.k]: v },
                            },
                          }))
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rooftop Sheet Shed Builder */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <Warehouse className="w-4 h-4" />
                  <span>Top Side Sheet Shed</span>
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(project.structure.rooftopShed?.enabled)}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: {
                          ...p.structure,
                          rooftopShed: { ...p.structure.rooftopShed, enabled: e.target.checked },
                        },
                      }))
                    }
                    className="accent-emerald-400"
                  />
                  <span>Enable</span>
                </label>
              </div>
              {project.structure.rooftopShed?.enabled && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { k: 'width', label: 'Shed Width (ft)' },
                    { k: 'depth', label: 'Shed Depth (ft)' },
                    { k: 'height', label: 'Shed Height (ft)' },
                    { k: 'pitchHeight', label: 'Roof Pitch (ft)' },
                    { k: 'offsetX', label: 'Offset X (ft)' },
                    { k: 'offsetZ', label: 'Offset Z (ft)' },
                  ].map((fld) => (
                    <div key={fld.k}>
                      <label className="text-[10px] text-slate-400 block mb-0.5">{fld.label}</label>
                      <NumInput
                        min={0}
                        max={60}
                        step={0.5}
                        value={project.structure.rooftopShed[fld.k] ?? (fld.k === 'pitchHeight' ? 2.4 : 6)}
                        onChange={(v) =>
                          setProject((p) => ({
                            ...p,
                            structure: {
                              ...p.structure,
                              rooftopShed: {
                                ...p.structure.rooftopShed,
                                [fld.k]: v,
                              },
                            },
                          }))
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Planter Pots */}
            {project.facade?.hasGarden !== false && (
              <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <Flower2 className="w-4 h-4" />
                    <span>Planter Pots & Plants ({project.pots.length})</span>
                  </div>
                  <button
                    onClick={onAddPot}
                    className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-2.5 py-1 rounded-lg text-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Pot
                  </button>
                </div>

                {selectedPot && (
                  <div className="bg-slate-950/80 border border-emerald-500/40 rounded-lg p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                      <span>Editing Pot #{selectedPot.id}</span>
                      <button
                        onClick={() => onDeletePot(selectedPot.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Plant Style</label>
                        <select
                          value={selectedPot.style}
                          onChange={(e) => onUpdatePot(selectedPot.id, { style: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          <option value="palm">Royal Palm</option>
                          <option value="ficus">Ficus Canopy</option>
                          <option value="cypress">Cypress Cone</option>
                          <option value="monstera">Monstera Shrub</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Pot Shape</label>
                        <select
                          value={selectedPot.potShape}
                          onChange={(e) => onUpdatePot(selectedPot.id, { potShape: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          <option value="tapered">Tapered Vase</option>
                          <option value="square">Modern Square</option>
                          <option value="cylinder">Cylinder Drum</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Pos X (ft)</label>
                        <NumInput
                          min={0}
                          max={200}
                          value={selectedPot.x}
                          onChange={(v) => onUpdatePot(selectedPot.id, { x: v })}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Pos Z (ft)</label>
                        <NumInput
                          min={0}
                          max={200}
                          value={selectedPot.z}
                          onChange={(v) => onUpdatePot(selectedPot.id, { z: v })}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {project.pots.map((pot, idx) => (
                    <button
                      key={pot.id}
                      onClick={() => onSelectItem({ kind: 'pot', id: pot.id })}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        selectedPot?.id === pot.id
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300'
                      }`}
                    >
                      <span className="capitalize">
                        #{idx + 1} {pot.style} ({pot.potShape})
                      </span>
                      <span className="font-mono-cad text-[10px] text-slate-400">
                        ({pot.x}, {pot.z}) F{(pot.floor || 0) + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
