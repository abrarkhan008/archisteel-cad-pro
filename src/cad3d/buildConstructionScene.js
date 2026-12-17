import * as THREE from 'three';
import { FLOOR_FINISHES } from '../data/presets';
import { getRoomPaint } from '../utils/calculations';

function makeHotspotSprite(numStr, isSelected = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fillStyle = isSelected ? '#f59e0b' : 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(248, 250, 252, 0.85)';
  ctx.stroke();

  ctx.fillStyle = isSelected ? '#0f172a' : '#f8fafc';
  ctx.font = 'bold 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numStr, 64, 66);

  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 2.4, 1);
  return sprite;
}

function makeTextSprite(text, { bg = 'rgba(15,23,42,0.88)', fg = '#f8fafc', border = '#f59e0b', scale = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 18, 532, 92, 18);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = 'bold 36px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 280, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.2 * scale, 1.65 * scale, 1);
  return sprite;
}

function createFloorTexture(finishId, baseColor, isUnpainted = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isUnpainted ? '#7c8085' : baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (isUnpainted) {
    // Raw concrete screed speckles
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 180; i++) {
      ctx.fillRect((i * 37) % 256, (i * 53) % 256, 4, 4);
    }
  } else if (finishId === 'oak-parquet') {
    ctx.strokeStyle = 'rgba(60,35,15,0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 64;
      for (let x = offset; x < 256; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  } else if (finishId === 'paver-driveway') {
    ctx.strokeStyle = 'rgba(15,23,42,0.35)';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  } else {
    ctx.strokeStyle = 'rgba(100,116,139,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPlasterBrickTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8b857e'; // Raw cement plaster gray
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(55,50,45,0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const off = (y / 24) % 2 === 0 ? 0 : 24;
    for (let x = off; x < 256; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function addBox(parent, w, h, d, x, y, z, material, { castShadow = true, receiveShadow = true, userData = null } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (userData) mesh.userData = userData;
  parent.add(mesh);
  return mesh;
}

function buildCar(parent, x, y, z, colorHex = '#1e293b', isNight = false, isSUV = true) {
  const car = new THREE.Group();
  car.position.set(x, y, z);

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.72, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: isNight ? '#fde047' : '#000000',
    emissiveIntensity: isNight ? 1.8 : 0,
  });

  const bodyH = isSUV ? 2.1 : 1.65;
  const cabH = isSUV ? 1.7 : 1.35;

  addBox(car, 5.8, bodyH, 13.5, 0, 1.35 + bodyH / 2 - 0.5, 0, bodyMat);
  addBox(car, 5.1, cabH, 7.2, 0, 1.35 + bodyH - 0.5 + cabH / 2, -0.4, glassMat);
  addBox(car, 4.9, 0.22, 6.4, 0, 1.35 + bodyH - 0.5 + cabH + 0.05, -0.5, bodyMat);
  addBox(car, 1.1, 0.42, 0.2, -1.9, 1.9, 6.75, headMat);
  addBox(car, 1.1, 0.42, 0.2, 1.9, 1.9, 6.75, headMat);

  const wheelGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.75, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.78, 12);
  rimGeo.rotateZ(Math.PI / 2);
  [
    [-2.8, 1.1, 4.1],
    [2.8, 1.1, 4.1],
    [-2.8, 1.1, -4.1],
    [2.8, 1.1, -4.1],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    car.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(wx, wy, wz);
    car.add(r);
  });

  parent.add(car);
}

function buildPotPlant(parent, pot, floorHeight) {
  const group = new THREE.Group();
  const baseY = (pot.floor || 0) * floorHeight + 0.35;
  group.position.set(pot.x, baseY, pot.z);
  group.userData = { kind: 'pot', id: pot.id };

  const scale = pot.size === 'lg' ? 1.35 : pot.size === 'sm' ? 0.78 : 1.0;
  const potMat = new THREE.MeshStandardMaterial({
    color: pot.potColor || '#c26d4a',
    roughness: 0.55,
    metalness: 0.08,
  });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#3b281d', roughness: 0.95 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65 });
  const leafBright = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 });

  const potH = 2.0 * scale;
  let potMesh;
  if (pot.potShape === 'square') {
    potMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0 * scale, potH, 2.0 * scale), potMat);
  } else if (pot.potShape === 'tapered') {
    potMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * scale, 0.72 * scale, potH, 16), potMat);
  } else {
    potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * scale, 0.95 * scale, potH, 16), potMat);
  }
  potMesh.position.y = potH / 2;
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  potMesh.userData = { kind: 'pot', id: pot.id };
  group.add(potMesh);

  const soil = new THREE.Mesh(
    pot.potShape === 'square'
      ? new THREE.BoxGeometry(1.75 * scale, 0.15, 1.75 * scale)
      : new THREE.CylinderGeometry(0.85 * scale, 0.85 * scale, 0.15, 14),
    soilMat
  );
  soil.position.y = potH - 0.05;
  group.add(soil);

  if (pot.style === 'cypress') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 3.8 * scale, 12), leafDark);
    cone.position.y = potH + 1.8 * scale;
    cone.castShadow = true;
    cone.userData = { kind: 'pot', id: pot.id };
    group.add(cone);
  } else if (pot.style === 'palm') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 2.2 * scale, 8),
      soilMat
    );
    trunk.position.y = potH + 1.0 * scale;
    group.add(trunk);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(0.55 * scale, 2.1 * scale, 5),
        i % 2 === 0 ? leafBright : leafDark
      );
      frond.position.y = potH + 2.1 * scale;
      const angle = (i / 6) * Math.PI * 2;
      frond.rotation.z = Math.cos(angle) * 0.95;
      frond.rotation.x = Math.sin(angle) * 0.95;
      frond.position.x = Math.cos(angle) * 0.65 * scale;
      frond.position.z = Math.sin(angle) * 0.65 * scale;
      frond.castShadow = true;
      frond.userData = { kind: 'pot', id: pot.id };
      group.add(frond);
    }
  } else {
    const offsets = [
      [0, 1.25, 0, 1.0],
      [0.45, 0.9, 0.35, 0.72],
      [-0.45, 0.95, -0.3, 0.76],
      [0.15, 1.7, -0.2, 0.68],
    ];
    offsets.forEach(([ox, oy, oz, r], idx) => {
      const leaf = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r * scale, 1),
        idx % 2 === 0 ? leafDark : leafBright
      );
      leaf.position.set(ox * scale, potH + oy * scale, oz * scale);
      leaf.castShadow = true;
      leaf.userData = { kind: 'pot', id: pot.id };
      group.add(leaf);
    });
  }

  parent.add(group);
}

function buildAquarium(parent, x, y, z, isNight, ud) {
  const standMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#0891b2',
    emissiveIntensity: isNight ? 1.15 : 0.65,
    transparent: true,
    opacity: 0.72,
    roughness: 0.1,
  });
  const glassTrim = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6, roughness: 0.2 });
  const fishColors = ['#f97316', '#facc15', '#ef4444'];

  // Stand + Tank + Hood
  addBox(parent, 4.2, 2.4, 1.5, x, y + 1.2, z, standMat, { userData: ud });
  addBox(parent, 4.0, 2.1, 1.35, x, y + 3.45, z, waterMat, { userData: ud });
  addBox(parent, 4.1, 0.22, 1.45, x, y + 4.6, z, standMat, { userData: ud });
  addBox(parent, 4.1, 0.12, 1.45, x, y + 2.42, z, glassTrim, { userData: ud });
  fishColors.forEach((fc, i) => {
    const fMat = new THREE.MeshStandardMaterial({ color: fc, emissive: fc, emissiveIntensity: 0.35 });
    addBox(parent, 0.28, 0.16, 0.1, x - 0.9 + i * 0.9, y + 3.2 + (i % 2) * 0.45, z, fMat, { castShadow: false });
  });
}

function buildBirdCage(parent, x, y, z, ud) {
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.78, roughness: 0.28 });
  const trayMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });
  const birdMat1 = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4 });
  const birdMat2 = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 });

  // Pedestal Stand
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 10), trayMat);
  pole.position.set(x, y + 1.1, z);
  parent.add(pole);
  addBox(parent, 1.4, 0.12, 1.4, x, y + 0.06, z, trayMat, { userData: ud });
  // Base tray
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.95, 0.25, 16), trayMat);
  base.position.set(x, y + 2.2, z);
  parent.add(base);
  // Vertical Cage Wires
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), brassMat);
    wire.position.set(x + Math.cos(a) * 0.92, y + 3.45, z + Math.sin(a) * 0.92);
    parent.add(wire);
  }
  // Dome Roof
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.85, 16), brassMat);
  dome.position.set(x, y + 5.05, z);
  parent.add(dome);
  // Perch + 2 Miniature Birds
  addBox(parent, 1.3, 0.06, 0.06, x, y + 3.3, z, trayMat, { castShadow: false });
  addBox(parent, 0.24, 0.22, 0.35, x - 0.25, y + 3.45, z, birdMat1, { castShadow: false });
  addBox(parent, 0.24, 0.22, 0.35, x + 0.25, y + 3.45, z, birdMat2, { castShadow: false });
}

function buildCeilingFan(parent, x, ceilY, z) {
  const hubMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.25 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.45, roughness: 0.35 });
  // Downrod + Motor Hub
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), hubMat);
  rod.position.set(x, ceilY - 0.5, z);
  parent.add(rod);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16), hubMat);
  hub.position.set(x, ceilY - 1.05, z);
  parent.add(hub);
  // 4 Blades
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.36), bladeMat);
    const angle = (b * Math.PI) / 2 + 0.35;
    blade.position.set(x + Math.cos(angle) * 1.1, ceilY - 1.05, z + Math.sin(angle) * 1.1);
    blade.rotation.y = -angle;
    parent.add(blade);
  }
}

