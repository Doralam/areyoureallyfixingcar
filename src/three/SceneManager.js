import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { buildGarageEnvironment } from './GarageEnvironment.js';
import { buildStarterChassis3D, buildCustomerCar3D } from './CarBuilder.js';
import { buildCustomer3D } from './CustomerModel.js';
import { buildFirstPersonHands } from './FirstPersonHands.js';

const CAMERA_PRESETS = {
  front: { pos: new THREE.Vector3(0.45, 1.48, 3.68), target: new THREE.Vector3(0.0, 0.78, 1.15) },
  wheel: { pos: new THREE.Vector3(2.42, 0.74, 1.56), target: new THREE.Vector3(0.72, 0.4, 0.86) },
  cabin: { pos: new THREE.Vector3(2.38, 1.42, -0.18), target: new THREE.Vector3(0.18, 0.82, 0.14) },
  customer: { pos: new THREE.Vector3(0.62, 1.56, 2.38), target: new THREE.Vector3(2.6, 1.15, 0.15) },
};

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
  scene.background = new THREE.Color(0xdfd0b4);
  scene.fog = new THREE.FogExp2(0xe6d4b3, 0.045);

  // Soft studio-warm IBL environment for metallic rims & glossy toy-model clearcoat
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 45);
  camera.position.set(2.9, 2.15, 4.6);
  scene.add(camera);

  // Warm Hong Kong afternoon lighting rig
  const hemi = new THREE.HemisphereLight(0xfff1d4, 0x7c5a3e, 1.05);
  scene.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xffe1ae, 2.25);
  sunKey.position.set(5.6, 4.8, 3.2);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(1024, 1024);
  sunKey.shadow.camera.near = 1;
  sunKey.shadow.camera.far = 16;
  const d = 4.5;
  sunKey.shadow.camera.left = -d;
  sunKey.shadow.camera.right = d;
  sunKey.shadow.camera.top = d;
  sunKey.shadow.camera.bottom = -d;
  sunKey.shadow.bias = -0.0008;
  scene.add(sunKey);

  const pendantPoint = new THREE.PointLight(0xffd28a, 4.5, 9, 1.6);
  pendantPoint.position.set(0, 2.85, 0.15);
  scene.add(pendantPoint);

  const rimFill = new THREE.DirectionalLight(0xbce0d2, 0.65);
  rimFill.position.set(-4.0, 2.8, -2.5);
  scene.add(rimFill);

  // Diorama environment
  const env = buildGarageEnvironment();
  scene.add(env.group);

  // First-person mechanic hands attached to camera
  const hands = buildFirstPersonHands();
  hands.group.visible = false;
  camera.add(hands.group);

  // OrbitControls for 360° chassis picker turntable
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 2.9;
  controls.maxDistance = 5.6;
  controls.minPolarAngle = 0.36;
  controls.maxPolarAngle = 1.42;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.15;
  controls.target.set(0, 0.65, 0);
  controls.enabled = false;

  // Dynamic actors
  let showcaseGroup = null;
  let showcasePop = 0;
  let carController = null;
  let customerController = null;

  // Active mode state
  let mode = 'title'; // 'title' | 'select_chassis' | 'play'
  let activeView = 'front';
  const camTargetPos = new THREE.Vector3();
  const camTargetLook = new THREE.Vector3();
  const currentLook = new THREE.Vector3(0, 0.72, 0);

  // Flying detached parts & sparks juice
  const flyingParts = [];
  const sparks = [];
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 360;
    const h = parent.clientHeight || 640;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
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
    controls.enabled = nextMode === 'select_chassis';
    env.turntableGroup.visible = nextMode === 'select_chassis';
    hands.group.visible = nextMode === 'play';

    if (nextMode === 'select_chassis') {
      camera.position.set(2.8, 1.85, 3.85);
      controls.target.set(0, 0.62, 0);
      controls.update();
    } else if (nextMode === 'play') {
      setCameraView(activeView, { instant: true });
    }
  }

  function setShowcaseChassis(chassis) {
    clearActors();
    showcaseGroup = buildStarterChassis3D(chassis);
    showcaseGroup.position.y = mode === 'select_chassis' ? 0.14 : 0;
    showcasePop = 0.001;
    scene.add(showcaseGroup);
  }

  function loadPlayShift(customerCar, customerDef, shiftParts) {
    clearActors();
    carController = buildCustomerCar3D(customerCar, shiftParts);
    scene.add(carController.group);
    customerController = buildCustomer3D(customerDef);
    scene.add(customerController.group);
    setCameraView('front', { instant: true });
  }

  function setCameraView(viewName, { instant = false } = {}) {
    activeView = CAMERA_PRESETS[viewName] ? viewName : 'front';
    const preset = CAMERA_PRESETS[activeView];
    camTargetPos.copy(preset.pos);
    camTargetLook.copy(preset.target);
    if (instant) {
      camera.position.copy(camTargetPos);
      currentLook.copy(camTargetLook);
      camera.lookAt(currentLook);
    }
  }

  function pickPartAtClientPoint(clientX, clientY) {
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

  function spawnHoldSpark(slotIndex, lugnutIndex = null) {
    if (!carController) return;
    const pos = carController.getPartWorldPos(slotIndex, lugnutIndex);
    if (!pos) return;
    const isSweat = Math.random() < 0.35;
    const mesh = new THREE.Mesh(
      isSweat ? new THREE.SphereGeometry(0.025, 8, 8) : new THREE.CylinderGeometry(0.028, 0.028, 0.018, 6),
      new THREE.MeshBasicMaterial({ color: isSweat ? 0x38bdf8 : 0xfacc15 }),
    );
    mesh.position.copy(pos);
    scene.add(mesh);
    sparks.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.1 + Math.random() * 0.9, (Math.random() - 0.5) * 1.4),
      life: 0.48,
    });
  }

  function detachPartWithPhysics(slotIndex, lugnutIndex = null) {
    if (!carController) return null;
    const detached = carController.detachPart(slotIndex, lugnutIndex);
    if (!detached) return null;
    scene.add(detached.clone);
    const awayDir = detached.worldPos.clone().sub(new THREE.Vector3(0, 0.5, 0)).normalize();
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
    };
  }

  function update(dt, elapsedSec, { aiState = 'distracted', handPose = 'idle', holdProgress = 0, wheelWobble = false } = {}) {
    env.update(elapsedSec);

    if (showcaseGroup && showcasePop < 1) {
      showcasePop = Math.min(1, showcasePop + dt * 5.2);
      const s = 0.8 + Math.sin(showcasePop * Math.PI * 0.5) * 0.2;
      showcaseGroup.scale.setScalar(s);
    }

    if (mode === 'title') {
      const ang = elapsedSec * 0.28 + 0.6;
      camera.position.set(Math.sin(ang) * 4.5, 2.05 + Math.sin(elapsedSec * 0.4) * 0.14, Math.cos(ang) * 4.5);
      camera.lookAt(0, 0.72, 0);
    } else if (mode === 'select_chassis') {
      controls.update();
    } else if (mode === 'play') {
      camera.position.lerp(camTargetPos, Math.min(1, dt * 7.2));
      currentLook.lerp(camTargetLook, Math.min(1, dt * 8.0));
      camera.lookAt(currentLook);

      if (carController) {
        carController.setWheelWobble(wheelWobble);
        carController.update(dt, elapsedSec);
      }
      if (customerController) {
        customerController.update(dt, elapsedSec, aiState);
      }
      hands.update(dt, elapsedSec, handPose, holdProgress);
    }

    // Update flying detached parts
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

    // Update sparks / sweat drops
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

    renderer.render(scene, camera);
  }

  return {
    setMode,
    setShowcaseChassis,
    loadPlayShift,
    setCameraView,
    pickPartAtClientPoint,
    setPartHolding: (si, li, held) => carController && carController.setPartHolding(si, li, held),
    detachPartWithPhysics,
    spawnHoldSpark,
    projectWorldToScreen,
    update,
    dispose: () => {
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
