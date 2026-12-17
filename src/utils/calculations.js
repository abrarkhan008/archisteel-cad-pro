import {
  CURRENCIES,
  FLOOR_FINISHES,
  PAINT_PALETTE,
  STEEL_PROFILES,
  WELDING_PAINTS,
} from '../data/presets';

export function formatLen(feet, unit = 'ft') {
  if (unit === 'm') {
    return `${(feet * 0.3048).toFixed(2)} m`;
  }
  return `${Number(feet).toFixed(1).replace(/\.0$/, '')} ft`;
}

export function formatArea(sqFt, unit = 'ft') {
  if (unit === 'm') {
    return `${(sqFt * 0.092903).toFixed(1)} m²`;
  }
  return `${Math.round(sqFt).toLocaleString()} sq.ft`;
}

export function formatMoney(amountUSD, currencyCode = 'USD') {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.USD;
  const val = amountUSD * cur.rate;
  return `${cur.symbol}${Math.round(val).toLocaleString()}`;
}

export function getRoomPaint(room, paintConfig) {
  if (paintConfig?.mode === 'uni') {
    const primaryId =
      room.type === 'parking' || room.type === 'balcony'
        ? paintConfig.exteriorPaintId
        : paintConfig.primaryInteriorId;
    const primary = PAINT_PALETTE.find((p) => p.id === primaryId) || PAINT_PALETTE[0];
    const accent = PAINT_PALETTE.find((p) => p.id === paintConfig.accentPaintId) || PAINT_PALETTE[3];
    return { primary, accent };
  }
  const primary = PAINT_PALETTE.find((p) => p.id === room.paintId) || PAINT_PALETTE[0];
  const accent = PAINT_PALETTE.find((p) => p.id === room.accentPaintId) || PAINT_PALETTE[3];
  return { primary, accent };
}

export function computeStructuralPlan(project) {
  const { plot, structure, rooms, pillarEdits } = project;
  const hasBasement = Boolean(structure.hasBasement);
  const basementH = structure.basementHeight || 9.5;
  const groundRooms = rooms.filter((r) => r.floor === 0);

  const minX = rooms.length ? Math.min(...rooms.map((r) => r.x)) : plot.setbackLeft;
  const maxX = rooms.length ? Math.max(...rooms.map((r) => r.x + r.width)) : plot.width - plot.setbackRight;
  const minZ = rooms.length ? Math.min(...rooms.map((r) => r.z)) : plot.setbackBack;
  const maxZ = rooms.length ? Math.max(...rooms.map((r) => r.z + r.depth)) : plot.depth - plot.setbackFront;

  const spanW = Math.max(8, maxX - minX);
  const spanD = Math.max(8, maxZ - minZ);

  const colsXCount = Math.max(2, Math.ceil(spanW / Math.max(8, structure.pillarGridX)) + 1);
  const rowsZCount = Math.max(2, Math.ceil(spanD / Math.max(8, structure.pillarGridZ)) + 1);

  const xAxes = [];
  for (let i = 0; i < colsXCount; i++) {
    xAxes.push(Number((minX + (spanW * i) / (colsXCount - 1)).toFixed(2)));
  }

  const zAxes = [];
  for (let j = 0; j < rowsZCount; j++) {
    zAxes.push(Number((minZ + (spanD * j) / (rowsZCount - 1)).toFixed(2)));
  }

  const deletedSet = new Set(pillarEdits?.deleted || []);
  const movedMap = pillarEdits?.moved || {};
  const pillars = [];

  xAxes.forEach((px, xi) => {
    zAxes.forEach((pz, zi) => {
      const id = `C-${String.fromCharCode(65 + xi)}${zi + 1}`;
      if (deletedSet.has(id)) return;
      const ov = movedMap[id] || {};
      const finalX = ov.x !== undefined ? Number(ov.x) : px;
      const finalZ = ov.z !== undefined ? Number(ov.z) : pz;
      const sizeInch = ov.sizeInch !== undefined ? Number(ov.sizeInch) : (structure.pillarSizeInch || 12);
      const sizeFt = sizeInch / 12;

      const supportingFloors = [];
      for (let f = 0; f < structure.floors; f++) {
        const floorRooms = rooms.filter((r) => r.floor === f && r.type !== 'pool');
        const nearRoom = floorRooms.some(
          (r) =>
            finalX >= r.x - 2 &&
            finalX <= r.x + r.width + 2 &&
            finalZ >= r.z - 2 &&
            finalZ <= r.z + r.depth + 2
        );
        if (nearRoom || f === 0) {
          supportingFloors.push(f);
        }
      }

      pillars.push({
        id,
        gridLabel: `${String.fromCharCode(65 + xi)}${zi + 1}`,
        x: finalX,
        z: finalZ,
        sizeFt,
        sizeInch,
        topFloor: ov.topFloor !== undefined ? ov.topFloor : Math.max(...supportingFloors, 0),
        hasBasement,
        isCustom: false,
      });
    });
  });

  // Append user-added custom pillars
  (pillarEdits?.added || []).forEach((cp, idx) => {
    if (deletedSet.has(cp.id)) return;
    const ov = movedMap[cp.id] || {};
    const sizeInch = ov.sizeInch ?? cp.sizeInch ?? (structure.pillarSizeInch || 12);
    pillars.push({
      id: cp.id,
      gridLabel: cp.gridLabel || `P${idx + 1}`,
      x: ov.x !== undefined ? Number(ov.x) : Number(cp.x),
      z: ov.z !== undefined ? Number(ov.z) : Number(cp.z),
      sizeFt: sizeInch / 12,
      sizeInch,
      topFloor: ov.topFloor ?? cp.topFloor ?? Math.max(0, structure.floors - 1),
      hasBasement,
      isCustom: true,
    });
  });

  const totalBeamLengthFt =
    (xAxes.length * spanD + zAxes.length * spanW) * (structure.floors + (hasBasement ? 1 : 0));

  const totalPillarHeightFt = pillars.reduce(
    (sum, p) =>
      sum +
      (p.topFloor + 1) * structure.floorHeight +
      (hasBasement ? basementH : 0) +
      (structure.foundationDepthFt || 5),
    0
  );

  const columnConcreteCuFt = pillars.reduce(
    (sum, p) =>
      sum +
      ((p.topFloor + 1) * structure.floorHeight + (hasBasement ? basementH : 0) + (structure.foundationDepthFt || 5)) *
        (p.sizeFt * p.sizeFt),
    0
  );
  const beamAreaSqFt =
    ((structure.pillarSizeInch || 12) / 12) * ((structure.beamDepthInch || 15) / 12);
  const beamConcreteCuFt = totalBeamLengthFt * beamAreaSqFt;

  const builtUpSqFt = rooms.filter((r) => r.type !== 'pool').reduce((s, r) => s + r.width * r.depth, 0);
  const slabThicknessFt = (structure.slabThicknessInch || 6) / 12;
  const slabConcreteCuFt = builtUpSqFt * slabThicknessFt;

  const basementWallCuFt = hasBasement ? 2 * (spanW + spanD) * basementH * 0.75 : 0;
  const footingConcreteCuFt = pillars.length * (4 * 4 * 1.5);

  const totalConcreteCuFt =
    columnConcreteCuFt + beamConcreteCuFt + slabConcreteCuFt + footingConcreteCuFt + basementWallCuFt;
  const totalConcreteM3 = totalConcreteCuFt * 0.0283168;
  const totalRebarKg = totalConcreteM3 * (hasBasement ? 122 : 115);

  const actualSpacingX = spanW / (colsXCount - 1);
  const actualSpacingZ = spanD / (rowsZCount - 1);

  return {
    xAxes,
    zAxes,
    pillars,
    pillarCount: pillars.length,
    groundRoomCount: groundRooms.length,
    totalBeamLengthFt,
    totalConcreteCuFt,
    totalConcreteM3,
    totalRebarKg,
    totalPillarHeightFt,
    actualSpacingX,
    actualSpacingZ,
    hasBasement,
    basementH,
    bounds: { minX, maxX, minZ, maxZ, spanW, spanD },
  };
}