function buildDiningSet(parent, x, fY, z, seats, woodMat, marbleMat, fabricMat, ud) {
  const len = seats >= 8 ? 7.2 : seats >= 6 ? 5.6 : 4.2;
  const wid = 3.2;
  addBox(parent, len, 0.18, wid, x, fY + 2.45, z, marbleMat, { userData: ud });
  addBox(parent, len * 0.65, 2.35, 0.4, x, fY + 1.18, z, woodMat, { userData: ud });
  const sideChairs = Math.max(1, Math.floor((seats - 2) / 2));
  for (let i = 0; i < sideChairs; i++) {
    const cx = x - len / 2 + ((i + 0.5) * len) / sideChairs;
    addBox(parent, 1.2, 1.35, 1.2, cx, fY + 0.68, z - wid / 2 - 0.7, fabricMat, { userData: ud });
    addBox(parent, 1.2, 1.35, 1.2, cx, fY + 0.68, z + wid / 2 + 0.7, fabricMat, { userData: ud });
  }
  addBox(parent, 1.2, 1.35, 1.2, x - len / 2 - 0.75, fY + 0.68, z, fabricMat, { userData: ud });
  addBox(parent, 1.2, 1.35, 1.2, x + len / 2 + 0.75, fY + 0.68, z, fabricMat, { userData: ud });
}

