import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Columns2,
  Compass,
  Eye,
  FileSpreadsheet,
  FileText,
  Flame,
  Layers,
  Receipt,
  SlidersHorizontal,
  X,
} from './components/Icons';
import {
  CONSTRUCTION_PRESETS,
  DEFAULT_COMPOUND,
  ROOM_TYPES,
  WELDING_PRESETS,
} from './data/presets';
import {
  analyzeSite,
  computeConstructionBOQ,
  computeMEPAndPaint,
  computeStructuralPlan,
  computeWeldingFabrication,
  formatArea,
  formatMoney,
} from './utils/calculations';
import { generateHomeFromSite } from './utils/autoGeneratePlan';
import { exportToExcel, exportToPDF } from './utils/exporters';
import Viewport3D from './components/Viewport3D';
import Blueprint2D from './components/Blueprint2D';
import InspectorPanel from './components/InspectorPanel';
import QuotationPanel from './components/QuotationPanel';

function mergeProjectDefaults(saved) {
  const base = structuredClone(CONSTRUCTION_PRESETS['luxury-duplex']);
  return {
    ...base,
    ...saved,
    facade: { ...base.facade, ...(saved.facade || {}) },
    compound: { ...structuredClone(DEFAULT_COMPOUND), ...(saved.compound || {}) },
    weldingItems: saved.weldingItems || [],
    pillarEdits: { moved: {}, deleted: [], added: [], ...(saved.pillarEdits || {}) },
    structure: {
      ...base.structure,
      ...(saved.structure || {}),
      rooftopShed: { ...base.structure.rooftopShed, ...(saved.structure?.rooftopShed || {}) },
      rooftopTank: { ...base.structure.rooftopTank, ...(saved.structure?.rooftopTank || {}) },
      undergroundTank: { ...base.structure.undergroundTank, ...(saved.structure?.undergroundTank || {}) },
    },
    paintConfig: { ...base.paintConfig, ...(saved.paintConfig || {}) },
  };
}

