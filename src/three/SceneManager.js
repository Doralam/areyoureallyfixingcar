import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { buildGarageEnvironment } from './GarageEnvironment.js';
import { buildStarterChassis3D, buildCustomerCar3D } from './CarBuilder.js';
import { buildCustomer3D } from './CustomerModel.js';
import { buildFirstPersonHands } from './FirstPersonHands.js';
import { buildCrashDiorama } from './CrashDiorama.js';

// All 3 work-view presets keep the customer car cleanly above the bottom dock AND the 3D customer visible in upper half!
const CAMERA_PRESETS = {
  front: { pos: new THREE.Vector3(0.58, 2.52, 5.88), target: new THREE.Vector3(-0.16, 0.96, 0.45) },
  wheel: { pos: new THREE.Vector3(3.75, 1.78, 3.45), target: new THREE.Vector3(0.28, 0.82, 0.42) },
  cabin: { pos: new THREE.Vector3(4.22, 2.52, 1.66), target: new THREE.Vector3(-0.2, 0.92, -0.22) },
};

const PLAY_CAR_OFFSET_Z = 0.45;

export function createSceneManager(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xefe2c9);
  scene.fog = new THREE.FogExp2(0xefe2c9, 0.025);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.58;

  // Wider FOV for mobile portrait clarity
  const camera = new THREE.PerspectiveCamera(56, 9 / 16, 0.1, 60);
  camera.position.set(4.4, 2.4, 5.6);
  scene.add(camera);

  const hemi = new THREE.HemisphereLight(0xfff5e0, 0x8a6a4e, 1.15);
  scene.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xffe7bd, 2.25);
  sunKey.position.set(6.0, 6.2, 4.4);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(1024, 1024);
  sunKey.shadow.camera.near = 1;
  sunKey.shadow.camera.far = 20;
  const d = 5.5;
  sunKey.shadow.camera.left = -d;
  sunKey.shadow.camera.right = d;
  sunKey.shadow.camera.top = d;
  sunKey.shadow.camera.bottom = -d;
  sunKey.shadow.bias = -0.0008;
  scene.add(sunKey);

  const pendantPoint = new THREE.PointLight(0xffd796, 4.2, 11, 1.4);
  pendantPoint.position.set(0, 3.6, 0.45);
  scene.add(pendantPoint);

  const rimFill = new THREE.DirectionalLight(0xc2e2d4, 0.72);
  rimFill.position.set(-4.5, 3.2, -3.0);
  scene.add(rimFill);

  const env = buildGarageEnvironment();
  scene.add(env.group);

  const hands = buildFirstPersonHands();
  hands.group.visible = false;
  camera.add(hands.group);

  // Pulled-back OrbitControls for unobstructed 360° portrait car viewing
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 4.6;
  controls.maxDistance = 10.6;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = 1.38;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.05;
  controls.target.set(0, 0.68, 0);
  controls.enabled = false;

  let showcaseGroup = null;
  let showcasePop = 0;
  let carController = null;
  let customerController = null;
  let crashPhoto = null; // { diorama, targetCanvas, ctx2d, startedAt }

  let mode = 'title';
  let activeView = 'front';
  let playOrbitYaw = 0;
  let playOrbitPitch = 0;
  let cssWidth = 360;
  let cssHeight = 640;
  const camTargetPos = new THREE.Vector3();
  const camTargetLook = new THREE.Vector3();
  const currentLook = new THREE.Vector3(0, 0.75, 0);
  const offsetVec = new THREE.Vector3();
  const sph = new THREE.Spherical();
  const desiredPlayPos = new THREE.Vector3();

  const flyingParts = [];
  const sparks = [];
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function getAspectDistanceScale() {
    if (camera.aspect < 0.72) {
      return Math.min(1.42, 0.72 / Math.max(0.45, camera.aspect));
    }
    return 1.0;
  }

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    cssWidth = parent.clientWidth || 360;
    cssHeight = parent.clientHeight || 640;
    renderer.setSize(cssWidth, cssHeight, false);
    camera.aspect = cssWidth / cssHeight;
    camera.updateProjectionMatrix();
    if (mode === 'play') {
      setCameraView(activeView, { instant: true });
    }
  }

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  function clearActors() {
    if (showcaseGroup) {
      scene.remove(showcaseGroup);
      showcaseGroup = null;
    }
    if (carController) {
      scene.remove(carController.group);
      carController = null;
    }
    if (customerController) {
      scene.remove(customerController.group);
      customerController = null;
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    const isOrbitMode = nextMode === 'title' || nextMode === 'select_chassis' || nextMode === 'garage';
    controls.enabled = isOrbitMode;
    controls.autoRotate = isOrbitMode;
    controls.autoRotateSpeed = nextMode === 'title' ? 0.72 : 1.05;
    hands.group.visible = nextMode === 'play';

    if (nextMode === 'title') {
      const s = getAspectDistanceScale();
      controls.target.set(0, 0.68, 0);
      camera.position.set(4.1 * s, 2.35 * s, 5.1 * s);
      controls.update();
    } else if (nextMode === 'select_chassis' || nextMode === 'garage') {
      const s = getAspectDistanceScale();
      controls.target.set(0, nextMode === 'garage' ? 0.45 : 0.65, 0);
      camera.position.set(4.35 * s, 2.25 * s, 5.25 * s);
      controls.update();
    } else if (nextMode === 'play') {
      setCameraView(activeView, { instant: true });
    }
  }

  function setShowcaseChassis(chassis, mods = null, customLogo = null) {
    clearActors();
    showcaseGroup = buildStarterChassis3D(chassis, mods, customLogo);
    showcaseGroup.position.y = mode === 'select_chassis' || mode === 'garage' ? 0.16 : 0;
    showcasePop = 0.001;
    scene.add(showcaseGroup);
  }

  function loadPlayShift(customerCar, customerDef, shiftParts, shiftRepairs, customerVariant = null) {
    clearActors();
    carController = buildCustomerCar3D(customerCar, shiftParts, shiftRepairs);
    carController.group.position.z = PLAY_CAR_OFFSET_Z;
    scene.add(carController.group);
    customerController = buildCustomer3D(customerDef, customerVariant);
    scene.add(customerController.group);
    setCameraView('front', { instant: true });
  }

  function setCameraView(viewName, { instant = false } = {}) {
    activeView = CAMERA_PRESETS[viewName] ? viewName : 'front';
    playOrbitYaw = 0;
    playOrbitPitch = 0;
    const preset = CAMERA_PRESETS[activeView];
    const scale = getAspectDistanceScale();
    const scaledOffset = preset.pos.clone().sub(preset.target).multiplyScalar(scale * 1.02);
    camTargetLook.copy(preset.target);
    camTargetPos.copy(preset.target).add(scaledOffset);
    if (instant) {
      camera.position.copy(camTargetPos);
      currentLook.copy(camTargetLook);
      camera.lookAt(currentLook);
    }
  }

  function nudgePlayCamera(dxPx, dyPx) {
    playOrbitYaw = Math.max(-0.85, Math.min(0.85, playOrbitYaw - dxPx * 0.0065));
    playOrbitPitch = Math.max(-0.28, Math.min(0.42, playOrbitPitch + dyPx * 0.0045));
  }

  function resetPlayCameraOffset() {
    playOrbitYaw = 0;
    playOrbitPitch = 0;
  }

  function isPlayCameraOffset() {
    return Math.abs(playOrbitYaw) > 0.025 || Math.abs(playOrbitPitch) > 0.025;
  }

  function pickAtClientPoint(clientX, clientY) {
    if (mode !== 'play' || !carController) return null;
    const colliders = carController.getInteractableColliders(activeView);
    if (colliders.length === 0) return null;
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(colliders, false);
    if (hits.length === 0) return null;
    return hits[0].object.userData;
  }

  function spawnHoldSpark(worldPos, isRepair = false) {
    if (!worldPos) return;
    const mesh = new THREE.Mesh(
      isRepair ? new THREE.SphereGeometry(0.032, 8, 8) : new THREE.CylinderGeometry(0.03, 0.03, 0.018, 6),
      new THREE.MeshBasicMaterial({
        color: isRepair ? 0x22c55e : Math.random() < 0.35 ? 0x38bdf8 : 0xfacc15,
      }),
    );
    mesh.position.copy(worldPos);
    scene.add(mesh);
    sparks.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 1.15 + Math.random() * 0.9, (Math.random() - 0.5) * 1.5),
      life: 0.48,
    });
  }

  function spawnRepairBurst(repairIndex) {
    if (!carController) return null;
    const pos = carController.markRepairFixed(repairIndex);
    if (!pos) return null;
    for (let i = 0; i < 8; i += 1) {
      spawnHoldSpark(pos, true);
    }
    return pos;
  }

  function detachPartWithPhysics(slotIndex, lugnutIndex = null) {
    if (!carController) return null;
    const detached = carController.detachPart(slotIndex, lugnutIndex);
    if (!detached) return null;
    scene.add(detached.clone);
    const awayDir = detached.worldPos.clone().sub(new THREE.Vector3(0, 0.5, PLAY_CAR_OFFSET_Z)).normalize();
    flyingParts.push({
      mesh: detached.clone,
      vel: new THREE.Vector3(awayDir.x * 1.6 + (Math.random() - 0.5) * 0.6, 2.5, awayDir.z * 1.4 + 0.8),
      rotVel: new THREE.Vector3(6, 8, 5),
      life: 0.95,
    });
    return detached.worldPos;
  }

  function projectWorldToScreen(worldPos) {
    const v = worldPos.clone().project(camera);
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 640;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      inFront: v.z <= 1,
    };
  }

  function getActiveRepairScreenMarkers() {
    if (mode !== 'play' || !carController) return [];
    const entries = carController.getActiveRepairEntries(activeView);
    return entries.map((e) => {
      const pt = projectWorldToScreen(e.worldPos);
      return { repairIndex: e.repairIndex, name: e.name, ...pt };
    });
  }

  function getActiveStealScreenMarkers() {
    if (mode !== 'play' || !carController) return [];
    const entries = carController.getActiveStealEntries(activeView);
    return entries.map((e) => {
      const pt = projectWorldToScreen(e.worldPos);
      return {
        slotIndex: e.slotIndex,
        lugnutIndex: e.lugnutIndex,
        isRare: e.isRare,
        ...pt,
      };
    });
  }

  function startCrashPhoto(crashKind, customerCar, targetCanvas2d) {
    stopCrashPhoto();
    if (!targetCanvas2d) return;
    const ctx2d = targetCanvas2d.getContext('2d');
    if (!ctx2d) return;
    const diorama = buildCrashDiorama(customerCar, crashKind);
    crashPhoto = { diorama, targetCanvas: targetCanvas2d, ctx2d, elapsed: 0 };
  }

  function stopCrashPhoto() {
    if (crashPhoto) {
      crashPhoto.diorama.dispose();
      crashPhoto = null;
    }
  }

  function captureShowcaseSnapshot(width = 612, height = 380) {
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!ctx) return out;

    const savedPos = camera.position.clone();
    const savedQuat = camera.quaternion.clone();
    const savedAspect = camera.aspect;
    const savedTarget = controls.target.clone();
    const savedAutoRotate = controls.autoRotate;
    const savedShowcasePop = showcasePop;
    const savedScale = showcaseGroup ? showcaseGroup.scale.clone() : null;
    const savedPosY = showcaseGroup ? showcaseGroup.position.y : 0;

    if (showcaseGroup) {
      showcaseGroup.scale.setScalar(1);
      showcaseGroup.position.y = 0.16;
    }

    // Match exact target aspect inside a scissored sub-viewport (ZERO stretching or aspect distortion!)
    const dpr = renderer.getPixelRatio();
    const bufW = renderer.domElement.width || 1;
    const bufH = renderer.domElement.height || 1;
    const targetAspect = width / Math.max(1, height);
    const maxCssW = Math.max(120, Math.floor(bufW / dpr));
    const maxCssH = Math.max(80, Math.floor(bufH / dpr));
    let vpW = maxCssW;
    let vpH = Math.round(vpW / targetAspect);
    if (vpH > maxCssH) {
      vpH = maxCssH;
      vpW = Math.round(vpH * targetAspect);
    }

    controls.autoRotate = false;
    camera.aspect = targetAspect;
    camera.updateProjectionMatrix();
    camera.position.set(4.15, 1.92, 5.25);
    camera.lookAt(0, 0.72, 0);
    env.update(0, camera.position, 'garage');

    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, vpW, vpH);
    renderer.setScissor(0, 0, vpW, vpH);
    renderer.render(scene, camera);

    // WebGL origin is bottom-left; 2D drawImage origin is top-left
    const srcW = Math.min(bufW, Math.round(vpW * dpr));
    const srcH = Math.min(bufH, Math.round(vpH * dpr));
    const srcY = Math.max(0, bufH - srcH);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(renderer.domElement, 0, srcY, srcW, srcH, 0, 0, width, height);

    // Immediately restore live camera & render state
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, cssWidth, cssHeight);
    camera.position.copy(savedPos);
    camera.quaternion.copy(savedQuat);
    camera.aspect = savedAspect;
    camera.updateProjectionMatrix();
    controls.target.copy(savedTarget);
    controls.autoRotate = savedAutoRotate;
    showcasePop = savedShowcasePop;
    if (showcaseGroup && savedScale) showcaseGroup.scale.copy(savedScale);
    if (showcaseGroup) showcaseGroup.position.y = savedPosY;
    env.update(0, camera.position, mode);
    renderer.render(scene, camera);
    return out;
  }

  const rumbleLook = new THREE.Vector3();

  function update(dt, elapsedSec, { aiState = 'distracted', handPose = 'idle', holdProgress = 0, wheelWobble = false, heavyHold = false, drillLevel = 0, drinkingTea = false, beatPulse = 0 } = {}) {
    if (showcaseGroup) {
      if (showcasePop < 1) {
        showcasePop = Math.min(1, showcasePop + dt * 5.2);
        const s = 0.8 + Math.sin(showcasePop * Math.PI * 0.5) * 0.2;
        showcaseGroup.scale.setScalar(s);
      }
      if (typeof showcaseGroup.userData.updateShowcase === 'function') {
        showcaseGroup.userData.updateShowcase(dt, elapsedSec, beatPulse);
      }
    }

    if (mode === 'title' || mode === 'select_chassis' || mode === 'garage') {
      controls.update();
    } else if (mode === 'play') {
      // Apply user drag spherical offset around current preset target
      offsetVec.copy(camTargetPos).sub(camTargetLook);
      if (playOrbitYaw !== 0 || playOrbitPitch !== 0) {
        sph.setFromVector3(offsetVec);
        sph.theta += playOrbitYaw;
        sph.phi = Math.max(0.45, Math.min(1.42, sph.phi - playOrbitPitch));
        offsetVec.setFromSpherical(sph);
      }
      desiredPlayPos.copy(camTargetLook).add(offsetVec);
      if (desiredPlayPos.y < 0.72) desiredPlayPos.y = 0.72;

      camera.position.lerp(desiredPlayPos, Math.min(1, dt * 8.5));
      currentLook.lerp(camTargetLook, Math.min(1, dt * 8.5));
      if (heavyHold) {
        const amp = 0.016 + holdProgress * 0.022;
        rumbleLook.set(
          currentLook.x + Math.sin(elapsedSec * 41) * amp,
          currentLook.y + Math.cos(elapsedSec * 35) * amp,
          currentLook.z,
        );
        camera.lookAt(rumbleLook);
        hands.group.position.set(
          Math.sin(elapsedSec * 37) * 0.008,
          Math.cos(elapsedSec * 43) * 0.008,
          0,
        );
      } else {
        camera.lookAt(currentLook);
        hands.group.position.set(0, 0, 0);
      }

      if (carController) {
        carController.setWheelWobble(wheelWobble);
        carController.update(dt, elapsedSec);
      }
      if (customerController) {
        customerController.update(dt, elapsedSec, aiState, camera.position, { drinkingTea });
      }
      hands.update(dt, elapsedSec, handPose, holdProgress, { drillLevel });
    }

    // Dynamic cutaway walls hide cleanly behind camera in all modes
    env.update(elapsedSec, camera.position, mode);

    for (let i = flyingParts.length - 1; i >= 0; i -= 1) {
      const f = flyingParts[i];
      f.life -= dt;
      f.vel.y -= 7.2 * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.rotation.x += f.rotVel.x * dt;
      f.mesh.rotation.y += f.rotVel.y * dt;
      f.mesh.scale.setScalar(Math.max(0.01, f.life));
      if (f.life <= 0) {
        scene.remove(f.mesh);
        flyingParts.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const sp = sparks[i];
      sp.life -= dt;
      sp.vel.y -= 6.5 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.scale.setScalar(Math.max(0.01, sp.life * 2));
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        sparks.splice(i, 1);
      }
    }

    // Render 3D newspaper crash diorama FIRST into scissored viewport (SINGLE WebGL context!)
    if (crashPhoto && crashPhoto.targetCanvas && crashPhoto.ctx2d) {
      crashPhoto.elapsed += dt;
      crashPhoto.diorama.update(dt, crashPhoto.elapsed);
      const tc = crashPhoto.targetCanvas;
      const dpr = renderer.getPixelRatio();
      const bufW = renderer.domElement.width;
      const bufH = renderer.domElement.height;
      const targetAspect = (tc.width || 560) / Math.max(1, tc.height || 300);
      const maxCssW = Math.max(120, Math.floor(bufW / dpr));
      const maxCssH = Math.max(80, Math.floor(bufH / dpr));
      let vpW = maxCssW;
      let vpH = Math.round(vpW / targetAspect);
      if (vpH > maxCssH) {
        vpH = maxCssH;
        vpW = Math.round(vpH * targetAspect);
      }
      crashPhoto.diorama.camera.aspect = targetAspect;
      crashPhoto.diorama.camera.updateProjectionMatrix();

      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, vpW, vpH);
      renderer.setScissor(0, 0, vpW, vpH);
      renderer.render(crashPhoto.diorama.scene, crashPhoto.diorama.camera);

      // WebGL origin is bottom-left; 2D drawImage origin is top-left
      const srcW = Math.min(bufW, Math.round(vpW * dpr));
      const srcH = Math.min(bufH, Math.round(vpH * dpr));
      const srcY = Math.max(0, bufH - srcH);
      crashPhoto.ctx2d.clearRect(0, 0, tc.width, tc.height);
      crashPhoto.ctx2d.drawImage(renderer.domElement, 0, srcY, srcW, srcH, 0, 0, tc.width, tc.height);

      // Restore full main viewport immediately before rendering main scene!
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, cssWidth, cssHeight);
    }

    renderer.render(scene, camera);
  }

  function applyFakeBadge(customDataUrl = null) {
    if (!carController || typeof carController.applyFakeBadge !== 'function') return null;
    const pos = carController.applyFakeBadge(customDataUrl);
    if (pos) {
      for (let i = 0; i < 6; i += 1) {
        spawnHoldSpark(pos, false);
      }
    }
    return pos;
  }

  return {
    setMode,
    setShowcaseChassis,
    loadPlayShift,
    setCameraView,
    nudgePlayCamera,
    resetPlayCameraOffset,
    isPlayCameraOffset,
    pickAtClientPoint,
    setPartHolding: (si, li, held) => carController && carController.setPartHolding(si, li, held),
    setRepairHolding: (ri, held) => carController && carController.setRepairHolding(ri, held),
    spawnRepairBurst,
    applyFakeBadge,
    startCrashPhoto,
    stopCrashPhoto,
    captureShowcaseSnapshot,
    getPartWorldPos: (si, li) => (carController ? carController.getPartWorldPos(si, li) : null),
    getRepairWorldPos: (ri) => (carController ? carController.getRepairWorldPos(ri) : null),
    getActiveRepairScreenMarkers,
    getActiveStealScreenMarkers,
    detachPartWithPhysics,
    spawnHoldSpark,
    projectWorldToScreen,
    update,
    dispose: () => {
      stopCrashPhoto();
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