function buildRoomInteriors(parent, room, floorY, options) {
  const { showElectrical, isNight, accentHex } = options;
  const cx = room.x + room.width / 2;
  const cz = room.z + room.depth / 2;
  const fY = floorY + 0.35;
  const ud = { kind: 'room', id: room.id };
  const fx = room.fixtures || {};

  const woodMat = new THREE.MeshStandardMaterial({ color: '#785130', roughness: 0.55 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#2e241f', roughness: 0.45 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
  const accentFabric = new THREE.MeshStandardMaterial({ color: accentHex || '#334155', roughness: 0.8 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.25, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.18 });
  const whiteCeram = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.42,
    metalness: 0.2,
    roughness: 0.1,
  });
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    emissive: isNight ? '#38bdf8' : '#1e293b',
    emissiveIntensity: isNight ? 0.65 : 0.2,
    metalness: 0.6,
    roughness: 0.15,
  });

  if (room.type === 'living' || room.type === 'hall') {
    const tvInch = fx.tvSizeInch ?? 75;
    const showcaseStyle = fx.showcaseStyle || 'modern-tv-wall';
    if (tvInch > 0 && showcaseStyle !== 'none') {
      const tvWidthFt = Math.min(room.width - 2, (tvInch * 0.87) / 12);
      const tvHeightFt = (tvWidthFt * 9) / 16;
      const consoleW = Math.min(room.width - 1.5, fx.tvUnitWidth || 8);

      // Base Console
      addBox(parent, consoleW, 1.6, 1.5, cx, fY + 0.8, room.z + 1.3, darkWoodMat, { userData: ud });
      if (showcaseStyle === 'modern-tv-wall') {
        // Vertical luxury wood panel + LED trim behind TV
        addBox(parent, consoleW + 1.2, 7.5, 0.25, cx, fY + 4.1, room.z + 0.68, woodMat, { userData: ud });
      } else if (showcaseStyle === 'wood-crockery') {
        // Tall flanking wood display shelves
        addBox(parent, 1.8, 7.2, 1.3, cx - consoleW / 2 - 0.9, fY + 3.6, room.z + 1.2, woodMat, { userData: ud });
        addBox(parent, 1.8, 7.2, 1.3, cx + consoleW / 2 + 0.9, fY + 3.6, room.z + 1.2, woodMat, { userData: ud });
      } else if (showcaseStyle === 'glass-display') {
        addBox(parent, 2.0, 7.2, 1.3, cx - consoleW / 2 - 1.0, fY + 3.6, room.z + 1.2, glassMat, { userData: ud });
        addBox(parent, 2.0, 7.2, 1.3, cx + consoleW / 2 + 1.0, fY + 3.6, room.z + 1.2, glassMat, { userData: ud });
      }
      addBox(parent, tvWidthFt + 0.2, tvHeightFt + 0.2, 0.2, cx, fY + 4.2, room.z + 0.85, darkWoodMat, { userData: ud });
      addBox(parent, tvWidthFt, tvHeightFt, 0.24, cx, fY + 4.2, room.z + 0.88, tvScreenMat, { userData: ud });
    }

    const sofaCount = fx.sofaCount ?? 1;
    if (sofaCount > 0) {
      addBox(parent, Math.min(room.width * 0.65, 10), 0.06, Math.min(room.depth * 0.45, 8), cx, fY + 0.03, cz + 0.8, accentFabric, { userData: ud });
      const sofaW = Math.min(room.width - 3, 9.2);
      addBox(parent, sofaW, 1.4, 3.0, cx, fY + 0.7, cz + 2.8, fabricMat, { userData: ud });
      addBox(parent, sofaW, 1.5, 0.7, cx, fY + 1.75, cz + 3.95, fabricMat, { userData: ud });
      if (fx.sofaStyle === 'L-Shape' || sofaCount >= 2) {
        addBox(parent, 2.8, 1.4, 4.4, cx - sofaW / 2 + 1.4, fY + 0.7, cz + 0.5, fabricMat, { userData: ud });
      }
      if (fx.sofaStyle === '3+2+1' || sofaCount >= 3) {
        addBox(parent, 2.8, 1.4, 3.0, cx + sofaW / 2 - 1.4, fY + 0.7, cz + 0.2, fabricMat, { userData: ud });
      }
      addBox(parent, 4.0, 1.1, 2.2, cx, fY + 0.55, cz + 0.2, marbleMat, { userData: ud });
    }

    if ((fx.diningSeats || 0) >= 4 && room.depth >= 16) {
      buildDiningSet(parent, cx, fY, room.z + room.depth - 3.6, fx.diningSeats, woodMat, marbleMat, fabricMat, ud);
    }
  } else if (room.type === 'dining') {
    const seats = fx.diningSeats || 6;
    buildDiningSet(parent, cx, fY, cz, seats, woodMat, marbleMat, fabricMat, ud);
    if (fx.showcaseStyle && fx.showcaseStyle !== 'none') {
      addBox(parent, Math.min(room.width - 3, 7), 6.8, 1.3, cx, fY + 3.4, room.z + 1.2, fx.showcaseStyle === 'glass-display' ? glassMat : woodMat, { userData: ud });
    }
  } else if (room.type === 'veranda') {
    // Patio Swing / Lounge Chairs + Center Table
    addBox(parent, 4.8, 1.3, 2.6, cx - 2.4, fY + 0.65, cz, woodMat, { userData: ud });
    addBox(parent, 2.6, 1.0, 2.6, cx + 2.8, fY + 0.5, cz, marbleMat, { userData: ud });
  } else if (room.type === 'kitchen') {
    const cDepth = fx.counterDepth || 2.2;
    const cw = Math.max(4, room.width - 1.6);
    const cd = Math.max(4, room.depth - 1.6);
    addBox(parent, cw, 2.8, cDepth, cx, fY + 1.4, room.z + cDepth / 2 + 0.6, darkWoodMat, { userData: ud });
    addBox(parent, cw + 0.1, 0.18, cDepth + 0.15, cx, fY + 2.88, room.z + cDepth / 2 + 0.6, marbleMat, { userData: ud });
    addBox(parent, cDepth, 2.8, cd * 0.65, room.x + room.width - cDepth / 2 - 0.6, fY + 1.4, room.z + cd * 0.35 + 0.6, darkWoodMat, { userData: ud });
    addBox(parent, cDepth + 0.15, 0.18, cd * 0.65, room.x + room.width - cDepth / 2 - 0.6, fY + 2.88, room.z + cd * 0.35 + 0.6, marbleMat, { userData: ud });
    addBox(parent, cw * 0.75, 2.2, 1.3, cx - cw * 0.1, fY + 6.5, room.z + 1.1, woodMat, { userData: ud });
    addBox(parent, 2.5, 0.12, 1.8, cx, fY + 3.0, room.z + cDepth / 2 + 0.6, chromeMat, { userData: ud });
    addBox(parent, 2.6, 1.2, 1.6, cx, fY + 6.2, room.z + 1.3, chromeMat, { userData: ud });
    if (fx.island && room.width >= 11 && room.depth >= 11) {
      addBox(parent, 5.2, 2.85, 2.6, cx - 0.6, fY + 1.42, cz + 1.6, darkWoodMat, { userData: ud });
      addBox(parent, 5.5, 0.2, 2.9, cx - 0.6, fY + 2.95, cz + 1.6, marbleMat, { userData: ud });
    }
  } else if (room.type === 'washroom') {
    const vW = Math.min(room.width - 2, fx.vanityWidth || 3.5);
    addBox(parent, vW, 2.5, 1.6, room.x + vW / 2 + 0.9, fY + 1.25, room.z + 1.3, woodMat, { userData: ud });
    addBox(parent, vW, 0.18, 1.65, room.x + vW / 2 + 0.9, fY + 2.55, room.z + 1.3, whiteCeram, { userData: ud });
    addBox(parent, vW * 0.85, 2.6, 0.1, room.x + vW / 2 + 0.9, fY + 4.4, room.z + 0.65, chromeMat, { userData: ud });
    addBox(parent, 1.4, 1.5, 2.0, room.x + room.width - 1.7, fY + 0.75, room.z + 1.6, whiteCeram, { userData: ud });
    if (fx.shower !== false) {
      addBox(parent, 0.1, 6.8, Math.min(3.8, room.depth * 0.55), room.x + room.width - 3.6, fY + 3.4, room.z + room.depth - 2.3, glassMat, { userData: ud });
    }
  } else if (room.type === 'bedroom') {
    const bedCount = fx.bedCount ?? 1;
    const isKing = fx.bedSize === 'King';
    const isSingle = fx.bedSize === 'Single';
    const bedW = isSingle ? 3.5 : isKing ? 6.2 : 5.2;
    const bedL = 6.8;
    for (let b = 0; b < Math.min(2, bedCount); b++) {
      const bx = bedCount === 2 ? room.x + ((b + 1) / 3) * room.width : cx;
      addBox(parent, bedW, 1.1, bedL, bx, fY + 0.55, room.z + bedL / 2 + 0.8, woodMat, { userData: ud });
      addBox(parent, bedW - 0.3, 0.7, bedL - 0.3, bx, fY + 1.4, room.z + bedL / 2 + 0.8, whiteCeram, { userData: ud });
      addBox(parent, bedW + 0.4, 3.6, 0.4, bx, fY + 1.8, room.z + 0.85, accentFabric, { userData: ud });
      addBox(parent, bedW * 0.38, 0.35, 1.3, bx - bedW * 0.22, fY + 1.9, room.z + 1.9, fabricMat, { userData: ud });
      if (!isSingle) {
        addBox(parent, bedW * 0.38, 0.35, 1.3, bx + bedW * 0.22, fY + 1.9, room.z + 1.9, fabricMat, { userData: ud });
      }
    }
    if ((fx.tvSizeInch || 0) > 0) {
      const tvw = Math.min(5.5, (fx.tvSizeInch * 0.87) / 12);
      addBox(parent, tvw, (tvw * 9) / 16, 0.2, cx, fY + 4.4, room.z + room.depth - 0.7, tvScreenMat, { userData: ud });
    }
  } else if (room.type === 'parking') {
    const cars = Math.min(3, fx.vehicleCount || 1);
    const isSUV = fx.vehicleType !== 'Sedan';
    for (let i = 0; i < cars; i++) {
      const spacing = room.width / (cars + 1);
      const carX = room.x + spacing * (i + 1);
      const colors = ['#1e293b', '#94a3b8', '#7c2d12'];
      buildCar(parent, carX, fY, cz, colors[i % colors.length], isNight, isSUV);
    }
  } else if (room.type === 'staircase') {
    const steps = 12;
    const stepH = room.height / steps;
    const halfW = Math.min(room.width * 0.42, fx.width || 4);
    for (let s = 0; s < steps; s++) {
      const ty = (s + 0.5) * stepH;
      const isSecondFlight = s >= steps / 2;
      const stepX = isSecondFlight ? cx + halfW * 0.52 : cx - halfW * 0.52;
      const idx = isSecondFlight ? steps - 1 - s : s;
      const stepZ = room.z + 2 + idx * ((room.depth - 4) / (steps / 2));
      addBox(parent, halfW, stepH * 0.6, 1.2, stepX, ty + fY, stepZ, woodMat, { userData: ud });
    }
    addBox(parent, halfW * 2.1, 0.4, 2.4, cx, fY + room.height / 2, room.z + room.depth - 1.6, marbleMat, { userData: ud });
  } else if (room.type === 'pool') {
    const poolWater = new THREE.MeshStandardMaterial({
      color: '#06b6d4',
      emissive: isNight ? '#0891b2' : '#0284c7',
      emissiveIntensity: isNight ? 0.85 : 0.25,
      metalness: 0.35,
      roughness: 0.08,
      transparent: true,
      opacity: 0.84,
    });
    const copingMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 });
    addBox(parent, room.width, 0.45, 0.6, cx, fY + 0.22, room.z + 0.3, copingMat, { userData: ud });
    addBox(parent, room.width, 0.45, 0.6, cx, fY + 0.22, room.z + room.depth - 0.3, copingMat, { userData: ud });
    addBox(parent, 0.6, 0.45, room.depth, room.x + 0.3, fY + 0.22, cz, copingMat, { userData: ud });
    addBox(parent, 0.6, 0.45, room.depth, room.x + room.width - 0.3, fY + 0.22, cz, copingMat, { userData: ud });
    addBox(parent, room.width - 1.0, 0.3, room.depth - 1.0, cx, fY + 0.28, cz, poolWater, { castShadow: false, userData: ud });
  }

  // Universal Carpenter Wardrobes (Walltroops), Beds, TV Showcase, Sofas & Dining in ANY room (including Empty Room)
  const carpFinishColors = {
    walnut: '#4a2e1b',
    teak: '#8b5a2b',
    'matte-white': '#e5e7eb',
    'charcoal-oak': '#2e3440',
  };
  const renderWardrobeBox = (wItem) => {
    const wWidth = Math.min(room.width - 2, Math.max(3, wItem.widthFt || 6));
    const wHeight = Math.min(room.height - 0.8, wItem.heightFt || 7.5);
    const wDepth = 2.0;
    const pct = (wItem.offsetPct ?? 50) / 100;
    const wMat = new THREE.MeshStandardMaterial({
      color: carpFinishColors[wItem.finishId] || '#2e241f',
      roughness: 0.42,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.7, roughness: 0.25 });
    const wall = wItem.wall || 'left';
    if (wall === 'left' || wall === 'right') {
      const wx = wall === 'left' ? room.x + 1.45 : room.x + room.width - 1.45;
      const wz = room.z + Math.max(wWidth / 2 + 0.6, Math.min(room.depth - wWidth / 2 - 0.6, pct * room.depth));
      addBox(parent, wDepth, wHeight, wWidth, wx, fY + wHeight / 2, wz, wMat, { userData: ud });
      // Vertical shutter groove / mirror handle
      addBox(parent, 0.08, wHeight * 0.75, 0.1, wall === 'left' ? wx + wDepth / 2 + 0.02 : wx - wDepth / 2 - 0.02, fY + wHeight / 2, wz, trimMat, { castShadow: false });
    } else {
      const wz = wall === 'back' ? room.z + 1.45 : room.z + room.depth - 1.45;
      const wx = room.x + Math.max(wWidth / 2 + 0.6, Math.min(room.width - wWidth / 2 - 0.6, pct * room.width));
      addBox(parent, wWidth, wHeight, wDepth, wx, fY + wHeight / 2, wz, wMat, { userData: ud });
      addBox(parent, 0.1, wHeight * 0.75, 0.08, wx, fY + wHeight / 2, wall === 'back' ? wz + wDepth / 2 + 0.02 : wz - wDepth / 2 - 0.02, trimMat, { castShadow: false });
    }
  };

  if (Array.isArray(fx.wardrobes) && fx.wardrobes.length > 0) {
    fx.wardrobes.forEach(renderWardrobeBox);
  } else if (room.type === 'bedroom') {
    const wc = fx.wardrobeCount ?? 1;
    const ww = Math.min(room.depth - 3, fx.wardrobeWidth || 6);
    if (wc >= 1) renderWardrobeBox({ wall: 'left', widthFt: ww, heightFt: 7.2, offsetPct: 50, finishId: fx.carpenterFinish || 'walnut' });
    if (wc >= 2) renderWardrobeBox({ wall: 'right', widthFt: ww, heightFt: 7.2, offsetPct: 50, finishId: fx.carpenterFinish || 'walnut' });
  }

  // Empty room custom additions (Sofas, Beds, Dining, TV Showcase)
  if (room.type === 'empty') {
    if ((fx.tvSizeInch || 0) > 0 || (fx.showcaseStyle && fx.showcaseStyle !== 'none')) {
      const tvInch = fx.tvSizeInch || 65;
      const tvWidthFt = Math.min(room.width - 2, (tvInch * 0.87) / 12);
      const tvHeightFt = (tvWidthFt * 9) / 16;
      const consoleW = Math.min(room.width - 1.5, fx.tvUnitWidth || 7);
      addBox(parent, consoleW, 1.6, 1.5, cx, fY + 0.8, room.z + 1.3, darkWoodMat, { userData: ud });
      addBox(parent, consoleW + 1.0, 7.0, 0.24, cx, fY + 3.9, room.z + 0.68, woodMat, { userData: ud });
      if (tvInch > 0) addBox(parent, tvWidthFt, tvHeightFt, 0.24, cx, fY + 4.1, room.z + 0.86, tvScreenMat, { userData: ud });
    }
    if ((fx.bedCount || 0) > 0) {
      const bedW = fx.bedSize === 'Single' ? 3.5 : fx.bedSize === 'Queen' ? 5.2 : 6.2;
      addBox(parent, bedW, 1.1, 6.8, cx, fY + 0.55, cz, woodMat, { userData: ud });
      addBox(parent, bedW - 0.3, 0.7, 6.5, cx, fY + 1.4, cz, whiteCeram, { userData: ud });
    }
    if ((fx.sofaCount || 0) > 0) {
      const sofaW = Math.min(room.width - 3, 8.5);
      addBox(parent, sofaW, 1.4, 2.8, cx, fY + 0.7, cz + 2.4, fabricMat, { userData: ud });
      addBox(parent, 3.8, 1.0, 2.0, cx, fY + 0.5, cz - 0.2, marbleMat, { userData: ud });
    }
    if ((fx.diningSeats || 0) >= 4) {
      buildDiningSet(parent, cx, fY, cz, fx.diningSeats, woodMat, marbleMat, fabricMat, ud);
    }
  }

  // Universal Room Appliances & Special Additions (Fridge, Washing Machine, Aquarium, Bird Cage)
  if (fx.fridge) {
    const isDouble = fx.fridgeStyle !== 'single';
    const frX = room.x + 2.0;
    const frZ = room.z + 1.8;
    addBox(parent, isDouble ? 3.0 : 2.1, 6.2, 2.4, frX, fY + 3.1, frZ, chromeMat, { userData: ud });
    addBox(parent, 0.06, 5.8, 0.12, frX, fY + 3.1, frZ + 1.22, darkWoodMat, { castShadow: false });
  }
  if (fx.washingMachine) {
    const wmX = room.x + room.width - 2.0;
    const wmZ = room.z + 2.0;
    addBox(parent, 2.1, 2.8, 2.1, wmX, fY + 1.4, wmZ, whiteCeram, { userData: ud });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 16), glassMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(wmX, fY + 1.4, wmZ + 1.08);
    parent.add(drum);
  }
  if (fx.aquarium) {
    buildAquarium(parent, room.x + room.width - 2.8, fY, room.z + 1.5, isNight, ud);
  }
  if (fx.birdCage) {
    buildBirdCage(parent, room.x + 2.0, fY, room.z + room.depth - 2.0, ud);
  }

  // Ceiling Fans (0..3)
  const ceilY = floorY + room.height - 0.35;
  const fans = Math.min(3, room.electrical?.fans || 0);
  for (let f = 0; f < fans; f++) {
    const fxPos = room.x + ((f + 1) / (fans + 1)) * room.width;
    buildCeilingFan(parent, fxPos, ceilY, cz);
  }

  // Lights & Electrical Conduits (render lights whenever showElectrical OR isNight)
  if (showElectrical || isNight) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#facc15',
      emissiveIntensity: isNight ? 2.4 : 0.9,
    });
    const customPts = room.electrical?.lightPositions;
    if (Array.isArray(customPts) && customPts.length > 0) {
      customPts.forEach((pt) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), ledMat);
        disc.position.set(room.x + pt.x * room.width, ceilY, room.z + pt.z * room.depth);
        parent.add(disc);
      });
    } else {
      const lights = Math.min(12, room.electrical?.lights || 2);
      const cols = lights > 2 ? 2 : 1;
      const rows = Math.ceil(lights / cols);
      for (let i = 0; i < lights; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const lx = room.x + ((c + 1) / (cols + 1)) * room.width;
        const lz = room.z + ((r + 1) / (rows + 1)) * room.depth;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), ledMat);
        disc.position.set(lx, ceilY, lz);
        parent.add(disc);
      }
    }
  }

  if (showElectrical) {
    const acMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
    if ((room.electrical?.ac || 0) > 0) {
      addBox(parent, 3.2, 0.95, 0.75, cx, ceilY - 1.2, room.z + 0.8, acMat);
    }

    const conduitMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const switchMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
    addBox(parent, room.width * 0.72, 0.1, 0.1, cx, ceilY - 0.12, cz, conduitMat, { castShadow: false });
    addBox(parent, 0.1, 0.1, room.depth * 0.72, cx, ceilY - 0.12, cz, conduitMat, { castShadow: false });
    const sbZ = room.z + 0.45;
    addBox(parent, 0.09, room.height * 0.52, 0.09, room.x + 1.4, floorY + room.height * 0.72, sbZ, conduitMat, { castShadow: false });
    addBox(parent, 0.75, 0.55, 0.16, room.x + 1.4, floorY + 4.4, sbZ + 0.05, switchMat, { castShadow: false });
    addBox(parent, 0.09, room.height * 0.76, 0.09, room.x + room.width - 0.45, floorY + room.height * 0.58, cz, conduitMat, { castShadow: false });
    addBox(parent, 0.16, 0.4, 0.5, room.x + room.width - 0.5, floorY + 2.0, cz, switchMat, { castShadow: false });
  }
}