export default function App() {
  const [activePart, setActivePart] = useState('construction');
  const [viewMode, setViewMode] = useState('3d');
  const [project, setProject] = useState(() => {
    try {
      const saved = localStorage.getItem('archisteel_project_v3');
      if (saved) return mergeProjectDefaults(JSON.parse(saved));
    } catch {}
    return mergeProjectDefaults(CONSTRUCTION_PRESETS['luxury-duplex']);
  });
  const [welding, setWelding] = useState(() => {
    try {
      const saved = localStorage.getItem('archisteel_welding_v3');
      if (saved) return JSON.parse(saved);
    } catch {}
    return structuredClone(WELDING_PRESETS['gear-rolling-shutter']);
  });

  React.useEffect(() => {
    try {
      localStorage.setItem('archisteel_project_v3', JSON.stringify(project));
    } catch {}
  }, [project]);

  React.useEffect(() => {
    try {
      localStorage.setItem('archisteel_welding_v3', JSON.stringify(welding));
    } catch {}
  }, [welding]);

  const [selectedItem, setSelectedItem] = useState({ kind: 'room', id: 'r-living' });
  const [visibleFloor, setVisibleFloor] = useState('all');
  const [xrayWalls, setXrayWalls] = useState(false);
  const [showStructure, setShowStructure] = useState(true);
  const [showElectrical, setShowElectrical] = useState(false);
  const [showPlumbing, setShowPlumbing] = useState(false);
  const [showRoof, setShowRoof] = useState(true);
  const [constructionStage, setConstructionStage] = useState('painted');
  const [isolatedRoomId, setIsolatedRoomId] = useState(null);
  const [clientView, setClientView] = useState(false);

  const [rateOverrides, setRateOverrides] = useState({});
  const [materialRateOverrides, setMaterialRateOverrides] = useState({});
  const [customItems, setCustomItems] = useState([]);
  const [taxPct, setTaxPct] = useState(5);
  const [exportingPDF, setExportingPDF] = useState(false);

  const [showQuoteDesktop, setShowQuoteDesktop] = useState(true);
  const [mobileSheet, setMobileSheet] = useState('none');

  const viewport3DRef = useRef(null);
  const blueprint2DRef = useRef(null);

  const structural = useMemo(() => computeStructuralPlan(project), [project]);
  const siteMetrics = useMemo(() => analyzeSite(project, structural), [project, structural]);
  const mep = useMemo(() => computeMEPAndPaint(project), [project]);
  const boq = useMemo(
    () =>
      computeConstructionBOQ(
        project,
        structural,
        siteMetrics,
        mep,
        rateOverrides,
        customItems,
        taxPct,
        materialRateOverrides
      ),
    [project, structural, siteMetrics, mep, rateOverrides, customItems, taxPct, materialRateOverrides]
  );
  const weldingCalc = useMemo(() => computeWeldingFabrication(welding), [welding]);

  const handleLoadPreset = (presetId) => {
    const preset = CONSTRUCTION_PRESETS[presetId];
    if (!preset) return;
    setProject(mergeProjectDefaults(preset));
    setSelectedItem(preset.rooms[0] ? { kind: 'room', id: preset.rooms[0].id } : null);
    setVisibleFloor('all');
    setIsolatedRoomId(null);
  };

  const handleAutoGenerateHome = (autoCfg) => {
    const generated = generateHomeFromSite({
      ...autoCfg,
      baseProject: project,
    });
    setProject(mergeProjectDefaults(generated));
    setSelectedItem(generated.rooms[0] ? { kind: 'room', id: generated.rooms[0].id } : null);
    setVisibleFloor('all');
    setIsolatedRoomId(null);
  };

  const handleUpdateRoom = (roomId, patch) => {
    setProject((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    }));
  };

  const handleAddRoom = (type, floor) => {
    const meta = ROOM_TYPES.find((rt) => rt.id === type) || ROOM_TYPES[0];
    const id = `r-${Date.now()}`;
    const newRoom = {
      id,
      name: `${meta.label.split(' ')[0]} ${project.rooms.length + 1}`,
      type,
      floor,
      x: Math.max(2, project.plot.setbackLeft),
      z: Math.max(2, project.plot.setbackBack),
      width: meta.defaultW,
      depth: meta.defaultD,
      height: floor === -1 ? project.structure.basementHeight || 9.5 : project.structure.floorHeight,
      wallThickness: 0.65,
      paintId: project.paintConfig.primaryInteriorId,
      accentPaintId: project.paintConfig.accentPaintId,
      floorFinish: type === 'parking' ? 'paver-driveway' : 'italian-marble',
      fixtures:
        type === 'living' || type === 'hall'
          ? { tvSizeInch: 65, tvUnitWidth: 8, sofaStyle: 'L-Shape' }
          : type === 'kitchen'
          ? { layout: 'L-Shape', counterDepth: 2.2, island: false, fridge: true }
          : type === 'parking'
          ? { vehicleCount: 1, vehicleType: 'SUV', pergola: false }
          : type === 'washroom'
          ? { shower: true, vanityWidth: 3.5, wc: true }
          : type === 'empty'
          ? {
              bedCount: 0,
              tvSizeInch: 0,
              showcaseStyle: 'none',
              sofaCount: 0,
              diningSeats: 0,
              wardrobes: [],
              doors: [{ id: `d-${Date.now()}`, wall: 'front', widthFt: 3.5, offsetPct: 24, style: 'flush' }],
              windows: [{ id: `w-${Date.now()}`, wall: 'front', widthFt: 4.5, offsetPct: 68 }],
            }
          : { bedSize: 'Queen', wardrobeWidth: 6, wardrobes: [] },
      electrical: { lights: 4, sockets: 4, ac: type === 'washroom' || type === 'parking' || type === 'pool' ? 0 : 1, tvPoint: 1 },
    };
    setProject((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    setSelectedItem({ kind: 'room', id });
  };

  const handleDeleteRoom = (roomId) => {
    if (isolatedRoomId === roomId) setIsolatedRoomId(null);
    setProject((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== roomId),
    }));
    setSelectedItem(null);
  };

  // Pillar Editing Handlers (touch/drag/resize/add/delete pillars)
  const handleUpdatePillar = (pillarId, patch) => {
    setProject((prev) => {
      const edits = prev.pillarEdits || { moved: {}, deleted: [], added: [] };
      return {
        ...prev,
        pillarEdits: {
          ...edits,
          moved: {
            ...edits.moved,
            [pillarId]: { ...(edits.moved?.[pillarId] || {}), ...patch },
          },
        },
      };
    });
  };

  const handleAddPillar = () => {
    const id = `CP-${Date.now()}`;
    const newPillar = {
      id,
      gridLabel: `P${(project.pillarEdits?.added?.length || 0) + 1}`,
      x: Math.round(project.plot.width / 2),
      z: Math.round(project.plot.depth / 2),
      sizeInch: project.structure.pillarSizeInch || 12,
      topFloor: Math.max(0, project.structure.floors - 1),
    };
    setProject((prev) => {
      const edits = prev.pillarEdits || { moved: {}, deleted: [], added: [] };
      return {
        ...prev,
        pillarEdits: { ...edits, added: [...(edits.added || []), newPillar] },
      };
    });
    setSelectedItem({ kind: 'pillar', id });
  };

  const handleDeletePillar = (pillarId) => {
    setProject((prev) => {
      const edits = prev.pillarEdits || { moved: {}, deleted: [], added: [] };
      return {
        ...prev,
        pillarEdits: {
          ...edits,
          deleted: [...(edits.deleted || []), pillarId],
          added: (edits.added || []).filter((p) => p.id !== pillarId),
        },
      };
    });
    setSelectedItem(null);
  };

  const handleResetPillars = () => {
    setProject((prev) => ({
      ...prev,
      pillarEdits: { moved: {}, deleted: [], added: [] },
    }));
    setSelectedItem(null);
  };

  const handleAddPot = () => {
    const id = `pot-${Date.now()}`;
    const newPot = {
      id,
      x: Math.round(project.plot.width / 2),
      z: Math.max(2, project.plot.depth - 4),
      floor: 0,
      style: 'palm',
      potShape: 'tapered',
      size: 'md',
      potColor: '#c26d4a',
    };
    setProject((prev) => ({ ...prev, pots: [...prev.pots, newPot] }));
    setSelectedItem({ kind: 'pot', id });
  };

  const handleUpdatePot = (potId, patch) => {
    setProject((prev) => ({
      ...prev,
      pots: prev.pots.map((p) => (p.id === potId ? { ...p, ...patch } : p)),
    }));
  };

  const handleDeletePot = (potId) => {
    setProject((prev) => ({
      ...prev,
      pots: prev.pots.filter((p) => p.id !== potId),
    }));
    setSelectedItem(null);
  };

  const handleDuplicateFloor = (fromFloor, toFloor) => {
    setProject((prev) => {
      const sourceRooms = prev.rooms.filter((r) => r.floor === fromFloor && r.type !== 'parking');
      const cloned = sourceRooms.map((r, i) => ({
        ...structuredClone(r),
        id: `r-clone-${Date.now()}-${i}`,
        floor: toFloor,
        name: `${r.name} (F${toFloor})`,
      }));
      return {
        ...prev,
        rooms: [...prev.rooms.filter((r) => r.floor !== toFloor), ...cloned],
      };
    });
  };

  const handleUpdateGate = (gateId, patch) => {
    setProject((prev) => ({
      ...prev,
      compound: {
        ...prev.compound,
        gates: (prev.compound?.gates || []).map((g) => (g.id === gateId ? { ...g, ...patch } : g)),
      },
    }));
  };

  const handleUpdateSump = (patch) => {
    setProject((prev) => ({
      ...prev,
      structure: {
        ...prev.structure,
        undergroundTank: { ...prev.structure.undergroundTank, ...patch },
      },
    }));
  };

  const handleAttachWeldingToHome = (weldObj, weldCalcObj) => {
    const item = {
      id: `wi-${Date.now()}`,
      name: weldObj.name,
      type: weldObj.type,
      widthFt: weldObj.widthFt,
      heightFt: weldObj.heightFt,
      weightKg: Number(weldCalcObj.totalWeightKg.toFixed(1)),
      totalUSD: Number(weldCalcObj.grandTotalUSD.toFixed(2)),
    };
    setProject((prev) => {
      const next = { ...prev, weldingItems: [...(prev.weldingItems || []), item] };
      // Also synchronize structural home components when user attaches Gate / Shed / Staircase / Facade
      if (weldObj.type === 'sliding-gate' || weldObj.type === 'swing-gate' || weldObj.type === 'collapsible-gate') {
        const gates = prev.compound?.gates || [];
        const newGate = {
          id: `gate-${Date.now()}`,
          label: weldObj.name,
          side: 'front',
          offsetPct: 50,
          widthFt: weldObj.widthFt,
          heightFt: weldObj.heightFt,
          style: weldObj.type === 'collapsible-gate' ? 'collapsible' : weldObj.type === 'swing-gate' ? 'swing' : 'sliding',
          color: weldCalcObj.paint?.hex || '#1e293b',
        };
        next.compound = {
          ...(prev.compound || { enabled: true, wallHeight: 5.5 }),
          enabled: true,
          gates: gates.length > 0 ? [newGate, ...gates.slice(1)] : [newGate],
        };
      } else if (weldObj.type === 'truss-work') {
        next.structure = {
          ...prev.structure,
          rooftopShed: {
            ...prev.structure.rooftopShed,
            enabled: true,
            width: weldObj.widthFt,
            depth: weldObj.depthFt || 16,
            height: weldObj.heightFt,
          },
        };
      } else if (weldObj.type === 'steel-stair') {
        next.rooms = [
          ...prev.rooms,
          {
            id: `r-weld-stair-${Date.now()}`,
            name: `Steel Staircase (${weldObj.widthFt}×${weldObj.depthFt}ft)`,
            type: 'staircase',
            floor: 0,
            x: Math.max(2, prev.plot.setbackLeft),
            z: Math.max(2, prev.plot.setbackBack),
            width: Math.max(5, weldObj.widthFt + 2),
            depth: Math.max(8, weldObj.depthFt),
            height: weldObj.heightFt,
            wallThickness: 0.5,
            paintId: prev.paintConfig.primaryInteriorId,
            accentPaintId: prev.paintConfig.accentPaintId,
            floorFinish: 'porcelain-gray',
            fixtures: { style: 'Straight Steel', width: weldObj.widthFt },
            electrical: { lights: 2, fans: 0, sockets: 1, ac: 0 },
          },
        ];
      }
      return next;
    });
  };

  const handleRemoveAttachedWelding = (id) => {
    setProject((prev) => ({
      ...prev,
      weldingItems: (prev.weldingItems || []).filter((w) => w.id !== id),
    }));
  };

  const handleExportPDF = async () => {
    setExportingPDF(true);
    try {
      const canvas3DDataUrl = viewport3DRef.current?.captureSnapshot?.() || null;
      const blueprintSvgElement = blueprint2DRef.current?.getSvgElement?.() || null;
      await exportToPDF({
        activePart,
        project,
        siteMetrics,
        structural,
        mep,
        boq,
        welding,
        weldingCalc,
        canvas3DDataUrl,
        blueprintSvgElement,
      });
    } finally {
      setExportingPDF(false);
    }
  };

  const handleExportExcel = () => {
    exportToExcel({
      project,
      siteMetrics,
      structural,
      mep,
      boq,
      welding,
      weldingCalc,
    });
  };

  const cur = project.currency || 'USD';

  return (
    <div className="h-dvh w-screen flex flex-col bg-[#090d16] text-slate-100 overflow-hidden">
      <header className="shrink-0 h-14 px-3 sm:px-4 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
            <Compass className="w-4.5 h-4.5 text-slate-950" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm sm:text-base tracking-tight text-white truncate">
              ArchiSteel <span className="text-amber-400">CAD Pro</span>
            </div>
            <div className="hidden sm:block text-[10px] text-slate-400 truncate">
              {activePart === 'construction'
                ? `${project.projectName} • ${structural.pillarCount} Pillars • ${formatMoney(boq.grandTotalUSD, cur)}`
                : `${welding.name} • ${weldingCalc.totalWeightKg.toFixed(1)} kg • ${formatMoney(weldingCalc.grandTotalUSD, cur)}`}
            </div>
          </div>
        </div>

        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          <button
            onClick={() => setActivePart('construction')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activePart === 'construction'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Construction</span>
            <span className="sm:hidden">Build</span>
          </button>
          <button
            onClick={() => setActivePart('welding')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activePart === 'welding'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Welding</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {activePart === 'construction' && (
            <select
              value={project.id}
              onChange={(e) => handleLoadPreset(e.target.value)}
              className="hidden md:block bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 max-w-[175px]"
            >
              {Object.values(CONSTRUCTION_PRESETS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="hidden sm:flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            {[
              { id: '3d', label: '3D' },
              { id: '2d', label: '2D CAD' },
              { id: 'split', label: 'Split', icon: Columns2 },
            ].map((vm) => (
              <button
                key={vm.id}
                onClick={() => setViewMode(vm.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
                  viewMode === vm.id
                    ? 'bg-slate-700 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {vm.label}
              </button>
            ))}
          </div>

          {activePart === 'construction' && (
            <button
              onClick={() => {
                setClientView((v) => !v);
                if (!clientView) setViewMode('3d');
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                clientView
                  ? 'bg-amber-100 text-slate-950 border-amber-200 shadow-lg'
                  : 'bg-slate-900 border-slate-700 text-amber-300 hover:border-amber-400'
              }`}
              title="Luxury Client Presentation Showcase (like Palm Villas)"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{clientView ? 'Exit Client' : 'Client View'}</span>
            </button>
          )}

          <button
            onClick={() =>
              setProject((p) => ({ ...p, unit: p.unit === 'ft' ? 'm' : 'ft' }))
            }
            className="hidden sm:block px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-cad text-slate-300 hover:text-amber-300 cursor-pointer"
            title="Switch Feet / Meters"
          >
            {project.unit === 'm' ? 'M' : 'FT'}
          </button>

          {!clientView && (
            <button
              onClick={() => setShowQuoteDesktop((s) => !s)}
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                showQuoteDesktop
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Quote</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        {!clientView && (
          <aside className="hidden lg:block w-[345px] shrink-0 border-r border-slate-800 h-full overflow-hidden">
            <InspectorPanel
              activePart={activePart}
              project={project}
              setProject={setProject}
              structural={structural}
              siteMetrics={siteMetrics}
              welding={welding}
              setWelding={setWelding}
              weldingCalc={weldingCalc}
              selectedItem={selectedItem}
              onSelectItem={setSelectedItem}
              onUpdateRoom={handleUpdateRoom}
              onAddRoom={handleAddRoom}
              onDeleteRoom={handleDeleteRoom}
              onAddPot={handleAddPot}
              onUpdatePot={handleUpdatePot}
              onDeletePot={handleDeletePot}
              onDuplicateFloor={handleDuplicateFloor}
              isolatedRoomId={isolatedRoomId}
              setIsolatedRoomId={setIsolatedRoomId}
              onUpdatePillar={handleUpdatePillar}
              onAddPillar={handleAddPillar}
              onDeletePillar={handleDeletePillar}
              onResetPillars={handleResetPillars}
              onAutoGenerateHome={handleAutoGenerateHome}
              onAttachWeldingToHome={handleAttachWeldingToHome}
              onRemoveAttachedWelding={handleRemoveAttachedWelding}
            />
          </aside>
        )}

        <main className="flex-1 flex flex-col min-w-0 min-h-0 relative">
          <div className="lg:hidden flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 text-[11px]">
            {activePart === 'construction' ? (
              <select
                value={project.id}
                onChange={(e) => handleLoadPreset(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-200 max-w-[55%]"
              >
                {Object.values(CONSTRUCTION_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            ) : (
              <span className="font-semibold text-sky-300 truncate">{welding.name}</span>
            )}
            <div className="font-mono-cad text-amber-300 font-semibold shrink-0">
              {activePart === 'construction'
                ? `${formatMoney(boq.grandTotalUSD, cur)} • ${structural.pillarCount}P`
                : `${formatMoney(weldingCalc.grandTotalUSD, cur)} • ${weldingCalc.totalWeightKg.toFixed(0)}kg`}
            </div>
          </div>

          <div className={`flex-1 min-h-0 grid ${viewMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            {(viewMode === '3d' || viewMode === 'split') && (
              <div className="relative min-h-0 h-full border-r border-slate-800/80">
                <Viewport3D
                  ref={viewport3DRef}
                  activePart={activePart}
                  project={project}
                  structural={structural}
                  welding={welding}
                  selectedItem={selectedItem}
                  onSelectItem={setSelectedItem}
                  visibleFloor={visibleFloor}
                  setVisibleFloor={setVisibleFloor}
                  xrayWalls={xrayWalls}
                  setXrayWalls={setXrayWalls}
                  showStructure={showStructure}
                  setShowStructure={setShowStructure}
                  showElectrical={showElectrical}
                  setShowElectrical={setShowElectrical}
                  showPlumbing={showPlumbing}
                  setShowPlumbing={setShowPlumbing}
                  showRoof={showRoof}
                  setShowRoof={setShowRoof}
                  constructionStage={constructionStage}
                  setConstructionStage={setConstructionStage}
                  isolatedRoomId={isolatedRoomId}
                  setIsolatedRoomId={setIsolatedRoomId}
                  clientView={clientView}
                />
              </div>
            )}

            {(viewMode === '2d' || viewMode === 'split') && (
              <div className="relative min-h-0 h-full">
                <Blueprint2D
                  ref={blueprint2DRef}
                  activePart={activePart}
                  project={project}
                  structural={structural}
                  welding={welding}
                  weldingCalc={weldingCalc}
                  selectedItem={selectedItem}
                  onSelectItem={setSelectedItem}
                  onUpdateRoom={handleUpdateRoom}
                  onUpdatePot={handleUpdatePot}
                  onUpdatePillar={handleUpdatePillar}
                  onUpdateGate={handleUpdateGate}
                  onUpdateSump={handleUpdateSump}
                  onUpdateWelding={(patch) => setWelding((w) => ({ ...w, ...patch }))}
                  visibleFloor={visibleFloor}
                  setVisibleFloor={setVisibleFloor}
                  showStructure={showStructure}
                  setShowStructure={setShowStructure}
                  showElectrical={showElectrical}
                  setShowElectrical={setShowElectrical}
                  showPlumbing={showPlumbing}
                  setShowPlumbing={setShowPlumbing}
                />
              </div>
            )}
          </div>

          <div className="hidden lg:flex shrink-0 h-8 px-4 bg-slate-950 border-t border-slate-800 items-center justify-between text-[11px] font-mono-cad text-slate-400">
            {activePart === 'construction' ? (
              <>
                <div className="flex items-center gap-4">
                  <span>PLOT: <strong className="text-slate-200">{project.plot.width}×{project.plot.depth} ft</strong></span>
                  <span>BUILT: <strong className="text-emerald-300">{formatArea(siteMetrics.totalBuiltUpSqFt, project.unit)}</strong></span>
                  <span>PILLARS: <strong className="text-amber-300">{structural.pillarCount} RCC</strong></span>
                  <span>SAND: <strong className="text-sky-300">{boq.earthAndBulk.sandCuFt.toLocaleString()} cf</strong></span>
                  <span>MUD: <strong className="text-amber-200">{boq.earthAndBulk.mudExcavationCuFt.toLocaleString()} cf</strong></span>
                </div>
                <div>
                  ESTIMATE: <strong className="text-amber-300">{formatMoney(boq.grandTotalUSD, cur)}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <span>TYPE: <strong className="text-sky-300">{welding.type.toUpperCase()}</strong></span>
                  <span>STEEL: <strong className="text-slate-200">{weldingCalc.totalWeightKg.toFixed(1)} kg ({weldingCalc.totalSteelLengthFt.toFixed(1)} ft)</strong></span>
                  <span>RODS: <strong className="text-amber-300">{weldingCalc.weldingRodsKg} kg</strong></span>
                </div>
                <div>
                  QUOTE: <strong className="text-sky-300">{formatMoney(weldingCalc.grandTotalUSD, cur)}</strong>
                </div>
              </>
            )}
          </div>
        </main>

        {!clientView && showQuoteDesktop && (
          <aside className="hidden lg:block w-[370px] shrink-0 border-l border-slate-800 h-full overflow-hidden">
            <QuotationPanel
              activePart={activePart}
              project={project}
              setProject={setProject}
              siteMetrics={siteMetrics}
              structural={structural}
              mep={mep}
              boq={boq}
              rateOverrides={rateOverrides}
              setRateOverrides={setRateOverrides}
              materialRateOverrides={materialRateOverrides}
              setMaterialRateOverrides={setMaterialRateOverrides}
              setCustomItems={setCustomItems}
              taxPct={taxPct}
              setTaxPct={setTaxPct}
              welding={welding}
              weldingCalc={weldingCalc}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              exportingPDF={exportingPDF}
            />
          </aside>
        )}

        {mobileSheet !== 'none' && (
          <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-black/60 backdrop-blur-xs">
            <div className="bg-slate-950 border-t border-amber-500/30 rounded-t-2xl h-[78dvh] flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-900/90">
                <span className="text-xs font-display font-semibold uppercase tracking-wider text-amber-300">
                  {mobileSheet === 'inspector' ? 'CAD Designer, Auto-Plan & Pillars' : 'Quotation, Mud/Sand/Rods & Export'}
                </span>
                <button
                  onClick={() => setMobileSheet('none')}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {mobileSheet === 'inspector' ? (
                  <InspectorPanel
                    activePart={activePart}
                    project={project}
                    setProject={setProject}
                    structural={structural}
                    siteMetrics={siteMetrics}
                    welding={welding}
                    setWelding={setWelding}
                    weldingCalc={weldingCalc}
                    selectedItem={selectedItem}
                    onSelectItem={setSelectedItem}
                    onUpdateRoom={handleUpdateRoom}
                    onAddRoom={handleAddRoom}
                    onDeleteRoom={handleDeleteRoom}
                    onAddPot={handleAddPot}
                    onUpdatePot={handleUpdatePot}
                    onDeletePot={handleDeletePot}
                    onDuplicateFloor={handleDuplicateFloor}
                    isolatedRoomId={isolatedRoomId}
                    setIsolatedRoomId={setIsolatedRoomId}
                    onUpdatePillar={handleUpdatePillar}
                    onAddPillar={handleAddPillar}
                    onDeletePillar={handleDeletePillar}
                    onResetPillars={handleResetPillars}
                    onAutoGenerateHome={handleAutoGenerateHome}
                    onAttachWeldingToHome={handleAttachWeldingToHome}
                    onRemoveAttachedWelding={handleRemoveAttachedWelding}
                  />
                ) : (
                  <QuotationPanel
                    activePart={activePart}
                    project={project}
                    setProject={setProject}
                    siteMetrics={siteMetrics}
                    structural={structural}
                    mep={mep}
                    boq={boq}
                    rateOverrides={rateOverrides}
                    setRateOverrides={setRateOverrides}
                    materialRateOverrides={materialRateOverrides}
                    setMaterialRateOverrides={setMaterialRateOverrides}
                    setCustomItems={setCustomItems}
                    taxPct={taxPct}
                    setTaxPct={setTaxPct}
                    welding={welding}
                    weldingCalc={weldingCalc}
                    onExportPDF={handleExportPDF}
                    onExportExcel={handleExportExcel}
                    exportingPDF={exportingPDF}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <nav className="lg:hidden shrink-0 h-14 px-2 bg-slate-950 border-t border-slate-800 grid grid-cols-4 gap-1 items-center z-30">
        <button
          onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] text-slate-200 cursor-pointer"
        >
          <Layers className="w-4 h-4 text-sky-400" />
          <span>{viewMode === '3d' ? 'Switch 2D' : 'Switch 3D'}</span>
        </button>
        <button
          onClick={() => setMobileSheet((s) => (s === 'inspector' ? 'none' : 'inspector'))}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] rounded-lg cursor-pointer ${
            mobileSheet === 'inspector' ? 'text-amber-300 bg-amber-500/10' : 'text-slate-200'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-amber-400" />
          <span>Edit CAD</span>
        </button>
        <button
          onClick={() => setMobileSheet((s) => (s === 'quote' ? 'none' : 'quote'))}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] rounded-lg cursor-pointer ${
            mobileSheet === 'quote' ? 'text-amber-300 bg-amber-500/10' : 'text-slate-200'
          }`}
        >
          <Receipt className="w-4 h-4 text-emerald-400" />
          <span>Quote</span>
        </button>
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={handleExportPDF}
            className="p-2 rounded-lg bg-amber-500 text-slate-950 cursor-pointer"
            title="Download PDF"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={handleExportExcel}
            className="p-2 rounded-lg bg-emerald-500 text-slate-950 cursor-pointer"
            title="Download Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>
        </div>
      </nav>
    </div>
  );
}
