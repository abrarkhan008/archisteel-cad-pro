import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box,
  Compass,
  Droplets,
  Eye,
  Home,
  Layers,
  Moon,
  RotateCw,
  Sun,
  X,
  Zap,
} from './Icons';
import { buildConstructionScene } from '../cad3d/buildConstructionScene';
import { buildWeldingScene } from '../cad3d/buildWeldingScene';
import { formatLen, getRoomPaint } from '../utils/calculations';

const Viewport3D = forwardRef(function Viewport3D(
  {
    activePart,
    project,
    structural,
    welding,
    selectedItem,
    onSelectItem,
    visibleFloor,
    setVisibleFloor,
    xrayWalls,
    setXrayWalls,
    showStructure,
    setShowStructure,
    showElectrical,
    setShowElectrical,
    showPlumbing,
    setShowPlumbing,
    showRoof,
    setShowRoof,
    constructionStage,
    setConstructionStage,
    isolatedRoomId,
    setIsolatedRoomId,
  },
  ref
) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const modelGroupRef = useRef(null);
  const lightsRef = useRef({});

  const [isNight, setIsNight] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);

  const onSelectItemRef = useRef(onSelectItem);
  useEffect(() => {
    onSelectItemRef.current = onSelectItem;
  }, [onSelectItem]);

  const isolatedRoom = isolatedRoomId
    ? project.rooms.find((r) => r.id === isolatedRoomId)
    : null;

  const applyCameraPreset = React.useCallback(
    (preset) => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;

      const span = isolatedRoom
        ? Math.max(isolatedRoom.width, isolatedRoom.depth, 16) * 1.35
        : activePart === 'construction'
        ? Math.max(project.plot.width, project.plot.depth, 45)
        : Math.max(welding.widthFt || 14, welding.depthFt || 14, 16) * 1.45;

      ctrl.target.set(0, isolatedRoom ? 4 : activePart === 'construction' ? 6 : 3.5, 0);

      if (preset === 'iso') {
        cam.position.set(span * 0.95, span * 0.72, span * 0.95);
      } else if (preset === 'top') {
        cam.position.set(0, span * 1.35, 0.01);
      } else if (preset === 'front') {
        cam.position.set(0, span * 0.28, span * 1.15);
      } else if (preset === 'side') {
        cam.position.set(span * 1.15, span * 0.28, 0);
      } else if (preset === 'street') {
        cam.position.set(span * 0.42, 7.5, span * 0.92);
      }
      ctrl.update();
    },
    [activePart, isolatedRoom, project.plot.width, project.plot.depth, welding.widthFt, welding.depthFt]
  );

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
      rendererRef.current.render(sceneRef.current, cameraRef.current);
      return rendererRef.current.domElement.toDataURL('image/png');
    },
    setCameraPreset: (preset) => applyCameraPreset(preset),
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');
    scene.fog = new THREE.FogExp2('#0f172a', 0.0038);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 600);
    camera.position.set(55, 42, 58);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 + 0.15; // allows viewing basement from low angle too
    controls.minDistance = 8;
    controls.maxDistance = 190;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 6, 0);
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#e0f2fe', '#334155', 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbeb', 1.45);
    sun.position.set(45, 72, 48);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 200;
    const d = 55;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight('#bae6fd', 0.4);
    fill.position.set(-40, 28, -35);
    scene.add(fill);

    lightsRef.current = { hemi, sun, fill };

    const grid = new THREE.GridHelper(180, 45, '#334155', '#1e293b');
    grid.position.y = -0.44;
    scene.add(grid);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6 || !modelGroupRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(modelGroupRef.current.children, true);
      const found = hits.find((h) => h.object?.userData?.kind);
      if (found) {
        onSelectItemRef.current?.(found.object.userData);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    let rafId;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 1.2;
    }
  }, [autoRotate]);

  useEffect(() => {
    const scene = sceneRef.current;
    const { hemi, sun, fill } = lightsRef.current;
    if (!scene || !hemi || !sun) return;

    if (isNight) {
      scene.background = new THREE.Color('#050811');
      scene.fog = new THREE.FogExp2('#050811', 0.0045);
      hemi.intensity = 0.28;
      sun.intensity = 0.42;
      sun.color.set('#93c5fd');
      fill.intensity = 0.25;
    } else {
      scene.background = new THREE.Color('#0f172a');
      scene.fog = new THREE.FogExp2('#0f172a', 0.0032);
      hemi.intensity = 0.92;
      sun.intensity = 1.48;
      sun.color.set('#fffbeb');
      fill.intensity = 0.42;
    }
  }, [isNight]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (modelGroupRef.current) {
      scene.remove(modelGroupRef.current);
      modelGroupRef.current.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    const group =
      activePart === 'construction'
        ? buildConstructionScene(project, structural, {
            visibleFloor,
            xrayWalls,
            showStructure,
            showElectrical,
            showPlumbing,
            showRoof,
            isNight,
            selectedItem,
            constructionStage,
            isolatedRoomId,
          })
        : buildWeldingScene(welding);

    modelGroupRef.current = group;
    scene.add(group);
  }, [
    activePart,
    project,
    structural,
    welding,
    visibleFloor,
    xrayWalls,
    showStructure,
    showElectrical,
    showPlumbing,
    showRoof,
    isNight,
    selectedItem,
    constructionStage,
    isolatedRoomId,
  ]);

  useEffect(() => {
    applyCameraPreset('iso');
  }, [activePart, project.id, welding.type, isolatedRoomId, applyCameraPreset]);

  const soloPaint = isolatedRoom ? getRoomPaint(isolatedRoom, project.paintConfig).primary : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0f172a]">
      <div ref={containerRef} className="w-full h-full cad-surface cursor-grab active:cursor-grabbing" />

      {/* Top-Left Camera Presets Pill Bar */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1 bg-slate-950/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-1 shadow-xl">
        {[
          { id: 'iso', label: '3D Iso' },
          { id: 'top', label: 'Top' },
          { id: 'front', label: 'Front' },
          { id: 'side', label: 'Side' },
          ...(activePart === 'construction' && !isolatedRoomId ? [{ id: 'street', label: 'Street' }] : []),
        ].map((cam) => (
          <button
            key={cam.id}
            onClick={() => applyCameraPreset(cam.id)}
            className="px-2 py-1 text-[11px] font-medium rounded-lg text-slate-300 hover:text-amber-300 hover:bg-slate-800/80 transition cursor-pointer"
          >
            {cam.label}
          </button>
        ))}
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          onClick={() => setAutoRotate((v) => !v)}
          title="Auto Rotate 3D Model"
          className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg transition cursor-pointer ${
            autoRotate ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Orbit</span>
        </button>
        <button
          onClick={() => setIsNight((v) => !v)}
          title="Day / Night Lighting"
          className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg transition cursor-pointer ${
            isNight ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Top-Right Architectural Stage & Layers (Part 1 only) */}
      {activePart === 'construction' && (
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5 max-w-[92vw]">
          {/* Stage Switcher: Rods & RCC | Unpainted Plaster | Final Painted */}
          <div className="flex items-center gap-1 bg-slate-950/90 backdrop-blur-md border border-amber-500/30 rounded-xl p-1 shadow-xl">
            {[
              { id: 'rods', label: 'Rods & RCC' },
              { id: 'unpainted', label: 'No Paint' },
              { id: 'painted', label: 'Painted' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setConstructionStage(st.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition cursor-pointer ${
                  constructionStage === st.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Layer Toggles */}
          {!isolatedRoomId && (
            <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 backdrop-blur-md border border-slate-700/60 rounded-xl p-1 shadow-xl">
              <button
                onClick={() => setXrayWalls((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  xrayWalls ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>X-Ray</span>
              </button>
              <button
                onClick={() => setShowStructure((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showStructure ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Box className="w-3 h-3" />
                <span className="hidden sm:inline">Pillars</span>
              </button>
              <button
                onClick={() => setShowElectrical((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showElectrical ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span className="hidden sm:inline">Electric</span>
              </button>
              <button
                onClick={() => setShowPlumbing((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showPlumbing ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Droplets className="w-3 h-3" />
                <span className="hidden sm:inline">Plumb/Gutter</span>
              </button>
              <button
                onClick={() => setShowRoof((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showRoof ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Home className="w-3 h-3" />
                <span className="hidden sm:inline">Roof</span>
              </button>
              <div className="flex items-center gap-1 pl-1 border-l border-slate-700">
                <Layers className="w-3 h-3 text-slate-400 hidden sm:block" />
                <select
                  value={visibleFloor}
                  onChange={(e) => setVisibleFloor(e.target.value)}
                  className="bg-slate-900 text-[11px] text-slate-200 rounded-lg px-1.5 py-0.5 border border-slate-700 focus:outline-none"
                >
                  <option value="all">All Levels</option>
                  {project.structure.hasBasement && <option value="-1">Basement (-1)</option>}
                  {Array.from({ length: project.structure.floors }).map((_, f) => (
                    <option key={f} value={String(f)}>
                      {f === 0 ? 'Ground' : `Floor ${f}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Solo Single-Room Info Banner */}
      {activePart === 'construction' && isolatedRoom && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-20 bg-slate-950/92 backdrop-blur-md border border-amber-500/50 rounded-xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
              Solo Room Inspection • {isolatedRoom.type}
            </div>
            <div className="text-xs sm:text-sm font-bold text-white">{isolatedRoom.name}</div>
            <div className="text-[11px] font-mono-cad text-slate-300 flex items-center gap-2 mt-0.5">
              <span>
                {formatLen(isolatedRoom.width, project.unit)} × {formatLen(isolatedRoom.depth, project.unit)} × {formatLen(isolatedRoom.height, project.unit)}
              </span>
              {soloPaint && (
                <span className="inline-flex items-center gap-1">
                  • <span className="w-2.5 h-2.5 rounded-full border border-white/30" style={{ backgroundColor: soloPaint.hex }} /> {soloPaint.name}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setIsolatedRoomId(null)}
            className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Exit Solo
          </button>
        </div>
      )}

      {!isolatedRoom && (
        <div className="absolute bottom-3 left-3 z-10 hidden md:flex items-center gap-2 bg-slate-950/75 backdrop-blur-md border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] text-slate-400">
          <Compass className="w-3.5 h-3.5 text-amber-400" />
          <span>Drag / Touch to Rotate • Pinch / Scroll to Zoom • Tap Room to Edit</span>
        </div>
      )}
    </div>
  );
});

export default Viewport3D;
