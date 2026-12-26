import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { getChassis } from '../data/chassis.js';
import { getPartDef, getRepairTaskDef } from '../data/parts.js';
import { createPlateTexture, createPandaDoorTexture } from './textures.js';

function makeWheelMesh(radius, width, { openSpoke = false } = {}) {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x202020, roughness: 0.9, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e4e8,
    roughness: 0.22,
    metalness: 0.86,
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
      new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.032, 12),
      new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.35, metalness: 0.72 }),
    );
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
  } else {
    const barrel = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.62, 0.028, 10, 24),
      rimMat,
    );
    barrel.rotation.y = Math.PI / 2;
    barrel.position.x = width * 0.45;
    g.add(barrel);

    const hubRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.29, radius * 0.29, width * 0.78, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3733, metalness: 0.75, roughness: 0.28 }),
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
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.26 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.62, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.22 });

  switch (meshKind) {
    case 'compressor': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.24, 0.26, 2, 0.03), metalMat);
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), darkMetal);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(0.05, 0, 0.15);
      g.add(body, pulley);
      break;
    }
    case 'motor': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.5, roughness: 0.32 }));
      body.rotation.z = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), metalMat);
      cap.position.set(0.14, 0.04, 0);
      g.add(body, cap);
      break;
    }
    case 'carbon_cover': {
      const panel = new THREE.Mesh(
        new RoundedBoxGeometry(0.5, 0.09, 0.38, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.25, metalness: 0.48 }),
      );
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.08), redMat);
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
          color: 0xfff8dc,
          emissive: 0xffd166,
          emissiveIntensity: 0.42,
          roughness: 0.16,
          metalness: 0.12,
        }),
      );
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.18, 0.08, 2, 0.02), darkMetal);
      frame.position.z = -0.04;
      g.add(frame, casing);
      break;
    }
    case 'lugnut': {
      const nut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.075, 6),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.24 }),
      );
      nut.rotation.z = Math.PI / 2;
      g.add(nut);
      break;
    }
    case 'caliper': {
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
        ? new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.9, roughness: 0.16, emissive: 0x1d4ed8, emissiveIntensity: 0.22 })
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
        new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.7 }),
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
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.18, 0.1, 3, 0.03), new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.6 }));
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
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 }),
      );
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.44), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      trim.position.y = -0.01;
      g.add(trim, mat);
      break;
    }
    default: {
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(0.24, 0.16, 0.22, 2, 0.025),
        isRare ? goldMat : new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 }),
      );
      g.add(box);
      break;
    }
  }

  if (isRare) {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.23, 20),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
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

function makeRepairMesh(taskDef) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.35,
    metalness: 0.18,
    emissive: 0x14532d,
    emissiveIntensity: 0.35,
  });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 });

  if (taskDef.id === 'radiator_steam') {
    const rad = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.28, 0.16, 2, 0.02), bodyMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), baseMat);
    cap.position.y = 0.16;
    g.add(rad, cap);
  } else if (taskDef.id === 'battery_spark') {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.24, 0.24, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
    const plus = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    plus.position.set(-0.08, 0.15, 0);
    const minus = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), baseMat);
    minus.position.set(0.08, 0.15, 0);
    g.add(box, plus, minus);
  } else if (taskDef.id === 'oil_hose_leak') {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 18, Math.PI * 1.2), bodyMat);
    hose.rotation.y = Math.PI / 2;
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), baseMat);
    clamp.position.set(0, 0.12, 0);
    g.add(hose, clamp);
  } else {
    const fuse = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 0.14, 2, 0.02), bodyMat);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), baseMat);
    cover.position.z = 0.07;
    g.add(fuse, cover);
  }

  // Green pulsing ring halo under broken repair spot
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.26, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.11;
  ring.name = 'repair_ring';
  g.add(ring);

  g.userData.baseMat = baseMat;
  return g;
}

