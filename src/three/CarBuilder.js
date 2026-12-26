import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { getChassis } from '../data/chassis.js';
import { getPartDef } from '../data/parts.js';
import {
  createRustPaintTexture,
  createPlateTexture,
  createPandaDoorTexture,
} from './textures.js';

function makeWheelMesh(radius, width, { openSpoke = false, rusted = false } = {}) {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x22201f, roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rusted ? 0x7b4c30 : 0xd9d6d0,
    roughness: rusted ? 0.85 : 0.28,
    metalness: rusted ? 0.2 : 0.82,
  });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  g.add(tire);

  if (!openSpoke) {
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 18),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    g.add(rim);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.032, 12),
      new THREE.MeshStandardMaterial({ color: rusted ? 0x4b2f1e : 0x52525b, roughness: 0.5, metalness: 0.6 }),
    );
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
  } else {
    // Open spoke alloy rim so brake disc & caliper are unmistakably visible behind it!
    const barrel = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.62, 0.028, 10, 24),
      rimMat,
    );
    barrel.rotation.y = Math.PI / 2;
    barrel.position.x = width * 0.45;
    g.add(barrel);

    const hubRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.29, radius * 0.29, width * 0.78, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3733, metalness: 0.72, roughness: 0.32 }),
    );
    hubRing.rotation.z = Math.PI / 2;
    hubRing.position.x = width * 0.08;
    g.add(hubRing);

    for (let i = 0; i < 5; i += 1) {
      const ang = (i * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, radius * 0.36, 0.048), rimMat);
      spoke.position.set(
        width * 0.44,
        Math.cos(ang) * radius * 0.44,
        Math.sin(ang) * radius * 0.44,
      );
      spoke.rotation.x = ang;
      g.add(spoke);
    }
  }

  return g;
}