/**
 * Build 3D Plumbing Water Supply Pipes, Waste/Sewer Stacks, Manholes & Rainwater Roof Gutters
 */
function buildPlumbingAndGutters(root, project, structural, visibleFloor) {
  const { structure, rooms } = project;
  const { bounds } = structural;

  const coldPipeMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.2, roughness: 0.3 });
  const hotPipeMat = new THREE.MeshStandardMaterial({ color: '#ef4444', metalness: 0.2, roughness: 0.3 });
  const drainPipeMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.4 });
  const gutterMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', metalness: 0.5, roughness: 0.3 });
  const manholeMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });

  const totalH = structure.floors * structure.floorHeight;
  const rt = structure.rooftopTank;
  const rtX = rt?.offsetX ?? project.plot.width * 0.72;
  const rtZ = rt?.offsetZ ?? project.plot.depth * 0.22;

  // 1. Main Water Supply Header from Roof Tank down to Ground & Branching
  if (rt?.enabled) {
    const tankBaseY = totalH + (rt.towerHeightFt || 5);
    addBox(root, 0.22, tankBaseY, 0.22, rtX - 0.5, tankBaseY / 2, rtZ, coldPipeMat);
  }

  // 2. Rainwater Roof Gutters along roof eaves + 4 Corner Downspout Pipes
  if (visibleFloor === 'all' || Number(visibleFloor) >= structure.floors - 1) {
    const gutterY = totalH + 0.15;
    // Left, Right, Front, Back Roof Gutter Channels
    addBox(root, bounds.spanW + 1.2, 0.28, 0.35, bounds.minX + bounds.spanW / 2, gutterY, bounds.minZ - 0.2, gutterMat);
    addBox(root, bounds.spanW + 1.2, 0.28, 0.35, bounds.minX + bounds.spanW / 2, gutterY, bounds.maxZ + 0.2, gutterMat);
    addBox(root, 0.35, 0.28, bounds.spanD + 1.2, bounds.minX - 0.2, gutterY, bounds.minZ + bounds.spanD / 2, gutterMat);
    addBox(root, 0.35, 0.28, bounds.spanD + 1.2, bounds.maxX + 0.2, gutterY, bounds.minZ + bounds.spanD / 2, gutterMat);

    // 4 Vertical Rainwater Downspouts at building corners
    [
      [bounds.minX - 0.25, bounds.minZ - 0.25],
      [bounds.maxX + 0.25, bounds.minZ - 0.25],
      [bounds.minX - 0.25, bounds.maxZ + 0.25],
      [bounds.maxX + 0.25, bounds.maxZ + 0.25],
    ].forEach(([dx, dz]) => {
      addBox(root, 0.22, totalH, 0.22, dx, totalH / 2, dz, gutterMat);
    });
  }

  // 3. Wet Rooms (Washroom & Kitchen) Cold/Hot Pipes + Soil/Waste Stack + Side Sewer Line & Manholes
  const sewerX = Math.max(1.2, bounds.minX - 1.2);
  addBox(root, 0.32, 0.32, project.plot.depth - bounds.minZ, sewerX, 0.35, (bounds.minZ + project.plot.depth) / 2, drainPipeMat, { castShadow: false });

  rooms.forEach((r) => {
    if (r.type !== 'washroom' && r.type !== 'kitchen') return;
    if (visibleFloor !== 'all' && r.floor > Number(visibleFloor)) return;

    const floorY = r.floor === -1 ? -(structure.basementHeight || 9.5) : r.floor * structure.floorHeight;
    const cx = r.x + r.width / 2;
    const cz = r.z + r.depth / 2;

    // Cold & Hot Supply Pipes inside wet room
    addBox(root, r.width * 0.65, 0.12, 0.12, cx, floorY + 3.2, r.z + 0.6, coldPipeMat, { castShadow: false });
    addBox(root, r.width * 0.5, 0.11, 0.11, cx - 0.4, floorY + 2.8, r.z + 0.6, hotPipeMat, { castShadow: false });
    // Branch from tank header to room
    addBox(root, Math.abs(rtX - cx), 0.14, 0.14, (rtX + cx) / 2, floorY + r.height - 0.3, cz, coldPipeMat, { castShadow: false });

    // Vertical Waste/Soil Pipe drop & lateral run to side Inspection Manhole
    addBox(root, 0.26, Math.max(4, floorY + 3), 0.26, r.x + 0.4, (floorY + 3) / 2, cz, drainPipeMat);
    addBox(root, Math.abs(r.x - sewerX) + 0.5, 0.26, 0.26, (r.x + sewerX) / 2, 0.4, cz, drainPipeMat, { castShadow: false });
    addBox(root, 1.8, 0.35, 1.8, sewerX, 0.35, cz, manholeMat, { castShadow: false });
  });
}

/**
 * Render 3D Steel Rebar Rods & Stirrups inside a Pillar, Beam, and Slab (Rods Inspection Stage)
 */
function buildRebarSkeleton(root, project, structural, visibleFloor) {
  const { structure } = project;
  const rebarMat = new THREE.MeshStandardMaterial({
    color: '#b45309',
    metalness: 0.82,
    roughness: 0.28,
  });
  const stirrupMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    metalness: 0.78,
    roughness: 0.32,
  });
  const concGhostMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const basementOffset = structure.hasBasement ? -(structure.basementHeight || 9.5) : 0;

  // 1. Pillar Rebar Cages (4 vertical main TMT bars + stirrup rings every 1.6 ft)
  structural.pillars.forEach((p) => {
    const maxVis = visibleFloor === 'all' ? p.topFloor : Math.min(p.topFloor, Number(visibleFloor));
    const topY = (maxVis + 1) * structure.floorHeight;
    const bottomY = basementOffset - (structure.foundationDepthFt || 5);
    const totalH = topY - bottomY;
    const midY = (topY + bottomY) / 2;

    // Ghost concrete column outline
    addBox(root, p.sizeFt, totalH, p.sizeFt, p.x, midY, p.z, concGhostMat, { castShadow: false });

    const rOff = Math.max(0.18, p.sizeFt * 0.34);
    [
      [-rOff, -rOff],
      [rOff, -rOff],
      [-rOff, rOff],
      [rOff, rOff],
    ].forEach(([ox, oz]) => {
      addBox(root, 0.08, totalH, 0.08, p.x + ox, midY, p.z + oz, rebarMat, { castShadow: false });
    });

    // Horizontal stirrup rings
    const ringCount = Math.floor(totalH / 1.8);
    for (let s = 0; s <= ringCount; s++) {
      const sy = bottomY + s * 1.8;
      addBox(root, rOff * 2.1, 0.05, rOff * 2.1, p.x, sy, p.z, stirrupMat, { castShadow: false });
    }

    // Footing rebar mat at base
    addBox(root, p.sizeFt * 2.5, 0.12, p.sizeFt * 2.5, p.x, bottomY + 0.3, p.z, rebarMat, { castShadow: false });
  });

  // 2. Beam Rebar & Slab Steel Mesh per floor
  const { xAxes, zAxes, bounds } = structural;
  const startFloor = structure.hasBasement ? -1 : 0;
  for (let f = startFloor; f < structure.floors; f++) {
    if (visibleFloor !== 'all' && f > Number(visibleFloor)) continue;
    const slabY = (f + 1) * structure.floorHeight;

    // X & Z Beam main bars
    xAxes.forEach((px) => {
      addBox(root, 0.07, 0.07, bounds.spanD, px - 0.22, slabY - 0.9, bounds.minZ + bounds.spanD / 2, rebarMat, { castShadow: false });
      addBox(root, 0.07, 0.07, bounds.spanD, px + 0.22, slabY - 0.9, bounds.minZ + bounds.spanD / 2, rebarMat, { castShadow: false });
      addBox(root, 0.07, 0.07, bounds.spanD, px, slabY - 0.2, bounds.minZ + bounds.spanD / 2, stirrupMat, { castShadow: false });
    });
    zAxes.forEach((pz) => {
      addBox(root, bounds.spanW, 0.07, 0.07, bounds.minX + bounds.spanW / 2, slabY - 0.9, pz - 0.22, rebarMat, { castShadow: false });
      addBox(root, bounds.spanW, 0.07, 0.07, bounds.minX + bounds.spanW / 2, slabY - 0.9, pz + 0.22, rebarMat, { castShadow: false });
    });

    // Slab Mesh Grid every 2.2 ft
    for (let mx = bounds.minX; mx <= bounds.maxX; mx += 2.2) {
      addBox(root, 0.04, 0.04, bounds.spanD, mx, slabY + 0.12, bounds.minZ + bounds.spanD / 2, stirrupMat, { castShadow: false });
    }
    for (let mz = bounds.minZ; mz <= bounds.maxZ; mz += 2.2) {
      addBox(root, bounds.spanW, 0.04, 0.04, bounds.minX + bounds.spanW / 2, slabY + 0.16, mz, rebarMat, { castShadow: false });
    }
  }
}

