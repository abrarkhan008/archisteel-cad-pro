import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
import { formatArea, formatLen, getRoomPaint } from '../utils/calculations';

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
    clientView,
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
  const needsRenderRef = useRef(true);
  const autoRotateRef = useRef(false);

  // Time of day slider 0..100: 15 = Day, 58 = Sunset (6:45 PM), 90 = Night
  const [timeOfDay, setTimeOfDay] = useState(55);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dollhouseCutaway, setDollhouseCutaway] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showRoomMenu, setShowRoomMenu] = useState(false);

  const isNight = timeOfDay >= 50;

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

      ctrl.target.set(0, isolatedRoom ? 4 : activePart === 'construction' ? 5 : 3.5, 0);

      if (preset === 'iso') {
        cam.position.set(span * 0.92, span * 0.68, span * 0.92);
      } else if (preset === 'top') {
        cam.position.set(0, span * 1.32, 0.01);
      } else if (preset === 'dollhouse') {
        cam.position.set(0, span * 1.15, span * 0.36);
      } else if (preset === 'front') {
        cam.position.set(0, span * 0.25, span * 1.15);
      } else if (preset === 'side') {
        cam.position.set(span * 1.15, span * 0.25, 0);
      } else if (preset === 'street') {
        cam.position.set(span * 0.35, 7.5, span * 0.95);
      }
      ctrl.update();
      needsRenderRef.current = true;
    },
    [activePart, isolatedRoom, project.plot.width, project.plot.depth, welding.widthFt, welding.depthFt]
  );

  const focusRoomIn3D = (room) => {
    onSelectItem?.({ kind: 'room', id: room.id });
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl || isolatedRoomId) return;
    const rx = room.x + room.width / 2 - project.plot.width / 2;
    const rz = room.z + room.depth / 2 - project.plot.depth / 2;
    const ry = room.floor === -1 ? -4 : room.floor * project.structure.floorHeight + 3;
    ctrl.target.set(rx, ry, rz);
    const dist = Math.max(room.width, room.depth, 16) * 1.45;
    cam.position.set(rx + dist * 0.65, ry + dist * 0.85, rz + dist * 0.85);
    ctrl.update();
    needsRenderRef.current = true;
  };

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
    scene.background = new THREE.Color('#161826');
    scene.fog = new THREE.FogExp2('#161826', 0.0034);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 600);
    camera.position.set(55, 42, 58);
    cameraRef.current = camera;

    const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || navigator.maxTouchPoints > 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      preserveDrawingBuffer: true,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Realistic PBR Studio Environment Reflections (skip heavy PMREM on mobile to prevent GPU hang)
    let pmrem = null;
    let envTex = null;
    if (!isMobile) {
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.55;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 + 0.15;
    controls.minDistance = 8;
    controls.maxDistance = 190;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 6, 0);
    controls.addEventListener('change', () => {
      needsRenderRef.current = true;
    });
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#fde68a', '#1e293b', 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbeb', 1.45);
    sun.position.set(45, 72, 48);
    sun.castShadow = true;
    const shadowSize = isMobile ? 512 : 1024;
    sun.shadow.mapSize.width = shadowSize;
    sun.shadow.mapSize.height = shadowSize;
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
      needsRenderRef.current = true;
    };
    const onPointerUp = (e) => {
      needsRenderRef.current = true;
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
        needsRenderRef.current = true;
      }
    });
    resizeObs.observe(container);

    let rafId;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const moved = controls.update();
      if (needsRenderRef.current || moved || autoRotateRef.current) {
        renderer.render(scene, camera);
        needsRenderRef.current = false;
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      pmrem?.dispose();
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 1.1;
      needsRenderRef.current = true;
    }
  }, [autoRotate]);

  // Smooth Day -> Golden Sunset -> Luxury Night Lighting
  useEffect(() => {
    const scene = sceneRef.current;
    const { hemi, sun, fill } = lightsRef.current;
    if (!scene || !hemi || !sun) return;

    if (timeOfDay < 38) {
      // Crisp Daylight
      scene.background = new THREE.Color('#0f172a');
      scene.fog = new THREE.FogExp2('#0f172a', 0.003);
      scene.environmentIntensity = 0.72;
      hemi.intensity = 0.95;
      sun.intensity = 1.55;
      sun.color.set('#fffbeb');
      sun.position.set(45, 72, 48);
      fill.intensity = 0.45;
    } else if (timeOfDay < 72) {
      // Golden Sunset Villa Atmosphere (Palm Villas aesthetic!)
      scene.background = new THREE.Color('#231624');
      scene.fog = new THREE.FogExp2('#231624', 0.0035);
      scene.environmentIntensity = 0.52;
      hemi.intensity = 0.6;
      sun.intensity = 1.25;
      sun.color.set('#fb923c');
      sun.position.set(-55, 24, 48);
      fill.intensity = 0.38;
    } else {
      // Luxury Night Mode
      scene.background = new THREE.Color('#050811');
      scene.fog = new THREE.FogExp2('#050811', 0.0042);
      scene.environmentIntensity = 0.3;
      hemi.intensity = 0.25;
      sun.intensity = 0.35;
      sun.color.set('#93c5fd');
      fill.intensity = 0.22;
    }
    needsRenderRef.current = true;
  }, [timeOfDay]);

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
            dollhouseCutaway,
            showHotspots,
          })
        : buildWeldingScene(welding);

    modelGroupRef.current = group;
    scene.add(group);
    needsRenderRef.current = true;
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
    dollhouseCutaway,
    showHotspots,
  ]);

  useEffect(() => {
    applyCameraPreset('iso');
  }, [activePart, project.id, welding.type, isolatedRoomId, applyCameraPreset]);

  const soloPaint = isolatedRoom ? getRoomPaint(isolatedRoom, project.paintConfig).primary : null;

  const handleFloorPill = (floorVal) => {
    setIsolatedRoomId(null);
    if (floorVal === 'all') {
      setVisibleFloor('all');
      setDollhouseCutaway(false);
      applyCameraPreset('iso');
    } else {
      setVisibleFloor(floorVal);
      setDollhouseCutaway(true);
      applyCameraPreset('dollhouse');
    }
  };

  const visibleRoomsList = project.rooms.filter((r) =>
    visibleFloor === 'all' ? true : r.floor === Number(visibleFloor)
  );

  const timeLabel =
    timeOfDay < 38 ? '11:30 AM Day' : timeOfDay < 72 ? '6:45 PM Sunset' : '9:30 PM Night';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0f172a]">
      <div ref={containerRef} className="w-full h-full cad-surface cursor-grab active:cursor-grabbing" />

      {/* Top-Left Camera + Luxury Dollhouse Floor Pills */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 max-w-[92vw]">
        {activePart === 'construction' && !isolatedRoomId && (
          <div className="flex flex-wrap items-center gap-1 bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-full p-1 shadow-xl">
            <button
              onClick={() => handleFloorPill('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                !dollhouseCutaway && visibleFloor === 'all'
                  ? 'bg-amber-100 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Exterior 3D
            </button>
            {project.structure.hasBasement && (
              <button
                onClick={() => handleFloorPill('-1')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                  dollhouseCutaway && visibleFloor === '-1'
                    ? 'bg-amber-100 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Basement
              </button>
            )}
            <button
              onClick={() => handleFloorPill('0')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                dollhouseCutaway && visibleFloor === '0'
                  ? 'bg-amber-100 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Ground Plan 3D
            </button>
            {project.structure.floors >= 2 && (
              <button
                onClick={() => handleFloorPill('1')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                  dollhouseCutaway && visibleFloor === '1'
                    ? 'bg-amber-100 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                First Plan 3D
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1 bg-slate-950/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-1 shadow-xl w-fit">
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
          </button>
          {activePart === 'construction' && (
            <button
              onClick={() => setShowHotspots((h) => !h)}
              className={`px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                showHotspots ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:bg-slate-800'
              }`}
              title="Toggle 01/02/03 Room Hotspots"
            >
              #Pins
            </button>
          )}
        </div>
      </div>

      {/* Top-Right Architectural Stage, Layers & Floating Room Index Menu */}
      {activePart === 'construction' && (
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5 max-w-[92vw]">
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

          {!isolatedRoomId && (
            <div className="flex flex-wrap items-center justify-end gap-1 bg-slate-950/80 backdrop-blur-md border border-slate-700/60 rounded-xl p-1 shadow-xl">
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
                <span className="hidden sm:inline">Plumb</span>
              </button>
              <button
                onClick={() => setShowRoof((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showRoof ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Home className="w-3 h-3" />
              </button>
              <button
                onClick={() => setShowRoomMenu((m) => !m)}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer ${
                  showRoomMenu ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Index</span>
              </button>
            </div>
          )}

          {/* Floating Room Index Menu (Image 2 style: Choose a floor + numbered rooms) */}
          {showRoomMenu && !isolatedRoomId && (
            <div className="w-60 bg-slate-950/92 backdrop-blur-lg border border-amber-500/30 rounded-2xl p-2.5 shadow-2xl space-y-1.5 max-h-64 overflow-y-auto">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-amber-300 font-semibold px-1">
                <span>Room Index ({visibleRoomsList.length})</span>
                <button onClick={() => setShowRoomMenu(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {project.rooms.map((rm, idx) => {
                if (visibleFloor !== 'all' && rm.floor !== Number(visibleFloor)) return null;
                const isSel = selectedItem?.kind === 'room' && selectedItem?.id === rm.id;
                return (
                  <button
                    key={rm.id}
                    onClick={() => focusRoomIn3D(rm)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-[11px] cursor-pointer transition ${
                      isSel ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40' : 'text-slate-300 hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="truncate">
                      <strong className="font-mono-cad text-amber-400 mr-1.5">{String(idx + 1).padStart(2, '0')}</strong>
                      {rm.name}
                    </span>
                    <span className="text-[10px] font-mono-cad text-slate-400 ml-1 shrink-0">
                      {rm.width}×{rm.depth}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Sun-to-Moon Time-of-Day Slider (Image 3 aesthetic) + Client Room Cards */}
      {!isolatedRoom && (
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col items-center gap-2 pointer-events-none">
          {/* Client Showcase Room Carousel (Image 1 aesthetic) */}
          {activePart === 'construction' && clientView && (
            <div className="w-full max-w-4xl flex items-center gap-2 overflow-x-auto pb-1 pointer-events-auto">
              {project.rooms.slice(0, 8).map((rm, idx) => {
                const isSel = selectedItem?.kind === 'room' && selectedItem?.id === rm.id;
                const { primary } = getRoomPaint(rm, project.paintConfig);
                return (
                  <div
                    key={rm.id}
                    onClick={() => focusRoomIn3D(rm)}
                    className={`shrink-0 w-44 rounded-xl p-2.5 backdrop-blur-md border transition cursor-pointer ${
                      isSel
                        ? 'bg-slate-950/90 border-amber-400 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/75 border-white/15 hover:border-amber-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-cad text-amber-400">
                      <span>{String(idx + 1).padStart(2, '0')} • {rm.floor === -1 ? 'B1' : rm.floor === 0 ? 'GF' : `F${rm.floor}`}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsolatedRoomId(rm.id);
                        }}
                        className="text-sky-300 hover:underline cursor-pointer"
                      >
                        360° Solo
                      </button>
                    </div>
                    <div className="text-xs font-semibold text-white truncate mt-0.5">{rm.name}</div>
                    <div className="text-[10px] text-slate-300 flex items-center gap-1.5 mt-0.5">
                      <span>{formatArea(rm.width * rm.depth, project.unit)}</span>
                      <span>•</span>
                      <span className="w-2.5 h-2.5 rounded-full border border-white/30" style={{ backgroundColor: primary.hex }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sunset / Day / Night Slider Pill */}
          <div className="flex items-center gap-2.5 bg-slate-950/85 backdrop-blur-md border border-white/15 rounded-full px-3.5 py-1.5 shadow-xl pointer-events-auto">
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            <input
              type="range"
              min={0}
              max={100}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(Number(e.target.value))}
              className="w-28 sm:w-40 accent-amber-400 cursor-pointer h-1"
            />
            <Moon className="w-3.5 h-3.5 text-sky-300" />
            <span className="text-[10px] font-mono-cad text-amber-200 border-l border-slate-700 pl-2">
              {timeLabel}
            </span>
          </div>
        </div>
      )}

      {/* Solo Single-Room 360° Inspection Banner (Image 4 style) */}
      {activePart === 'construction' && isolatedRoom && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-20 bg-slate-950/92 backdrop-blur-md border border-amber-500/50 rounded-xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
              Solo 360° Room Inspection • {isolatedRoom.type}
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

      {!isolatedRoom && !clientView && (
        <div className="hidden xl:flex items-center gap-2 absolute bottom-3 left-3 z-10 bg-slate-950/75 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] text-slate-400">
          <Compass className="w-3 h-3 text-amber-400" />
          <span>Tap Pillar or Room to Edit</span>
        </div>
      )}
    </div>
  );
});

export default Viewport3D;