export function analyzeSite(project, structural) {
  const { plot, rooms, structure } = project;
  const plotAreaSqFt = plot.width * plot.depth;

  const buildableWidth = Math.max(0, plot.width - plot.setbackLeft - plot.setbackRight);
  const buildableDepth = Math.max(0, plot.depth - plot.setbackFront - plot.setbackBack);
  const maxAllowableFootprintSqFt = buildableWidth * buildableDepth;

  const groundRooms = rooms.filter((r) => r.floor === 0);
  const basementRooms = rooms.filter((r) => r.floor === -1);
  const groundBuiltAreaSqFt = groundRooms.reduce((s, r) => s + r.width * r.depth, 0);
  const basementAreaSqFt = basementRooms.reduce((s, r) => s + r.width * r.depth, 0);
  const totalBuiltUpSqFt = rooms.reduce((s, r) => s + r.width * r.depth, 0);

  const groundCoveragePct = plotAreaSqFt > 0 ? (groundBuiltAreaSqFt / plotAreaSqFt) * 100 : 0;
  const achievedFAR = plotAreaSqFt > 0 ? totalBuiltUpSqFt / plotAreaSqFt : 0;

  const parkingRooms = rooms.filter((r) => r.type === 'parking');
  const parkingSqFt = parkingRooms.reduce((s, r) => s + r.width * r.depth, 0);
  const parkingCars = parkingRooms.reduce(
    (s, r) => s + (r.fixtures?.vehicleCount || Math.max(1, Math.floor((r.width * r.depth) / 160))),
    0
  );

  const washroomsCount = rooms.filter((r) => r.type === 'washroom').length;
  const bedroomsCount = rooms.filter((r) => r.type === 'bedroom').length;
  const kitchensCount = rooms.filter((r) => r.type === 'kitchen').length;

  const warnings = [];
  if (structural.actualSpacingX > 16 || structural.actualSpacingZ > 16) {
    warnings.push({
      level: 'warn',
      text: `Long structural span (${Math.max(structural.actualSpacingX, structural.actualSpacingZ).toFixed(1)} ft). Consider reducing pillar spacing below 16 ft or increasing beam depth.`,
    });
  }

  rooms.forEach((r) => {
    if (
      r.x < plot.setbackLeft - 0.1 ||
      r.x + r.width > plot.width - plot.setbackRight + 0.1 ||
      r.z < plot.setbackBack - 0.1 ||
      r.z + r.depth > plot.depth - plot.setbackFront + 0.1
    ) {
      if (r.type !== 'balcony') {
        warnings.push({
          level: 'alert',
          text: `"${r.name}" (${r.floor === -1 ? 'Basement' : `Floor ${r.floor + 1}`}) crosses site setback lines.`,
        });
      }
    }
  });

  if (structure.floors >= 3 && structure.pillarSizeInch < 12) {
    warnings.push({
      level: 'alert',
      text: `For ${structure.floors} floors, minimum recommended column size is 12"×12" (currently ${structure.pillarSizeInch}").`,
    });
  }

  if (parkingRooms.length === 0) {
    warnings.push({
      level: 'info',
      text: 'No dedicated parking bay defined. Add a Parking room from the builder panel if needed.',
    });
  }

  return {
    plotAreaSqFt,
    buildableWidth,
    buildableDepth,
    maxAllowableFootprintSqFt,
    groundBuiltAreaSqFt,
    basementAreaSqFt,
    totalBuiltUpSqFt,
    openYardSqFt: Math.max(0, plotAreaSqFt - groundBuiltAreaSqFt),
    groundCoveragePct,
    achievedFAR,
    parkingSqFt,
    parkingCars,
    washroomsCount,
    bedroomsCount,
    kitchensCount,
    warnings,
  };
}

export function computeMEPAndPaint(project) {
  const { rooms, paintConfig, structure } = project;
  let totalLights = 0;
  let totalFans = 0;
  let totalSockets = 0;
  let totalAC = 0;
  let totalTV = 0;

  const paintUsageMap = {};
  let totalWallAreaSqFt = 0;

  rooms.forEach((r) => {
    const el = r.electrical || {};
    totalLights += el.lights || 0;
    totalFans += el.fans || 0;
    totalSockets += el.sockets || 0;
    totalAC += el.ac || 0;
    totalTV += el.tvPoint || 0;

    const perimeter = 2 * (r.width + r.depth);
    const wallArea = r.type === 'balcony' ? perimeter * 3.5 : perimeter * r.height * 0.85;
    const ceilingArea = r.type === 'parking' || r.type === 'balcony' ? 0 : r.width * r.depth;
    totalWallAreaSqFt += wallArea + ceilingArea;

    const { primary, accent } = getRoomPaint(r, paintConfig);
    const primaryArea = wallArea * 0.78 + ceilingArea;
    const accentArea = wallArea * 0.22;

    if (!paintUsageMap[primary.id]) {
      paintUsageMap[primary.id] = { paint: primary, areaSqFt: 0 };
    }
    paintUsageMap[primary.id].areaSqFt += primaryArea;

    if (!paintUsageMap[accent.id]) {
      paintUsageMap[accent.id] = { paint: accent, areaSqFt: 0 };
    }
    paintUsageMap[accent.id].areaSqFt += accentArea;
  });

  const extPaint =
    PAINT_PALETTE.find((p) => p.id === paintConfig?.exteriorPaintId) || PAINT_PALETTE[1];
  const extArea = rooms.reduce((s, r) => s + (r.width + r.depth) * r.height * 0.45, 0);
  if (!paintUsageMap[extPaint.id]) {
    paintUsageMap[extPaint.id] = { paint: extPaint, areaSqFt: 0 };
  }
  paintUsageMap[extPaint.id].areaSqFt += extArea;

  const paintSchedule = Object.values(paintUsageMap).map((entry) => {
    const liters = Math.ceil((entry.areaSqFt * 2) / entry.paint.coverageSqFtPerLiter);
    const buckets20L = Math.max(1, Math.ceil(liters / 20));
    const costUSD = liters * entry.paint.costPerLiterUSD;
    return {
      ...entry,
      liters,
      buckets20L,
      costUSD,
    };
  });

  const totalPaintLiters = paintSchedule.reduce((s, p) => s + p.liters, 0);
  const totalPaintCostUSD = paintSchedule.reduce((s, p) => s + p.costUSD, 0);
  const estimatedLoadKW = Number(
    (totalLights * 0.03 + totalFans * 0.075 + totalSockets * 0.25 + totalAC * 1.8 + totalTV * 0.2 + 1.5).toFixed(1)
  );

  // Electrician & Plumbing pipe linear footages
  const totalElectricalPoints = totalLights + totalFans + totalSockets + totalAC + totalTV;
  const electricalConduitFt = Math.round(rooms.length * 42 + totalElectricalPoints * 11);
  const wetRooms = rooms.filter((r) => r.type === 'washroom' || r.type === 'kitchen').length;
  const waterSupplyPipeFt = Math.round(
    (structure.floors * structure.floorHeight + 35) * 2 + wetRooms * 36
  );
  const drainagePipeFt = Math.round(
    (structure.floors * structure.floorHeight + 25) * 1.5 + wetRooms * 28 + project.plot.depth * 0.7
  );
  const roofPerimeterFt = Math.round(
    2 * (project.plot.width - project.plot.setbackLeft - project.plot.setbackRight + (project.plot.depth - project.plot.setbackFront - project.plot.setbackBack))
  );
  const gutterPipeFt = Math.max(60, roofPerimeterFt + structure.floors * structure.floorHeight * 4);

  return {
    totalLights,
    totalFans,
    totalSockets,
    totalAC,
    totalTV,
    totalElectricalPoints,
    electricalConduitFt,
    waterSupplyPipeFt,
    drainagePipeFt,
    gutterPipeFt,
    estimatedLoadKW,
    totalWallAreaSqFt,
    paintSchedule,
    totalPaintLiters,
    totalPaintCostUSD,
  };
}

