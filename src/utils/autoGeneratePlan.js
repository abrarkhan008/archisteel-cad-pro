/**
 * Parametric Site-to-Home Architectural Auto-Generator
 * Generates a complete multi-floor + optional basement residential layout
 * fitted cleanly within site setbacks with Parking, Living/TV, Kitchen,
 * Bedrooms, Washrooms, Staircase, Balcony, Pots & Water Tanks.
 */
export function generateHomeFromSite({
  plotWidth = 40,
  plotDepth = 60,
  floors = 2,
  hasBasement = false,
  bedrooms = 3,
  parkingCars = 2,
  hasGarden = true,
  hasRooftopShed = true,
  facadeStyle = 'luxury-louvers',
  baseProject,
}) {
  const W = Math.max(20, Math.min(150, Number(plotWidth) || 40));
  const D = Math.max(25, Math.min(200, Number(plotDepth) || 60));

  // Smart proportional setbacks
  const setbackFront = Math.max(4, Math.round(D * 0.16));
  const setbackBack = Math.max(3, Math.round(D * 0.08));
  const setbackLeft = W >= 35 ? 3 : 2;
  const setbackRight = W >= 35 ? 3 : 2;

  const bx = setbackLeft;
  const bz = setbackBack;
  const bw = Math.max(16, W - setbackLeft - setbackRight);
  const bd = Math.max(18, D - setbackFront - setbackBack);

  const floorH = 11;
  const rooms = [];
  const pots = [];

  const leftColW = Math.round(bw * 0.48);
  const rightColW = bw - leftColW;

  // 1. Optional Basement (-1)
  if (hasBasement) {
    rooms.push({
      id: `auto-base-hall-${Date.now()}`,
      name: 'Basement Lounge & Home Theater',
      type: 'hall',
      floor: -1,
      x: bx,
      z: bz + 4,
      width: Math.round(bw * 0.7),
      depth: Math.max(12, Math.round(bd * 0.62)),
      height: 9.5,
      wallThickness: 0.85,
      paintId: baseProject.paintConfig.primaryInteriorId,
      accentPaintId: baseProject.paintConfig.accentPaintId,
      floorFinish: 'oak-parquet',
      fixtures: { tvSizeInch: 85, tvUnitWidth: 10, sofaStyle: 'L-Shape' },
      electrical: { lights: 8, sockets: 8, ac: 2, tvPoint: 1 },
    });
    rooms.push({
      id: `auto-base-util-${Date.now()}`,
      name: 'Basement Utility & Store',
      type: 'washroom',
      floor: -1,
      x: bx + Math.round(bw * 0.7),
      z: bz + 4,
      width: bw - Math.round(bw * 0.7),
      depth: Math.max(10, Math.round(bd * 0.35)),
      height: 9.5,
      wallThickness: 0.85,
      paintId: 'nordic-mist',
      accentPaintId: 'charcoal-arch',
      floorFinish: 'porcelain-gray',
      fixtures: { shower: false, vanityWidth: 3, wc: true },
      electrical: { lights: 3, sockets: 4, ac: 0, tvPoint: 0 },
    });
  }

  // 2. Ground Floor (floor: 0)
  const frontZoneD = Math.min(20, Math.max(13, Math.round(bd * 0.42)));
  const midZoneD = Math.min(15, Math.max(10, Math.round(bd * 0.28)));
  const rearZoneD = Math.max(10, bd - frontZoneD - midZoneD);

  // Parking Bay (Front Left)
  if (parkingCars > 0) {
    rooms.push({
      id: `auto-park-${Date.now()}`,
      name: `${parkingCars}-Car Parking Porch`,
      type: 'parking',
      floor: 0,
      x: bx,
      z: bz + bd - frontZoneD,
      width: leftColW,
      depth: frontZoneD,
      height: floorH,
      wallThickness: 0.65,
      paintId: baseProject.paintConfig.exteriorPaintId,
      accentPaintId: baseProject.paintConfig.trimPaintId,
      floorFinish: 'paver-driveway',
      fixtures: { vehicleCount: Math.min(3, parkingCars), vehicleType: 'SUV', pergola: true },
      electrical: { lights: 4, sockets: 2, ac: 0, tvPoint: 0 },
    });
  } else {
    rooms.push({
      id: `auto-sitout-${Date.now()}`,
      name: 'Front Veranda Lounge',
      type: 'balcony',
      floor: 0,
      x: bx,
      z: bz + bd - frontZoneD,
      width: leftColW,
      depth: frontZoneD,
      height: floorH,
      wallThickness: 0.45,
      paintId: baseProject.paintConfig.exteriorPaintId,
      accentPaintId: baseProject.paintConfig.trimPaintId,
      floorFinish: 'terrazzo-cream',
      fixtures: {},
      electrical: { lights: 3, sockets: 2, ac: 0, tvPoint: 0 },
    });
  }

  // Grand Living & TV Lounge (Front Right)
  rooms.push({
    id: `auto-living-${Date.now()}`,
    name: 'Grand Living & TV Lounge',
    type: 'living',
    floor: 0,
    x: bx + leftColW,
    z: bz + bd - frontZoneD,
    width: rightColW,
    depth: frontZoneD,
    height: floorH,
    wallThickness: 0.75,
    paintId: baseProject.paintConfig.primaryInteriorId,
    accentPaintId: baseProject.paintConfig.accentPaintId,
    floorFinish: 'italian-marble',
    fixtures: { tvSizeInch: W >= 35 ? 75 : 65, tvUnitWidth: Math.min(10, Math.round(rightColW * 0.55)), sofaStyle: 'L-Shape', diningSeats: 6 },
    electrical: { lights: 6, sockets: 8, ac: 2, tvPoint: 1 },
  });

  // Staircase Core (Mid Left, only if >= 2 floors or basement)
  if (floors > 1 || hasBasement) {
    rooms.push({
      id: `auto-stair-${Date.now()}`,
      name: 'Duplex Staircase Core',
      type: 'staircase',
      floor: 0,
      x: bx + Math.max(0, leftColW - Math.min(10, leftColW)),
      z: bz + rearZoneD,
      width: Math.min(10, leftColW),
      depth: midZoneD,
      height: floorH,
      wallThickness: 0.75,
      paintId: baseProject.paintConfig.primaryInteriorId,
      accentPaintId: baseProject.paintConfig.accentPaintId,
      floorFinish: 'italian-marble',
      fixtures: { style: 'U-Turn', width: 4 },
      electrical: { lights: 3, sockets: 1, ac: 0, tvPoint: 0 },
    });
  }

  // Modular Kitchen (Mid Right)
  rooms.push({
    id: `auto-kitchen-${Date.now()}`,
    name: 'Designer Modular Kitchen',
    type: 'kitchen',
    floor: 0,
    x: bx + leftColW,
    z: bz + rearZoneD,
    width: rightColW,
    depth: midZoneD,
    height: floorH,
    wallThickness: 0.75,
    paintId: baseProject.paintConfig.primaryInteriorId,
    accentPaintId: baseProject.paintConfig.accentPaintId,
    floorFinish: 'porcelain-gray',
    fixtures: { layout: 'L-Shape', counterDepth: 2.2, island: rightColW >= 13 && midZoneD >= 12, fridge: true },
    electrical: { lights: 5, sockets: 8, ac: 1, tvPoint: 0 },
  });

  // Ground Guest Bedroom & Washroom (Rear Zone)
  const gBathW = Math.min(9, Math.max(6, Math.round(bw * 0.25)));
  const gBedW = bw - gBathW;
  rooms.push({
    id: `auto-bed-g-${Date.now()}`,
    name: floors === 1 ? 'Master Bedroom' : 'Ground Guest Bedroom',
    type: 'bedroom',
    floor: 0,
    x: bx,
    z: bz,
    width: gBedW,
    depth: rearZoneD,
    height: floorH,
    wallThickness: 0.75,
    paintId: baseProject.paintConfig.primaryInteriorId,
    accentPaintId: baseProject.paintConfig.accentPaintId,
    floorFinish: 'oak-parquet',
    fixtures: { bedSize: 'King', wardrobeWidth: 6, tvSizeInch: 55 },
    electrical: { lights: 4, sockets: 6, ac: 1, tvPoint: 1 },
  });
  rooms.push({
    id: `auto-bath-g-${Date.now()}`,
    name: 'Ground Luxury Washroom',
    type: 'washroom',
    floor: 0,
    x: bx + gBedW,
    z: bz,
    width: gBathW,
    depth: Math.min(9, rearZoneD),
    height: floorH,
    wallThickness: 0.5,
    paintId: 'nordic-mist',
    accentPaintId: 'charcoal-arch',
    floorFinish: 'porcelain-gray',
    fixtures: { shower: true, vanityWidth: 3.5, wc: true, partition: 'Glass' },
    electrical: { lights: 3, sockets: 2, ac: 0, tvPoint: 0 },
  });

  // 3. Upper Floors (Duplex / Multi-Story)
  let remainingBeds = Math.max(0, bedrooms - 1);
  for (let f = 1; f < floors; f++) {
    // Master / Upper Suite (Front Right)
    rooms.push({
      id: `auto-bed-f${f}-a-${Date.now()}`,
      name: f === 1 ? 'Master Suite Upper' : `Floor ${f} Executive Suite`,
      type: 'bedroom',
      floor: f,
      x: bx + leftColW,
      z: bz + bd - frontZoneD,
      width: rightColW,
      depth: frontZoneD,
      height: 10.5,
      wallThickness: 0.75,
      paintId: baseProject.paintConfig.primaryInteriorId,
      accentPaintId: baseProject.paintConfig.accentPaintId,
      floorFinish: 'oak-parquet',
      fixtures: { bedSize: 'King', wardrobeWidth: 7, tvSizeInch: 65 },
      electrical: { lights: 5, sockets: 8, ac: 1, tvPoint: 1 },
    });
    remainingBeds = Math.max(0, remainingBeds - 1);

    // Front Terrace / Balcony (Front Left above parking)
    rooms.push({
      id: `auto-balc-f${f}-${Date.now()}`,
      name: `Floor ${f} Front Terrace`,
      type: 'balcony',
      floor: f,
      x: bx,
      z: bz + bd - Math.min(12, frontZoneD),
      width: leftColW,
      depth: Math.min(12, frontZoneD),
      height: 10.5,
      wallThickness: 0.4,
      paintId: baseProject.paintConfig.exteriorPaintId,
      accentPaintId: baseProject.paintConfig.trimPaintId,
      floorFinish: 'terrazzo-cream',
      fixtures: { railingType: 'Glass + Steel' },
      electrical: { lights: 3, sockets: 2, ac: 0, tvPoint: 0 },
    });

    // Upper Family Lounge or Extra Bedroom (Rear)
    if (remainingBeds > 0) {
      rooms.push({
        id: `auto-bed-f${f}-b-${Date.now()}`,
        name: `Floor ${f} Bedroom`,
        type: 'bedroom',
        floor: f,
        x: bx,
        z: bz,
        width: gBedW,
        depth: rearZoneD,
        height: 10.5,
        wallThickness: 0.75,
        paintId: baseProject.paintConfig.primaryInteriorId,
        accentPaintId: baseProject.paintConfig.accentPaintId,
        floorFinish: 'oak-parquet',
        fixtures: { bedSize: 'Queen', wardrobeWidth: 6, tvSizeInch: 55 },
        electrical: { lights: 4, sockets: 6, ac: 1, tvPoint: 1 },
      });
      remainingBeds = Math.max(0, remainingBeds - 1);
    } else {
      rooms.push({
        id: `auto-lounge-f${f}-${Date.now()}`,
        name: `Floor ${f} Family TV Lounge`,
        type: 'living',
        floor: f,
        x: bx,
        z: bz,
        width: gBedW,
        depth: rearZoneD,
        height: 10.5,
        wallThickness: 0.75,
        paintId: baseProject.paintConfig.primaryInteriorId,
        accentPaintId: baseProject.paintConfig.accentPaintId,
        floorFinish: 'oak-parquet',
        fixtures: { tvSizeInch: 65, tvUnitWidth: 7, sofaStyle: 'L-Shape' },
        electrical: { lights: 5, sockets: 6, ac: 1, tvPoint: 1 },
      });
    }

    // Ensuite Washroom
    rooms.push({
      id: `auto-bath-f${f}-${Date.now()}`,
      name: `Floor ${f} Ensuite Bath`,
      type: 'washroom',
      floor: f,
      x: bx + gBedW,
      z: bz,
      width: gBathW,
      depth: Math.min(10, rearZoneD),
      height: 10.5,
      wallThickness: 0.5,
      paintId: 'nordic-mist',
      accentPaintId: 'charcoal-arch',
      floorFinish: 'italian-marble',
      fixtures: { shower: true, vanityWidth: 4, wc: true, partition: 'Glass' },
      electrical: { lights: 4, sockets: 3, ac: 0, tvPoint: 0 },
    });
  }

  // 4. Pots along front yard
  if (hasGarden) {
    pots.push(
      { id: `ap-1-${Date.now()}`, x: 2, z: D - 4, floor: 0, style: 'palm', potShape: 'tapered', size: 'lg', potColor: '#c26d4a' },
      { id: `ap-2-${Date.now()}`, x: Math.round(W - 2.5), z: D - 4, floor: 0, style: 'palm', potShape: 'tapered', size: 'lg', potColor: '#c26d4a' },
      { id: `ap-3-${Date.now()}`, x: Math.round(W * 0.52), z: D - setbackFront + 1.5, floor: 0, style: 'cypress', potShape: 'square', size: 'md', potColor: '#475569' }
    );
  }

  return {
    ...baseProject,
    projectName: `Auto Villa ${W}×${D} (${floors}F)`,
    plot: {
      width: W,
      depth: D,
      setbackFront,
      setbackBack,
      setbackLeft,
      setbackRight,
    },
    facade: {
      style: facadeStyle,
      hasGarden,
    },
    structure: {
      ...baseProject.structure,
      floors,
      hasBasement,
      pillarGridX: Math.min(15, Math.max(10, Math.round(bw / 2.5))),
      pillarGridZ: Math.min(15, Math.max(10, Math.round(bd / 3))),
      rooftopShed: {
        ...baseProject.structure.rooftopShed,
        enabled: hasRooftopShed,
        width: Math.min(24, Math.round(bw * 0.6)),
        depth: Math.min(16, Math.round(bd * 0.4)),
        offsetX: bx + 2,
        offsetZ: bz + 2,
      },
      rooftopTank: {
        ...baseProject.structure.rooftopTank,
        enabled: true,
        offsetX: Math.round(bx + bw * 0.78),
        offsetZ: Math.round(bz + 4),
      },
      undergroundTank: {
        ...baseProject.structure.undergroundTank,
        enabled: true,
        x: Math.round(bx + bw * 0.7),
        z: Math.round(D - setbackFront * 0.5),
      },
    },
    rooms,
    pots,
  };
}
