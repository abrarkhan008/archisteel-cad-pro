import * as THREE from 'three';
import { STEEL_PROFILES, WELDING_PAINTS } from '../data/presets';

function makeDimLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(10, 14, 420, 68, 14);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 220, 49);

  const tex = new THREE.CanvasTexture(canvas);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  spr.scale.set(4.8, 1.1, 1);
  return spr;
}

function addPart(parent, w, h, d, x, y, z, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Build interactive 3D CAD fabrication model for Part 2: All Welding & Fabrication Works
 */
export function buildWeldingScene(welding) {
  const root = new THREE.Group();

  const paint = WELDING_PAINTS.find((p) => p.id === welding.paintId) || WELDING_PAINTS[0];
  const accent = WELDING_PAINTS.find((p) => p.id === welding.accentPaintId) || WELDING_PAINTS[2];
  const frameProfile = STEEL_PROFILES.find((p) => p.id === welding.frameProfileId) || STEEL_PROFILES[2];
  const infillProfile = STEEL_PROFILES.find((p) => p.id === welding.infillProfileId) || STEEL_PROFILES[0];

  const steelMat = new THREE.MeshStandardMaterial({
    color: paint.hex,
    metalness: paint.metalness,
    roughness: paint.roughness,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent.hex,
    metalness: accent.metalness,
    roughness: accent.roughness,
  });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
  const groundMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    metalness: 0.15,
    roughness: 0.08,
    transparent: true,
    opacity: 0.42,
  });

  const W = Number(welding.widthFt) || 12;
  const H = Number(welding.heightFt) || 6.5;
  const D = Number(welding.depthFt) || 12;
  const fT = Math.max(0.14, (frameProfile.widthIn || 2) / 12);
  const fD = Math.max(0.14, (frameProfile.depthIn || 2) / 12);
  const iT = Math.max(0.08, (infillProfile.widthIn || 1.5) / 12);
  const spacingFt = Math.max(0.22, (Number(welding.barSpacingIn) || 5) / 12);

  addPart(root, Math.max(W + 10, 22), 0.3, Math.max(D + 10, 18), 0, -0.15, 0, groundMat);

  if (welding.type === 'gear-rolling-shutter' || welding.type === 'rolling-shutter') {
    const isGear = welding.type === 'gear-rolling-shutter';
    // Side concrete jambs
    if (welding.hasSidePosts) {
      addPart(root, 1.2, H + 1.5, 1.2, -W / 2 - 0.75, (H + 1.5) / 2, 0, pillarMat);
      addPart(root, 1.2, H + 1.5, 1.2, W / 2 + 0.75, (H + 1.5) / 2, 0, pillarMat);
    }
    // Side C-Channel Guide Tracks
    addPart(root, 0.25, H + 1.2, 0.35, -W / 2 - 0.05, (H + 1.2) / 2, 0, accentMat);
    addPart(root, 0.25, H + 1.2, 0.35, W / 2 + 0.05, (H + 1.2) / 2, 0, accentMat);
    // Top Drum Hood Box
    addPart(root, W + 0.6, 1.35, 1.35, 0, H + 0.65, 0, accentMat);
    // Internal Roller Shaft Cylinder
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, W + 0.4, 20),
      steelMat
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0, H + 0.65, 0);
    root.add(shaft);

    // Corrugated Interlocking Shutter Laths
    const slatPitch = 0.28;
    const slats = Math.floor((H - 0.3) / slatPitch);
    for (let s = 0; s < slats; s++) {
      const sy = 0.35 + s * slatPitch;
      addPart(root, W - 0.1, slatPitch * 0.88, s % 2 === 0 ? 0.12 : 0.18, 0, sy, 0, steelMat);
    }
    // Bottom T-Lock Bar & Center Lock Plate
    addPart(root, W, 0.25, 0.28, 0, 0.14, 0, accentMat);
    addPart(root, 0.8, 0.35, 0.32, 0, 0.22, 0.08, accentMat);

    // Side Bevel Gear Box + Hand Crank Rod (for Gear Rolling Shutter)
    if (isGear) {
      addPart(root, 0.75, 0.9, 0.85, W / 2 + 0.45, H + 0.5, 0.45, accentMat);
      // Crank vertical drive rod down to waist height
      const crankRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, H * 0.68, 10),
        accentMat
      );
      crankRod.position.set(W / 2 + 0.5, H * 0.68, 0.72);
      root.add(crankRod);
      // Crank Handle
      addPart(root, 0.65, 0.1, 0.1, W / 2 + 0.8, H * 0.34, 0.72, accentMat);
    }
  } else if (welding.type === 'collapsible-gate') {
    if (welding.hasSidePosts) {
      addPart(root, 1.2, H + 0.8, 1.2, -W / 2 - 0.7, (H + 0.8) / 2, 0, pillarMat);
      addPart(root, 1.2, H + 0.8, 1.2, W / 2 + 0.7, (H + 0.8) / 2, 0, pillarMat);
    }
    // Top & Bottom Channel Tracks
    addPart(root, W, 0.22, 0.35, 0, H + 0.1, 0, accentMat);
    addPart(root, W, 0.18, 0.35, 0, 0.09, 0, accentMat);

    const picketCount = Math.max(6, Math.ceil(W / spacingFt));
    for (let i = 0; i <= picketCount; i++) {
      const px = -W / 2 + (W * i) / picketCount;
      // Double vertical C-channel picket
      addPart(root, 0.09, H, 0.16, px - 0.05, H / 2 + 0.1, 0, steelMat);
      addPart(root, 0.09, H, 0.16, px + 0.05, H / 2 + 0.1, 0, steelMat);

      // Crisscross scissor flat bars between adjacent pickets
      if (i < picketCount) {
        const nextX = -W / 2 + (W * (i + 1)) / picketCount;
        const midX = (px + nextX) / 2;
        const bayW = nextX - px;
        const rows = 4;
        for (let r = 0; r < rows; r++) {
          const ry = 0.9 + r * ((H - 1.4) / rows);
          const diagLen = Math.hypot(bayW, (H - 1.4) / rows);
          const ang = Math.atan2((H - 1.4) / rows, bayW);
          const d1 = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.08, 0.05), accentMat);
          d1.position.set(midX, ry, 0.04);
          d1.rotation.z = ang;
          root.add(d1);
          const d2 = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.08, 0.05), accentMat);
          d2.position.set(midX, ry, -0.04);
          d2.rotation.z = -ang;
          root.add(d2);
        }
      }
    }
  } else if (welding.type === 'sliding-gate' || welding.type === 'swing-gate') {
    const leaves = welding.type === 'swing-gate' ? 2 : 1;
    const leafW = W / leaves;

    if (welding.hasSidePosts) {
      addPart(root, 1.4, H + 1.0, 1.4, -W / 2 - 0.8, (H + 1.0) / 2, 0, pillarMat);
      addPart(root, 1.4, H + 1.0, 1.4, W / 2 + 0.8, (H + 1.0) / 2, 0, pillarMat);
      addPart(root, 1.65, 0.25, 1.65, -W / 2 - 0.8, H + 1.1, 0, accentMat);
      addPart(root, 1.65, 0.25, 1.65, W / 2 + 0.8, H + 1.1, 0, accentMat);
    }

    if (welding.type === 'sliding-gate') {
      const trackMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.25 });
      addPart(root, W * 1.85, 0.12, 0.35, W * 0.35, 0.06, 0, trackMat);
    }

    for (let l = 0; l < leaves; l++) {
      const lx = -W / 2 + leafW * (l + 0.5);
      addPart(root, leafW - 0.06, fT, fD, lx, H - fT / 2 + 0.2, 0, steelMat);
      addPart(root, leafW - 0.06, fT, fD, lx, fT / 2 + 0.2, 0, steelMat);
      addPart(root, leafW - 0.06, fT * 0.85, fD, lx, H * 0.45, 0, steelMat);
      addPart(root, fT, H, fD, lx - leafW / 2 + fT / 2 + 0.04, H / 2 + 0.2, 0, steelMat);
      addPart(root, fT, H, fD, lx + leafW / 2 - fT / 2 - 0.04, H / 2 + 0.2, 0, steelMat);

      const barCount = Math.max(3, Math.floor((leafW - fT * 2) / spacingFt));
      for (let b = 1; b < barCount; b++) {
        const bx = lx - leafW / 2 + (leafW * b) / barCount;
        if (welding.hasLaserPanel && Math.abs(bx - lx) < leafW * 0.18) continue;
        addPart(root, iT, H - fT * 2, iT * 0.8, bx, H / 2 + 0.2, 0, steelMat);
      }

      if (welding.hasLaserPanel) {
        const pw = leafW * 0.32;
        addPart(root, pw, H - fT * 2.2, 0.06, lx, H / 2 + 0.2, 0, accentMat);
        for (let k = -2; k <= 2; k++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.9, 0.12, 0.12), steelMat);
          rib.position.set(lx, H / 2 + 0.2 + k * (H * 0.14), 0);
          rib.rotation.z = 0.42;
          root.add(rib);
        }
      }
      addPart(root, 0.12, 1.4, 0.28, lx + (l === 0 ? leafW / 2 - 0.5 : -leafW / 2 + 0.5), H * 0.48, fD * 0.8, accentMat);
    }
  } else if (welding.type === 'window-grill' || welding.type === 'steel-window') {
    const isWindow = welding.type === 'steel-window';
    addPart(root, W, fT, fD, 0, H + 0.5, 0, steelMat);
    addPart(root, W, fT, fD, 0, 0.5, 0, steelMat);
    addPart(root, fT, H, fD, -W / 2 + fT / 2, H / 2 + 0.5, 0, steelMat);
    addPart(root, fT, H, fD, W / 2 - fT / 2, H / 2 + 0.5, 0, steelMat);

    if (isWindow) {
      // Center vertical casement mullion + glass panes + security bars
      addPart(root, fT * 0.9, H, fD, 0, H / 2 + 0.5, 0, steelMat);
      addPart(root, W - fT * 2, H - fT * 2, 0.05, 0, H / 2 + 0.5, -0.06, glassMat);
      addPart(root, 0.1, 0.45, 0.2, -0.25, H / 2 + 0.5, 0.15, accentMat);
      addPart(root, 0.1, 0.45, 0.2, 0.25, H / 2 + 0.5, 0.15, accentMat);
    }

    const vCount = Math.max(2, Math.floor(W / spacingFt));
    const pat = welding.grillPattern || 'vertical';
    if (pat === 'horizontal') {
      const hRows = Math.max(3, Math.floor(H / spacingFt));
      for (let r = 1; r < hRows; r++) {
        addPart(root, W - fT, iT, iT, 0, 0.5 + (H * r) / hRows, isWindow ? 0.08 : 0, steelMat);
      }
    } else if (pat === 'diamond') {
      for (let i = 0; i < vCount; i++) {
        const bx = -W / 2 + (W * (i + 0.5)) / vCount;
        const diagLen = Math.hypot(W / vCount, H - fT);
        const ang = Math.atan2(H - fT, W / vCount);
        const d1 = new THREE.Mesh(new THREE.BoxGeometry(diagLen, iT * 0.7, iT * 0.7), steelMat);
        d1.position.set(bx, H / 2 + 0.5, isWindow ? 0.08 : 0);
        d1.rotation.z = ang;
        root.add(d1);
        const d2 = new THREE.Mesh(new THREE.BoxGeometry(diagLen, iT * 0.7, iT * 0.7), accentMat);
        d2.position.set(bx, H / 2 + 0.5, isWindow ? 0.08 : 0);
        d2.rotation.z = -ang;
        root.add(d2);
      }
    } else {
      for (let i = 1; i < vCount; i++) {
        const bx = -W / 2 + (W * i) / vCount;
        addPart(root, iT, H - fT, iT, bx, H / 2 + 0.5, isWindow ? 0.08 : 0, steelMat);
      }
      const hCount = pat === 'geometric' ? Math.max(2, Math.floor(H / spacingFt)) : Math.max(1, Math.floor(H / 1.5));
      for (let j = 1; j <= hCount; j++) {
        const by = 0.5 + (H * j) / (hCount + 1);
        addPart(root, W - fT, iT * 0.8, iT * 1.2, 0, by, isWindow ? 0.08 : 0, accentMat);
      }
    }
  } else if (welding.type === 'ss-railing' || welding.type === 'ms-railing') {
    const isSS = welding.type === 'ss-railing';
    const postCount = Math.max(2, Math.ceil(W / 4) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = -W / 2 + (W * i) / (postCount - 1);
      if (isSS) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(fT * 0.48, fT * 0.48, H, 16), steelMat);
        post.position.set(px, H / 2, 0);
        post.castShadow = true;
        root.add(post);
      } else {
        addPart(root, fT, H, fD, px, H / 2, 0, steelMat);
      }
      addPart(root, fT * 1.8, 0.12, fD * 1.8, px, 0.06, 0, accentMat);
    }
    // Top handrail
    if (isSS) {
      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(fT * 0.55, fT * 0.55, W + 0.3, 16), steelMat);
      topRail.rotation.z = Math.PI / 2;
      topRail.position.set(0, H, 0);
      root.add(topRail);
      if (welding.hasLaserPanel) {
        addPart(root, W - 0.4, H - 0.7, 0.06, 0, H / 2, 0, glassMat);
      }
    } else {
      addPart(root, W + 0.3, fT * 1.1, fD * 1.3, 0, H, 0, accentMat);
    }

    const midRails = Math.max(2, Math.floor((H * 12 - 6) / (welding.barSpacingIn || 5)));
    for (let r = 1; r <= midRails; r++) {
      const ry = 0.4 + ((H - 0.6) * r) / (midRails + 1);
      addPart(root, W, iT * 0.65, iT * 0.65, 0, ry, isSS && welding.hasLaserPanel ? 0.14 : 0, steelMat);
    }
  } else if (welding.type === 'truss-work') {
    const bays = Math.max(2, Math.ceil(W / 9));
    const colPairs = bays + 1;
    const slopeRad = ((welding.slopeDeg || 12) * Math.PI) / 180;
    const halfD = D / 2;
    const apexRise = Math.tan(slopeRad) * halfD;
    const chordLen = Math.hypot(halfD + 0.6, apexRise);

    for (let i = 0; i < colPairs; i++) {
      const cx = -W / 2 + (W * i) / (colPairs - 1);
      // Back & front columns + Base plates
      addPart(root, fT * 1.4, H, fD * 1.4, cx, H / 2, -halfD, steelMat);
      addPart(root, fT * 1.4, H, fD * 1.4, cx, H / 2, halfD, steelMat);
      addPart(root, fT * 2.5, 0.14, fD * 2.5, cx, 0.07, -halfD, accentMat);
      addPart(root, fT * 2.5, 0.14, fD * 2.5, cx, 0.07, halfD, accentMat);

      // Pitched Triangle Roof Truss (Bottom Tie + Left/Right Top Chords + King Post)
      addPart(root, fT * 0.9, fD * 1.0, D, cx, H, 0, steelMat);
      addPart(root, iT, apexRise, iT, cx, H + apexRise / 2, 0, accentMat);

      [-1, 1].forEach((dir) => {
        const chord = new THREE.Mesh(new THREE.BoxGeometry(fT * 1.0, fD * 1.2, chordLen), steelMat);
        chord.position.set(cx, H + apexRise / 2, dir * (halfD / 2));
        chord.rotation.x = dir * slopeRad;
        chord.castShadow = true;
        root.add(chord);
      });
    }

    // Eave Beams
    addPart(root, W + 0.4, fD * 1.2, fT, 0, H, -halfD, steelMat);
    addPart(root, W + 0.4, fD * 1.2, fT, 0, H, halfD, steelMat);

    // Purlins + Corrugated Translucent Roof Panels
    [-1, 1].forEach((dir) => {
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 0.12, chordLen + 0.3), glassMat);
      sheet.position.set(0, H + apexRise / 2 + 0.35, dir * (halfD / 2));
      sheet.rotation.x = dir * slopeRad;
      sheet.castShadow = true;
      root.add(sheet);
    });
  } else if (welding.type === 'steel-stair') {
    const steps = Math.max(8, Math.round((H * 12) / 7.5));
    const stepH = H / steps;
    const stepD = D / steps;
    const stringerLen = Math.hypot(D, H);
    const angle = Math.atan2(H, D);

    [-W / 2, W / 2].forEach((sx) => {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(fT * 0.9, fD * 1.5, stringerLen), steelMat);
      stringer.position.set(sx, H / 2, 0);
      stringer.rotation.x = -angle;
      stringer.castShadow = true;
      root.add(stringer);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(iT, iT, stringerLen), accentMat);
      rail.position.set(sx, H / 2 + 3.0, 0);
      rail.rotation.x = -angle;
      root.add(rail);
    });

    for (let s = 0; s < steps; s++) {
      const ty = (s + 0.5) * stepH;
      const tz = -D / 2 + (s + 0.5) * stepD;
      addPart(root, W - fT * 0.5, 0.16, stepD * 0.92, 0, ty, tz, accentMat);
    }
  } else if (welding.type === 'door-mesh') {
    // Outer Heavy Frame + Mid Lock Rail + SS Mosquito Mesh + Security Grill Bars
    addPart(root, W, fT, fD, 0, H + 0.2, 0, steelMat);
    addPart(root, W, fT, fD, 0, 0.2, 0, steelMat);
    addPart(root, fT, H, fD, -W / 2 + fT / 2, H / 2 + 0.2, 0, steelMat);
    addPart(root, fT, H, fD, W / 2 - fT / 2, H / 2 + 0.2, 0, steelMat);
    addPart(root, W - fT, fT * 0.9, fD, 0, H * 0.45, 0, accentMat);
    addPart(root, W - fT * 2, H - fT * 2, 0.04, 0, H / 2 + 0.2, -0.04, glassMat);
    const bars = Math.max(3, Math.floor(W / spacingFt));
    for (let b = 1; b < bars; b++) {
      addPart(root, iT, H - fT * 2, iT, -W / 2 + (b * W) / bars, H / 2 + 0.2, 0.06, steelMat);
    }
    addPart(root, 0.14, 0.9, 0.28, W / 2 - 0.35, H * 0.48, 0.15, accentMat);
  } else if (welding.type === 'front-facade-steel') {
    // Front House Architectural Steel Frame + Louver Canopy Pergola
    const postCount = Math.max(2, Math.ceil(W / 8) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = -W / 2 + (W * i) / (postCount - 1);
      addPart(root, fT * 1.2, H, fD * 1.2, px, H / 2, -D / 2, steelMat);
    }
    addPart(root, W + 0.5, fD * 1.3, fT * 1.2, 0, H, -D / 2, steelMat);
    addPart(root, W + 0.5, fD * 1.3, fT * 1.2, 0, H, D / 2, steelMat);
    const louverCount = Math.max(4, Math.floor(W / spacingFt));
    for (let l = 0; l <= louverCount; l++) {
      const lx = -W / 2 + (l * W) / louverCount;
      addPart(root, iT, fD * 0.9, D, lx, H, 0, accentMat);
    }
    if (welding.hasLaserPanel) {
      addPart(root, W, 0.12, D, 0, H + fD * 0.65, 0, glassMat);
    }
  }

  const wLabel = makeDimLabel(`WIDTH: ${W} ft`);
  wLabel.position.set(0, 0.8, welding.type === 'truss-work' || welding.type === 'steel-stair' || welding.type === 'front-facade-steel' ? D / 2 + 2.5 : 2.5);
  root.add(wLabel);

  const hLabel = makeDimLabel(`HEIGHT: ${H} ft`);
  hLabel.position.set(W / 2 + 3.4, H / 2 + 0.3, 0);
  root.add(hLabel);

  return root;
}
