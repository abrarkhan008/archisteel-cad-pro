import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Plus,
  Receipt,
  Trash2,
} from './Icons';
import { CURRENCIES } from '../data/presets';
import { formatArea, formatMoney } from '../utils/calculations';
import NumInput from './NumInput';

export default function QuotationPanel({
  activePart,
  project,
  setProject,
  siteMetrics,
  structural,
  mep,
  boq,
  rateOverrides,
  setRateOverrides,
  materialRateOverrides,
  setMaterialRateOverrides,
  setCustomItems,
  taxPct,
  setTaxPct,
  welding,
  weldingCalc,
  onExportPDF,
  onExportExcel,
  exportingPDF,
}) {
  const [newItemText, setNewItemText] = useState('');
  const [newItemCost, setNewItemCost] = useState(500);
  const [showSmallMaterials, setShowSmallMaterials] = useState(true);
  const cur = project.currency || 'USD';
  const unit = project.unit || 'ft';

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    setCustomItems((prev) => [
      ...prev,
      {
        id: `ci-${Date.now()}`,
        item: newItemText.trim(),
        qty: 1,
        unit: 'lump',
        rateUSD: Number(newItemCost) || 0,
      },
    ]);
    setNewItemText('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/95 text-slate-100">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-amber-400" />
          <h2 className="font-display font-semibold text-sm tracking-wide">
            {activePart === 'construction' ? 'CONSTRUCTION QUOTATION & BOQ' : 'FABRICATION QUOTE & MATERIALS'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={cur}
            onChange={(e) => setProject((p) => ({ ...p, currency: e.target.value }))}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>{c.code} ({c.symbol.trim()})</option>
            ))}
          </select>
          <button
            onClick={onExportPDF}
            disabled={exportingPDF}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{exportingPDF ? 'Rendering...' : 'PDF'}</span>
          </button>
          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activePart === 'construction' ? (
          <>
            {/* Client Presentation Info */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 grid grid-cols-2 gap-2">
              <div>
                <label className="text-[9.5px] uppercase tracking-wider text-slate-400 block">Project Title</label>
                <input
                  type="text"
                  value={project.projectName}
                  onChange={(e) => setProject((p) => ({ ...p, projectName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded px-2 py-1 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[9.5px] uppercase tracking-wider text-slate-400 block">Client Name</label>
                <input
                  type="text"
                  value={project.clientName}
                  onChange={(e) => setProject((p) => ({ ...p, clientName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded px-2 py-1 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gradient-to-br from-amber-500/15 to-slate-900 border border-amber-500/35 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-amber-300">Grand Estimate</div>
                <div className="text-lg font-display font-bold text-white mt-0.5">
                  {formatMoney(boq.grandTotalUSD, cur)}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-cad">
                  {formatMoney(boq.costPerSqFtUSD, cur)} / sq.ft
                </div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-sky-300">Site & Structure</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {formatArea(siteMetrics.totalBuiltUpSqFt, unit)}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-cad">
                  {structural.pillarCount} Pillars • {siteMetrics.parkingCars} Cars • {siteMetrics.washroomsCount} Baths
                </div>
              </div>
              <div className="col-span-2 grid grid-cols-3 gap-1.5">
                <div className="bg-slate-900/80 border border-yellow-500/25 rounded-xl p-2">
                  <div className="text-[9.5px] uppercase tracking-wider text-yellow-300">Electrician</div>
                  <div className="text-xs font-bold text-white font-mono-cad mt-0.5">
                    {formatMoney(boq.electricianCostUSD || 0, cur)}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {mep.electricalConduitFt}ft • {mep.totalElectricalPoints} Pts
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-cyan-500/25 rounded-xl p-2">
                  <div className="text-[9.5px] uppercase tracking-wider text-cyan-300">Plumber</div>
                  <div className="text-xs font-bold text-white font-mono-cad mt-0.5">
                    {formatMoney(boq.plumberCostUSD || 0, cur)}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {mep.waterSupplyPipeFt}ft • {mep.gutterPipeFt}ft Gut
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-amber-500/30 rounded-xl p-2">
                  <div className="text-[9.5px] uppercase tracking-wider text-amber-300">Carpenter</div>
                  <div className="text-xs font-bold text-white font-mono-cad mt-0.5">
                    {formatMoney(boq.carpenterCostUSD || 0, cur)}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    Doors, Wardrobes &amp; TV
                  </div>
                </div>
              </div>
              <div className="col-span-2 bg-slate-900/80 border border-amber-500/25 rounded-xl p-2.5 grid grid-cols-3 gap-2 text-[10px]">
                <div>
                  <div className="text-slate-400 uppercase">Mud (Exc/Fill)</div>
                  <div className="font-mono-cad font-bold text-amber-300">
                    {boq.earthAndBulk.mudExcavationCuFt.toLocaleString()} / {boq.earthAndBulk.mudFillCuFt.toLocaleString()} cf
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase">Sand / Jelly</div>
                  <div className="font-mono-cad font-bold text-sky-300">
                    {boq.earthAndBulk.sandCuFt.toLocaleString()} / {boq.earthAndBulk.aggregateCuFt.toLocaleString()} cf
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase">Cement / Rods</div>
                  <div className="font-mono-cad font-bold text-emerald-300">
                    {boq.earthAndBulk.cementBags} Bg • {boq.earthAndBulk.totalRebarKg} kg
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">Site Compliance & Engineering Check</div>
              {siteMetrics.warnings.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All setbacks, structural spans & column sizes look compliant.</span>
                </div>
              ) : (
                siteMetrics.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px] text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w.text}</span>
                  </div>
                ))
              )}
            </div>

            {/* Small Construction Materials Breakdown with Editable Exact Rates */}
            <div className="bg-slate-900/75 border border-sky-500/30 rounded-xl p-3 space-y-2">
              <button
                onClick={() => setShowSmallMaterials((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-sky-300 cursor-pointer"
              >
                <span>Mud, Sand, Rods & Small Materials ({boq.smallMaterials.length})</span>
                <span className="text-[10px] text-slate-400">{showSmallMaterials ? 'Hide' : 'Show'}</span>
              </button>
              {showSmallMaterials && (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {boq.smallMaterials.map((sm) => (
                    <div
                      key={sm.id}
                      className="text-[11px] bg-slate-950/70 px-2.5 py-1.5 rounded-lg border border-slate-800/80 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{sm.name}</div>
                          <div className="text-[9.5px] text-slate-500">{sm.group}</div>
                        </div>
                        <span className="font-mono-cad text-amber-300 font-semibold shrink-0">
                          {sm.qty.toLocaleString()} {sm.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/60">
                        <label className="flex items-center gap-1 text-slate-400">
                          <span>Exact Rate $:</span>
                          <NumInput
                            min={0}
                            max={100000}
                            step={0.05}
                            value={materialRateOverrides?.[sm.id] ?? sm.rateUSD}
                            onChange={(v) =>
                              setMaterialRateOverrides?.((prev) => ({
                                ...prev,
                                [sm.id]: v,
                              }))
                            }
                            className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-mono-cad text-slate-200"
                          />
                        </label>
                        <span className="font-mono-cad text-sky-300 font-semibold">
                          {formatMoney(sm.totalUSD, cur)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-200">Paint & Uni-Paint Schedule</span>
                <span className="font-mono-cad text-amber-300">{mep.totalPaintLiters} L Total</span>
              </div>
              <div className="space-y-1.5">
                {mep.paintSchedule.map((ps) => (
                  <div key={ps.paint.id} className="flex items-center justify-between text-[11px] bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-3 h-3 rounded-full shrink-0 border border-white/25" style={{ backgroundColor: ps.paint.hex }} />
                      <span className="truncate text-slate-200">{ps.paint.name}</span>
                    </div>
                    <span className="font-mono-cad text-slate-400 shrink-0 ml-2">
                      {ps.liters} L ({ps.buckets20L}×20L)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Bill of Quantities (Editable Rates)
                </span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400">Tax %</span>
                  <NumInput
                    min={0}
                    max={30}
                    step={0.5}
                    value={taxPct}
                    onChange={(v) => setTaxPct(v)}
                    className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-mono-cad text-center"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                {boq.items.map((row) => (
                  <div
                    key={row.id}
                    className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-amber-400 font-medium">{row.category}</span>
                        <div className="text-slate-200 font-medium leading-snug">{row.item}</div>
                      </div>
                      {row.isCustom && (
                        <button
                          onClick={() => setCustomItems((prev) => prev.filter((c) => c.id !== row.id))}
                          className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80">
                      <span className="font-mono-cad text-slate-400">
                        {row.qty.toLocaleString()} {row.unit}
                      </span>
                      <div className="flex items-center gap-2">
                        {!row.isCustom && row.id !== 'boq-flooring' && (
                          <label className="flex items-center gap-1 text-slate-400">
                            <span>Rate $:</span>
                            <NumInput
                              min={0}
                              max={500000}
                              step={0.5}
                              value={rateOverrides[row.id] ?? row.rateUSD}
                              onChange={(v) =>
                                setRateOverrides((prev) => ({
                                  ...prev,
                                  [row.id]: v,
                                }))
                              }
                              className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono-cad text-slate-200"
                            />
                          </label>
                        )}
                        <span className="font-mono-cad font-semibold text-amber-300">
                          {formatMoney(row.totalUSD, cur)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCustom} className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Add custom item (e.g. Solar Panels)"
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <NumInput
                  min={0}
                  max={1000000}
                  placeholder="$"
                  value={newItemCost}
                  onChange={(v) => setNewItemCost(v)}
                  className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono-cad"
                />
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gradient-to-br from-sky-500/15 to-slate-900 border border-sky-500/35 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-sky-300">Welding Quote Total</div>
                <div className="text-lg font-display font-bold text-white mt-0.5">
                  {formatMoney(weldingCalc.grandTotalUSD, cur)}
                </div>
                <div className="text-[10px] text-slate-400 font-mono-cad">
                  {welding.widthFt}ft × {welding.heightFt}ft
                </div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-amber-300">Steel & Rods</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {weldingCalc.totalWeightKg.toFixed(1)} kg Steel
                </div>
                <div className="text-[10px] text-slate-400 font-mono-cad">
                  {weldingCalc.totalSteelLengthFt.toFixed(1)} ft • {weldingCalc.weldingRodsKg} kg Rods
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Steel Member Cut-List
              </div>
              {weldingCalc.cutList.map((c, idx) => (
                <div key={idx} className="bg-slate-900/75 border border-slate-800 rounded-xl p-2.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-200">
                    <span>{c.part}</span>
                    <span className="font-mono-cad text-sky-300">{c.totalWeightKg.toFixed(1)} kg</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>{c.profile}</span>
                    <span className="font-mono-cad">
                      {c.qty} pcs × {c.lengthFt} ft = {formatMoney(c.materialCostUSD, cur)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Small Welding Consumables & Hardware Materials */}
            <div className="bg-slate-900/75 border border-amber-500/30 rounded-xl p-3 space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                Small Fabrication Materials & Hardware ({weldingCalc.smallMaterials.length})
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                {weldingCalc.smallMaterials.map((sm, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-[11px] bg-slate-950/70 px-2.5 py-1.5 rounded-lg border border-slate-800/80"
                  >
                    <span className="text-slate-200 truncate pr-2">{sm.name}</span>
                    <span className="font-mono-cad text-sky-300 font-semibold shrink-0">
                      {sm.qty} {sm.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="font-semibold text-amber-300">Cost Breakdown</div>
              {[
                { label: 'Steel Frame & Section Material', val: weldingCalc.steelCostUSD },
                { label: 'Roof / Glass / Laser Panel', val: weldingCalc.sheetCostUSD + weldingCalc.laserPanelCostUSD },
                { label: 'Hardware (Rollers / Gear / Hinges / Bolts)', val: weldingCalc.hardwareCostUSD },
                { label: 'Rods, Discs, Primer & Thinner', val: weldingCalc.consumablesCostUSD },
                { label: `Finish Paint (${weldingCalc.paintLiters} L - ${weldingCalc.paint.name})`, val: weldingCalc.paintCostUSD },
                { label: 'Shop Fabrication Labor', val: weldingCalc.fabricationLaborUSD },
                { label: 'Site Erection & Installation', val: weldingCalc.installFeeUSD },
              ].map((line, i) => (
                <div key={i} className="flex justify-between text-slate-300">
                  <span>{line.label}</span>
                  <span className="font-mono-cad">{formatMoney(line.val, cur)}</span>
                </div>
              ))}
              <div className="border-t border-slate-800 pt-2 flex justify-between font-bold text-sm text-white">
                <span>Grand Total</span>
                <span className="font-mono-cad text-sky-300">{formatMoney(weldingCalc.grandTotalUSD, cur)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
