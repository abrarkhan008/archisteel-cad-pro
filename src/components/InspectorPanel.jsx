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
  FACADE_STYLES,
  FLOOR_FINISHES,
  PAINT_PALETTE,
  ROOM_TYPES,
  STEEL_PROFILES,
  UNI_PAINT_THEMES,
  WELDING_PAINTS,
  WELDING_PRESETS,
} from '../data/presets';
import { formatArea, formatLen } from '../utils/calculations';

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
                <input
                  type="number"
                  min={2}
                  max={60}
                  step={0.5}
                  value={welding.widthFt}
                  onChange={(e) => setWelding({ ...welding, widthFt: Number(e.target.value) || 2 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Height (ft)</label>
                <input
                  type="number"
                  min={2}
                  max={25}
                  step={0.5}
                  value={welding.heightFt}
                  onChange={(e) => setWelding({ ...welding, heightFt: Number(e.target.value) || 2 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              {(welding.type === 'truss-work' || welding.type === 'steel-stair') && (
                <>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      {welding.type === 'steel-stair' ? 'Stair Run Depth (ft)' : 'Truss Span Depth (ft)'}
                    </label>
                    <input
                      type="number"
                      min={6}
                      max={80}
                      step={1}
                      value={welding.depthFt}
                      onChange={(e) => setWelding({ ...welding, depthFt: Number(e.target.value) || 8 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                    />
                  </div>
                  {welding.type === 'truss-work' && (
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Truss Pitch (°)</label>
                      <input
                        type="number"
                        min={5}
                        max={35}
                        value={welding.slopeDeg}
                        onChange={(e) => setWelding({ ...welding, slopeDeg: Number(e.target.value) || 12 })}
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
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={welding.barSpacingIn}
                  onChange={(e) => setWelding({ ...welding, barSpacingIn: Number(e.target.value) || 4 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Fab Rate ($/kg)</label>
                <input
                  type="number"
                  min={0.5}
                  max={20}
                  step={0.1}
                  value={welding.laborRatePerKgUSD}
                  onChange={(e) => setWelding({ ...welding, laborRatePerKgUSD: Number(e.target.value) || 1 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                />
              </div>
            </div>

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
                <input
                  type="number"
                  step={0.5}
                  value={selectedPillar.x}
                  onChange={(e) => onUpdatePillar(selectedPillar.id, { x: Number(e.target.value) || 0 })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block">Pos Z (ft)</label>
                <input
                  type="number"
                  step={0.5}
                  value={selectedPillar.z}
                  onChange={(e) => onUpdatePillar(selectedPillar.id, { z: Number(e.target.value) || 0 })}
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
                      <input
                        type="number"
                        min={fld.min}
                        max={fld.max}
                        step={0.5}
                        value={selectedRoom[fld.key]}
                        onChange={(e) =>
                          onUpdateRoom(selectedRoom.id, { [fld.key]: Number(e.target.value) || fld.min })
                        }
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

                {(selectedRoom.type === 'living' || selectedRoom.type === 'hall') && (
                  <div className="border-t border-slate-800 pt-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                      <Tv className="w-3.5 h-3.5" />
                      <span>TV Model & Lounge Furniture</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">TV Size (Inches)</label>
                        <select
                          value={selectedRoom.fixtures?.tvSizeInch || 75}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, tvSizeInch: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                        >
                          {[43, 55, 65, 75, 85, 98].map((sz) => (
                            <option key={sz} value={sz}>{sz}&quot; 4K OLED</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">TV Console (ft)</label>
                        <input
                          type="number"
                          min={4}
                          max={16}
                          step={0.5}
                          value={selectedRoom.fixtures?.tvUnitWidth || 8}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, tvUnitWidth: Number(e.target.value) || 6 },
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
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
                        <input
                          type="number"
                          min={1.8}
                          max={3.5}
                          step={0.1}
                          value={selectedRoom.fixtures?.counterDepth || 2.2}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              fixtures: { ...selectedRoom.fixtures, counterDepth: Number(e.target.value) || 2.2 },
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
                  <div className="border-t border-slate-800 pt-2.5 grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block">Vanity Width (ft)</label>
                      <input
                        type="number"
                        min={2}
                        max={8}
                        step={0.5}
                        value={selectedRoom.fixtures?.vanityWidth || 3.5}
                        onChange={(e) =>
                          onUpdateRoom(selectedRoom.id, {
                            fixtures: { ...selectedRoom.fixtures, vanityWidth: Number(e.target.value) || 3 },
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block">Floor Finish</label>
                      <select
                        value={selectedRoom.floorFinish}
                        onChange={(e) => onUpdateRoom(selectedRoom.id, { floorFinish: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                      >
                        {FLOOR_FINISHES.map((ff) => (
                          <option key={ff.id} value={ff.id}>{ff.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-800 pt-2.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-yellow-300">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Electrical & MEP Points</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { k: 'lights', label: 'Lights' },
                      { k: 'sockets', label: 'Sockets' },
                      { k: 'ac', label: 'AC Units' },
                    ].map((ep) => (
                      <div key={ep.k}>
                        <label className="text-[10px] text-slate-400 block">{ep.label}</label>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={selectedRoom.electrical?.[ep.k] ?? 0}
                          onChange={(e) =>
                            onUpdateRoom(selectedRoom.id, {
                              electrical: {
                                ...selectedRoom.electrical,
                                [ep.k]: Number(e.target.value) || 0,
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
                  <input
                    type="number"
                    min={20}
                    max={150}
                    value={autoCfg.plotWidth}
                    onChange={(e) => setAutoCfg({ ...autoCfg, plotWidth: Number(e.target.value) || 20 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block">Site Depth (ft)</label>
                  <input
                    type="number"
                    min={25}
                    max={200}
                    value={autoCfg.plotDepth}
                    onChange={(e) => setAutoCfg({ ...autoCfg, plotDepth: Number(e.target.value) || 25 })}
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
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={project.plot[f.k]}
                      onChange={(e) =>
                        setProject((p) => ({
                          ...p,
                          plot: { ...p.plot, [f.k]: Number(e.target.value) || 0 },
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
                  <input
                    type="number"
                    min={9}
                    max={16}
                    step={0.5}
                    value={project.structure.floorHeight}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, floorHeight: Number(e.target.value) || 10 },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Grid X (ft)</label>
                  <input
                    type="number"
                    min={8}
                    max={22}
                    value={project.structure.pillarGridX}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, pillarGridX: Number(e.target.value) || 12 },
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-cad"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Grid Z (ft)</label>
                  <input
                    type="number"
                    min={8}
                    max={22}
                    value={project.structure.pillarGridZ}
                    onChange={(e) =>
                      setProject((p) => ({
                        ...p,
                        structure: { ...p.structure, pillarGridZ: Number(e.target.value) || 12 },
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

        {/* TAB 4: FRONT DESIGN, WATER TANKS, ROOFTOP SHED & GARDEN/POTS */}
        {tab === 'pots' && (
          <div className="space-y-4">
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
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={project.structure.rooftopTank.towerHeightFt || 5}
                      onChange={(e) =>
                        setProject((p) => ({
                          ...p,
                          structure: {
                            ...p.structure,
                            rooftopTank: { ...p.structure.rooftopTank, towerHeightFt: Number(e.target.value) || 4 },
                          },
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-cad"
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between text-xs cursor-pointer pt-1 border-t border-slate-800">
                <span>Underground Sump Tank</span>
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
            </div>

            {/* Rooftop Shed Builder */}
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <Warehouse className="w-4 h-4" />
                  <span>Rooftop Steel Shed</span>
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
                    { k: 'offsetX', label: 'Offset X (ft)' },
                  ].map((fld) => (
                    <div key={fld.k}>
                      <label className="text-[10px] text-slate-400 block mb-0.5">{fld.label}</label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={project.structure.rooftopShed[fld.k]}
                        onChange={(e) =>
                          setProject((p) => ({
                            ...p,
                            structure: {
                              ...p.structure,
                              rooftopShed: {
                                ...p.structure.rooftopShed,
                                [fld.k]: Number(e.target.value) || 0,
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
                        <input
                          type="number"
                          value={selectedPot.x}
                          onChange={(e) => onUpdatePot(selectedPot.id, { x: Number(e.target.value) || 1 })}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono-cad"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Pos Z (ft)</label>
                        <input
                          type="number"
                          value={selectedPot.z}
                          onChange={(e) => onUpdatePot(selectedPot.id, { z: Number(e.target.value) || 1 })}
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