/**
 * Build Top Rooftop Water Tank & Underground Sump Tank
 */
function buildWaterTanks(root, project, isRodsStage) {
  const { structure } = project;
  const tankSteel = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.35 });
  const tankPlastic = new THREE.MeshStandardMaterial({
    color: '#0284c7',
    roughness: 0.35,
    metalness: 0.1,
    transparent: isRodsStage,
    opacity: isRodsStage ? 0.5 : 1,
  });
  const pipeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.5, roughness: 0.3 });

  // 1. Rooftop Overhead Water Tank
  const rt = structure.rooftopTank;
  if (rt?.enabled) {
    const roofY = structure.floors * structure.floorHeight + 0.3;
    const tx = rt.offsetX ?? project.plot.width * 0.72;
    const tz = rt.offsetZ ?? project.plot.depth * 0.22;
    const towerH = rt.towerHeightFt || 5;
    const scale = (rt.capacityLiters || 2000) >= 4000 ? 1.35 : (rt.capacityLiters || 2000) >= 2000 ? 1.1 : 0.9;

    // 4-leg staging frame
    [
      [-1.8 * scale, -1.8 * scale],
      [1.8 * scale, -1.8 * scale],
      [-1.8 * scale, 1.8 * scale],
      [1.8 * scale, 1.8 * scale],
    ].forEach(([ox, oz]) => {
      addBox(root, 0.35, towerH, 0.35, tx + ox, roofY + towerH / 2, tz + oz, tankSteel);
    });
    // Platform slab
    addBox(root, 4.4 * scale, 0.35, 4.4 * scale, tx, roofY + towerH, tz, tankSteel);

    // Cylindrical Ribbed Water Tank
    const tankH = 4.2 * scale;
    const tankGeo = new THREE.CylinderGeometry(1.9 * scale, 1.9 * scale, tankH, 24);
    const tankMesh = new THREE.Mesh(tankGeo, tankPlastic);
    tankMesh.position.set(tx, roofY + towerH + 0.18 + tankH / 2, tz);
    tankMesh.castShadow = true;
    root.add(tankMesh);

    // Top Lid
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * scale, 0.9 * scale, 0.25, 16), tankSteel);
    lid.position.set(tx, roofY + towerH + 0.18 + tankH + 0.12, tz);
    root.add(lid);

    // Vertical Supply Downcomer Pipe
    const downPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, roofY + towerH, 10), pipeMat);
    downPipe.position.set(tx + 2.1 * scale, (roofY + towerH) / 2, tz);
    root.add(downPipe);

    const lbl = makeTextSprite(`ROOF TANK: ${rt.capacityLiters || 2000}L`, { border: '#38bdf8', scale: 0.72 });
    lbl.position.set(tx, roofY + towerH + tankH + 1.6, tz);
    root.add(lbl);
  }

  // 2. Underground Sump Water Tank
  const ug = structure.undergroundTank;
  if (ug?.enabled) {
    const ux = ug.x ?? project.plot.width * 0.68;
    const uz = ug.z ?? project.plot.depth * 0.85;
    const uw = ug.widthFt || 7;
    const ud = ug.depthFt || 5.5;
    const uh = 6.5;

    const sumpWall = new THREE.MeshStandardMaterial({
      color: '#475569',
      transparent: true,
      opacity: isRodsStage ? 0.45 : 0.85,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.65,
    });

    addBox(root, uw, uh, ud, ux, -uh / 2, uz, sumpWall, { castShadow: false });
    addBox(root, uw - 0.6, uh * 0.75, ud - 0.6, ux, -uh / 2 - 0.4, uz, waterMat, { castShadow: false });
    // Surface Inspection Hatch
    addBox(root, 2.2, 0.25, 2.2, ux, 0.45, uz, tankSteel);

    const lbl = makeTextSprite(`UG SUMP: ${ug.capacityLiters || 8000}L`, { border: '#0ea5e9', scale: 0.68 });
    lbl.position.set(ux, 1.9, uz);
    root.add(lbl);
  }
}

/**
 * Build Front Facade Design Cladding (Louvers, Canopy, Stone Pillars)
 */
function buildFrontFacadeDesign(root, project, structural, isUnpainted) {
  const style = project.facade?.style || 'modern-minimal';
  if (style === 'none') return;

  const { structure } = project;
  const { bounds } = structural;
  const frontZ = bounds.maxZ + 0.25;
  const totalH = structure.floors * structure.floorHeight;

  const louverMat = new THREE.MeshStandardMaterial({
    color: isUnpainted ? '#78716c' : '#854d0e',
    roughness: 0.5,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: isUnpainted ? '#6b7280' : '#475569',
    roughness: 0.75,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isUnpainted ? '#9ca3af' : '#1e293b',
    metalness: 0.4,
    roughness: 0.35,
  });

  if (style === 'luxury-louvers') {
    // Vertical WPC Timber Louver screen on right front wing
    const startX = bounds.minX + bounds.spanW * 0.56;
    const endX = bounds.maxX - 1;
    for (let lx = startX; lx <= endX; lx += 0.9) {
      addBox(root, 0.22, totalH - 1, 0.55, lx, totalH / 2, frontZ + 0.3, louverMat);
    }
    // Floating Entrance Canopy with warm under-glow strip
    addBox(root, bounds.spanW * 0.45, 0.45, 4.2, bounds.minX + bounds.spanW * 0.52, structure.floorHeight - 0.5, frontZ + 1.8, trimMat);
    // Feature stone clad column
    addBox(root, 3.2, totalH, 0.7, bounds.minX + bounds.spanW * 0.5, totalH / 2, frontZ + 0.2, stoneMat);
  } else if (style === 'modern-minimal') {
    // Cantilevered horizontal architectural frame bands at each slab
    for (let f = 1; f <= structure.floors; f++) {
      const sy = f * structure.floorHeight;
      addBox(root, bounds.spanW + 1.5, 0.65, 2.2, bounds.minX + bounds.spanW / 2, sy, frontZ + 0.9, trimMat);
    }
  } else if (style === 'classic-royal') {
    // Fluted porch columns + grand pediment cornice
    [bounds.minX + 3, bounds.minX + bounds.spanW * 0.45, bounds.maxX - 3].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, totalH, 16), stoneMat);
      col.position.set(cx, totalH / 2, frontZ + 1.2);
      col.castShadow = true;
      root.add(col);
    });
    addBox(root, bounds.spanW + 2, 1.2, 2.4, bounds.minX + bounds.spanW / 2, totalH + 0.5, frontZ + 0.8, stoneMat);
  }
}

/**
 * Isolated Solo Single-Room 3D Preview
 */
function buildSoloRoomScene(room, project, options) {
  const { constructionStage, showElectrical, isNight } = options;
  const root = new THREE.Group();
  const isUnpainted = constructionStage === 'unpainted';
  const isRods = constructionStage === 'rods';
  const { primary, accent } = getRoomPaint(room, project.paintConfig);
  const fin = FLOOR_FINISHES.find((f) => f.id === room.floorFinish) || FLOOR_FINISHES[0];

  // Shift room to center at (0, 0, 0)
  const localRoom = { ...room, x: -room.width / 2, z: -room.depth / 2 };

  const floorTex = createFloorTexture(fin.id, fin.color, isUnpainted);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45 });
  addBox(root, room.width + 1, 0.4, room.depth + 1, 0, 0.15, 0, floorMat, { castShadow: false });

  const plasterTex = isUnpainted ? createPlasterBrickTexture() : null;
  const wallMat = new THREE.MeshStandardMaterial({
    color: isUnpainted ? '#9ca3af' : primary.hex,
    map: plasterTex,
    roughness: isUnpainted ? 0.92 : 0.68,
    transparent: isRods,
    opacity: isRods ? 0.2 : 1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isUnpainted ? '#8b857e' : accent.hex,
    map: plasterTex,
    roughness: isUnpainted ? 0.92 : 0.6,
    transparent: isRods,
    opacity: isRods ? 0.25 : 1,
  });

  const wt = room.wallThickness || 0.65;
  const wallH = room.height - 0.35;
  // Back wall + Left wall + partial Right wall (cutaway front & right so interior is crystal clear!)
  addBox(root, room.width, wallH, wt, 0, 0.35 + wallH / 2, -room.depth / 2 + wt / 2, accentMat);
  addBox(root, wt, wallH, room.depth, -room.width / 2 + wt / 2, 0.35 + wallH / 2, 0, wallMat);
  addBox(root, wt, wallH * 0.35, room.depth, room.width / 2 - wt / 2, 0.35 + wallH * 0.175, 0, wallMat);

  if (isRods) {
    const rebarMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.8, roughness: 0.3 });
    [
      [-room.width / 2, -room.depth / 2],
      [room.width / 2, -room.depth / 2],
      [-room.width / 2, room.depth / 2],
      [room.width / 2, room.depth / 2],
    ].forEach(([cx, cz]) => {
      addBox(root, 0.1, room.height, 0.1, cx - 0.2, room.height / 2, cz - 0.2, rebarMat);
      addBox(root, 0.1, room.height, 0.1, cx + 0.2, room.height / 2, cz + 0.2, rebarMat);
    });
  }

  buildRoomInteriors(root, localRoom, 0, {
    showElectrical,
    isNight,
    accentHex: isUnpainted ? '#6b7280' : accent.hex,
  });

  // Floating 3D Dimension Callout Sprites
  const wLbl = makeTextSprite(`WIDTH: ${room.width} ft`, { border: '#f59e0b', scale: 0.85 });
  wLbl.position.set(0, 0.9, room.depth / 2 + 2.4);
  root.add(wLbl);

  const dLbl = makeTextSprite(`DEPTH: ${room.depth} ft`, { border: '#38bdf8', scale: 0.85 });
  dLbl.position.set(-room.width / 2 - 2.8, 0.9, 0);
  root.add(dLbl);

  const pLbl = makeTextSprite(
    isUnpainted ? 'STAGE: UNPAINTED PLASTER' : `PAINT: ${primary.name}`,
    { border: primary.hex, scale: 0.9 }
  );
  pLbl.position.set(0, room.height + 1.4, -room.depth / 2);
  root.add(pLbl);

  return root;
}