export function computeConstructionBOQ(
  project,
  structural,
  siteMetrics,
  mep,
  rateOverrides = {},
  customItems = [],
  taxPct = 5,
  materialRateOverrides = {}
) {
  const { rooms, structure, pots, facade } = project;
  const totalBuiltSqFt = Math.max(0, siteMetrics.totalBuiltUpSqFt);

  const wallSqFt = rooms
    .filter((r) => r.type !== 'balcony')
    .reduce((s, r) => s + 2 * (r.width + r.depth) * r.height * 0.65, 0);

  const flooringCostUSD = rooms.reduce((s, r) => {
    const fin = FLOOR_FINISHES.find((f) => f.id === r.floorFinish) || FLOOR_FINISHES[0];
    return s + r.width * r.depth * fin.costPerSqFtUSD;
  }, 0);

  const kitchens = rooms.filter((r) => r.type === 'kitchen').length;
  const washrooms = rooms.filter((r) => r.type === 'washroom').length;

  // Carpenter Woodwork Quantities (Wardrobes / Walltroops, TV Showcases, Kitchen Cabinets, Wooden Doors, Beds)
  let wardrobeSqFt = 0;
  let showcaseSqFt = 0;
  let doorCount = 0;
  let bedCountTotal = 0;
  rooms.forEach((rm) => {
    const fx = rm.fixtures || {};
    const wList = Array.isArray(fx.wardrobes)
      ? fx.wardrobes
      : Array.from({ length: fx.wardrobeCount ?? (rm.type === 'bedroom' ? 1 : 0) }).map(() => ({
          widthFt: fx.wardrobeWidth || 6,
          heightFt: 7.5,
        }));
    wList.forEach((w) => {
      wardrobeSqFt += (w.widthFt || 6) * (w.heightFt || 7.5);
    });
    if ((fx.tvSizeInch || 0) > 0 || (fx.showcaseStyle && fx.showcaseStyle !== 'none')) {
      showcaseSqFt += (fx.tvUnitWidth || 8) * 6.5;
    }
    doorCount += Array.isArray(fx.doors) ? fx.doors.length : (rm.type === 'balcony' || rm.type === 'parking' || rm.type === 'pool' || rm.type === 'shed' || rm.type === 'veranda' ? 0 : 1);
    bedCountTotal += fx.bedCount ?? (rm.type === 'bedroom' ? 1 : 0);
  });
  const carpenterSqFt = Math.round(wardrobeSqFt + showcaseSqFt + kitchens * 55 + doorCount * 21);
  const shedAreaSqFt = structure.rooftopShed?.enabled
    ? structure.rooftopShed.width * structure.rooftopShed.depth
    : 0;
  const hasBasement = Boolean(structure.hasBasement);
  const hasRoofTank = Boolean(structure.rooftopTank?.enabled);
  const hasUGTank = Boolean(structure.undergroundTank?.enabled);

  const r = (key, def) => (rateOverrides[key] !== undefined ? Number(rateOverrides[key]) : def);

  const items = [
    {
      id: 'boq-excavation',
      category: 'Site, Basement & Foundation',
      item: hasBasement
        ? `Deep Basement Excavation, Waterproofing & ${structural.pillarCount} RCC Footings`
        : `Site Excavation & RCC Footings (${structural.pillarCount} Isolated Pads)`,
      qty: Number(
        (structural.pillarCount * 4.5 + (hasBasement ? structural.bounds.spanW * structural.bounds.spanD * 0.28 : 0)).toFixed(1)
      ),
      unit: 'm³',
      rateUSD: r('boq-excavation', 95),
    },
    {
      id: 'boq-rcc',
      category: 'RCC Structure',
      item: `RCC M25 Concrete (${structural.pillarCount} Pillars ${structure.pillarSizeInch}"×${structure.pillarSizeInch}", Beams, Slabs${hasBasement ? ', Basement Wall' : ''})`,
      qty: Number(structural.totalConcreteM3.toFixed(1)),
      unit: 'm³',
      rateUSD: r('boq-rcc', 145),
    },
    {
      id: 'boq-steel',
      category: 'RCC Structure',
      item: 'TMT Fe-500D Steel Rods (Columns, Stirrups, Beams & Slab Mesh)',
      qty: Math.round(structural.totalRebarKg),
      unit: 'kg',
      rateUSD: r('boq-steel', 1.15),
    },
    {
      id: 'boq-masonry',
      category: 'Masonry & Plaster',
      item: 'AAC Block / Brick Wall Construction + Double Coat Cement Plaster',
      qty: Math.round(wallSqFt),
      unit: 'sq.ft',
      rateUSD: r('boq-masonry', 4.6),
    },
    {
      id: 'boq-flooring',
      category: 'Flooring & Tiling',
      item: 'Marble, Oak Parquet, Porcelain & Driveway Pavers (incl. adhesive)',
      qty: Math.round(totalBuiltSqFt),
      unit: 'sq.ft',
      rateUSD: totalBuiltSqFt > 0 ? Number((flooringCostUSD / totalBuiltSqFt).toFixed(2)) : 6,
    },
    {
      id: 'boq-kitchen',
      category: 'Carpenter & Woodwork',
      item: `Carpenter: Modular Kitchen (${kitchens}), Wardrobes/Walltroops (${Math.round(wardrobeSqFt)} sf), TV Showcases (${Math.round(showcaseSqFt)} sf), ${doorCount} Doors & ${bedCountTotal} Cots`,
      qty: Math.max(40, carpenterSqFt),
      unit: 'sq.ft',
      rateUSD: r('boq-kitchen', 26),
    },
    {
      id: 'boq-washroom',
      category: 'Interior Fit-Out',
      item: `Luxury Washroom Sanitaryware, Glass Shower & Vanity (${washrooms} nos)`,
      qty: washrooms,
      unit: 'unit',
      rateUSD: r('boq-washroom', 2100),
    },
    {
      id: 'boq-electric',
      category: 'Electrician Work & Conduits',
      item: `Electrician Point Wiring, ${mep.electricalConduitFt}ft PVC Conduit Pipes, DB Box, Switches & Earthing (${mep.totalElectricalPoints} pts)`,
      qty: Math.max(10, mep.totalElectricalPoints),
      unit: 'point',
      rateUSD: r('boq-electric', 42),
    },
    {
      id: 'boq-plumbing',
      category: 'Plumber, Water & Gutter Pipes',
      item: `Plumber Piping: ${mep.waterSupplyPipeFt}ft CPVC Supply + ${mep.drainagePipeFt}ft Sewer/Waste + ${mep.gutterPipeFt}ft Roof Gutters & Manholes`,
      qty: Math.round(mep.waterSupplyPipeFt + mep.drainagePipeFt + mep.gutterPipeFt),
      unit: 'ft',
      rateUSD: r('boq-plumbing', 5.4),
    },
    {
      id: 'boq-tanks',
      category: 'Water Tanks & Booster Pump',
      item: `Overhead Tank (${hasRoofTank ? `${structure.rooftopTank.capacityLiters}L` : 'Off'}), Sump (${hasUGTank ? `${structure.undergroundTank.capacityLiters}L` : 'Off'}) & Pump`,
      qty: (hasRoofTank ? 1 : 0) + (hasUGTank ? 1 : 0),
      unit: 'system',
      rateUSD: r('boq-tanks', 1650),
    },
    {
      id: 'boq-paint',
      category: 'Paint & Uni-Paint',
      item: `Wall Putty, Primer & 2-Coat Luxury Paint (${mep.totalPaintLiters} L)`,
      qty: Math.round(mep.totalWallAreaSqFt),
      unit: 'sq.ft',
      rateUSD: r('boq-paint', 1.35),
    },
    {
      id: 'boq-shed',
      category: 'Rooftop Shed & Facade',
      item: structure.rooftopShed?.enabled
        ? `Rooftop Truss Shed (${structure.rooftopShed.roofType}) + Front Facade (${facade?.style || 'modern'})`
        : `Front Architectural Facade (${facade?.style || 'modern'})`,
      qty: Math.max(120, Math.round(shedAreaSqFt + (facade?.style && facade.style !== 'none' ? 180 : 0))),
      unit: 'sq.ft',
      rateUSD: r('boq-shed', 14.5),
    },
    {
      id: 'boq-landscape',
      category: 'Boundary, Gate & Pots',
      item: `Boundary Wall, Driveway & Planter Pots (${facade?.hasGarden === false ? 'Hardscape Only' : `${pots.length} Pots + Garden`})`,
      qty: Math.max(1, pots.length),
      unit: 'set',
      rateUSD: r('boq-landscape', 320),
    },
    ...customItems.map((ci) => ({
      id: ci.id,
      category: 'Custom Item',
      item: ci.item,
      qty: Number(ci.qty) || 1,
      unit: ci.unit || 'unit',
      rateUSD: Number(ci.rateUSD) || 0,
      isCustom: true,
    })),
  ].map((row) => ({
    ...row,
    totalUSD: row.qty * row.rateUSD,
  }));

  const cementBags = Math.ceil(structural.totalConcreteM3 * 7.8 + wallSqFt * 0.09);
  const sandCuFt = Math.ceil(structural.totalConcreteM3 * 16 + wallSqFt * 0.45);
  const aggregateCuFt = Math.ceil(structural.totalConcreteM3 * 31);
  const mudExcavationCuFt = Math.ceil(
    structural.pillarCount * 4 * 4 * (structure.foundationDepthFt || 5) +
      (hasBasement ? structural.bounds.spanW * structural.bounds.spanD * (structure.basementHeight || 9.5) : 0) +
      (hasUGTank ? 300 : 0)
  );
  const mudFillCuFt = Math.ceil(
    Math.max(120, siteMetrics.groundBuiltAreaSqFt * 1.8 + siteMetrics.openYardSqFt * 0.5)
  );
  const rod16mmKg = Math.round(structural.totalRebarKg * 0.42);
  const rod12mmKg = Math.round(structural.totalRebarKg * 0.34);
  const rod8mmStirrupsKg = Math.round(structural.totalRebarKg * 0.24);
  const bindingWireKg = Math.max(15, Math.round(structural.totalRebarKg * 0.012));
  const aacBlocks = Math.ceil(wallSqFt * 1.15);
  const wallPuttyKg = Math.ceil(mep.totalWallAreaSqFt * 0.14);
  const primerLiters = Math.ceil(mep.totalWallAreaSqFt / 130);
  const waterproofingLiters = Math.ceil((hasBasement ? 95 : 25) + washrooms * 12);

  // Electrician detailed materials
  const pvcConduitPipes = Math.max(18, Math.ceil(mep.electricalConduitFt / 10));
  const wire15Coils = Math.max(2, Math.ceil((mep.totalLights * 28) / 295));
  const wire25Coils = Math.max(2, Math.ceil((mep.totalSockets * 32) / 295));
  const wire40ACCoils = Math.max(1, Math.ceil((mep.totalAC * 45) / 295));
  const junctionBoxes = Math.max(12, Math.ceil(mep.totalElectricalPoints * 0.9));
  const modularPlates = Math.max(8, rooms.length * 2 + mep.totalSockets);

  // Plumber & Gutter detailed materials
  const cpvcWaterPipes = Math.max(10, Math.ceil(mep.waterSupplyPipeFt / 10));
  const upvcDrainPipes = Math.max(10, Math.ceil(mep.drainagePipeFt / 10));
  const gutterChannels = Math.max(6, Math.ceil(mep.gutterPipeFt / 10));
  const manholes = Math.max(2, washrooms + 1);
  const plumbingFittings = Math.max(25, Math.ceil((cpvcWaterPipes + upvcDrainPipes) * 2.4));

  // Carpenter detailed materials
  const plywood18mmSheets = Math.max(4, Math.ceil(carpenterSqFt / 24));
  const plywood6mmSheets = Math.max(2, Math.ceil(carpenterSqFt / 42));
  const laminateSheets = Math.max(4, Math.ceil(carpenterSqFt / 22));
  const edgeBandMeters = Math.max(40, Math.ceil(carpenterSqFt * 1.4));
  const softCloseHinges = Math.max(12, Math.ceil(carpenterSqFt / 4.5));
  const drawerChannels = Math.max(4, Math.ceil(carpenterSqFt / 28));

  const mr = (id, def) =>
    materialRateOverrides[id] !== undefined ? Number(materialRateOverrides[id]) : def;

  const smallMaterials = [
    { id: 'mat-mud-exc', name: 'Site Excavation Earthwork (Mud Removed)', qty: mudExcavationCuFt, unit: 'cu.ft', group: 'Mud & Earthwork', rateUSD: mr('mat-mud-exc', 0.45) },
    { id: 'mat-mud-fill', name: 'Plinth Backfill Mud / Murrum Soil', qty: mudFillCuFt, unit: 'cu.ft', group: 'Mud & Earthwork', rateUSD: mr('mat-mud-fill', 0.55) },
    { id: 'mat-sand', name: 'Washed River Sand / M-Sand (Plaster & RCC)', qty: sandCuFt, unit: 'cu.ft', group: 'Sand & Civil', rateUSD: mr('mat-sand', 1.15) },
    { id: 'mat-agg', name: '20mm Crushed Aggregate (Jelly)', qty: aggregateCuFt, unit: 'cu.ft', group: 'Sand & Civil', rateUSD: mr('mat-agg', 1.05) },
    { id: 'mat-cement', name: 'OPC / PPC Cement (50kg Bags)', qty: cementBags, unit: 'bags', group: 'Sand & Civil', rateUSD: mr('mat-cement', 5.4) },
    { id: 'mat-rod16', name: `TMT 16mm Main Column Rods (~${Math.ceil(rod16mmKg / 19)} bars)`, qty: rod16mmKg, unit: 'kg', group: 'Steel Rods', rateUSD: mr('mat-rod16', 0.92) },
    { id: 'mat-rod12', name: `TMT 12mm Beam & Slab Rods (~${Math.ceil(rod12mmKg / 10.6)} bars)`, qty: rod12mmKg, unit: 'kg', group: 'Steel Rods', rateUSD: mr('mat-rod12', 0.92) },
    { id: 'mat-rod8', name: `TMT 8mm Stirrup Rings & Ties (~${Math.ceil(rod8mmStirrupsKg / 4.7)} bars)`, qty: rod8mmStirrupsKg, unit: 'kg', group: 'Steel Rods', rateUSD: mr('mat-rod8', 0.95) },
    { id: 'mat-wire-bind', name: 'GI Binding Wire (18G)', qty: bindingWireKg, unit: 'kg', group: 'Steel Rods', rateUSD: mr('mat-wire-bind', 1.4) },
    { id: 'mat-blocks', name: 'AAC Blocks / Clay Bricks', qty: aacBlocks, unit: 'nos', group: 'Masonry', rateUSD: mr('mat-blocks', 0.55) },
    { id: 'mat-putty', name: 'Acrylic Wall Putty (2 Coats)', qty: wallPuttyKg, unit: 'kg', group: 'Paint Prep', rateUSD: mr('mat-putty', 0.6) },
    { id: 'mat-primer', name: 'Alkali-Resistant Wall Primer', qty: primerLiters, unit: 'liters', group: 'Paint Prep', rateUSD: mr('mat-primer', 4.5) },
    { id: 'mat-paint', name: 'Finish Paint (Interior + Exterior)', qty: mep.totalPaintLiters, unit: 'liters', group: 'Paint Prep', rateUSD: mr('mat-paint', 11.2) },
    { id: 'mat-wp', name: 'Integral Waterproofing Compound', qty: waterproofingLiters, unit: 'liters', group: 'Waterproofing', rateUSD: mr('mat-wp', 5.2) },
    { id: 'mat-conduit', name: '20mm/25mm PVC Electrical Conduit Pipes (10ft)', qty: pvcConduitPipes, unit: 'pipes', group: 'Electrician', rateUSD: mr('mat-conduit', 2.4) },
    { id: 'mat-w15', name: '1.5 sq.mm FR Lighting Wire Coils (90m)', qty: wire15Coils, unit: 'coils', group: 'Electrician', rateUSD: mr('mat-w15', 22) },
    { id: 'mat-w25', name: '2.5 sq.mm Socket Power Wire Coils (90m)', qty: wire25Coils, unit: 'coils', group: 'Electrician', rateUSD: mr('mat-w25', 34) },
    { id: 'mat-w40', name: '4.0 sq.mm AC Heavy Cable Coils (90m)', qty: wire40ACCoils, unit: 'coils', group: 'Electrician', rateUSD: mr('mat-w40', 54) },
    { id: 'mat-jb', name: 'PVC Junction / Fan Boxes & Bends', qty: junctionBoxes, unit: 'nos', group: 'Electrician', rateUSD: mr('mat-jb', 1.8) },
    { id: 'mat-plates', name: 'Modular Switchboards, Sockets & 12-Way DB + RCCB', qty: modularPlates, unit: 'sets', group: 'Electrician', rateUSD: mr('mat-plates', 16) },
    { id: 'mat-earth', name: 'Copper Earthing Rod & Chemical Pit', qty: 1, unit: 'set', group: 'Electrician', rateUSD: mr('mat-earth', 85) },
    { id: 'mat-cpvc', name: 'CPVC 1" & 3/4" Hot/Cold Water Pipes (10ft)', qty: cpvcWaterPipes, unit: 'pipes', group: 'Plumber & Gutter', rateUSD: mr('mat-cpvc', 6.5) },
    { id: 'mat-upvc', name: 'UPVC 110mm Soil & 75mm Waste Pipes (10ft)', qty: upvcDrainPipes, unit: 'pipes', group: 'Plumber & Gutter', rateUSD: mr('mat-upvc', 9.2) },
    { id: 'mat-gutter', name: 'Roof Rainwater Gutter & 90mm Downspout Pipes (10ft)', qty: gutterChannels, unit: 'pipes', group: 'Plumber & Gutter', rateUSD: mr('mat-gutter', 8.5) },
    { id: 'mat-pfit', name: 'CPVC/UPVC Elbows, Tees, Valves & Solvent Cement', qty: plumbingFittings, unit: 'pcs', group: 'Plumber & Gutter', rateUSD: mr('mat-pfit', 2.5) },
    { id: 'mat-ic', name: 'Inspection Chamber Manholes & Nahni Traps', qty: manholes, unit: 'nos', group: 'Plumber & Gutter', rateUSD: mr('mat-ic', 48) },
    { id: 'mat-pump', name: '1 HP Pressure Booster Pump + Float Valve', qty: hasRoofTank || hasUGTank ? 1 : 0, unit: 'set', group: 'Plumber & Gutter', rateUSD: mr('mat-pump', 210) },
    { id: 'mat-ply18', name: '18mm BWR Waterproof Plywood (8×4 ft Sheets)', qty: plywood18mmSheets, unit: 'sheets', group: 'Carpenter Wood', rateUSD: mr('mat-ply18', 38) },
    { id: 'mat-ply6', name: '6mm Commercial Back Plywood (8×4 ft)', qty: plywood6mmSheets, unit: 'sheets', group: 'Carpenter Wood', rateUSD: mr('mat-ply6', 18) },
    { id: 'mat-lam', name: '1mm Luxury Laminate / Veneer Sheets (8×4 ft)', qty: laminateSheets, unit: 'sheets', group: 'Carpenter Wood', rateUSD: mr('mat-lam', 24) },
    { id: 'mat-edge', name: 'PVC Edge Banding Tape + Wood Adhesive (Fevicol)', qty: edgeBandMeters, unit: 'mtr', group: 'Carpenter Wood', rateUSD: mr('mat-edge', 0.8) },
    { id: 'mat-hinge', name: 'Hydraulic Soft-Close Hinges + Handles/Locks', qty: softCloseHinges, unit: 'nos', group: 'Carpenter Wood', rateUSD: mr('mat-hinge', 3.5) },
    { id: 'mat-chan', name: 'Telescopic Drawer Channels (Pair)', qty: drawerChannels, unit: 'pairs', group: 'Carpenter Wood', rateUSD: mr('mat-chan', 9.5) },
  ].map((m) => ({ ...m, totalUSD: m.qty * m.rateUSD }));

  const earthAndBulk = {
    mudExcavationCuFt,
    mudFillCuFt,
    sandCuFt,
    aggregateCuFt,
    cementBags,
    totalRebarKg: Math.round(structural.totalRebarKg),
  };

  const attachedWeldingUSD = (project.weldingItems || []).reduce((s, w) => s + (w.totalUSD || 0), 0);
  const attachedWeldingCount = (project.weldingItems || []).length;
  if (attachedWeldingCount > 0) {
    items.push({
      id: 'boq-attached-welding',
      category: 'Welding & Fabrication (Attached)',
      item: `Site Welding Works (${project.weldingItems.map((w) => w.name).join(', ')})`,
      qty: attachedWeldingCount,
      unit: 'jobs',
      rateUSD: Number((attachedWeldingUSD / attachedWeldingCount).toFixed(2)),
    });
  }

  const electricianCostUSD = items.find((i) => i.id === 'boq-electric')?.totalUSD || 0;
  const carpenterCostUSD = items.find((i) => i.id === 'boq-kitchen')?.totalUSD || 0;
  const plumberCostUSD =
    (items.find((i) => i.id === 'boq-plumbing')?.totalUSD || 0) +
    (items.find((i) => i.id === 'boq-tanks')?.totalUSD || 0);

  const subtotalUSD = items.reduce((s, i) => s + i.totalUSD, 0);
  const taxUSD = subtotalUSD * (taxPct / 100);
  const grandTotalUSD = subtotalUSD + taxUSD;
  const costPerSqFtUSD = totalBuiltSqFt > 0 ? grandTotalUSD / totalBuiltSqFt : 0;

  return {
    items: items.map((row) => ({ ...row, totalUSD: row.qty * row.rateUSD })),
    smallMaterials,
    earthAndBulk,
    electricianCostUSD,
    plumberCostUSD,
    carpenterCostUSD,
    attachedWeldingUSD,
    subtotalUSD,
    taxPct,
    taxUSD,
    grandTotalUSD,
    costPerSqFtUSD,
  };
}