function makePartMesh(meshKind, isRare) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x78350f,
    emissiveIntensity: 0.28,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.6, roughness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.25 });

  switch (meshKind) {
    case 'compressor': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.24, 0.26, 2, 0.03), metalMat);
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), darkMetal);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(0.05, 0, 0.15);
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 12, Math.PI), darkMetal);
      hose.position.set(-0.08, 0.12, 0);
      g.add(body, pulley, hose);
      break;
    }
    case 'motor': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.5, roughness: 0.35 }));
      body.rotation.z = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), metalMat);
      cap.position.set(0.14, 0.04, 0);
      g.add(body, cap);
      break;
    }
    case 'carbon_cover': {
      const panel = new THREE.Mesh(
        new RoundedBoxGeometry(0.56, 0.09, 0.42, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.28, metalness: 0.45 }),
      );
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.08), redMat);
      stripe.position.y = 0.05;
      g.add(panel, stripe);
      break;
    }
    case 'badge_silver':
    case 'badge_red':
    case 'badge_gtr':
    case 'badge_gold': {
      const mat =
        meshKind === 'badge_gold'
          ? goldMat
          : meshKind === 'badge_red' || meshKind === 'badge_gtr'
            ? redMat
            : metalMat;
      const plate = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.14, 0.05, 2, 0.02), mat);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.015, 8, 18),
        meshKind === 'badge_gold' ? goldMat : metalMat,
      );
      rim.position.z = 0.025;
      g.add(plate, rim);
      break;
    }
    case 'headlight': {
      const casing = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.16, 0.14, 3, 0.03),
        new THREE.MeshStandardMaterial({
          color: 0xfff3c4,
          emissive: 0xffd166,
          emissiveIntensity: 0.45,
          roughness: 0.18,
          metalness: 0.12,
        }),
      );
      const frame = new THREE.Mesh(
        new RoundedBoxGeometry(0.3, 0.18, 0.08, 2, 0.02),
        darkMetal,
      );
      frame.position.z = -0.04;
      g.add(frame, casing);
      break;
    }
    case 'lugnut': {
      const nut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.075, 6),
        new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.25 }),
      );
      nut.rotation.z = Math.PI / 2;
      g.add(nut);
      break;
    }
    case 'caliper': {
      // Chunky red brake caliper nestled on the brake disc
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.26, 0.18, 3, 0.03), redMat);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), darkMetal);
      pad.position.set(0.02, 0, 0);
      g.add(body, pad);
      break;
    }
    case 'muffler':
    case 'loud_pipe':
    case 'titanium_pipe':
    case 'sound_box': {
      const isTi = meshKind === 'titanium_pipe';
      const pipeMat = isTi
        ? new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.9, roughness: 0.18, emissive: 0x1d4ed8, emissiveIntensity: 0.22 })
        : meshKind === 'sound_box'
          ? new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.4 })
          : metalMat;
      const count = isTi ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 14), pipeMat);
        tip.rotation.z = Math.PI / 2;
        tip.position.set(0.08, 0, (i - (count - 1) / 2) * 0.16);
        g.add(tip);
      }
      if (meshKind === 'sound_box') {
        const box = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.24, 2, 0.02), redMat);
        box.position.set(-0.08, 0.02, 0);
        g.add(box);
      }
      break;
    }
    case 'stereo': {
      const head = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.16, 2, 0.02), darkMetal);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.09, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
      );
      screen.position.set(0, 0.01, 0.08);
      g.add(head, screen);
      break;
    }
    case 'paper_cup': {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.08, 14), darkMetal);
      holder.position.y = -0.05;
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.052, 0.18, 14),
        new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.72 }),
      );
      cup.position.y = 0.04;
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.064, 0.03, 14),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }),
      );
      stripe.position.y = 0.05;
      g.add(holder, cup, stripe);
      break;
    }
    case 'airbag': {
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.18, 0.1, 3, 0.03), new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.65 }));
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.02), redMat);
      badge.position.z = 0.05;
      g.add(pad, badge);
      break;
    }
    case 'steering_shaft': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 12), metalMat);
      shaft.rotation.x = Math.PI / 3;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12), redMat);
      g.add(shaft, collar);
      break;
    }
    case 'seatbelt': {
      const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 0.08, 2, 0.02), darkMetal);
      const release = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), redMat);
      release.position.y = 0.07;
      g.add(buckle, release);
      break;
    }
    case 'floor_mat': {
      const mat = new THREE.Mesh(
        new RoundedBoxGeometry(0.36, 0.04, 0.42, 2, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 }),
      );
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.44), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      trim.position.y = -0.01;
      g.add(trim, mat);
      break;
    }
    default: {
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(0.24, 0.16, 0.22, 2, 0.025),
        isRare ? goldMat : new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }),
      );
      g.add(box);
      break;
    }
  }

  // Subtle golden halo ring for rare collectibles
  if (isRare) {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.21, 20),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = -0.08;
    g.add(aura);
  }

  g.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return g;
}

/**
 * Builds one of the 7 starter cars with distinct 3D silhouettes & weathered rust paint.
 */