/**
 * Main builder: turns Project JSON + Stage/Basement/Tanks/Facade/Solo options into 3D Scene
 */
export function buildConstructionScene(project, structural, options = {}) {
  const {
    visibleFloor = 'all',
    xrayWalls = false,
    showStructure = true,
    showElectrical = false,
    showPlumbing = false,
    showRoof = true,
    isNight = false,
    selectedItem = null,
    constructionStage = 'painted', // 'rods' | 'unpainted' | 'painted'
    isolatedRoomId = null,
    dollhouseCutaway = false,
    showHotspots = true,
  } = options;

  if (isolatedRoomId) {
    const soloRoom = project.rooms.find((r) => r.id === isolatedRoomId);
    if (soloRoom) {
      return buildSoloRoomScene(soloRoom, project, options);
    }
  }

  const root = new THREE.Group();
  const { plot, structure, rooms, pots, facade } = project;
  root.position.set(-plot.width / 2, 0, -plot.depth / 2);

  const isRods = constructionStage === 'rods';
  const isUnpainted = constructionStage === 'unpainted';
  const hasGarden = facade?.hasGarden !== false;
  const hasBasement = Boolean(structure.hasBasement);
  const basementH = structure.basementHeight || 9.5;

  // 1. Ground Surround (Garden Lawn vs Clean Hardscape Yard)
  const lawnColor = isRods || isUnpainted ? '#3f3f46' : hasGarden ? '#1b3a24' : '#334155';
  const lawnMat = new THREE.MeshStandardMaterial({
    color: lawnColor,
    roughness: 0.95,
    transparent: isRods || hasBasement,
    opacity: isRods ? 0.25 : hasBasement ? 0.55 : 1,
  });
  addBox(root, plot.width + 26, 0.4, plot.depth + 32, plot.width / 2, -0.22, plot.depth / 2 + 2, lawnMat, {
    castShadow: false,
  });

  // Plot Base Pad
  const plotPadMat = new THREE.MeshStandardMaterial({
    color: hasGarden && !isUnpainted && !isRods ? '#334155' : '#475569',
    roughness: 0.85,
    transparent: hasBasement || isRods,
    opacity: isRods ? 0.18 : hasBasement ? 0.35 : 1,
  });
  addBox(root, plot.width, 0.35, plot.depth, plot.width / 2, 0.17, plot.depth / 2, plotPadMat, {
    castShadow: false,
  });

  // Front Street
  const roadMat = new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.9 });
  addBox(root, plot.width + 26, 0.25, 12, plot.width / 2, 0.05, plot.depth + 8, roadMat, {
    castShadow: false,
  });

  // Basement Retaining Pit & Concrete Slab (below y = 0)
  if (hasBasement) {
    const { bounds } = structural;
    const retMat = new THREE.MeshStandardMaterial({
      color: isRods ? '#64748b' : '#475569',
      roughness: 0.85,
      transparent: isRods || xrayWalls,
      opacity: isRods ? 0.22 : xrayWalls ? 0.35 : 0.9,
    });
    // Basement bottom floor slab
    addBox(root, bounds.spanW + 2, 0.6, bounds.spanD + 2, bounds.minX + bounds.spanW / 2, -basementH, bounds.minZ + bounds.spanD / 2, retMat, { castShadow: false });
    // Retaining walls
    addBox(root, bounds.spanW + 1.5, basementH, 0.8, bounds.minX + bounds.spanW / 2, -basementH / 2, bounds.minZ, retMat);
    addBox(root, 0.8, basementH, bounds.spanD + 1.5, bounds.minX, -basementH / 2, bounds.minZ + bounds.spanD / 2, retMat);
    addBox(root, 0.8, basementH, bounds.spanD + 1.5, bounds.maxX, -basementH / 2, bounds.minZ + bounds.spanD / 2, retMat);
  }

  // Boundary / Compound Wall & Dynamic Gates (Front / Back / Left / Right)
  const compound = project.compound || { enabled: true, wallHeight: 5.5, wallColor: '#64748b', gates: [] };
  if (compound.enabled !== false) {
    const cH = compound.wallHeight || 5.5;
    const wallBoundaryMat = new THREE.MeshStandardMaterial({
      color: isUnpainted ? '#8b857e' : (compound.wallColor || '#64748b'),
      roughness: 0.78,
      transparent: isRods,
      opacity: isRods ? 0.25 : 1,
    });
    const gates = compound.gates || [
      { id: 'gate-main', side: 'front', offsetPct: 50, widthFt: Math.min(16, plot.width * 0.42), heightFt: 6, style: 'sliding', color: '#1e293b' },
    ];

    const renderCompoundSide = (sideName, totalLen) => {
      const sideGates = gates
        .filter((g) => g.side === sideName)
        .map((g) => {
          const gw = Math.min(totalLen - 2, Math.max(3, g.widthFt || 12));
          const center = Math.max(gw / 2 + 1, Math.min(totalLen - gw / 2 - 1, ((g.offsetPct ?? 50) / 100) * totalLen));
          return { ...g, gw, start: center - gw / 2, end: center + gw / 2 };
        })
        .sort((a, b) => a.start - b.start);

      const isHorizontal = sideName === 'front' || sideName === 'back';
      const fixedCoord = sideName === 'front' ? plot.depth - 0.3 : sideName === 'back' ? 0.3 : sideName === 'left' ? 0.3 : plot.width - 0.3;

      let cursor = 0;
      sideGates.forEach((g) => {
        if (g.start > cursor + 0.3) {
          const segLen = g.start - cursor;
          const mid = cursor + segLen / 2;
          if (isHorizontal) addBox(root, segLen, cH, 0.6, mid, cH / 2, fixedCoord, wallBoundaryMat);
          else addBox(root, 0.6, cH, segLen, fixedCoord, cH / 2, mid, wallBoundaryMat);
        }

        // Gate Pillars
        const gH = g.heightFt || 6;
        if (isHorizontal) {
          addBox(root, 1.1, gH + 0.6, 1.1, g.start, (gH + 0.6) / 2, fixedCoord, wallBoundaryMat);
          addBox(root, 1.1, gH + 0.6, 1.1, g.end, (gH + 0.6) / 2, fixedCoord, wallBoundaryMat);
        } else {
          addBox(root, 1.1, gH + 0.6, 1.1, fixedCoord, (gH + 0.6) / 2, g.start, wallBoundaryMat);
          addBox(root, 1.1, gH + 0.6, 1.1, fixedCoord, (gH + 0.6) / 2, g.end, wallBoundaryMat);
        }

        // Gate Bars & Frame
        const gateMat = new THREE.MeshStandardMaterial({ color: g.color || '#1e293b', metalness: 0.72, roughness: 0.3 });
        const bars = Math.max(4, Math.floor(g.gw / 0.85));
        for (let b = 0; b <= bars; b++) {
          const pos = g.start + (b * g.gw) / bars;
          if (isHorizontal) addBox(root, 0.14, gH, 0.14, pos, gH / 2 + 0.15, fixedCoord, gateMat, { userData: { kind: 'gate', id: g.id } });
          else addBox(root, 0.14, gH, 0.14, fixedCoord, gH / 2 + 0.15, pos, gateMat, { userData: { kind: 'gate', id: g.id } });
        }
        const midGate = (g.start + g.end) / 2;
        if (isHorizontal) {
          addBox(root, g.gw, 0.25, 0.22, midGate, gH + 0.05, fixedCoord, gateMat, { userData: { kind: 'gate', id: g.id } });
          addBox(root, g.gw, 0.25, 0.22, midGate, 0.3, fixedCoord, gateMat, { userData: { kind: 'gate', id: g.id } });
        } else {
          addBox(root, 0.22, 0.25, g.gw, fixedCoord, gH + 0.05, midGate, gateMat, { userData: { kind: 'gate', id: g.id } });
          addBox(root, 0.22, 0.25, g.gw, fixedCoord, 0.3, midGate, gateMat, { userData: { kind: 'gate', id: g.id } });
        }
        cursor = g.end;
      });

      if (cursor < totalLen - 0.3) {
        const segLen = totalLen - cursor;
        const mid = cursor + segLen / 2;
        if (isHorizontal) addBox(root, segLen, cH, 0.6, mid, cH / 2, fixedCoord, wallBoundaryMat);
        else addBox(root, 0.6, cH, segLen, fixedCoord, cH / 2, mid, wallBoundaryMat);
      }
    };

    renderCompoundSide('front', plot.width);
    renderCompoundSide('back', plot.width);
    renderCompoundSide('left', plot.depth);
    renderCompoundSide('right', plot.depth);
  }

  // Dimension Sprites
  const wSprite = makeTextSprite(`PLOT WIDTH: ${plot.width} ft`, { scale: 1.0 });
  wSprite.position.set(plot.width / 2, 1.2, plot.depth + 3.2);
  root.add(wSprite);
  const dSprite = makeTextSprite(`DEPTH: ${plot.depth} ft`, { scale: 1.0 });
  dSprite.position.set(-4.2, 1.2, plot.depth / 2);
  root.add(dSprite);

  // 2. Structural Pillars, Beams OR Full Rebar Rods Stage
  if (isRods) {
    buildRebarSkeleton(root, project, structural, visibleFloor);
  } else if (showStructure || xrayWalls) {
    const pillarMat = new THREE.MeshStandardMaterial({
      color: xrayWalls ? '#f59e0b' : isUnpainted ? '#78716c' : '#94a3b8',
      roughness: 0.5,
      metalness: 0.12,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      color: xrayWalls ? '#38bdf8' : '#64748b',
      roughness: 0.5,
      transparent: xrayWalls,
      opacity: xrayWalls ? 0.72 : 1,
    });

    structural.pillars.forEach((p) => {
      const maxVisibleFloor = visibleFloor === 'all' ? p.topFloor : Math.min(p.topFloor, Number(visibleFloor));
      const topY = (maxVisibleFloor + 1) * structure.floorHeight;
      const bottomY = hasBasement ? -basementH : 0.3;
      const h = Math.max(2, topY - bottomY);
      const isPillarSel = selectedItem?.kind === 'pillar' && selectedItem?.id === p.id;
      const pMat = isPillarSel
        ? new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.65, roughness: 0.3 })
        : pillarMat;
      addBox(root, p.sizeFt, h, p.sizeFt, p.x, bottomY + h / 2, p.z, pMat, {
        userData: { kind: 'pillar', id: p.id },
      });
      if (isPillarSel) {
        const pLbl = makeTextSprite(`PILLAR ${p.gridLabel} (${p.sizeInch}")`, { border: '#f59e0b', scale: 0.72 });
        pLbl.position.set(p.x, topY + 1.5, p.z);
        root.add(pLbl);
      }
      addBox(root, p.sizeFt * 2.2, 0.25, p.sizeFt * 2.2, p.x, bottomY + 0.1, p.z, beamMat, { castShadow: false });
    });

    const { xAxes, zAxes, bounds } = structural;
    const beamH = (structure.beamDepthInch || 15) / 12;
    const beamW = (structure.pillarSizeInch || 12) / 12;
    const startF = hasBasement ? -1 : 0;

    for (let f = startF; f < structure.floors; f++) {
      if (visibleFloor !== 'all' && f > Number(visibleFloor)) continue;
      const beamY = f === -1 ? -beamH / 2 : (f + 1) * structure.floorHeight - beamH / 2;
      xAxes.forEach((px) => {
        addBox(root, beamW, beamH, bounds.spanD, px, beamY, bounds.minZ + bounds.spanD / 2, beamMat);
      });
      zAxes.forEach((pz) => {
        addBox(root, bounds.spanW, beamH, beamW, bounds.minX + bounds.spanW / 2, beamY, pz, beamMat);
      });
    }
  }

  // 3. Rooms, Walls & Interiors
  const plasterTex = isUnpainted ? createPlasterBrickTexture() : null;
  rooms.forEach((room, roomIdx) => {
    if (room.floor === -1 && !hasBasement) return;
    if (visibleFloor !== 'all' && room.floor > Number(visibleFloor)) return;
    if (dollhouseCutaway && visibleFloor !== 'all' && room.floor !== Number(visibleFloor)) return;

    const floorY = room.floor === -1 ? -basementH : room.floor * structure.floorHeight;
    const isSelected = selectedItem?.kind === 'room' && selectedItem?.id === room.id;
    const { primary, accent } = getRoomPaint(room, project.paintConfig);
    const fin = FLOOR_FINISHES.find((f) => f.id === room.floorFinish) || FLOOR_FINISHES[0];

    const floorTex = createFloorTexture(fin.id, fin.color, isUnpainted || isRods);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: isUnpainted ? 0.9 : 0.35,
      metalness: fin.id === 'italian-marble' ? 0.08 : 0.02,
      transparent: isRods,
      opacity: isRods ? 0.3 : 1,
    });
    addBox(root, room.width, 0.35, room.depth, room.x + room.width / 2, floorY + 0.22, room.z + room.depth / 2, floorMat, {
      castShadow: false,
      userData: { kind: 'room', id: room.id },
    });

    if (isSelected) {
      const selMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', wireframe: true });
      addBox(root, room.width + 0.25, 0.55, room.depth + 0.25, room.x + room.width / 2, floorY + 0.3, room.z + room.depth / 2, selMat, {
        castShadow: false,
      });
    }

    if (!isRods) {
      const wallMat = new THREE.MeshStandardMaterial({
        color: isUnpainted ? '#9ca3af' : primary.hex,
        map: plasterTex,
        roughness: isUnpainted ? 0.94 : 0.72,
        transparent: xrayWalls,
        opacity: xrayWalls ? 0.22 : 1,
        depthWrite: !xrayWalls,
      });
      const accentWallMat = new THREE.MeshStandardMaterial({
        color: isUnpainted ? '#8b857e' : accent.hex,
        map: plasterTex,
        roughness: isUnpainted ? 0.94 : 0.65,
        transparent: xrayWalls,
        opacity: xrayWalls ? 0.32 : 1,
        depthWrite: !xrayWalls,
      });

      const wt = room.wallThickness || 0.65;
      const wallH = room.type === 'balcony' ? 3.4 : dollhouseCutaway ? Math.min(8.2, room.height - 0.8) : room.height - 0.35;
      const wallCenterY = floorY + 0.35 + wallH / 2;

      if (room.type === 'pool') {
        // Pool has no walls
      } else if (room.type === 'veranda') {
        // Veranda / Front Sit-Out: Open porch columns + low perimeter railing
        const colMat = new THREE.MeshStandardMaterial({ color: isUnpainted ? '#78716c' : '#e2e8f0', roughness: 0.5 });
        const railMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.3 });
        [room.x + 0.4, room.x + room.width / 2, room.x + room.width - 0.4].forEach((vx) => {
          addBox(root, 0.65, wallH, 0.65, vx, wallCenterY, room.z + room.depth - 0.4, colMat, { userData: { kind: 'room', id: room.id } });
        });
        addBox(root, room.width, 2.8, 0.25, room.x + room.width / 2, floorY + 1.6, room.z + room.depth - 0.3, railMat);
      } else if (room.type === 'shed') {
        // Ground Steel Sheet Shed: 4 steel posts + sloped galvalume sheet roof
        const stMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.35 });
        const shMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.38 });
        [room.x + 0.4, room.x + room.width - 0.4].forEach((sx) => {
          [room.z + 0.4, room.z + room.depth - 0.4].forEach((sz) => {
            addBox(root, 0.45, wallH, 0.45, sx, wallCenterY, sz, stMat, { userData: { kind: 'room', id: room.id } });
          });
        });
        const roofSheet = new THREE.Mesh(new THREE.BoxGeometry(room.width + 1.2, 0.2, room.depth + 1.2), shMat);
        roofSheet.position.set(room.x + room.width / 2, floorY + wallH + 0.5, room.z + room.depth / 2);
        roofSheet.rotation.x = 0.14;
        roofSheet.castShadow = true;
        root.add(roofSheet);
      } else if (room.type === 'parking') {
        addBox(root, wt, wallH, room.depth, room.x + wt / 2, wallCenterY, room.z + room.depth / 2, wallMat, {
          userData: { kind: 'room', id: room.id },
        });
        if (room.fixtures?.pergola && !xrayWalls && !dollhouseCutaway) {
          const pergMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 });
          const slats = Math.floor(room.depth / 2.2);
          for (let s = 0; s <= slats; s++) {
            addBox(root, room.width, 0.4, 0.28, room.x + room.width / 2, floorY + room.height - 0.2, room.z + s * 2.2, pergMat);
          }
        }
      } else if (room.type === 'balcony') {
        const glassRail = new THREE.MeshStandardMaterial({ color: '#93c5fd', transparent: true, opacity: 0.42, roughness: 0.1 });
        const railMetal = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.3 });
        addBox(root, room.width, 3.2, 0.12, room.x + room.width / 2, floorY + 2.0, room.z + room.depth - 0.15, glassRail);
        addBox(root, room.width, 0.18, 0.25, room.x + room.width / 2, floorY + 3.65, room.z + room.depth - 0.15, railMetal);
        addBox(root, 0.12, 3.2, room.depth, room.x + 0.15, floorY + 2.0, room.z + room.depth / 2, glassRail);
        addBox(root, 0.12, 3.2, room.depth, room.x + room.width - 0.15, floorY + 2.0, room.z + room.depth / 2, glassRail);
      } else {
        // Build all 4 room walls + Door & Window Cutouts/Frames
        const roomDoors = room.fixtures?.doors || [{ id: 'd-def', wall: 'front', widthFt: 3.5, offsetPct: 24, style: 'flush' }];
        const roomWins = room.fixtures?.windows || [{ id: 'w-def', wall: 'front', widthFt: 4.5, offsetPct: 68 }];
        const doorMat = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.45 });
        const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
        const winGlass = new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.45, metalness: 0.4, roughness: 0.1 });

        const renderRoomWall = (wallSide, wallLength, isAccent) => {
          const mat = isAccent ? accentWallMat : wallMat;
          const isHoriz = wallSide === 'front' || wallSide === 'back';
          const fixedCoord =
            wallSide === 'back'
              ? room.z + wt / 2
              : wallSide === 'front'
              ? room.z + room.depth - wt / 2
              : wallSide === 'left'
              ? room.x + wt / 2
              : room.x + room.width - wt / 2;
          const baseStart = isHoriz ? room.x : room.z;

          const openings = [
            ...roomDoors
              .filter((d) => d.wall === wallSide)
              .map((d) => {
                const ow = Math.min(wallLength - 1, Math.max(2.5, d.widthFt || 3.5));
                const center = Math.max(ow / 2 + 0.5, Math.min(wallLength - ow / 2 - 0.5, ((d.offsetPct ?? 30) / 100) * wallLength));
                return { kind: 'door', style: d.style || 'flush', start: center - ow / 2, end: center + ow / 2, ow };
              }),
            ...roomWins
              .filter((w) => w.wall === wallSide)
              .map((w) => {
                const ow = Math.min(wallLength - 1, Math.max(2, w.widthFt || 4));
                const center = Math.max(ow / 2 + 0.5, Math.min(wallLength - ow / 2 - 0.5, ((w.offsetPct ?? 65) / 100) * wallLength));
                return { kind: 'window', start: center - ow / 2, end: center + ow / 2, ow };
              }),
          ].sort((a, b) => a.start - b.start);

          if (xrayWalls || openings.length === 0) {
            const mid = baseStart + wallLength / 2;
            if (isHoriz) addBox(root, wallLength, wallH, wt, mid, wallCenterY, fixedCoord, mat, { userData: { kind: 'room', id: room.id } });
            else addBox(root, wt, wallH, wallLength, fixedCoord, wallCenterY, mid, mat, { userData: { kind: 'room', id: room.id } });
            return;
          }

          let cur = 0;
          openings.forEach((op) => {
            if (op.start > cur + 0.1) {
              const seg = op.start - cur;
              const mid = baseStart + cur + seg / 2;
              if (isHoriz) addBox(root, seg, wallH, wt, mid, wallCenterY, fixedCoord, mat, { userData: { kind: 'room', id: room.id } });
              else addBox(root, wt, wallH, seg, fixedCoord, wallCenterY, mid, mat, { userData: { kind: 'room', id: room.id } });
            }

            const opMid = baseStart + (op.start + op.end) / 2;
            if (op.kind === 'door') {
              const doorH = Math.min(wallH - 0.5, 7.2);
              const lintelH = Math.max(0.4, wallH - doorH);
              const dPanelMat = op.style === 'glass' ? winGlass : doorMat;
              if (isHoriz) {
                addBox(root, op.ow, lintelH, wt, opMid, floorY + 0.35 + doorH + lintelH / 2, fixedCoord, mat);
                addBox(root, op.ow - 0.2, doorH, 0.16, opMid, floorY + 0.35 + doorH / 2, fixedCoord, dPanelMat);
              } else {
                addBox(root, wt, lintelH, op.ow, fixedCoord, floorY + 0.35 + doorH + lintelH / 2, opMid, mat);
                addBox(root, 0.16, doorH, op.ow - 0.2, fixedCoord, floorY + 0.35 + doorH / 2, opMid, dPanelMat);
              }
            } else {
              // Window sill + lintel + frame + glass
              const sillH = 2.8;
              const winH = Math.min(4.2, wallH - 3.6);
              const topH = Math.max(0.4, wallH - sillH - winH);
              if (isHoriz) {
                addBox(root, op.ow, sillH, wt, opMid, floorY + 0.35 + sillH / 2, fixedCoord, mat);
                addBox(root, op.ow, topH, wt, opMid, floorY + 0.35 + sillH + winH + topH / 2, fixedCoord, mat);
                addBox(root, op.ow, winH, 0.18, opMid, floorY + 0.35 + sillH + winH / 2, fixedCoord, frameMat);
                if (!isUnpainted) addBox(root, op.ow - 0.2, winH - 0.2, 0.1, opMid, floorY + 0.35 + sillH + winH / 2, fixedCoord, winGlass);
              } else {
                addBox(root, wt, sillH, op.ow, fixedCoord, floorY + 0.35 + sillH / 2, opMid, mat);
                addBox(root, wt, topH, op.ow, fixedCoord, floorY + 0.35 + sillH + winH + topH / 2, opMid, mat);
                addBox(root, 0.18, winH, op.ow, fixedCoord, floorY + 0.35 + sillH + winH / 2, opMid, frameMat);
                if (!isUnpainted) addBox(root, 0.1, winH - 0.2, op.ow - 0.2, fixedCoord, floorY + 0.35 + sillH + winH / 2, opMid, winGlass);
              }
            }
            cur = Math.max(cur, op.end);
          });

          if (cur < wallLength - 0.1) {
            const seg = wallLength - cur;
            const mid = baseStart + cur + seg / 2;
            if (isHoriz) addBox(root, seg, wallH, wt, mid, wallCenterY, fixedCoord, mat, { userData: { kind: 'room', id: room.id } });
            else addBox(root, wt, wallH, seg, fixedCoord, wallCenterY, mid, mat, { userData: { kind: 'room', id: room.id } });
          }
        };

        renderRoomWall('back', room.width, true);
        renderRoomWall('left', room.depth, false);
        renderRoomWall('right', room.depth, false);
        renderRoomWall('front', room.width, false);
      }

      if (showRoof && !xrayWalls && !dollhouseCutaway && room.type !== 'balcony' && room.type !== 'pool' && room.type !== 'shed') {
        const slabMat = new THREE.MeshStandardMaterial({ color: isUnpainted ? '#94a3b8' : '#e2e8f0', roughness: 0.8 });
        addBox(root, room.width + 0.4, 0.4, room.depth + 0.4, room.x + room.width / 2, floorY + room.height + 0.1, room.z + room.depth / 2, slabMat);
      }

      if (!isUnpainted) {
        buildRoomInteriors(root, room, floorY, {
          showElectrical,
          isNight,
          accentHex: accent.hex,
        });
      }

      // Warm Interior Sunset / Night Glow Pool (like Palm Villas dollhouse & sunset views)
      if (isNight && room.type !== 'pool') {
        const glow = new THREE.PointLight('#fbbf24', 18, Math.max(room.width, room.depth) * 1.4, 1.8);
        glow.position.set(room.x + room.width / 2, floorY + room.height - 2.2, room.z + room.depth / 2);
        root.add(glow);
      }
    }

    // Floating Numbered Hotspot Badge (01, 02, 03...)
    if (showHotspots) {
      const hs = makeHotspotSprite(String(roomIdx + 1).padStart(2, '0'), isSelected);
      hs.position.set(
        room.x + room.width / 2,
        floorY + (dollhouseCutaway ? 4.5 : room.height * 0.72),
        room.z + room.depth / 2
      );
      hs.userData = { kind: 'room', id: room.id };
      root.add(hs);
    }
  });

  // 4. Front Architectural Facade Design (works even without garden!)
  if (!isRods && !dollhouseCutaway) {
    buildFrontFacadeDesign(root, project, structural, isUnpainted);
  }

  // 5. Pots & Garden Landscaping (only when hasGarden is enabled and painted/unpainted)
  if (hasGarden && !isRods) {
    (pots || []).forEach((pot) => {
      if (visibleFloor !== 'all' && (pot.floor || 0) > Number(visibleFloor)) return;
      buildPotPlant(root, pot, structure.floorHeight);
    });
  }

  // 6. Rooftop Overhead Water Tank & Underground Sump Tank
  if (!dollhouseCutaway) {
    buildWaterTanks(root, project, isRods);
  }

  // 6B. Plumbing Water Supply, Drainage/Sewer Stacks, Manholes & Rainwater Roof Gutters
  if (showPlumbing) {
    buildPlumbingAndGutters(root, project, structural, visibleFloor);
  }

  // 6C. Main Electrical Distribution Board (DB Box) when Electrical Layer is active
  if (showElectrical) {
    const dbMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.4, roughness: 0.3 });
    addBox(root, 1.8, 2.4, 0.45, structural.bounds.minX + 1.5, 5.2, structural.bounds.maxZ - 0.6, dbMat);
  }

  // 7. Optional Rooftop Sheet Shed (with customizable height, offsetZ & pitch slope)
  const shed = structure.rooftopShed;
  if (shed?.enabled && showRoof && !isRods && !dollhouseCutaway && (visibleFloor === 'all' || Number(visibleFloor) >= structure.floors - 1)) {
    const roofY = structure.floors * structure.floorHeight + 0.3;
    const sw = shed.width || 20;
    const sd = shed.depth || 16;
    const sh = shed.height || 8.5;
    const sx = (shed.offsetX || 6) + sw / 2;
    const sz = (shed.offsetZ || 8) + sd / 2;

    const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.35 });
    const sheetMat = new THREE.MeshStandardMaterial({
      color: shed.color || '#1e293b',
      metalness: 0.5,
      roughness: 0.38,
      transparent: xrayWalls,
      opacity: xrayWalls ? 0.5 : 1,
    });

    [sx - sw / 2 + 0.3, sx, sx + sw / 2 - 0.3].forEach((cx) => {
      [sz - sd / 2 + 0.3, sz + sd / 2 - 0.3].forEach((cz) => {
        addBox(root, 0.45, sh, 0.45, cx, roofY + sh / 2, cz, steelMat);
      });
    });

    const pitchH = shed.pitchHeight || 2.4;
    const slopeAngle = Math.atan2(pitchH, sd / 2);
    const panelLen = Math.hypot(sd / 2 + 1.0, pitchH);

    [-1, 1].forEach((dir) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(sw + 1.5, 0.22, panelLen), sheetMat);
      panel.position.set(sx, roofY + sh + pitchH / 2, sz + dir * (sd / 4 + 0.2));
      panel.rotation.x = dir * slopeAngle;
      panel.castShadow = true;
      root.add(panel);
    });
    addBox(root, sw + 1.6, 0.35, 0.35, sx, roofY + sh + pitchH, sz, steelMat);
  }

  return root;
}