export function computeWeldingFabrication(welding) {
  const frameProfile =
    STEEL_PROFILES.find((p) => p.id === welding.frameProfileId) || STEEL_PROFILES[2];
  const infillProfile =
    STEEL_PROFILES.find((p) => p.id === welding.infillProfileId) || STEEL_PROFILES[0];
  const paint =
    WELDING_PAINTS.find((p) => p.id === welding.paintId) || WELDING_PAINTS[0];

  const W = Number(welding.widthFt) || 10;
  const H = Number(welding.heightFt) || 6;
  const D = Number(welding.depthFt) || 12;
  const spacingFt = Math.max(0.2, (Number(welding.barSpacingIn) || 5) / 12);

  const cutList = [];
  let roofSheetSqFt = 0;
  let hardwareCostUSD = 0;
  const hardwareItems = [];

  if (welding.type === 'gear-rolling-shutter' || welding.type === 'rolling-shutter') {
    const isGear = welding.type === 'gear-rolling-shutter';
    cutList.push({
      part: 'Side C-Channel Guide Tracks',
      profile: frameProfile.name,
      lengthFt: Number((H + 1.5).toFixed(2)),
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Top Heavy MS Roller Shaft Pipe (3" Dia)',
      profile: 'MS Seamless Pipe 3" NB',
      lengthFt: Number((W + 1).toFixed(2)),
      qty: 1,
      weightPerFt: 2.6,
      costPerKg: 1.45,
    });
    const slatCount = Math.ceil((H + 1) * 4);
    cutList.push({
      part: 'Interlocking GI Corrugated Shutter Laths',
      profile: isGear ? 'GI 18G Heavy Lath Strip' : 'GI 20G Lath Strip',
      lengthFt: Number((W + 0.3).toFixed(2)),
      qty: slatCount,
      weightPerFt: isGear ? 0.62 : 0.48,
      costPerKg: 1.42,
    });
    cutList.push({
      part: 'Bottom Heavy Angle T-Bar & Top Hood Box',
      profile: frameProfile.name,
      lengthFt: W,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });

    const springs = Math.max(2, Math.ceil(W / 4));
    hardwareItems.push(
      { name: 'Shutter Torsion Spring Boxes', qty: springs, unit: 'sets' },
      { name: 'Cast Iron End Brackets & Pulleys', qty: 2, unit: 'nos' },
      { name: 'Heavy Slide Locks + Center Key Lock', qty: 2, unit: 'sets' }
    );
    hardwareCostUSD = springs * 28 + 55;

    if (isGear) {
      hardwareItems.push(
        { name: 'Bevel Gear Box + Worm Drive Assembly', qty: 1, unit: 'set' },
        { name: 'Crank Handle Rod / Chain Drive (10ft)', qty: 1, unit: 'set' }
      );
      hardwareCostUSD += 145;
    }
  } else if (welding.type === 'collapsible-gate') {
    const channelPairs = Math.max(6, Math.ceil(W / spacingFt));
    cutList.push({
      part: 'Vertical Double C-Channel Pickets',
      profile: frameProfile.name,
      lengthFt: Number((H - 0.3).toFixed(2)),
      qty: channelPairs * 2,
      weightPerFt: 0.72,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const latticeRows = Math.max(3, Math.floor(H / 1.8));
    cutList.push({
      part: 'Crisscross Scissor Flat-Bar Links',
      profile: infillProfile.name,
      lengthFt: Number((W * 1.35).toFixed(2)),
      qty: latticeRows * 2,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Top & Bottom Guide Track Channels',
      profile: frameProfile.name,
      lengthFt: W,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    hardwareItems.push(
      { name: 'Steel Bearing Rollers (Top & Bottom)', qty: channelPairs, unit: 'nos' },
      { name: 'MS Rivets & Spacer Washers', qty: channelPairs * latticeRows * 2, unit: 'nos' },
      { name: 'Heavy Locking Hasp & Holdfast Lugs', qty: 6, unit: 'nos' }
    );
    hardwareCostUSD = channelPairs * 4.5 + 35;
  } else if (welding.type === 'sliding-gate' || welding.type === 'swing-gate') {
    const leaves = welding.type === 'swing-gate' ? 2 : 1;
    cutList.push({
      part: 'Top & Bottom Frame Rails',
      profile: frameProfile.name,
      lengthFt: Number((W / leaves).toFixed(2)),
      qty: 2 * leaves,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Vertical Frame Stiles',
      profile: frameProfile.name,
      lengthFt: H,
      qty: 2 * leaves + (welding.hasSidePosts ? 2 : 0),
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Mid Structural Cross Rail',
      profile: frameProfile.name,
      lengthFt: Number((W / leaves).toFixed(2)),
      qty: leaves,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const barCount = Math.max(4, Math.floor((W - 0.5) / spacingFt));
    cutList.push({
      part: 'Vertical Infill Louver Bars',
      profile: infillProfile.name,
      lengthFt: Number((H - 0.4).toFixed(2)),
      qty: barCount,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    if (welding.type === 'sliding-gate') {
      cutList.push({
        part: 'Floor Sliding Track & Guide Channel',
        profile: 'MS Angle 40x40 + Heavy Track',
        lengthFt: Number((W * 2).toFixed(1)),
        qty: 1,
        weightPerFt: 1.4,
        costPerKg: 1.4,
      });
      hardwareItems.push(
        { name: 'Heavy V-Groove Gate Wheels (4" Steel)', qty: 2, unit: 'nos' },
        { name: 'Top Guide Nylon Rollers & Stopper', qty: 3, unit: 'nos' }
      );
      hardwareCostUSD = 65;
    } else {
      hardwareItems.push(
        { name: 'Heavy Duty Ball-Bearing Gate Hinges', qty: 4, unit: 'nos' },
        { name: 'Drop Bolt + Aldrop Lock Set', qty: 2, unit: 'sets' }
      );
      hardwareCostUSD = 55;
    }
  } else if (welding.type === 'window-grill' || welding.type === 'steel-window') {
    cutList.push({
      part: 'Outer Perimeter Frame',
      profile: frameProfile.name,
      lengthFt: W,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Outer Side Frame',
      profile: frameProfile.name,
      lengthFt: H,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const vBars = Math.max(2, Math.floor(W / spacingFt));
    const hBars = Math.max(1, Math.floor(H / 1.5));
    cutList.push({
      part: 'Vertical Security Bars / Mullions',
      profile: infillProfile.name,
      lengthFt: Number((H - 0.25).toFixed(2)),
      qty: vBars,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Horizontal Tie Flats / Sash Rails',
      profile: infillProfile.name,
      lengthFt: Number((W - 0.25).toFixed(2)),
      qty: hBars,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    if (welding.type === 'steel-window') {
      roofSheetSqFt = Number((W * H).toFixed(1));
      hardwareItems.push(
        { name: 'Window Friction Hinges & Stay Arm', qty: 4, unit: 'nos' },
        { name: 'Casement Handle + Glass Putty/Beading', qty: 2, unit: 'sets' }
      );
      hardwareCostUSD = 32;
    } else {
      hardwareItems.push({ name: 'Masonry Holdfast Wall Anchor Lugs', qty: 6, unit: 'nos' });
      hardwareCostUSD = 12;
    }
  } else if (welding.type === 'ss-railing' || welding.type === 'ms-railing') {
    const postCount = Math.max(2, Math.ceil(W / 4) + 1);
    cutList.push({
      part: 'Vertical Baluster Posts',
      profile: frameProfile.name,
      lengthFt: H,
      qty: postCount,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Top Handrail & Bottom Rail',
      profile: frameProfile.name,
      lengthFt: W,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const midRails = Math.max(2, Math.floor((H * 12 - 6) / (welding.barSpacingIn || 5)));
    cutList.push({
      part: 'Horizontal Safety Rods / Rails',
      profile: infillProfile.name,
      lengthFt: W,
      qty: midRails,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    if (welding.type === 'ss-railing' && welding.hasLaserPanel) {
      roofSheetSqFt = Number((W * (H - 0.6)).toFixed(1));
    }
    hardwareItems.push(
      { name: 'Base Anchor Fasteners (M10×100mm)', qty: postCount * 4, unit: 'nos' },
      { name: 'Base Cover Caps / Glass Spigot Clamps', qty: postCount * 2, unit: 'nos' }
    );
    hardwareCostUSD = postCount * 11;
  } else if (welding.type === 'truss-work') {
    const bays = Math.max(2, Math.ceil(W / 9));
    const colPairs = bays + 1;
    const slopeRad = ((welding.slopeDeg || 12) * Math.PI) / 180;
    const halfSpan = D / 2;
    const apexRise = Math.tan(slopeRad) * halfSpan;
    const topChordLen = Number((Math.hypot(halfSpan, apexRise) + 0.8).toFixed(2));

    cutList.push({
      part: 'Vertical Shed Columns (Posts)',
      profile: frameProfile.name,
      lengthFt: H,
      qty: colPairs * 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Truss Top Sloped Chords (Left + Right)',
      profile: frameProfile.name,
      lengthFt: topChordLen,
      qty: colPairs * 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Truss Bottom Tie Chord + Web Struts',
      profile: infillProfile.name,
      lengthFt: Number((D * 1.45).toFixed(2)),
      qty: colPairs,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    const purlins = Math.max(4, Math.ceil((topChordLen * 2) / Math.max(2, (welding.barSpacingIn || 36) / 12)) + 1);
    cutList.push({
      part: 'Roof Purlins (Cross Channels)',
      profile: infillProfile.name,
      lengthFt: Number((W + 1).toFixed(2)),
      qty: purlins,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    roofSheetSqFt = Number(((W + 1.5) * topChordLen * 2).toFixed(1));
    hardwareItems.push(
      { name: 'Base Plates (10mm MS) & J-Foundation Bolts', qty: colPairs * 8, unit: 'nos' },
      { name: 'Gusset Plates (6mm) & Self-Drilling Roof Screws', qty: purlins * colPairs * 4, unit: 'nos' }
    );
    hardwareCostUSD = colPairs * 32;
  } else if (welding.type === 'steel-stair') {
    const stringerLen = Number(Math.hypot(D, H).toFixed(2));
    const steps = Math.max(8, Math.round((H * 12) / 7.5));
    cutList.push({
      part: 'Inclined Main Stringer Beams',
      profile: frameProfile.name,
      lengthFt: stringerLen,
      qty: 2,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Step Tread Frames & Chequered Plates',
      profile: infillProfile.name,
      lengthFt: Number((W * 2 + 1.8).toFixed(2)),
      qty: steps,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    cutList.push({
      part: 'Safety Handrail & Stanchions',
      profile: infillProfile.name,
      lengthFt: Number((stringerLen + 3).toFixed(2)),
      qty: 3,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    hardwareItems.push({ name: 'Anchor Bolts & Step Tread Plates', qty: steps * 2, unit: 'nos' });
    hardwareCostUSD = steps * 8;
  } else if (welding.type === 'door-mesh') {
    cutList.push({
      part: 'Door Perimeter Frame',
      profile: frameProfile.name,
      lengthFt: Number((H * 2 + W * 2).toFixed(2)),
      qty: 1,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const bars = Math.max(3, Math.floor(W / spacingFt));
    cutList.push({
      part: 'Grill Security Bars & Mid Rail',
      profile: infillProfile.name,
      lengthFt: H,
      qty: bars + 1,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    roofSheetSqFt = Number((W * H).toFixed(1));
    hardwareItems.push(
      { name: 'SS 304 Mosquito Mesh Roll + Beading', qty: Math.ceil(W * H), unit: 'sq.ft' },
      { name: 'Door Hinges, Mortise Lock & Door Closer', qty: 1, unit: 'set' }
    );
    hardwareCostUSD = 48;
  } else if (welding.type === 'front-facade-steel') {
    const postCount = Math.max(2, Math.ceil(W / 8) + 1);
    cutList.push({
      part: 'Facade Support Columns',
      profile: frameProfile.name,
      lengthFt: H,
      qty: postCount,
      weightPerFt: frameProfile.weightKgPerFt,
      costPerKg: frameProfile.costPerKgUSD,
    });
    const louvers = Math.max(4, Math.floor(W / spacingFt));
    cutList.push({
      part: 'Canopy Louvers & Frame Beams',
      profile: infillProfile.name,
      lengthFt: D,
      qty: louvers + 2,
      weightPerFt: infillProfile.weightKgPerFt,
      costPerKg: infillProfile.costPerKgUSD,
    });
    if (welding.hasLaserPanel) roofSheetSqFt = Number((W * D).toFixed(1));
    hardwareItems.push(
      { name: 'Base Anchor Plates & M12 Anchor Bolts', qty: postCount * 4, unit: 'nos' },
      { name: 'Silicone Weather Sealant & Glass Clamps', qty: 6, unit: 'sets' }
    );
    hardwareCostUSD = postCount * 22;
  }

  const enrichedCuts = cutList.map((c) => {
    const totalLengthFt = Number((c.lengthFt * c.qty).toFixed(2));
    const totalWeightKg = Number((totalLengthFt * c.weightPerFt).toFixed(2));
    const materialCostUSD = Number((totalWeightKg * c.costPerKg).toFixed(2));
    return { ...c, totalLengthFt, totalWeightKg, materialCostUSD };
  });

  const totalSteelLengthFt = enrichedCuts.reduce((s, c) => s + c.totalLengthFt, 0);
  const totalWeightKg = enrichedCuts.reduce((s, c) => s + c.totalWeightKg, 0);
  const steelCostUSD = enrichedCuts.reduce((s, c) => s + c.materialCostUSD, 0);

  const sheetRate = welding.type === 'ss-railing' ? 8.5 : welding.type === 'steel-window' ? 4.2 : 2.5;
  const sheetCostUSD = roofSheetSqFt * sheetRate;
  const laserPanelCostUSD =
    welding.hasLaserPanel && (welding.type === 'sliding-gate' || welding.type === 'swing-gate')
      ? W * H * 3.2
      : 0;

  const isSS = welding.type === 'ss-railing' || frameProfile.id.startsWith('ss-');
  const weldingRodsKg = Number(Math.max(1.5, totalWeightKg * 0.025).toFixed(1));
  const cuttingDiscs = Math.max(4, Math.ceil(totalSteelLengthFt / 22));
  const grindingDiscs = Math.max(3, Math.ceil(totalSteelLengthFt / 28));
  const flapDiscs = Math.max(2, Math.ceil(totalSteelLengthFt / 40));
  const primerLiters = isSS ? 0 : Number(Math.max(1.0, totalWeightKg * 0.025).toFixed(1));
  const thinnerLiters = isSS ? 0 : Number(Math.max(1.0, primerLiters * 0.8).toFixed(1));
  const paintLiters = isSS ? 0 : Number(Math.max(1.5, totalWeightKg * 0.035).toFixed(1));

  const smallMaterials = [
    { name: isSS ? 'SS 308L TIG / Arc Electrodes' : 'MS 6013 Welding Electrodes (3.15mm)', qty: weldingRodsKg, unit: 'kg' },
    { name: '4" / 14" Metal Cutting Wheels', qty: cuttingDiscs, unit: 'nos' },
    { name: '4" Grinding Wheels', qty: grindingDiscs, unit: 'nos' },
    { name: 'Flap Sanding & Buffing Discs', qty: flapDiscs, unit: 'nos' },
    ...(isSS
      ? [{ name: 'SS Pickling Paste & Mirror Buffing Wax', qty: 2, unit: 'sets' }]
      : [
          { name: 'Red Oxide / Zinc Metal Primer', qty: primerLiters, unit: 'liters' },
          { name: `Finish Coating (${paint.name})`, qty: paintLiters, unit: 'liters' },
          { name: 'NC / PU Paint Thinner & Wire Brush', qty: thinnerLiters, unit: 'liters' },
        ]),
    ...hardwareItems,
  ];

  const consumablesCostUSD =
    weldingRodsKg * (isSS ? 11 : 4.5) +
    cuttingDiscs * 1.4 +
    grindingDiscs * 1.8 +
    flapDiscs * 2.2 +
    primerLiters * 8.5 +
    thinnerLiters * 4.5;

  const paintCostUSD = paintLiters * paint.costPerLiterUSD;
  const fabricationLaborUSD = totalWeightKg * (welding.laborRatePerKgUSD || 1.6);
  const installFeeUSD = Number(welding.installFeeUSD) || 150;

  const grandTotalUSD =
    steelCostUSD +
    sheetCostUSD +
    laserPanelCostUSD +
    hardwareCostUSD +
    consumablesCostUSD +
    paintCostUSD +
    fabricationLaborUSD +
    installFeeUSD;

  return {
    frameProfile,
    infillProfile,
    paint,
    cutList: enrichedCuts,
    smallMaterials,
    totalSteelLengthFt,
    totalWeightKg,
    roofSheetSqFt,
    weldingRodsKg,
    paintLiters,
    steelCostUSD,
    sheetCostUSD,
    laserPanelCostUSD,
    hardwareCostUSD,
    consumablesCostUSD,
    paintCostUSD,
    fabricationLaborUSD,
    installFeeUSD,
    grandTotalUSD,
  };
}