export function buildStarterChassis3D(chassis) {
  const m = chassis.model3d;
  const root = new THREE.Group();
  const bodyTex = createRustPaintTexture(m.basePaint, m.rustTint);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: bodyTex,
    roughness: 0.72,
    metalness: 0.18,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2c3c47,
    roughness: 0.16,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2e2925, roughness: 0.75 });

  // Lower chassis body
  const lower = new THREE.Mesh(
    new RoundedBoxGeometry(m.width, m.bodyHeight, m.length, 4, 0.1),
    bodyMat,
  );
  lower.position.y = m.rideHeight + m.bodyHeight * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  const cabinBaseY = m.rideHeight + m.bodyHeight;

  if (m.isConvertible) {
    // Open cockpit tub + seats + windshield + duct-taped folded soft top
    const tub = new THREE.Mesh(
      new THREE.BoxGeometry(m.width * 0.82, 0.16, m.cabinLength),
      new THREE.MeshStandardMaterial({ color: 0x452f24, roughness: 0.85 }),
    );
    tub.position.set(0, cabinBaseY - 0.04, m.cabinOffsetZ);
    root.add(tub);

    for (const sx of [-0.34, 0.34]) {
      const seatBack = new THREE.Mesh(
        new RoundedBoxGeometry(0.42, 0.42, 0.14, 2, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.78 }),
      );
      seatBack.position.set(sx, cabinBaseY + 0.18, m.cabinOffsetZ - 0.25);
      seatBack.rotation.x = -0.18;
      root.add(seatBack);
    }

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.88, 0.38, 0.08), glassMat);
    windshield.position.set(0, cabinBaseY + 0.18, m.cabinOffsetZ + m.cabinLength * 0.48);
    windshield.rotation.x = -0.45;
    root.add(windshield);

    // Taped rear soft top hump
    const softTop = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.86, 0.22, 0.56, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 }),
    );
    softTop.position.set(0, cabinBaseY + 0.1, m.cabinOffsetZ - m.cabinLength * 0.52);
    root.add(softTop);
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.04, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.6 }),
    );
    tape.position.set(0.12, cabinBaseY + 0.22, m.cabinOffsetZ - m.cabinLength * 0.5);
    tape.rotation.y = 0.25;
    root.add(tape);
  } else {
    // Solid cabin upper
    const cabin = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.9, m.cabinHeight, m.cabinLength, 4, 0.09),
      bodyMat,
    );
    cabin.position.set(0, cabinBaseY + m.cabinHeight * 0.44, m.cabinOffsetZ);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    root.add(cabin);

    // Window band
    const winBand = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.92, m.cabinHeight * 0.58, m.cabinLength * 0.86, 2, 0.03),
      glassMat,
    );
    winBand.position.set(0, cabinBaseY + m.cabinHeight * 0.48, m.cabinOffsetZ);
    root.add(winBand);
  }

  // Optional SUV / Van roof rack
  if (m.hasRoofRack) {
    const rackY = cabinBaseY + m.cabinHeight * 0.96;
    for (const rx of [-m.width * 0.34, m.width * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, m.cabinLength * 0.72), trimMat);
      rail.position.set(rx, rackY, m.cabinOffsetZ);
      root.add(rail);
    }
  }

  // Optional SUV rear spare tire
  if (m.hasRearSpare) {
    const spare = makeWheelMesh(m.wheelRadius * 0.85, 0.22, { rusted: true });
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, m.rideHeight + m.bodyHeight * 0.78, -m.length * 0.5 - 0.12);
    root.add(spare);
  }

  // Optional hatchback/coupe rear wing
  if (m.hasWing) {
    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.84, 0.06, 0.22, 2, 0.02),
      trimMat,
    );
    wing.position.set(0, cabinBaseY + (chassis.id === 'hatchback' ? m.cabinHeight * 0.9 : 0.22), -m.length * 0.44);
    wing.castShadow = true;
    root.add(wing);
  }

  // Bumpers, headlights, taillights, plates
  const fz = m.length * 0.5;
  for (const sx of [-m.width * 0.34, m.width * 0.34]) {
    const hl = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.15, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xca8a04, emissiveIntensity: 0.2, roughness: 0.35 }),
    );
    hl.position.set(sx, m.rideHeight + m.bodyHeight * 0.58, fz + 0.01);
    root.add(hl);

    const tl = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.13, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
    );
    tl.position.set(sx, m.rideHeight + m.bodyHeight * 0.58, -fz - 0.01);
    root.add(tl);
  }

  const plateFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.13),
    new THREE.MeshBasicMaterial({ map: createPlateTexture('HK 1997', false) }),
  );
  plateFront.position.set(0, m.rideHeight + 0.16, fz + 0.02);
  root.add(plateFront);

  const plateRear = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.13),
    new THREE.MeshBasicMaterial({ map: createPlateTexture('HK 1997', true) }),
  );
  plateRear.rotation.y = Math.PI;
  plateRear.position.set(0, m.rideHeight + 0.18, -fz - 0.02);
  root.add(plateRear);

  // 4 wheels
  const wx = m.width * 0.5 + 0.02;
  const wz = m.wheelBase * 0.5;
  for (const x of [-wx, wx]) {
    for (const z of [-wz, wz]) {
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth, { rusted: true });
      w.position.set(x, m.wheelRadius, z);
      root.add(w);
    }
  }

  return root;
}

