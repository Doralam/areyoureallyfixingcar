// Single-context 3D miniature crash diorama for 《香港車壇日報》 moving photo.
// Reuses the ACTUAL crashed customer car via buildCrashVehicle3D().
// Pre-pools sparks, leaves, steam puffs, and traffic cones (zero per-frame allocations).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { buildCrashVehicle3D } from './CarBuilder.js';

const LOOP_SEC = 3.2;

export function buildCrashDiorama(customerCar, crashKind = 'brakes') {
  const isNight = crashKind === 'lights';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(isNight ? 0x0f172a : 0xe9dbc2);
  scene.fog = new THREE.FogExp2(isNight ? 0x0f172a : 0xe9dbc2, isNight ? 0.055 : 0.025);

  const camera = new THREE.PerspectiveCamera(44, 560 / 300, 0.1, 45);
  camera.position.set(0.35, 2.35, 7.6);
  camera.lookAt(0, 0.85, 0);

  // Lighting
  const hemi = new THREE.HemisphereLight(isNight ? 0x334155 : 0xfff7e6, isNight ? 0x0b1120 : 0x7a6550, isNight ? 0.55 : 1.2);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(isNight ? 0x93c5fd : 0xffe4b5, isNight ? 0.48 : 2.1);
  key.position.set(4.5, 6.5, 5.0);
  scene.add(key);

  // Ground road + dashed markings + curb
  const stage = new THREE.Group();
  scene.add(stage);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.3, 6.4),
    new THREE.MeshStandardMaterial({ color: isNight ? 0x1e293b : 0x3f434a, roughness: 0.9 }),
  );
  road.position.set(0, -0.15, 0);
  stage.add(road);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.24, 1.4),
    new THREE.MeshStandardMaterial({ color: isNight ? 0x334155 : 0xc7bba6, roughness: 0.85 }),
  );
  curb.position.set(0, 0.02, -2.55);
  stage.add(curb);

  const dashMat = new THREE.MeshBasicMaterial({ color: isNight ? 0x94a3b8 : 0xfde047 });
  for (let x = -8; x <= 8; x += 2.1) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.02, 0.14), dashMat);
    dash.position.set(x, 0.015, 0);
    stage.add(dash);
  }

  // Road edge line + pedestrian railings
  const edgeLine = new THREE.Mesh(new THREE.BoxGeometry(20, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: isNight ? 0x64748b : 0xf8fafc }));
  edgeLine.position.set(0, 0.014, -1.78);
  stage.add(edgeLine);

  const railMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x64748b : 0x94a3b8, metalness: 0.55, roughness: 0.35 });
  for (let rx = -7.2; rx <= 7.2; rx += 1.8) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), railMat);
    post.position.set(rx, 0.42, -2.02);
    stage.add(post);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.06, 0.06), railMat);
  topRail.position.set(0, 0.74, -2.02);
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.05, 0.05), railMat);
  midRail.position.set(0, 0.44, -2.02);
  stage.add(topRail, midRail);

  // Stylized Hong Kong backdrop buildings with window grids, rooftop tanks/AC units & vertical signs
  const bldgColors = isNight ? [0x1e293b, 0x0f172a, 0x334155] : [0xdcc6a8, 0xa8c3b8, 0xe7d2b5];
  const winLitMat = new THREE.MeshBasicMaterial({ color: isNight ? 0xfef08a : 0x475569 });
  const winDarkMat = new THREE.MeshBasicMaterial({ color: isNight ? 0x0f172a : 0x7c8b99 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
  for (let i = 0; i < 6; i += 1) {
    const h = 2.8 + (i % 3) * 1.15;
    const bx = -6.5 + i * 2.6;
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, -4.1);
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, h, 1.2),
      new THREE.MeshStandardMaterial({ color: bldgColors[i % bldgColors.length], roughness: 0.85 }),
    );
    b.position.y = h * 0.5;
    bGroup.add(b);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.14, 1.28), new THREE.MeshStandardMaterial({ color: isNight ? 0x475569 : 0x8c7b68, roughness: 0.8 }));
    parapet.position.y = h + 0.07;
    bGroup.add(parapet);
    const rows = Math.floor(h / 0.85);
    for (let r = 0; r < rows; r += 1) {
      for (const wx of [-0.62, 0, 0.62]) {
        const isLit = (i + r + Math.round(wx * 2)) % 2 === 0;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.04), isLit ? winLitMat : winDarkMat);
        win.position.set(wx, 0.72 + r * 0.8, 0.61);
        bGroup.add(win);
      }
    }
    if (i % 2 === 0) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.58, 12), acMat);
      tank.position.set(-0.42, h + 0.42, -0.1);
      bGroup.add(tank);
    } else {
      const ac = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.38, 0.38, 1, 0.03), acMat);
      ac.position.set(0.45, h + 0.32, 0);
      bGroup.add(ac);
    }
    stage.add(bGroup);
  }

  // 3 iconic HK vertical hanging neon/shop signs
  const signSpecs = [
    { x: -3.2, y: 2.35, z: -3.1, bg: 0xdc2626, stripe: 0xfef08a },
    { x: 0.4, y: 2.75, z: -3.05, bg: 0x0ea5e9, stripe: 0xf8fafc },
    { x: 3.8, y: 2.2, z: -3.12, bg: 0x16a34a, stripe: 0xfacc15 },
  ];
  for (const sp of signSpecs) {
    const sg = new THREE.Group();
    sg.position.set(sp.x, sp.y, sp.z);
    const panel = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 1.28, 0.14, 1, 0.02),
      new THREE.MeshStandardMaterial({ color: sp.bg, emissive: isNight ? sp.bg : 0x000000, emissiveIntensity: isNight ? 0.85 : 0 }),
    );
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 0.16), new THREE.MeshBasicMaterial({ color: sp.stripe }));
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.56), railMat);
    brace.position.set(0, 0.32, -0.32);
    sg.add(panel, stripe, brace);
    stage.add(sg);
  }

  // Build ACTUAL crashed customer car oriented facing -X (right->left so front-right wheel faces camera +Z!)
  const vehicle = buildCrashVehicle3D(customerCar, crashKind);
  const carPivot = new THREE.Group();
  vehicle.group.rotation.y = -Math.PI / 2;
  carPivot.add(vehicle.group);
  stage.add(carPivot);

  // Dynamic elements per crashKind
  let looseWheel = null;
  let sparks = [];
  let steamPuffs = [];
  let leaves = [];
  let cones = [];
  let streetSignPivot = null;
  let lampBulbMat = null;
  let lampLight = null;
  let planterGroup = null;

  if (crashKind === 'wheel') {
    if (vehicle.frontRightWheel) {
      vehicle.frontRightWheel.visible = false;
      looseWheel = vehicle.frontRightWheel.clone(true);
      looseWheel.visible = true;
      stage.add(looseWheel);
    }
    const spGeo = new THREE.BoxGeometry(0.11, 0.06, 0.06);
    for (let i = 0; i < 14; i += 1) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf97316 : 0xfacc15 });
      const mesh = new THREE.Mesh(spGeo, mat);
      mesh.visible = false;
      stage.add(mesh);
      sparks.push({ mesh, phase: i / 14 });
    }
  } else if (crashKind === 'brakes') {
    // Tilt whole stage downhill left-wards
    stage.rotation.z = 0.085;
    planterGroup = new THREE.Group();
    const box = new THREE.Mesh(
      new RoundedBoxGeometry(1.15, 0.82, 2.2, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 }),
    );
    box.position.y = 0.41;
    const brickBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.14, 2.24),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 }),
    );
    brickBand.position.y = 0.72;
    const bush = new THREE.Mesh(
      new RoundedBoxGeometry(0.85, 0.56, 1.8, 3, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 }),
    );
    bush.position.y = 1.05;
    planterGroup.add(box, brickBand, bush);
    for (const [fx, fy, fz, fc] of [[-0.25, 1.32, -0.5, 0xfb7185], [0.18, 1.34, 0.15, 0xfde047], [-0.1, 1.36, 0.58, 0xfb923c], [0.22, 1.3, -0.2, 0xf472b6]]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
      tuft.position.set(fx, fy - 0.12, fz);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: fc }));
      flower.position.set(fx + 0.06, fy + 0.02, fz);
      planterGroup.add(tuft, flower);
    }
    planterGroup.position.set(-2.9, 0, 0);
    stage.add(planterGroup);

    const leafGeo = new THREE.BoxGeometry(0.16, 0.06, 0.12);
    for (let i = 0; i < 12; i += 1) {
      const mesh = new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x22c55e : 0x15803d }));
      mesh.visible = false;
      stage.add(mesh);
      leaves.push({ mesh, idx: i });
    }
    const puffGeo = new THREE.SphereGeometry(0.22, 8, 8);
    for (let i = 0; i < 7; i += 1) {
      const mesh = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72 }));
      mesh.visible = false;
      stage.add(mesh);
      steamPuffs.push({ mesh, idx: i });
    }
  } else if (crashKind === 'lights') {
    vehicle.hideHeadlights();
    // Streetlamp + flickering bulb
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 10), poleMat);
    pole.position.set(1.2, 1.9, -2.0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), poleMat);
    arm.position.set(1.2, 3.7, -1.3);
    lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), lampBulbMat);
    bulb.position.set(1.2, 3.56, -0.7);
    lampLight = new THREE.PointLight(0xffcf70, 5.5, 11, 1.4);
    lampLight.position.set(1.2, 3.4, -0.5);
    stage.add(pole, arm, bulb, lampLight);

    // Crooked road sign pole to crash into
    streetSignPivot = new THREE.Group();
    streetSignPivot.position.set(-2.3, 0, 0.35);
    const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 8), poleMat);
    sPole.position.y = 1.18;
    const sPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e3a8a, emissiveIntensity: 0.3 }),
    );
    sPlate.rotation.z = Math.PI / 2;
    sPlate.position.y = 2.15;
    const sStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.56), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    sStripe.position.y = 2.15;
    streetSignPivot.add(sPole, sPlate, sStripe);
    stage.add(streetSignPivot);
  } else {
    // steering / airbag / seatbelt: S-curve hitting 5 traffic cones
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 5; i += 1) {
      const cGroup = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), coneMat);
      base.position.y = 0.03;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 10), coneMat);
      body.position.y = 0.32;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.11, 10), stripeMat);
      band.position.y = 0.34;
      cGroup.add(base, body, band);
      const startX = 1.9 - i * 1.15;
      const startZ = (i % 2 === 0 ? 0.55 : -0.55);
      cGroup.position.set(startX, 0, startZ);
      stage.add(cGroup);
      cones.push({ group: cGroup, startX, startZ, idx: i });
    }
  }

  function update(_dt, elapsedSec) {
    const t = (elapsedSec % LOOP_SEC) / LOOP_SEC;

    if (crashKind === 'wheel') {
      const carX = 2.8 - t * 4.4;
      const drop = t > 0.2 ? Math.min(1, (t - 0.2) * 5) : 0;
      carPivot.position.set(carX, -drop * 0.12, 0.15);
      carPivot.rotation.set(drop * 0.14, 0, drop * 0.11 + Math.sin(elapsedSec * 28) * 0.02 * drop);
      camera.position.set(0.1, 1.95, 7.2);
      camera.lookAt(carX - 0.5, 0.72, 0);

      if (looseWheel) {
        if (t < 0.2) {
          looseWheel.position.set(carX - 1.15, 0.36, 0.95);
          looseWheel.rotation.set(0, Math.PI / 2, elapsedSec * 12);
        } else {
          const wt = (t - 0.2) / 0.8;
          looseWheel.position.set(
            carX - 1.15 - wt * 3.8,
            0.36 + Math.abs(Math.sin(wt * Math.PI * 3)) * 0.42 * (1 - wt * 0.5),
            0.95 + wt * 0.7,
          );
          looseWheel.rotation.set(wt * 4, Math.PI / 2 + wt * 0.8, wt * 18);
        }
      }

      for (const sp of sparks) {
        if (drop > 0.1) {
          const st = (elapsedSec * 3.2 + sp.phase) % 1;
          sp.mesh.visible = true;
          sp.mesh.position.set(
            carX - 1.1 + st * 1.9,
            0.12 + st * (1.0 - st) * 1.6,
            0.9 + (sp.phase - 0.5) * 0.6,
          );
          sp.mesh.scale.setScalar(Math.max(0.1, 1 - st));
        } else {
          sp.mesh.visible = false;
        }
      }
    } else if (crashKind === 'brakes') {
      const hitT = 0.48;
      let carX = 0;
      let impactShake = 0;
      if (t < hitT) {
        const p = t / hitT;
        carX = 4.6 - p * p * 5.2;
      } else {
        const after = (t - hitT) / (1 - hitT);
        carX = -0.6 + Math.sin(after * Math.PI * 4) * 0.14 * Math.exp(-after * 4);
        impactShake = Math.exp(-after * 5);
      }
      carPivot.position.set(carX, impactShake * 0.06, 0);
      carPivot.rotation.set(0, 0, -impactShake * 0.14);
      camera.position.set(-0.2 + Math.sin(elapsedSec * 24) * 0.09 * impactShake, 2.25, 7.8);
      camera.lookAt(-0.8, 0.9, 0);

      if (planterGroup) {
        planterGroup.rotation.z = impactShake * 0.18;
      }
      for (const lf of leaves) {
        if (t >= hitT) {
          const p = (t - hitT) / (1 - hitT);
          lf.mesh.visible = true;
          const ang = (lf.idx / leaves.length) * Math.PI * 2;
          lf.mesh.position.set(
            -2.45 + Math.cos(ang) * p * 1.65,
            1.15 + Math.sin(p * Math.PI) * 1.25 - p * 0.85,
            Math.sin(ang) * p * 1.2,
          );
          lf.mesh.rotation.set(elapsedSec * 6 + lf.idx, elapsedSec * 5, 0);
        } else {
          lf.mesh.visible = false;
        }
      }
      for (const puff of steamPuffs) {
        if (t >= hitT) {
          const p = ((elapsedSec * 0.9 + puff.idx / steamPuffs.length) % 1);
          puff.mesh.visible = true;
          puff.mesh.position.set(-1.7 + Math.sin(p * 6 + puff.idx) * 0.25, 0.9 + p * 1.8, (puff.idx % 3 - 1) * 0.25);
          puff.mesh.scale.setScalar(0.5 + p * 1.3);
          puff.mesh.material.opacity = (1 - p) * 0.68;
        } else {
          puff.mesh.visible = false;
        }
      }
    } else if (crashKind === 'lights') {
      const flicker = Math.sin(elapsedSec * 19) * Math.cos(elapsedSec * 31) > -0.25;
      if (lampBulbMat) lampBulbMat.color.setHex(flicker ? 0xfde047 : 0x334155);
      if (lampLight) lampLight.intensity = flicker ? 5.6 : 0.6;

      const hitT = 0.56;
      const carX = t < hitT ? 4.4 - (t / hitT) * 5.2 : -0.8 + (t - hitT) * 0.25;
      carPivot.position.set(carX, 0, Math.sin(t * 6) * 0.25);
      carPivot.rotation.set(0, Math.sin(t * 6) * 0.14, 0);
      camera.position.set(0.25, 2.35, 7.6);
      camera.lookAt(-0.4, 1.05, 0);

      if (streetSignPivot) {
        if (t < hitT) {
          streetSignPivot.rotation.z = 0;
        } else {
          const a = (t - hitT) / (1 - hitT);
          streetSignPivot.rotation.z = 0.68 + Math.sin(a * 16) * 0.16 * Math.exp(-a * 3.5);
        }
      }
    } else {
      const carX = 4.6 - t * 9.2;
      const swayZ = Math.sin(t * Math.PI * 5.2) * 0.92;
      carPivot.position.set(carX, 0, swayZ);
      carPivot.rotation.set(0, Math.cos(t * Math.PI * 5.2) * 0.42, Math.sin(t * Math.PI * 5.2) * 0.08);
      camera.position.set(0.0, 2.55, 8.0);
      camera.lookAt(0, 0.72, 0);

      for (const c of cones) {
        if (carX < c.startX + 0.8) {
          const k = Math.min(1, (c.startX + 0.8 - carX) * 0.35);
          const dir = c.idx % 2 === 0 ? 1 : -1;
          c.group.position.set(
            c.startX - k * 2.2,
            Math.max(0, Math.sin(k * Math.PI) * 1.9),
            c.startZ + dir * k * 1.65,
          );
          c.group.rotation.set(k * 7, k * 5, dir * k * 8);
        } else {
          c.group.position.set(c.startX, 0, c.startZ);
          c.group.rotation.set(0, 0, 0);
        }
      }
    }
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj.isMesh) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }
    });
  }

  return { scene, camera, update, dispose };
}