/**
 * Builds one of the 7 clean glossy OEM stock starter cars (zero rust, zero stains, zero duct tape!).
 */
export function buildStarterChassis3D(chassis) {
  const m = chassis.model3d;
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(m.basePaint),
    roughness: 0.22,
    metalness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.11,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x243442,
    roughness: 0.12,
    metalness: 0.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x232326, roughness: 0.55, metalness: 0.25 });

  // Lower glossy body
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
    // Clean open cockpit + tan leather seats + tidy folded charcoal canvas roof (no duct tape!)
    const tub = new THREE.Mesh(
      new THREE.BoxGeometry(m.width * 0.82, 0.16, m.cabinLength),
      new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.8 }),
    );
    tub.position.set(0, cabinBaseY - 0.04, m.cabinOffsetZ);
    root.add(tub);

    for (const sx of [-0.34, 0.34]) {
      const seatBack = new THREE.Mesh(
        new RoundedBoxGeometry(0.42, 0.42, 0.14, 2, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x8b4f24, roughness: 0.68 }),
      );
      seatBack.position.set(sx, cabinBaseY + 0.18, m.cabinOffsetZ - 0.25);
      seatBack.rotation.x = -0.18;
      root.add(seatBack);
    }

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.88, 0.38, 0.08), glassMat);
    windshield.position.set(0, cabinBaseY + 0.18, m.cabinOffsetZ + m.cabinLength * 0.48);
    windshield.rotation.x = -0.45;
    root.add(windshield);

    const softTop = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.86, 0.2, 0.5, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x2d2f34, roughness: 0.82 }),
    );
    softTop.position.set(0, cabinBaseY + 0.1, m.cabinOffsetZ - m.cabinLength * 0.52);
    root.add(softTop);
  } else {
    const cabin = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.9, m.cabinHeight, m.cabinLength, 4, 0.09),
      bodyMat,
    );
    cabin.position.set(0, cabinBaseY + m.cabinHeight * 0.44, m.cabinOffsetZ);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    root.add(cabin);

    const winBand = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.92, m.cabinHeight * 0.58, m.cabinLength * 0.86, 2, 0.03),
      glassMat,
    );
    winBand.position.set(0, cabinBaseY + m.cabinHeight * 0.48, m.cabinOffsetZ);
    root.add(winBand);
  }

  if (m.hasRoofRack) {
    const rackY = cabinBaseY + m.cabinHeight * 0.96;
    for (const rx of [-m.width * 0.34, m.width * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, m.cabinLength * 0.72), trimMat);
      rail.position.set(rx, rackY, m.cabinOffsetZ);
      root.add(rail);
    }
  }

  if (m.hasRearSpare) {
    const spare = makeWheelMesh(m.wheelRadius * 0.85, 0.22);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, m.rideHeight + m.bodyHeight * 0.78, -m.length * 0.5 - 0.12);
    root.add(spare);
  }

  if (m.hasWing) {
    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.84, 0.06, 0.22, 2, 0.02),
      trimMat,
    );
    wing.position.set(0, cabinBaseY + (chassis.id === 'hatchback' ? m.cabinHeight * 0.9 : 0.22), -m.length * 0.44);
    wing.castShadow = true;
    root.add(wing);
  }

  const fz = m.length * 0.5;
  for (const sx of [-m.width * 0.34, m.width * 0.34]) {
    const hl = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.15, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd166, emissiveIntensity: 0.22, roughness: 0.2 }),
    );
    hl.position.set(sx, m.rideHeight + m.bodyHeight * 0.58, fz + 0.01);
    root.add(hl);

    const tl = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, 0.13, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }),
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

  const wx = m.width * 0.5 + 0.02;
  const wz = m.wheelBase * 0.5;
  for (const x of [-wx, wx]) {
    for (const z of [-wz, wz]) {
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth);
      w.position.set(x, m.wheelRadius, z);
      root.add(w);
    }
  }

  return root;
}