/**
 * Builds the live customer car for Stage 1 first-person dismantling:
 * - Propped open hood revealing engine bay
 * - Swung-open right-side (+X) door revealing interior cabin
 * - Right-front open-spoke wheel revealing brake rotor, caliper, and 5 individual 3D lugnuts
 * - Raycastable interactive part meshes + generous invisible hit colliders
 */
export function buildCustomerCar3D(customerCar, shiftParts) {
  const chassis = getChassis(customerCar.chassisRef);
  const m = chassis.model3d;
  const root = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(customerCar.paint),
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x262321, roughness: 0.65, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x25323b, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.82 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.85 });

  const fz = m.length * 0.5;
  const wx = m.width * 0.5 + 0.02;
  const wz = m.wheelBase * 0.5;
  const bodyCenterY = m.rideHeight + m.bodyHeight * 0.5;
  const bodyTopY = m.rideHeight + m.bodyHeight;

  // Lower body shell
  const lower = new THREE.Mesh(
    new RoundedBoxGeometry(m.width, m.bodyHeight, m.length, 4, 0.08),
    paintMat,
  );
  lower.position.y = bodyCenterY;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  // Dark recessed engine bay interior tray under open hood
  const bayTray = new THREE.Mesh(
    new THREE.BoxGeometry(m.width * 0.78, 0.14, 0.76),
    new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.85 }),
  );
  bayTray.position.set(0, bodyTopY + 0.01, fz - 0.52);
  root.add(bayTray);

  // Engine block decorative cylinder beside removable part
  const engineBlock = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.24, 0.42, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x52525b, metalness: 0.68, roughness: 0.35 }),
  );
  engineBlock.position.set(-0.24, bodyTopY + 0.12, fz - 0.5);
  engineBlock.castShadow = true;
  root.add(engineBlock);

  // Propped-open hood pivoted at windshield edge
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, bodyTopY + 0.04, fz - 0.94);
  const hoodPanel = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.9, 3, 0.02),
    paintMat,
  );
  hoodPanel.position.set(0, 0.02, 0.45);
  hoodPanel.castShadow = true;
  hoodPivot.add(hoodPanel);
  hoodPivot.rotation.x = -0.82; // Opened high so engine bay is wide open!
  root.add(hoodPivot);

  // Hood prop rod
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6),
    new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.8 }),
  );
  rod.position.set(-m.width * 0.34, bodyTopY + 0.36, fz - 0.28);
  rod.rotation.x = 0.22;
  root.add(rod);

  // Upper cabin shell (left/back/roof open on +X side so player peeks directly inside!)
  const roofY = bodyTopY + m.cabinHeight;
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.86, 0.09, m.cabinLength * 0.92, 3, 0.03),
    paintMat,
  );
  roof.position.set(0, roofY, m.cabinOffsetZ);
  roof.castShadow = true;
  root.add(roof);

  // Left side window panel
  const leftWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, m.cabinHeight, m.cabinLength * 0.82),
    glassMat,
  );
  leftWin.position.set(-m.width * 0.41, bodyTopY + m.cabinHeight * 0.5, m.cabinOffsetZ);
  root.add(leftWin);

  // Windshield (slanted transparent)
  const ws = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.84, m.cabinHeight * 0.92, 0.05), glassMat);
  ws.position.set(0, bodyTopY + m.cabinHeight * 0.46, m.cabinOffsetZ + m.cabinLength * 0.44);
  ws.rotation.x = -0.45;
  root.add(ws);

  // Rear window
  const rw = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.84, m.cabinHeight * 0.86, 0.05), glassMat);
  rw.position.set(0, bodyTopY + m.cabinHeight * 0.44, m.cabinOffsetZ - m.cabinLength * 0.44);
  rw.rotation.x = 0.36;
  root.add(rw);

  // Interior floor, dashboard, seats, steering wheel
  const dash = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.78, 0.24, 0.44, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x2c2724, roughness: 0.72 }),
  );
  dash.position.set(0, bodyTopY + 0.14, m.cabinOffsetZ + m.cabinLength * 0.28);
  root.add(dash);

  for (const sx of [-0.34, 0.34]) {
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.44, 2, 0.04), interiorMat);
    seat.position.set(sx, bodyTopY + 0.04, m.cabinOffsetZ - 0.16);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.48, 0.12, 2, 0.04), interiorMat);
    back.position.set(sx, bodyTopY + 0.28, m.cabinOffsetZ - 0.34);
    back.rotation.x = -0.15;
    root.add(seat, back);
  }

  // Right-hand-drive steering wheel (HK!) on +X side
  const steerWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.025, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 }),
  );
  steerWheel.position.set(0.36, bodyTopY + 0.26, m.cabinOffsetZ + 0.16);
  steerWheel.rotation.x = -0.45;
  root.add(steerWheel);

  // Open right-side (+X) door swung out toward -Z so camera sees cabin completely!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(m.width * 0.5, bodyCenterY, m.cabinOffsetZ + 0.42);
  const doorPanel = new THREE.Mesh(
    new RoundedBoxGeometry(0.08, m.bodyHeight * 0.88, 0.92, 2, 0.02),
    customerCar.isPanda
      ? new THREE.MeshStandardMaterial({ map: createPandaDoorTexture(), roughness: 0.28 })
      : paintMat,
  );
  doorPanel.position.set(0, 0, -0.46);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);
  doorPivot.rotation.y = -1.08; // Swung wide outward (+X) away from cabin camera!
  root.add(doorPivot);

  // Panda black lower skirt for AE86
  if (customerCar.isPanda) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(m.width + 0.02, 0.16, m.length + 0.01),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4 }),
    );
    skirt.position.y = m.rideHeight + 0.08;
    root.add(skirt);
  }

  // Exotic spoiler for Ferrari
  if (customerCar.isExotic || m.hasWing) {
    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.24, 2, 0.02),
      customerCar.isExotic ? paintMat : trimMat,
    );
    wing.position.set(0, bodyTopY + 0.34, -fz + 0.16);
    wing.castShadow = true;
    root.add(wing);
  }

  // Front & rear HK license plates matching car data!
  const plateFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.13),
    new THREE.MeshBasicMaterial({ map: createPlateTexture(customerCar.plateText, false) }),
  );
  plateFront.position.set(0, m.rideHeight + 0.14, fz + 0.02);
  root.add(plateFront);

  const plateRear = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.13),
    new THREE.MeshBasicMaterial({ map: createPlateTexture(customerCar.plateText, true) }),
  );
  plateRear.rotation.y = Math.PI;
  plateRear.position.set(0, m.rideHeight + 0.18, -fz - 0.02);
  root.add(plateRear);

  // 3 regular wheels + 1 special open-spoke interactive Front-Right wheel (+X, +wz)
  for (const x of [-wx, wx]) {
    for (const z of [-wz, wz]) {
      if (x === wx && z === wz) continue;
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth, { openSpoke: false });
      w.position.set(x, m.wheelRadius, z);
      root.add(w);
    }
  }

  // Special interactive Front-Right (+X, +wz) wheel group (can wobble when lugnuts >= 2!)
  const frontWheelGroup = new THREE.Group();
  frontWheelGroup.position.set(wx, m.wheelRadius, wz);
  const frontWheelMesh = makeWheelMesh(m.wheelRadius, m.wheelWidth, { openSpoke: true });
  frontWheelGroup.add(frontWheelMesh);

  // Metallic brake rotor disc visible inside open spokes
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(m.wheelRadius * 0.56, m.wheelRadius * 0.56, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.85, roughness: 0.3 }),
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.05;
  frontWheelGroup.add(rotor);
  root.add(frontWheelGroup);

  // ===== Build Interactive Removable 3D Parts & Generous Hit Colliders =====
  const partEntries = []; // { slotIndex, lugnutIndex, viewZone, meshGroup, collider, basePos, baseScale, isRare, removed }

  const slotWorldOffsets = {
    engine_bay: { pos: new THREE.Vector3(0.26, bodyTopY + 0.22, fz - 0.48), colSize: [0.58, 0.46, 0.52] },
    front_badge: { pos: new THREE.Vector3(0, m.rideHeight + m.bodyHeight * 0.62, fz + 0.07), colSize: [0.46, 0.34, 0.28] },
    headlight_l: { pos: new THREE.Vector3(-m.width * 0.36, m.rideHeight + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.52, 0.38, 0.32] },
    headlight_r: { pos: new THREE.Vector3(m.width * 0.36, m.rideHeight + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.52, 0.38, 0.32] },
    exhaust_pipe: { pos: new THREE.Vector3(wx + 0.04, m.rideHeight * 0.58, wz - 0.85), colSize: [0.56, 0.34, 0.52] },
    dash_item: { pos: new THREE.Vector3(0.02, bodyTopY + 0.34, m.cabinOffsetZ + m.cabinLength * 0.26), colSize: [0.48, 0.38, 0.4] },
    cabin_safety: { pos: new THREE.Vector3(0.36, bodyTopY + 0.3, m.cabinOffsetZ + 0.14), colSize: [0.42, 0.42, 0.36] },
    cabin_floor: { pos: new THREE.Vector3(0.26, bodyTopY + 0.02, m.cabinOffsetZ + 0.02), colSize: [0.48, 0.26, 0.48] },
  };

  for (const slot of shiftParts) {
    const def = getPartDef(slot.partId);
    if (!def) continue;

    if (def.hiddenCategory === 'limit_lugnut') {
      // 5 individual protruding hexagonal lugnuts on the Front-Right wheel hub!
      for (let i = 0; i < 5; i += 1) {
        const ang = (i * Math.PI * 2) / 5 + 0.25;
        const rBolt = m.wheelRadius * 0.25;
        const meshGroup = makePartMesh('lugnut', false);
        const localPos = new THREE.Vector3(m.wheelWidth * 0.54, Math.cos(ang) * rBolt, Math.sin(ang) * rBolt);
        meshGroup.position.copy(localPos);

        const collider = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 10),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        collider.position.copy(localPos);
        collider.userData = {
          partSlotIndex: slot.slotIndex,
          partId: slot.partId,
          lugnutIndex: i,
          viewZone: 'wheel',
        };
        frontWheelGroup.add(meshGroup, collider);

        partEntries.push({
          slotIndex: slot.slotIndex,
          lugnutIndex: i,
          viewZone: 'wheel',
          meshGroup,
          collider,
          basePos: localPos.clone(),
          baseScale: 1,
          isRare: false,
          removed: false,
          holding: false,
        });
      }
      continue;
    }

    if (def.slotKey === 'brake_caliper') {
      const localPos = new THREE.Vector3(0.11, 0.14, 0.16);
      const meshGroup = makePartMesh(def.meshKind, false);
      meshGroup.position.copy(localPos);
      const collider = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.3),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      collider.position.copy(localPos);
      collider.userData = {
        partSlotIndex: slot.slotIndex,
        partId: slot.partId,
        lugnutIndex: null,
        viewZone: 'wheel',
      };
      frontWheelGroup.add(meshGroup, collider);

      partEntries.push({
        slotIndex: slot.slotIndex,
        lugnutIndex: null,
        viewZone: 'wheel',
        meshGroup,
        collider,
        basePos: localPos.clone(),
        baseScale: 1,
        isRare: false,
        removed: false,
        holding: false,
      });
      continue;
    }

    const cfg = slotWorldOffsets[def.slotKey];
    if (!cfg) continue;

    const meshGroup = makePartMesh(def.meshKind, def.isRare);
    meshGroup.position.copy(cfg.pos);

    const collider = new THREE.Mesh(
      new THREE.BoxGeometry(...cfg.colSize),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    collider.position.copy(cfg.pos);
    collider.userData = {
      partSlotIndex: slot.slotIndex,
      partId: slot.partId,
      lugnutIndex: null,
      viewZone: def.viewZone,
    };

    root.add(meshGroup, collider);

    partEntries.push({
      slotIndex: slot.slotIndex,
      lugnutIndex: null,
      viewZone: def.viewZone,
      meshGroup,
      collider,
      basePos: cfg.pos.clone(),
      baseScale: 1,
      isRare: Boolean(def.isRare),
      removed: false,
      holding: false,
    });
  }

  let wheelWobble = false;

  function findEntry(slotIndex, lugnutIndex = null) {
    return partEntries.find(
      (e) => e.slotIndex === slotIndex && e.lugnutIndex === lugnutIndex,
    );
  }

  function getInteractableColliders(viewZone) {
    const active = partEntries.filter((e) => !e.removed);
    if (!viewZone || viewZone === 'customer') return [];
    return active.filter((e) => e.viewZone === viewZone).map((e) => e.collider);
  }

  function setPartHolding(slotIndex, lugnutIndex, isHolding) {
    for (const e of partEntries) {
      e.holding = isHolding && e.slotIndex === slotIndex && e.lugnutIndex === lugnutIndex;
      if (!e.holding && !e.removed) {
        e.meshGroup.position.copy(e.basePos);
        e.meshGroup.scale.setScalar(e.baseScale);
      }
    }
  }

  function detachPart(slotIndex, lugnutIndex = null) {
    const entry = findEntry(slotIndex, lugnutIndex);
    if (!entry || entry.removed) return null;
    entry.removed = true;
    entry.holding = false;

    const worldPos = new THREE.Vector3();
    entry.meshGroup.getWorldPosition(worldPos);
    const clone = entry.meshGroup.clone(true);
    clone.position.copy(worldPos);

    entry.meshGroup.visible = false;
    entry.collider.visible = false;
    return { worldPos, clone };
  }

  function getPartWorldPos(slotIndex, lugnutIndex = null) {
    const entry = findEntry(slotIndex, lugnutIndex);
    if (!entry) return null;
    const out = new THREE.Vector3();
    entry.meshGroup.getWorldPosition(out);
    return out;
  }

  function setWheelWobble(enabled) {
    wheelWobble = Boolean(enabled);
    if (!wheelWobble) {
      frontWheelGroup.rotation.set(0, 0, 0);
    }
  }

  function update(dt, elapsedSec) {
    for (const e of partEntries) {
      if (e.removed) continue;
      if (e.holding) {
        e.meshGroup.position.set(
          e.basePos.x + (Math.random() - 0.5) * 0.025,
          e.basePos.y + (Math.random() - 0.5) * 0.025,
          e.basePos.z + (Math.random() - 0.5) * 0.025,
        );
        e.meshGroup.scale.setScalar(1.14);
      } else {
        // Gentle toy-like breathing highlight pulse (no safe/fatal spoilers!)
        const pulse = 1 + Math.sin(elapsedSec * (e.isRare ? 5.2 : 2.8) + e.slotIndex) * (e.isRare ? 0.09 : 0.035);
        e.meshGroup.scale.setScalar(pulse);
      }
    }

    if (wheelWobble) {
      frontWheelGroup.rotation.z = -0.14 + Math.sin(elapsedSec * 16) * 0.07;
      frontWheelGroup.rotation.y = Math.sin(elapsedSec * 12) * 0.06;
    }
  }

  return {
    group: root,
    getInteractableColliders,
    setPartHolding,
    detachPart,
    getPartWorldPos,
    setWheelWobble,
    update,
  };
}