/**
 * Builds the glossy customer car with:
 * - Propped open hood + engine bay (stealable part + broken repair part!)
 * - Swung-open outward (+X) door + cabin (stealable parts + broken repair part!)
 * - Open-spoke front-right wheel (5 individual lugnuts + caliper + rear oil-hose repair!)
 * - Animated 3D steam/spark/oil particles emerging from unfinished repair spots!
 */
export function buildCustomerCar3D(customerCar, shiftParts, shiftRepairs = []) {
  const chassis = getChassis(customerCar.chassisRef);
  const m = chassis.model3d;
  const root = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(customerCar.paint),
    roughness: 0.2,
    metalness: 0.2,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x262321, roughness: 0.58, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x25323b, roughness: 0.12, metalness: 0.62, transparent: true, opacity: 0.8 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.82 });

  const fz = m.length * 0.5;
  const wx = m.width * 0.5 + 0.02;
  const wz = m.wheelBase * 0.5;
  const bodyCenterY = m.rideHeight + m.bodyHeight * 0.5;
  const bodyTopY = m.rideHeight + m.bodyHeight;

  const lower = new THREE.Mesh(
    new RoundedBoxGeometry(m.width, m.bodyHeight, m.length, 4, 0.08),
    paintMat,
  );
  lower.position.y = bodyCenterY;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  // Engine bay recessed tray
  const bayTray = new THREE.Mesh(
    new THREE.BoxGeometry(m.width * 0.8, 0.14, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.82 }),
  );
  bayTray.position.set(0, bodyTopY + 0.01, fz - 0.5);
  root.add(bayTray);

  // Hood pivoted wide open
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, bodyTopY + 0.04, fz - 0.94);
  const hoodPanel = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.9, 3, 0.02),
    paintMat,
  );
  hoodPanel.position.set(0, 0.02, 0.45);
  hoodPanel.castShadow = true;
  hoodPivot.add(hoodPanel);
  hoodPivot.rotation.x = -0.9;
  root.add(hoodPivot);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.78, 6),
    new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.8 }),
  );
  rod.position.set(-m.width * 0.36, bodyTopY + 0.38, fz - 0.28);
  rod.rotation.x = 0.25;
  root.add(rod);

  // Cabin upper shell
  const roofY = bodyTopY + m.cabinHeight;
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.86, 0.09, m.cabinLength * 0.92, 3, 0.03),
    paintMat,
  );
  roof.position.set(0, roofY, m.cabinOffsetZ);
  roof.castShadow = true;
  root.add(roof);

  const leftWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, m.cabinHeight, m.cabinLength * 0.82), glassMat);
  leftWin.position.set(-m.width * 0.41, bodyTopY + m.cabinHeight * 0.5, m.cabinOffsetZ);
  root.add(leftWin);

  const ws = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.84, m.cabinHeight * 0.92, 0.05), glassMat);
  ws.position.set(0, bodyTopY + m.cabinHeight * 0.46, m.cabinOffsetZ + m.cabinLength * 0.44);
  ws.rotation.x = -0.45;
  root.add(ws);

  const rw = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.84, m.cabinHeight * 0.86, 0.05), glassMat);
  rw.position.set(0, bodyTopY + m.cabinHeight * 0.44, m.cabinOffsetZ - m.cabinLength * 0.44);
  rw.rotation.x = 0.36;
  root.add(rw);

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

  const steerWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.025, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 }),
  );
  steerWheel.position.set(0.36, bodyTopY + 0.26, m.cabinOffsetZ + 0.16);
  steerWheel.rotation.x = -0.45;
  root.add(steerWheel);

  // Outward swung (+X) driver door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(m.width * 0.5, bodyCenterY, m.cabinOffsetZ + 0.42);
  const doorPanel = new THREE.Mesh(
    new RoundedBoxGeometry(0.08, m.bodyHeight * 0.88, 0.92, 2, 0.02),
    customerCar.isPanda
      ? new THREE.MeshStandardMaterial({ map: createPandaDoorTexture(), roughness: 0.26 })
      : paintMat,
  );
  doorPanel.position.set(0, 0, -0.46);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);
  doorPivot.rotation.y = -1.08;
  root.add(doorPivot);

  if (customerCar.isPanda) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(m.width + 0.02, 0.16, m.length + 0.01),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4 }),
    );
    skirt.position.y = m.rideHeight + 0.08;
    root.add(skirt);
  }

  if (customerCar.isExotic || m.hasWing) {
    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.24, 2, 0.02),
      customerCar.isExotic ? paintMat : trimMat,
    );
    wing.position.set(0, bodyTopY + 0.34, -fz + 0.16);
    wing.castShadow = true;
    root.add(wing);
  }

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

  // Wheels
  for (const x of [-wx, wx]) {
    for (const z of [-wz, wz]) {
      if (x === wx && z === wz) continue;
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth);
      w.position.set(x, m.wheelRadius, z);
      root.add(w);
    }
  }

  const frontWheelGroup = new THREE.Group();
  frontWheelGroup.position.set(wx, m.wheelRadius, wz);
  frontWheelGroup.add(makeWheelMesh(m.wheelRadius, m.wheelWidth, { openSpoke: true }));
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(m.wheelRadius * 0.56, m.wheelRadius * 0.56, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.85, roughness: 0.28 }),
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.05;
  frontWheelGroup.add(rotor);
  root.add(frontWheelGroup);

  // ===== Stealable Parts (non-overlapping with repair tasks!) =====
  const partEntries = [];
  const slotWorldOffsets = {
    engine_bay: { pos: new THREE.Vector3(0.36, bodyTopY + 0.22, fz - 0.54), colSize: [0.54, 0.44, 0.5] },
    front_badge: { pos: new THREE.Vector3(0, m.rideHeight + m.bodyHeight * 0.62, fz + 0.07), colSize: [0.46, 0.34, 0.28] },
    headlight_l: { pos: new THREE.Vector3(-m.width * 0.36, m.rideHeight + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.52, 0.38, 0.32] },
    headlight_r: { pos: new THREE.Vector3(m.width * 0.36, m.rideHeight + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.52, 0.38, 0.32] },
    exhaust_pipe: { pos: new THREE.Vector3(wx + 0.04, m.rideHeight * 0.6, wz - 1.06), colSize: [0.56, 0.34, 0.52] },
    dash_item: { pos: new THREE.Vector3(-0.08, bodyTopY + 0.34, m.cabinOffsetZ + m.cabinLength * 0.26), colSize: [0.46, 0.36, 0.38] },
    cabin_safety: { pos: new THREE.Vector3(0.36, bodyTopY + 0.32, m.cabinOffsetZ + 0.12), colSize: [0.4, 0.4, 0.34] },
    cabin_floor: { pos: new THREE.Vector3(0.14, bodyTopY + 0.02, m.cabinOffsetZ - 0.16), colSize: [0.46, 0.26, 0.46] },
  };

  for (const slot of shiftParts) {
    const def = getPartDef(slot.partId);
    if (!def) continue;

    if (def.hiddenCategory === 'limit_lugnut') {
      for (let i = 0; i < 5; i += 1) {
        const ang = (i * Math.PI * 2) / 5 + 0.25;
        const rBolt = m.wheelRadius * 0.25;
        const meshGroup = makePartMesh('lugnut', false);
        const localPos = new THREE.Vector3(m.wheelWidth * 0.54, Math.cos(ang) * rBolt, Math.sin(ang) * rBolt);
        meshGroup.position.copy(localPos);

        const collider = new THREE.Mesh(
          new THREE.SphereGeometry(0.115, 10, 10),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        collider.position.copy(localPos);
        collider.userData = {
          kind: 'steal',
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
        kind: 'steal',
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
      kind: 'steal',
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
      isRare: Boolean(def.isRare),
      removed: false,
      holding: false,
    });
  }

  // ===== Legitimate Broken Repair Tasks (Steam / Spark / Oil!) =====
  const repairOffsets = {
    repair_engine: { pos: new THREE.Vector3(-0.34, bodyTopY + 0.24, fz - 0.36), colSize: [0.56, 0.5, 0.5] },
    repair_wheel: { pos: new THREE.Vector3(wx + 0.14, m.rideHeight + 0.24, wz - 0.54), colSize: [0.46, 0.44, 0.46] },
    repair_cabin: { pos: new THREE.Vector3(0.42, bodyTopY + 0.08, m.cabinOffsetZ + m.cabinLength * 0.28), colSize: [0.46, 0.38, 0.4] },
  };

  const repairEntries = [];
  const repairFx = [];

  for (const rep of shiftRepairs) {
    const def = getRepairTaskDef(rep.taskId);
    if (!def) continue;
    const cfg = repairOffsets[def.slotKey];
    if (!cfg) continue;

    const meshGroup = makeRepairMesh(def);
    meshGroup.position.copy(cfg.pos);
    const collider = new THREE.Mesh(
      new THREE.BoxGeometry(...cfg.colSize),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    collider.position.copy(cfg.pos);
    collider.userData = {
      kind: 'repair',
      repairIndex: rep.repairIndex,
      taskId: rep.taskId,
      viewZone: def.viewZone,
    };
    root.add(meshGroup, collider);

    repairEntries.push({
      repairIndex: rep.repairIndex,
      taskId: rep.taskId,
      def,
      viewZone: def.viewZone,
      meshGroup,
      collider,
      basePos: cfg.pos.clone(),
      fixed: Boolean(rep.fixed),
      holding: false,
      fxTimer: 0,
    });
  }

  let wheelWobble = false;

  function findPart(slotIndex, lugnutIndex = null) {
    return partEntries.find((e) => e.slotIndex === slotIndex && e.lugnutIndex === lugnutIndex);
  }

  function findRepair(repairIndex) {
    return repairEntries.find((e) => e.repairIndex === repairIndex);
  }

  function getInteractableColliders(viewZone) {
    const out = [];
    for (const r of repairEntries) {
      if (!r.fixed && r.viewZone === viewZone) out.push(r.collider);
    }
    for (const e of partEntries) {
      if (!e.removed && e.viewZone === viewZone) out.push(e.collider);
    }
    return out;
  }

  function setPartHolding(slotIndex, lugnutIndex, isHolding) {
    for (const e of partEntries) {
      e.holding = isHolding && e.slotIndex === slotIndex && e.lugnutIndex === lugnutIndex;
      if (!e.holding && !e.removed) {
        e.meshGroup.position.copy(e.basePos);
        e.meshGroup.scale.setScalar(1);
      }
    }
  }

  function setRepairHolding(repairIndex, isHolding) {
    for (const r of repairEntries) {
      r.holding = isHolding && r.repairIndex === repairIndex;
      if (!r.holding) {
        r.meshGroup.position.copy(r.basePos);
      }
    }
  }

  function markRepairFixed(repairIndex) {
    const r = findRepair(repairIndex);
    if (!r) return null;
    r.fixed = true;
    r.holding = false;
    r.meshGroup.position.copy(r.basePos);
    const ring = r.meshGroup.getObjectByName('repair_ring');
    if (ring) ring.visible = false;
    if (r.meshGroup.userData.baseMat) {
      r.meshGroup.userData.baseMat.emissiveIntensity = 0.08;
    }
    const worldPos = new THREE.Vector3();
    r.meshGroup.getWorldPosition(worldPos);
    return worldPos;
  }

  function detachPart(slotIndex, lugnutIndex = null) {
    const entry = findPart(slotIndex, lugnutIndex);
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
    const entry = findPart(slotIndex, lugnutIndex);
    if (!entry) return null;
    const out = new THREE.Vector3();
    entry.meshGroup.getWorldPosition(out);
    return out;
  }

  function getRepairWorldPos(repairIndex) {
    const r = findRepair(repairIndex);
    if (!r) return null;
    const out = new THREE.Vector3();
    r.meshGroup.getWorldPosition(out);
    return out;
  }

  function getActiveRepairEntries(viewZone) {
    return repairEntries
      .filter((r) => !r.fixed && r.viewZone === viewZone)
      .map((r) => {
        const pos = new THREE.Vector3();
        r.meshGroup.getWorldPosition(pos);
        pos.y += 0.34;
        return { repairIndex: r.repairIndex, name: r.def.name, worldPos: pos };
      });
  }

  function setWheelWobble(enabled) {
    wheelWobble = Boolean(enabled);
    if (!wheelWobble) {
      frontWheelGroup.rotation.set(0, 0, 0);
    }
  }

  function spawnRepairParticle(entry) {
    const fxKind = entry.def.fxKind;
    let mesh;
    let vel;
    let maxLife = 0.9;
    if (fxKind === 'steam') {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.85 + Math.random() * 0.35, (Math.random() - 0.5) * 0.25);
      maxLife = 1.05;
    } else if (fxKind === 'spark') {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.045, 0.045),
        new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xfacc15 : 0x38bdf8 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 1.4);
      maxLife = 0.42;
    } else {
      // Oil drip + light puff
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x1c1917 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 0.2, -0.35, (Math.random() - 0.5) * 0.2);
      maxLife = 0.7;
    }
    mesh.position.copy(entry.basePos).add(new THREE.Vector3((Math.random() - 0.5) * 0.12, 0.14, (Math.random() - 0.5) * 0.12));
    root.add(mesh);
    repairFx.push({ mesh, vel, life: maxLife, maxLife, fxKind });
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
        const pulse = 1 + Math.sin(elapsedSec * (e.isRare ? 5.2 : 2.8) + e.slotIndex) * (e.isRare ? 0.09 : 0.035);
        e.meshGroup.scale.setScalar(pulse);
      }
    }

    for (const r of repairEntries) {
      if (r.fixed) continue;
      const ring = r.meshGroup.getObjectByName('repair_ring');
      if (ring) {
        const s = 1 + Math.sin(elapsedSec * 5.2 + r.repairIndex) * 0.18;
        ring.scale.setScalar(s);
      }
      if (r.holding) {
        r.meshGroup.position.set(
          r.basePos.x + (Math.random() - 0.5) * 0.02,
          r.basePos.y + (Math.random() - 0.5) * 0.02,
          r.basePos.z + (Math.random() - 0.5) * 0.02,
        );
      }
      r.fxTimer -= dt;
      if (r.fxTimer <= 0) {
        r.fxTimer = r.def.fxKind === 'spark' ? 0.16 : 0.24;
        spawnRepairParticle(r);
      }
    }

    for (let i = repairFx.length - 1; i >= 0; i -= 1) {
      const fx = repairFx[i];
      fx.life -= dt;
      if (fx.fxKind === 'spark') fx.vel.y -= 3.8 * dt;
      if (fx.fxKind === 'oil') fx.vel.y -= 2.4 * dt;
      fx.mesh.position.addScaledVector(fx.vel, dt);
      const t = Math.max(0, fx.life / fx.maxLife);
      if (fx.fxKind === 'steam') {
        fx.mesh.scale.setScalar(1 + (1 - t) * 1.1);
        fx.mesh.material.opacity = t * 0.65;
      } else {
        fx.mesh.scale.setScalar(Math.max(0.05, t));
      }
      if (fx.life <= 0) {
        root.remove(fx.mesh);
        repairFx.splice(i, 1);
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
    setRepairHolding,
    markRepairFixed,
    detachPart,
    getPartWorldPos,
    getRepairWorldPos,
    getActiveRepairEntries,
    setWheelWobble,
    update,
  };
}
