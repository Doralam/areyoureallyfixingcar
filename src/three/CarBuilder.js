import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { getChassis } from '../data/chassis.js';
import { getModItem } from '../data/mods.js';
import { getPartDef, getRepairTaskDef } from '../data/parts.js';
import {
  createPlateTexture,
  createGoldPlateTexture,
  createPandaDoorTexture,
  createRwbBagTexture,
  createCarbonWeaveTexture,
  createCardboardTexture,
  createDriftStitchTexture,
  createDecalTexture,
  createLogoCanvasTexture,
  createSrsTexture,
  createBrakeWarningTexture,
  createSteeringMarkTexture,
  createPressButtonTexture,
  createFakeBadgeTexture,
} from './textures.js';

/**
 * Builds a smooth beveled side-profile extruded geometry facing +Z, centered on X=0.
 * points: array of [zCoord, yCoord] going counter-clockwise starting from rear-bottom.
 */
function createProfileGeometry(points, totalWidth, { bevelThickness = 0.1, bevelSize = 0.08, bevelSegments = 3 } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.1, totalWidth - bevelThickness * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  geom.translate(0, 0, -innerDepth / 2);
  geom.rotateY(-Math.PI / 2); // +X_2D -> +Z_3D (front nose)
  geom.computeVertexNormals();

  // Normal-based box-projected UVs so patterned paints (RWB bag plaid / carbon weave) never stretch across extruded sides
  const posAttr = geom.attributes.position;
  const normAttr = geom.attributes.normal;
  const uvAttr = geom.attributes.uv;
  if (posAttr && normAttr && uvAttr) {
    const uvScale = 0.52;
    for (let i = 0; i < posAttr.count; i += 1) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const pz = posAttr.getZ(i);
      const ax = Math.abs(normAttr.getX(i));
      const ay = Math.abs(normAttr.getY(i));
      const az = Math.abs(normAttr.getZ(i));
      if (ax >= ay && ax >= az) {
        uvAttr.setXY(i, pz * uvScale, py * uvScale);
      } else if (ay >= ax && ay >= az) {
        uvAttr.setXY(i, px * uvScale, pz * uvScale);
      } else {
        uvAttr.setXY(i, px * uvScale, py * uvScale);
      }
    }
    uvAttr.needsUpdate = true;
  }

  return geom;
}

function makeWindowGlassMaterial({ opacity = 0.96 } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x1e405a,
    emissive: 0x10283c,
    emissiveIntensity: 0.36,
    roughness: 0.06,
    metalness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: opacity < 0.99,
    opacity,
  });
}

function addSlantedPillar(root, x, yBottom, zBottom, yTop, zTop, thickX, widthZ, mat) {
  const dy = yTop - yBottom;
  const dz = zTop - zBottom;
  const len = Math.hypot(dy, dz) + 0.03;
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(thickX, len, widthZ, 1, 0.008), mat);
  mesh.position.set(x, (yBottom + yTop) * 0.5, (zBottom + zTop) * 0.5);
  mesh.rotation.x = Math.atan2(dz, dy);
  mesh.castShadow = true;
  root.add(mesh);
}

function getBodyAndGreenhouseSpecs(chassisId, m, rideY) {
  const hl = m.length * 0.5;
  const bt = rideY + 0.08;
  const belt = rideY + m.bodyHeight;
  const roof = belt + m.cabinHeight;

  switch (chassisId) {
    case 'hatchback':
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.12, bt], [hl - 0.02, bt + 0.24],
          [hl - 0.1, belt], [hl - 0.68, belt + 0.05], [-hl + 0.05, belt + 0.06],
          [-hl + 0.02, bt + 0.18],
        ],
        glass: [[-hl + 0.09, belt + 0.02], [hl - 0.72, belt + 0.02], [0.16, roof - 0.02], [-hl + 0.36, roof - 0.02]],
        roofZ: [-hl + 0.34, 0.18],
        pillars: [
          { zB: hl - 0.72, zT: 0.16, yB: belt + 0.02, yT: roof - 0.01, depth: 0.08, body: true },
          { zB: -0.30, zT: -0.34, yB: belt + 0.02, yT: roof - 0.01, depth: 0.075, body: false },
          { zB: -hl + 0.10, zT: -hl + 0.36, yB: belt + 0.02, yT: roof - 0.01, depth: 0.11, body: true },
        ],
      };
    case 'coupe':
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.1, bt], [hl - 0.02, bt + 0.18],
          [hl - 0.12, belt - 0.02], [hl - 0.96, belt + 0.04], [-hl + 0.22, belt + 0.04],
          [-hl + 0.04, bt + 0.16],
        ],
        glass: [[-hl + 0.32, belt], [hl - 0.98, belt], [0.06, roof - 0.02], [-0.62, roof - 0.02]],
        roofZ: [-0.66, 0.08],
        pillars: [
          { zB: hl - 0.98, zT: 0.06, yB: belt + 0.01, yT: roof - 0.01, depth: 0.075, body: true },
          { zB: -0.28, zT: -0.32, yB: belt + 0.01, yT: roof - 0.01, depth: 0.065, body: false },
          { zB: -hl + 0.32, zT: -0.62, yB: belt + 0.01, yT: roof - 0.01, depth: 0.1, body: true },
        ],
      };
    case 'convertible':
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.1, bt], [hl - 0.02, bt + 0.18],
          [hl - 0.12, belt - 0.02], [hl - 0.92, belt + 0.03], [-hl + 0.22, belt + 0.03],
          [-hl + 0.04, bt + 0.16],
        ],
        glass: null,
        roofZ: null,
        pillars: [],
      };
    case 'suv':
      return {
        lower: [
          [-hl + 0.08, bt], [hl - 0.08, bt], [hl - 0.02, bt + 0.32],
          [hl - 0.06, belt + 0.02], [hl - 0.88, belt + 0.04], [-hl + 0.04, belt + 0.04],
        ],
        glass: [[-hl + 0.08, belt + 0.01], [hl - 0.90, belt + 0.01], [hl - 1.12, roof - 0.02], [-hl + 0.12, roof - 0.02]],
        roofZ: [-hl + 0.09, hl - 1.1],
        pillars: [
          { zB: hl - 0.90, zT: hl - 1.12, yB: belt + 0.01, yT: roof - 0.01, depth: 0.085, body: true },
          { zB: 0.02, zT: -0.01, yB: belt + 0.01, yT: roof - 0.01, depth: 0.08, body: false },
          { zB: -0.84, zT: -0.86, yB: belt + 0.01, yT: roof - 0.01, depth: 0.085, body: false },
          { zB: -hl + 0.09, zT: -hl + 0.13, yB: belt + 0.01, yT: roof - 0.01, depth: 0.11, body: true },
        ],
      };
    case 'sport_sedan':
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.1, bt], [hl - 0.02, bt + 0.2],
          [hl - 0.12, belt - 0.02], [hl - 1.0, belt + 0.04], [-hl + 0.28, belt + 0.04],
          [-hl + 0.05, bt + 0.18],
        ],
        glass: [[-hl + 0.34, belt], [hl - 1.02, belt], [0.22, roof - 0.02], [-0.8, roof - 0.02]],
        roofZ: [-0.84, 0.24],
        pillars: [
          { zB: hl - 1.02, zT: 0.22, yB: belt + 0.01, yT: roof - 0.01, depth: 0.075, body: true },
          { zB: -0.24, zT: -0.28, yB: belt + 0.01, yT: roof - 0.01, depth: 0.07, body: false },
          { zB: -hl + 0.35, zT: -0.8, yB: belt + 0.01, yT: roof - 0.01, depth: 0.1, body: true },
        ],
      };
    case 'sedan':
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.1, bt], [hl - 0.02, bt + 0.24],
          [hl - 0.08, belt], [hl - 0.92, belt + 0.03], [-hl + 0.08, belt + 0.03],
          [-hl + 0.02, bt + 0.2],
        ],
        glass: [[-hl + 0.6, belt], [hl - 0.94, belt], [0.5, roof - 0.02], [-0.88, roof - 0.02]],
        roofZ: [-0.92, 0.52],
        pillars: [
          { zB: hl - 0.94, zT: 0.5, yB: belt + 0.01, yT: roof - 0.01, depth: 0.08, body: true },
          { zB: -0.12, zT: -0.14, yB: belt + 0.01, yT: roof - 0.01, depth: 0.075, body: false },
          { zB: -hl + 0.6, zT: -0.88, yB: belt + 0.01, yT: roof - 0.01, depth: 0.1, body: true },
        ],
      };
    case 'van':
      return {
        lower: [
          [-hl + 0.08, bt], [hl - 0.08, bt], [hl - 0.02, bt + 0.3],
          [hl - 0.08, belt + 0.04], [hl - 0.42, belt + 0.14], [-hl + 0.04, belt + 0.04],
        ],
        glass: [[-hl + 0.08, belt + 0.01], [hl - 0.44, belt + 0.06], [hl - 0.86, roof - 0.02], [-hl + 0.14, roof - 0.02]],
        roofZ: [-hl + 0.11, hl - 0.84],
        pillars: [
          { zB: hl - 0.44, zT: hl - 0.86, yB: belt + 0.06, yT: roof - 0.01, depth: 0.085, body: true },
          { zB: 0.42, zT: 0.38, yB: belt + 0.01, yT: roof - 0.01, depth: 0.08, body: false },
          { zB: -0.66, zT: -0.68, yB: belt + 0.01, yT: roof - 0.01, depth: 0.085, body: false },
          { zB: -hl + 0.09, zT: -hl + 0.15, yB: belt + 0.01, yT: roof - 0.01, depth: 0.11, body: true },
        ],
      };
    default:
      return {
        lower: [
          [-hl + 0.1, bt], [hl - 0.1, bt], [hl - 0.04, belt],
          [-hl + 0.1, belt],
        ],
        glass: [[-hl + 0.16, belt], [hl - 0.85, belt], [0.2, roof - 0.02], [-0.8, roof - 0.02]],
        roofZ: [-0.82, 0.22],
        pillars: [
          { zB: hl - 0.85, zT: 0.2, yB: belt, yT: roof - 0.01, depth: 0.08, body: true },
          { zB: -hl + 0.16, zT: -0.8, yB: belt, yT: roof - 0.01, depth: 0.09, body: true },
        ],
      };
  }
}

function makeWheelMesh(radius, width, { openSpoke = false, wheelStyle = null, camber = 0, side = 1 } = {}) {
  const g = new THREE.Group();
  const s = side < 0 ? -1 : 1;
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.88, metalness: 0.05 });
  const sidewallMat = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.82, metalness: 0.06 });
  const rimColorHex = wheelStyle ? wheelStyle.rimColor : '#E2E4E8';
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimColorHex),
    roughness: wheelStyle && wheelStyle.chrome ? 0.1 : 0.24,
    metalness: wheelStyle && wheelStyle.chrome ? 0.96 : 0.82,
  });
  const brushedMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.86, roughness: 0.26 });

  // Tire + beveled outer/inner shoulder tread rings (open-ended cylinder when spoked so rotor & caliper show inside!)
  const isHollowRim = openSpoke || Boolean(wheelStyle);
  const rimR = openSpoke ? radius * 0.72 : radius * 0.66;
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 32, 1, isHollowRim), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  g.add(tire);

  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, radius * 0.115, 10, 32),
      sidewallMat,
    );
    shoulder.rotation.y = Math.PI / 2;
    shoulder.position.x = sx * (width * 0.38);
    g.add(shoulder);
    if (isHollowRim) {
      const sidewall = new THREE.Mesh(
        new THREE.RingGeometry(rimR - radius * 0.01, radius * 0.9, 32),
        tireMat,
      );
      sidewall.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      sidewall.position.x = sx * (width * 0.485);
      g.add(sidewall);
    }
  }

  const rimSide = new THREE.Mesh(
    new THREE.TorusGeometry(rimR, 0.028, 12, 30),
    rimMat,
  );
  rimSide.rotation.y = Math.PI / 2;
  rimSide.position.x = s * width * 0.45;
  g.add(rimSide);

  if (openSpoke || wheelStyle) {
    // Open-spoke play wheels always use 5 evenly spaced spokes aligned with the 5 lugnuts
    const spokeCount = openSpoke
      ? 5
      : wheelStyle && wheelStyle.style === 'carbon'
        ? 10
        : wheelStyle && wheelStyle.style === 'banana'
          ? 8
          : wheelStyle && wheelStyle.style === 'mesh'
            ? 6
            : 5;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR, rimR, width * 0.84, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.34, side: THREE.DoubleSide }),
    );
    barrel.rotation.z = Math.PI / 2;
    g.add(barrel);

    const hubRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.27, radius * 0.27, width * 0.82, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b3733, metalness: 0.74, roughness: 0.28 }),
    );
    hubRing.rotation.z = Math.PI / 2;
    g.add(hubRing);

    const lugRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.26, 0.012, 8, 20),
      brushedMat,
    );
    lugRing.rotation.y = Math.PI / 2;
    lugRing.position.x = s * width * 0.44;
    g.add(lugRing);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.14, radius * 0.15, 0.036, 16),
      brushedMat,
    );
    hubCap.rotation.z = Math.PI / 2;
    hubCap.position.x = s * width * 0.455;
    g.add(hubCap);

    const spokeLen = openSpoke ? radius * 0.48 : radius * 0.43;
    const spokeOff = openSpoke ? radius * 0.47 : radius * 0.44;
    for (let i = 0; i < spokeCount; i += 1) {
      const ang = (i * Math.PI * 2) / spokeCount;
      const spokeW = wheelStyle && wheelStyle.style === 'carbon' ? 0.028 : 0.044;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.034, spokeLen, spokeW), rimMat);
      spoke.position.set(
        s * width * 0.44,
        Math.cos(ang) * spokeOff,
        Math.sin(ang) * spokeOff,
      );
      spoke.rotation.x = ang;
      g.add(spoke);
    }

    if (wheelStyle && wheelStyle.yellowLip) {
      const lip = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.68, 0.018, 8, 28),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.45, emissive: 0x713f12, emissiveIntensity: 0.2 }),
      );
      lip.rotation.y = Math.PI / 2;
      lip.position.x = s * width * 0.47;
      g.add(lip);
    }

    if (wheelStyle && wheelStyle.brembo) {
      const cal = new THREE.Mesh(
        new RoundedBoxGeometry(0.07, 0.14, 0.1, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }),
      );
      cal.position.set(s * width * 0.26, 0.07, 0.08);
      g.add(cal);
    }
  } else {
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.014, 24),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    g.add(rim);
    const hubRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.34, 0.013, 8, 20),
      brushedMat,
    );
    hubRing.rotation.y = Math.PI / 2;
    hubRing.position.x = s * (width * 0.51);
    g.add(hubRing);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.2, radius * 0.22, width + 0.032, 16),
      new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.3, metalness: 0.78 }),
    );
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
  }

  if (camber !== 0) {
    g.rotation.z = camber;
  }
  return g;
}

function addExhaustMod(root, exhaustId, m, rideY, hl, { isEv = false, flamesOut = null } = {}) {
  if (isEv) return;
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.88, roughness: 0.18 });
  const burnTipMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.28,
  });
  const baseZ = -hl - 0.05;
  const id = exhaustId || 'stock';

  if (id === 'cannon') {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.28, 16), chromeMat);
    tip.rotation.x = Math.PI / 2 - 0.1;
    tip.position.set(0.4, rideY + 0.1, baseZ - 0.06);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    bore.rotation.x = Math.PI / 2 - 0.1;
    bore.position.set(0.4, rideY + 0.11, baseZ - 0.19);
    root.add(tip, bore);
  } else if (id === 'center_dual') {
    for (const ex of [-0.11, 0.11]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(ex, rideY + 0.09, baseZ - 0.02);
      root.add(tip);
    }
  } else if (id === 'titanium_quad') {
    for (const ex of [-0.5, -0.35, 0.35, 0.5]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 14), burnTipMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(ex, rideY + 0.09, baseZ - 0.04);
      root.add(tip);

      const flameMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 10), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, rideY + 0.09, baseZ - 0.28);
      root.add(flame);
      if (flamesOut) flamesOut.push(flame);
    }
  } else if (id === 'bosozoku') {
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
    for (const [ex, h] of [[-0.24, 1.38], [-0.08, 1.56]]) {
      const baseRun = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 12), pipeMat);
      baseRun.rotation.x = Math.PI / 2;
      baseRun.position.set(ex, rideY + 0.09, baseZ - 0.08);
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 14), pipeMat);
      vert.position.set(ex, rideY + 0.1 + h * 0.45, baseZ - 0.32);
      vert.rotation.x = -0.34;
      const slashTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5, roughness: 0.3 }));
      slashTip.position.set(ex, rideY + 0.1 + h * 0.88, baseZ - 0.56);
      slashTip.rotation.x = -0.34;
      root.add(baseRun, vert, slashTip);
    }
  } else {
    // Stock single pipe
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.18, 12), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(-0.4, rideY + 0.08, baseZ);
    root.add(tip);
  }
}

function addScaleModelDetails(
  root,
  chassisId,
  m,
  rideY,
  bodyMat,
  {
    openSidePlusX = false,
    plateText = 'HK 1997',
    isPanda = false,
    showPandaDoorText = false,
    isEv = false,
    exhaustId = 'stock',
    decalId = 'none',
    isGoldPlate = false,
    lightsId = 'stock',
    flamesOut = null,
    tailRgbOut = null,
  } = {},
) {
  const hl = m.length * 0.5;
  const hw = m.width * 0.5;
  const belt = rideY + m.bodyHeight;
  const roof = belt + m.cabinHeight;
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.5, metalness: 0.3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.88, roughness: 0.18 });

  // Front & rear sculpted bumpers
  const fBumper = new THREE.Mesh(new RoundedBoxGeometry(m.width + 0.04, 0.18, 0.2, 3, 0.05), trimMat);
  fBumper.position.set(0, rideY + 0.12, hl - 0.02);
  fBumper.castShadow = true;
  root.add(fBumper);

  const rBumper = new THREE.Mesh(new RoundedBoxGeometry(m.width + 0.04, 0.18, 0.2, 3, 0.05), trimMat);
  rBumper.position.set(0, rideY + 0.13, -hl + 0.02);
  rBumper.castShadow = true;
  root.add(rBumper);

  // Recessed ribbed front grille (鬼面罩) + lower bumper intake + fog lamps
  const grilleW = m.width * 0.5;
  const grilleFrame = new THREE.Mesh(new RoundedBoxGeometry(grilleW + 0.05, 0.18, 0.06, 2, 0.02), chromeMat);
  grilleFrame.position.set(0, rideY + 0.31, hl + 0.04);
  root.add(grilleFrame);
  const grilleInner = new THREE.Mesh(new THREE.BoxGeometry(grilleW, 0.13, 0.07), trimMat);
  grilleInner.position.set(0, rideY + 0.31, hl + 0.045);
  root.add(grilleInner);
  for (const gy of [-0.03, 0.03]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(grilleW - 0.04, 0.015, 0.08), chromeMat);
    slat.position.set(0, rideY + 0.31 + gy, hl + 0.046);
    root.add(slat);
  }
  const lowerIntake = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.56, 0.075, 0.06, 1, 0.012), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.72 }));
  lowerIntake.position.set(0, rideY + 0.075, hl + 0.055);
  root.add(lowerIntake);
  const fogLensMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfde68a, emissiveIntensity: 0.25, roughness: 0.15 });
  for (const sx of [-1, 1]) {
    const fogHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 12), trimMat);
    fogHousing.rotation.x = Math.PI / 2;
    fogHousing.position.set(sx * m.width * 0.37, rideY + 0.115, hl + 0.065);
    const fogLens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 12), fogLensMat);
    fogLens.rotation.x = Math.PI / 2;
    fogLens.position.set(sx * m.width * 0.37, rideY + 0.115, hl + 0.068);
    root.add(fogHousing, fogLens);
  }

  // Twin angled windshield wipers
  const wiperBaseZ = m.cabinOffsetZ + m.cabinLength * 0.52 + 0.02;
  for (const wxOff of [-0.26, 0.18]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.022), trimMat);
    wiper.position.set(wxOff, belt + 0.028, wiperBaseZ);
    wiper.rotation.set(-0.4, 0, -0.14);
    root.add(wiper);
  }

  // Roof antenna (shark-fin on sleek/sedan/convertible; whip on hatch/suv/van)
  if (!m.isConvertible) {
    const antZ = m.cabinOffsetZ - m.cabinLength * 0.32;
    if (chassisId === 'coupe' || chassisId === 'sport_sedan' || chassisId === 'sedan') {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 4), bodyMat);
      fin.scale.set(0.55, 1, 1.45);
      fin.position.set(0, roof + 0.08, antZ);
      root.add(fin);
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.03, 10), trimMat);
      base.position.set(0, roof + 0.055, antZ);
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.28, 6), trimMat);
      whip.position.set(0, roof + 0.18, antZ - 0.07);
      whip.rotation.x = -0.5;
      root.add(base, whip);
    }
  }

  // Flared wheel arches (輪拱) over all 4 wheel wells (clamped below beltline for lowered stances)
  const wz = m.wheelBase * 0.5;
  const archR = m.wheelRadius + 0.055;
  const archY = Math.min(m.wheelRadius + 0.02, belt - archR - 0.045);
  for (const sx of [-1, 1]) {
    for (const sz of [-wz, wz]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(archR, 0.036, 8, 16, Math.PI),
        trimMat,
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * (hw + 0.01), archY, sz);
      root.add(arch);
    }
  }

  // Amber side-fender repeaters + rear-left fuel filler cap outline
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25, roughness: 0.25 });
  for (const sx of [-1, 1]) {
    const rep = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.03, 0.075, 1, 0.008), amberMat);
    rep.position.set(sx * (hw + 0.014), rideY + m.bodyHeight * 0.64, wz - m.wheelRadius - 0.18);
    root.add(rep);
  }
  const fuelCap = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 16), trimMat);
  fuelCap.rotation.y = Math.PI / 2;
  fuelCap.position.set(-hw - 0.008, rideY + m.bodyHeight * 0.62, -wz + 0.14);
  root.add(fuelCap);

  // Wing mirrors (倒後鏡) + door seam lines + 3D door handles + chrome door sill strips
  const mirrorZ = m.cabinOffsetZ + m.cabinLength * 0.42;
  const activeDecalTex =
    decalId && decalId !== 'none' && decalId !== 'gold_plate'
      ? createDecalTexture(decalId)
      : showPandaDoorText
        ? createPandaDoorTexture()
        : null;

  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.04), trimMat);
    stalk.position.set(sx * (hw + 0.05), belt + 0.08, mirrorZ);
    const housing = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.09, 0.1, 2, 0.03), bodyMat);
    housing.position.set(sx * (hw + 0.13), belt + 0.1, mirrorZ);
    housing.castShadow = true;
    root.add(stalk, housing);

    if (openSidePlusX && sx === 1) continue;

    // Chrome door-sill strip
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, m.wheelBase * 0.56), chromeMat);
    sill.position.set(sx * (hw + 0.012), rideY + 0.06, 0);
    root.add(sill);

    // Door seam + 3D handle
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, m.bodyHeight * 0.72, 0.012), trimMat);
    seam.position.set(sx * (hw + 0.008), rideY + m.bodyHeight * 0.52, m.cabinOffsetZ + 0.36);
    root.add(seam);
    const seamBack = seam.clone();
    seamBack.position.z = m.cabinOffsetZ - 0.36;
    root.add(seamBack);

    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.032, 0.14, 2, 0.01), chromeMat);
    handle.position.set(sx * (hw + 0.02), belt - 0.1, m.cabinOffsetZ - 0.12);
    root.add(handle);

    if (activeDecalTex) {
      const decalW = decalId === 'p_plate' ? 0.34 : 0.86;
      const decalH = decalId === 'p_plate' ? 0.28 : 0.27;
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(decalW, decalH),
        new THREE.MeshBasicMaterial({ map: activeDecalTex }),
      );
      decal.rotation.y = sx === 1 ? Math.PI / 2 : -Math.PI / 2;
      decal.position.set(sx * (hw + 0.022), rideY + m.bodyHeight * 0.55, m.cabinOffsetZ);
      root.add(decal);
    }
  }

  // Rear P-plate sticker bonus when P-plate selected
  if (decalId === 'p_plate') {
    const rp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.2),
      new THREE.MeshBasicMaterial({ map: createDecalTexture('p_plate') }),
    );
    rp.rotation.y = Math.PI;
    rp.position.set(m.width * 0.24, rideY + m.bodyHeight * 0.72, -hl - 0.068);
    root.add(rp);
  }

  // Multi-layered taillight housings with chrome inner bezel & amber indicator corner
  for (const sx of [-1, 1]) {
    const tlFrame = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.148, 0.06, 2, 0.02), trimMat);
    tlFrame.position.set(sx * m.width * 0.34, rideY + m.bodyHeight * 0.6, -hl - 0.02);
    const tlBezel = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.114, 0.052, 2, 0.014), chromeMat);
    tlBezel.position.set(sx * m.width * 0.34, rideY + m.bodyHeight * 0.6, -hl - 0.036);
    const tlLensMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: lightsId === 'mk_rgb' ? 0.9 : 0.32,
      roughness: 0.16,
    });
    const tlLens = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.1, 0.05, 2, 0.015), tlLensMat);
    tlLens.position.set(sx * m.width * 0.34, rideY + m.bodyHeight * 0.6, -hl - 0.045);
    if (tailRgbOut) tailRgbOut.push(tlLensMat);
    const amberCorner = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.055, 0.056),
      amberMat,
    );
    amberCorner.position.set(sx * (m.width * 0.34 + 0.095), rideY + m.bodyHeight * 0.6, -hl - 0.046);
    const revLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.05, 0.055),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    );
    revLight.position.set(sx * (m.width * 0.34 - 0.07), rideY + m.bodyHeight * 0.6, -hl - 0.046);
    root.add(tlFrame, tlBezel, tlLens, amberCorner, revLight);
  }

  // Cyber LED full-width rear light bar
  if (lightsId === 'cyber_led') {
    const bar = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.88, 0.045, 0.04, 2, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 1.4 }),
    );
    bar.position.set(0, rideY + m.bodyHeight * 0.6, -hl - 0.088);
    root.add(bar);
  }

  // Front & rear HK license plates (custom gold plate if selected!)
  const plateTexFront = isGoldPlate ? createGoldPlateTexture(plateText) : createPlateTexture(plateText, false);
  const plateTexRear = isGoldPlate ? createGoldPlateTexture(plateText) : createPlateTexture(plateText, true);
  const plateFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.13),
    new THREE.MeshBasicMaterial({ map: plateTexFront }),
  );
  plateFront.position.set(0, rideY + 0.13, hl + 0.092);
  root.add(plateFront);

  const plateRear = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.13),
    new THREE.MeshBasicMaterial({ map: plateTexRear }),
  );
  plateRear.rotation.y = Math.PI;
  plateRear.position.set(0, rideY + 0.16, -hl - 0.092);
  root.add(plateRear);

  // Exhaust mod (strictly omitted on EVs!)
  addExhaustMod(root, exhaustId, m, rideY, hl, { isEv, flamesOut });

  // Panda black lower skirt when panda paint selected
  if (isPanda) {
    const skirt = new THREE.Mesh(
      new RoundedBoxGeometry(m.width + 0.04, 0.18, m.length + 0.02, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.38 }),
    );
    skirt.position.y = rideY + 0.1;
    root.add(skirt);
  }

  return roof;
}

/**
 * Pure placement calculator used both by 3D builder and verification tests.
 * Ensures hatchback, suv, and van ALWAYS mount spoilers cleanly ON TOP of the rear roof edge,
 * while coupe, convertible, sport_sedan, and sedan mount cleanly on the rear trunk deck.
 */
export function computeSpoilerPlacement(spoilerId, chassis, rideYOverride = null) {
  const m = chassis.model3d;
  const rideY = rideYOverride !== null ? rideYOverride : m.rideHeight;
  const hl = m.length * 0.5;
  const belt = rideY + m.bodyHeight;
  const roof = belt + m.cabinHeight;
  const isRoofMounted = chassis.id === 'hatchback' || chassis.id === 'suv' || chassis.id === 'van';

  let id = spoilerId || 'stock';
  if (id === 'stock') {
    if (!m.hasWing) return null;
    id = chassis.id === 'hatchback' ? 'ducktail' : 'active_wing';
  }

  const baseY = isRoofMounted ? roof + 0.048 : belt + 0.07;
  const z = isRoofMounted
    ? chassis.id === 'hatchback'
      ? -hl + 0.38
      : -hl + 0.22
    : -hl + 0.18;

  if (id === 'cardboard_wing') {
    const legH = isRoofMounted ? 0.22 : 0.26;
    return { id, isRoofMounted, baseY, bladeY: baseY + legH, z, legH, roofY: roof, beltY: belt };
  }
  if (id === 'ducktail') {
    return { id, isRoofMounted, baseY, bladeY: baseY + 0.03, z, legH: 0, roofY: roof, beltY: belt };
  }
  if (id === 'active_wing') {
    const legH = isRoofMounted ? 0.16 : 0.2;
    return { id, isRoofMounted, baseY, bladeY: baseY + legH, z, legH, roofY: roof, beltY: belt };
  }
  if (id === 'evo_rack') {
    const legH = isRoofMounted ? 0.28 : 0.4;
    return { id, isRoofMounted, baseY, bladeY: baseY + legH, z, legH, roofY: roof, beltY: belt };
  }
  if (id === 'gt_double') {
    const legH = isRoofMounted ? 0.36 : 0.48;
    return { id, isRoofMounted, baseY, bladeY: baseY + legH, z, legH, roofY: roof, beltY: belt };
  }
  return null;
}

function addSpoilerMod(root, spoilerId, chassis, m, rideY, bodyMat) {
  const pl = computeSpoilerPlacement(spoilerId, chassis, rideY);
  if (!pl) return null;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2023, roughness: 0.32, metalness: 0.45 });
  const { id, baseY, bladeY, z, legH } = pl;

  if (id === 'cardboard_wing') {
    const cbMat = new THREE.MeshStandardMaterial({ map: createCardboardTexture(), roughness: 0.92 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 });
    const legX = m.width * 0.28;
    for (const px of [-legX, legX]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, legH + 0.03, 0.14), cbMat);
      leg.position.set(px, baseY + legH * 0.5, z);
      leg.rotation.z = px < 0 ? 0.08 : -0.06;
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.16), tapeMat);
      tape.position.set(px, baseY + 0.02, z);
      root.add(leg, tape);
    }
    const blade = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.94, 0.04, 0.28), cbMat);
    blade.position.set(0, bladeY, z);
    blade.rotation.z = -0.04;
    blade.rotation.x = 0.14;
    blade.castShadow = true;
    root.add(blade);
    for (const ex of [-m.width * 0.47, m.width * 0.47]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.3), cbMat);
      ep.position.set(ex, bladeY - 0.01, z);
      ep.rotation.z = 0.05;
      root.add(ep);
    }
    return null;
  }

  if (id === 'ducktail') {
    const lip = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.84, 0.075, 0.22, 2, 0.025), bodyMat);
    lip.position.set(0, bladeY, z);
    lip.rotation.x = 0.28;
    lip.castShadow = true;
    root.add(lip);
    return null;
  }
  if (id === 'active_wing') {
    const wingGroup = new THREE.Group();
    const legX = m.width * 0.28;
    for (const px of [-legX, legX]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH + 0.02, 0.12), darkMat);
      leg.position.set(px, baseY + legH * 0.5, z);
      wingGroup.add(leg);
    }
    const blade = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.88, 0.055, 0.24, 2, 0.02), bodyMat);
    blade.position.set(0, bladeY, z);
    blade.castShadow = true;
    wingGroup.add(blade);
    for (const ex of [-m.width * 0.44, m.width * 0.44]) {
      const ep = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.12, 0.28, 1, 0.01), darkMat);
      ep.position.set(ex, bladeY + 0.01, z);
      wingGroup.add(ep);
    }
    root.add(wingGroup);
    return { kind: 'active_wing', group: wingGroup, blade, baseBladeY: bladeY };
  }
  if (id === 'evo_rack') {
    const sideX = m.width * 0.4;
    for (const px of [-sideX, sideX]) {
      const side = new THREE.Mesh(new RoundedBoxGeometry(0.06, legH + 0.06, 0.28, 2, 0.015), bodyMat);
      side.position.set(px, baseY + legH * 0.5, z);
      side.castShadow = true;
      root.add(side);
    }
    const blade = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.96, 0.06, 0.26, 2, 0.02), darkMat);
    blade.position.set(0, bladeY, z);
    blade.castShadow = true;
    root.add(blade);
    return null;
  }
  if (id === 'gt_double') {
    const pylonX = m.width * 0.31;
    for (const px of [-pylonX, pylonX]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH + 0.02, 0.16), darkMat);
      pylon.position.set(px, baseY + legH * 0.5, z);
      root.add(pylon);
    }
    const b1 = new THREE.Mesh(new RoundedBoxGeometry(m.width * 1.04, 0.048, 0.24, 2, 0.015), darkMat);
    b1.position.set(0, bladeY - 0.1, z + 0.04);
    const b2 = new THREE.Mesh(new RoundedBoxGeometry(m.width * 1.08, 0.052, 0.24, 2, 0.015), darkMat);
    b2.position.set(0, bladeY + 0.06, z - 0.04);
    b2.rotation.x = 0.18;
    b1.castShadow = true;
    b2.castShadow = true;
    root.add(b1, b2);
    for (const ex of [-m.width * 0.54, m.width * 0.54]) {
      const ep = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.24, 0.3, 1, 0.01), bodyMat);
      ep.position.set(ex, bladeY - 0.01, z);
      root.add(ep);
    }
    return null;
  }
  return null;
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
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 18), darkMetal);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(0.05, 0, 0.15);
      const clutch = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.072, 12), redMat);
      clutch.rotation.x = Math.PI / 2;
      clutch.position.set(0.05, 0, 0.155);
      for (const fx of [-0.09, -0.02, 0.05]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.256, 0.21), darkMetal);
        fin.position.set(fx, 0, -0.02);
        g.add(fin);
      }
      for (const px of [-0.08, 0.06]) {
        const port = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.075, 10), goldMat);
        port.position.set(px, 0.145, -0.04);
        g.add(port);
      }
      g.add(body, pulley, clutch);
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
      const panel = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.09, 0.38, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.25, metalness: 0.48 }));
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.08), redMat);
      stripe.position.y = 0.05;
      g.add(panel, stripe);
      break;
    }
    case 'badge_silver':
    case 'badge_red':
    case 'badge_gtr':
    case 'badge_gold': {
      const mat = meshKind === 'badge_gold' ? goldMat : meshKind === 'badge_red' || meshKind === 'badge_gtr' ? redMat : metalMat;
      const plate = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.14, 0.05, 2, 0.02), mat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 18), meshKind === 'badge_gold' ? goldMat : metalMat);
      rim.position.z = 0.025;
      g.add(plate, rim);
      break;
    }
    case 'headlight': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.19, 0.1, 2, 0.025), darkMetal);
      frame.position.z = -0.02;
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.07, 14), metalMat);
      bucket.rotation.x = Math.PI / 2;
      bucket.position.set(-0.045, 0, 0.01);
      const emitter = new THREE.Mesh(
        new RoundedBoxGeometry(0.22, 0.13, 0.065, 3, 0.025),
        new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd166, emissiveIntensity: 0.44, roughness: 0.15 }),
      );
      emitter.position.set(-0.02, 0, 0.015);
      const amber = new THREE.Mesh(
        new RoundedBoxGeometry(0.052, 0.125, 0.068, 2, 0.015),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2 }),
      );
      amber.position.set(0.115, 0, 0.018);
      const lens = new THREE.Mesh(
        new RoundedBoxGeometry(0.3, 0.165, 0.03, 2, 0.02),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1 }),
      );
      lens.position.z = 0.052;
      g.add(frame, bucket, emitter, amber, lens);
      break;
    }
    case 'lugnut': {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.075, 6), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.24 }));
      nut.rotation.z = Math.PI / 2;
      g.add(nut);
      break;
    }
    case 'caliper': {
      // Vertical monoblock brake caliper hugging the 3:36 rear edge of the rotor with upright BRAKE text
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.165, 0.092, 3, 0.022), redMat);
      const backingPlate = new THREE.Mesh(new RoundedBoxGeometry(0.096, 0.15, 0.036, 1, 0.008), darkMetal);
      backingPlate.position.set(-0.004, 0, 0.034);
      for (const py of [-0.04, 0.04]) {
        const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 12), metalMat);
        piston.rotation.z = Math.PI / 2;
        piston.position.set(0.042, py, 0);
        g.add(piston);
      }
      const decalMat = new THREE.MeshBasicMaterial({ map: createBrakeWarningTexture() });
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.062), decalMat);
      decal.rotation.y = Math.PI / 2;
      decal.position.set(0.049, 0, 0);
      decal.userData.isDecal = true;
      g.add(body, backingPlate, decal);
      break;
    }
    case 'muffler':
    case 'loud_pipe':
    case 'titanium_pipe':
    case 'sound_box': {
      const isTi = meshKind === 'titanium_pipe';
      const pipeMat = isTi ? new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.9, roughness: 0.16, emissive: 0x1d4ed8, emissiveIntensity: 0.22 }) : metalMat;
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
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.082, 0.02), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      screen.position.set(0, 0.015, 0.08);
      for (const [bx, col, bh] of [[-0.06, 0x22c55e, 0.028], [-0.03, 0x22c55e, 0.05], [0, 0xfacc15, 0.06], [0.03, 0xf97316, 0.042], [0.06, 0xef4444, 0.064]]) {
        const eq = new THREE.Mesh(new THREE.BoxGeometry(0.018, bh, 0.025), new THREE.MeshBasicMaterial({ color: col }));
        eq.position.set(bx, -0.02 + bh * 0.5, 0.082);
        g.add(eq);
      }
      for (const kx of [-0.125, 0.125]) {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), metalMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(kx, 0.01, 0.085);
        g.add(knob);
      }
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.024), new THREE.MeshBasicMaterial({ color: 0x18181b }));
      slot.position.set(0, -0.046, 0.08);
      g.add(head, screen, slot);
      break;
    }
    case 'paper_cup': {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.08, 14), darkMetal);
      holder.position.y = -0.05;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.7 }));
      cup.position.y = 0.04;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
      stripe.position.y = 0.05;
      g.add(holder, cup, stripe);
      break;
    }
    case 'airbag': {
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.2, 0.11, 3, 0.03), new THREE.MeshStandardMaterial({ color: 0x262423, roughness: 0.62 }));
      const srsMat = new THREE.MeshBasicMaterial({ map: createSrsTexture() });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), srsMat);
      frontPlate.position.z = 0.06;
      frontPlate.userData.isDecal = true;
      const sidePlate = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), srsMat);
      sidePlate.rotation.y = Math.PI / 2;
      sidePlate.position.x = 0.144;
      sidePlate.userData.isDecal = true;
      g.add(pad, frontPlate, sidePlate);
      break;
    }
    case 'steering_shaft': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.44, 14), metalMat);
      shaft.rotation.x = Math.PI / 3;
      const steerTex = createSteeringMarkTexture();
      steerTex.wrapS = THREE.RepeatWrapping;
      steerTex.repeat.set(2, 1);
      const collarMat = new THREE.MeshStandardMaterial({ map: steerTex, roughness: 0.35, metalness: 0.35 });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.11, 18), collarMat);
      collar.rotation.x = Math.PI / 3;
      collar.userData.isDecal = true;
      const uJoint = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.075, 0.115, 2, 0.015), darkMetal);
      uJoint.rotation.x = Math.PI / 3;
      uJoint.position.set(0, -0.065, -0.1);
      const splinePin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.145, 8), metalMat);
      splinePin.rotation.z = Math.PI / 2;
      splinePin.position.set(0, -0.065, -0.1);
      const warnBand = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 18), redMat);
      warnBand.rotation.x = Math.PI / 3 + Math.PI / 2;
      warnBand.position.y = 0.04;
      g.add(shaft, collar, uJoint, splinePin, warnBand);
      break;
    }
    case 'seatbelt': {
      const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.2, 0.1, 2, 0.02), darkMetal);
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.025), metalMat);
      tongue.position.y = 0.13;
      const release = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.075, 0.045, 2, 0.01), redMat);
      release.position.set(0, 0.06, 0.045);
      const pressMat = new THREE.MeshBasicMaterial({ map: createPressButtonTexture() });
      const pressFront = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.07), pressMat);
      pressFront.position.set(0, 0.06, 0.072);
      pressFront.userData.isDecal = true;
      const pressSide = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.065), pressMat);
      pressSide.rotation.y = Math.PI / 2;
      pressSide.position.set(0.084, 0.04, 0);
      pressSide.userData.isDecal = true;
      g.add(buckle, tongue, release, pressFront, pressSide);
      break;
    }
    case 'floor_mat': {
      const mat = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.04, 0.42, 2, 0.015), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 }));
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.44), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      trim.position.y = -0.01;
      g.add(trim, mat);
      break;
    }
    case 'route_sign': {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.16, 0.08, 2, 0.02), darkMetal);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      glow.position.z = 0.045;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.025), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bar.position.z = 0.05;
      g.add(box, glow, bar);
      break;
    }
    case 'octopus_reader': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.24, 0.12, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
      pad.rotation.x = Math.PI / 2;
      pad.position.z = 0.065;
      g.add(body, pad);
      break;
    }
    case 'van_roof_ac': {
      const unit = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.2, 0.48, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.16), darkMetal);
      vent.position.set(0, 0.11, 0.08);
      g.add(unit, vent);
      break;
    }
    case 'lucky_cat': {
      const whiteCatMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.32 });
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.19, 0.14, 3, 0.05), whiteCatMat);
      for (const sx of [-0.048, 0.048]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.058, 4), whiteCatMat);
        ear.position.set(sx, 0.115, 0.01);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), darkMetal);
        eye.position.set(sx * 0.65, 0.055, 0.068);
        g.add(ear, eye);
      }
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 16), redMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.01;
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), goldMat);
      bell.position.set(0, -0.005, 0.07);
      const paw = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.095, 0.045, 2, 0.016), whiteCatMat);
      paw.position.set(0.088, 0.055, 0.036);
      paw.rotation.z = -0.18;
      g.add(body, collar, bell, paw);
      break;
    }
    case 'phone_mounts_5': {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.08), darkMetal);
      g.add(rail);
      for (let i = 0; i < 5; i += 1) {
        const ph = new THREE.Mesh(
          new RoundedBoxGeometry(0.07, 0.13, 0.02, 1, 0.008),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: i % 2 === 0 ? 0x0ea5e9 : 0x22c55e, emissiveIntensity: 0.35 }),
        );
        ph.position.set(-0.18 + i * 0.09, 0.08, 0);
        g.add(ph);
      }
      break;
    }
    case 'taxi_sign': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.18, 0.2, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.55, roughness: 0.2 }));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.14), redMat);
      cap.position.y = 0.1;
      g.add(base, cap);
      break;
    }
    case 'rotary_cover': {
      const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 3), darkMetal);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), redMat);
      top.position.y = 0.02;
      g.add(tri, top);
      break;
    }
    case 'wing_part': {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.12), darkMetal);
      legL.position.set(-0.22, -0.02, 0);
      const legR = legL.clone();
      legR.position.x = 0.22;
      const blade = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.05, 0.18, 2, 0.015), isRare ? goldMat : darkMetal);
      blade.position.y = 0.1;
      g.add(legL, legR, blade);
      break;
    }
    case 'bucket_seat': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.1, 0.28, 2, 0.025), redMat);
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.36, 0.08, 3, 0.03), redMat);
      back.position.set(0, 0.18, -0.1);
      back.rotation.x = -0.15;
      g.add(base, back);
      break;
    }
    case 'rim_cap': {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 18), goldMat);
      disc.rotation.z = Math.PI / 2;
      g.add(disc);
      break;
    }
    case 'wind_deflector': {
      const pane = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.2, 0.035, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.68, roughness: 0.08 }));
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.05), darkMetal);
      frame.position.y = -0.1;
      g.add(pane, frame);
      break;
    }
    case 'softtop_motor': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 14), metalMat);
      cyl.rotation.z = Math.PI / 2;
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.14, 0.16, 2, 0.02), darkMetal);
      box.position.y = 0.06;
      g.add(cyl, box);
      break;
    }
    case 'door_handle': {
      const bar = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.05, 0.28, 2, 0.015), metalMat);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.32), darkMetal);
      housing.position.x = -0.02;
      g.add(housing, bar);
      break;
    }
    case 'ev_screen': {
      const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.24, 0.035, 2, 0.015), darkMetal);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      disp.position.z = 0.02;
      g.add(bezel, disp);
      break;
    }
    case 'massage_remote': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.05, 0.24, 2, 0.015), darkMetal);
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), redMat);
      btn.position.set(0, 0.03, -0.04);
      g.add(body, btn);
      break;
    }
    case 'roof_tv': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.22, 0.04, 2, 0.015), darkMetal);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
      scr.position.z = 0.02;
      g.add(frame, scr);
      break;
    }
    case 'chrome_grille': {
      const gr = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.28, 0.06, 2, 0.02), metalMat);
      for (const y of [-0.07, 0, 0.07]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.022, 0.08), darkMetal);
        rib.position.y = y;
        g.add(rib);
      }
      g.add(gr);
      break;
    }
    case 'side_ladder': {
      const matL = darkMetal;
      const railA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.04), matL);
      railA.position.z = -0.1;
      const railB = railA.clone();
      railB.position.z = 0.1;
      g.add(railA, railB);
      for (const ry of [-0.18, -0.06, 0.06, 0.18]) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.22), matL);
        rung.position.y = ry;
        g.add(rung);
      }
      break;
    }
    case 'roof_spotlights': {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.08), darkMetal);
      g.add(bar);
      for (const lx of [-0.24, -0.08, 0.08, 0.24]) {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfacc15, emissiveIntensity: 0.45 }));
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(lx, 0.05, 0.03);
        g.add(lamp);
      }
      break;
    }
    case 'spare_cover': {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 22), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.45 }));
      disc.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.024, 8, 22), metalMat);
      ring.position.z = 0.06;
      g.add(disc, ring);
      break;
    }
    case 'frog_light': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 20), metalMat);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.35 }));
      g.add(ring, lens);
      break;
    }
    case 'porsche_crest': {
      const shield = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.24, 0.05, 2, 0.04), goldMat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), redMat);
      g.add(shield, band);
      break;
    }
    case 'jet_button': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.12, 0.16, 2, 0.02), darkMetal);
      const cap = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.08, 0.12, 2, 0.02), redMat);
      cap.position.y = 0.07;
      g.add(base, cap);
      break;
    }
    case 'diffuser': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.08, 0.2, 2, 0.02), darkMetal);
      g.add(base);
      for (const fx of [-0.15, -0.05, 0.05, 0.15]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.22), darkMetal);
        fin.position.set(fx, -0.02, 0);
        g.add(fin);
      }
      break;
    }
    case 'scissor_strut': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12), goldMat);
      cyl.rotation.z = 0.55;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 10), metalMat);
      rod.position.set(-0.08, 0.12, 0);
      rod.rotation.z = 0.55;
      g.add(cyl, rod);
      break;
    }
    case 'led_bar': {
      const strip = new THREE.Mesh(
        new RoundedBoxGeometry(0.1, 0.07, 0.52, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55 }),
      );
      g.add(strip);
      break;
    }
    case 'mirror_cap':
    case 'hubcap_box':
    case 'trim_box': {
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(0.24, 0.14, 0.2, 2, 0.025),
        meshKind === 'trim_box' ? redMat : meshKind === 'hubcap_box' ? goldMat : darkMetal,
      );
      g.add(box);
      break;
    }
    default: {
      g.add(new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.22, 2, 0.025), isRare ? goldMat : new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 })));
      break;
    }
  }

  if (isRare) {
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.23, 20), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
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
    emissiveIntensity: 0.32,
  });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 });

  if (taskDef.id === 'radiator_steam') {
    const rad = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.26, 0.14, 2, 0.02), bodyMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), baseMat);
    cap.position.y = 0.15;
    g.add(rad, cap);
  } else if (taskDef.id === 'battery_spark') {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.22, 0.22, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
    const plus = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 10), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    plus.position.set(-0.08, 0.14, 0);
    const minus = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 10), baseMat);
    minus.position.set(0.08, 0.14, 0);
    g.add(box, plus, minus);
  } else if (taskDef.id === 'ev_inverter_spark') {
    const hv = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.22, 0.24, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.04), baseMat);
    bolt.position.set(0, 0.06, 0.125);
    g.add(hv, bolt);
  } else if (taskDef.id === 'ev_coolant_valve') {
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32 }));
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), baseMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 0.11;
    g.add(valve, wheel);
  } else if (taskDef.id === 'ev_charge_port') {
    const socket = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 0.16, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), baseMat);
    plug.rotation.x = Math.PI / 2;
    plug.position.set(0, 0, 0.12);
    g.add(socket, plug);
  } else if (taskDef.id === 'snapped_belt') {
    const pulleyA = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), bodyMat);
    pulleyA.rotation.x = Math.PI / 2;
    pulleyA.position.set(-0.08, 0.02, 0);
    const pulleyB = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14), bodyMat);
    pulleyB.rotation.x = Math.PI / 2;
    pulleyB.position.set(0.1, -0.04, 0);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 18, Math.PI * 1.4), baseMat);
    belt.position.set(0.01, -0.01, 0.03);
    g.add(pulleyA, pulleyB, belt);
  } else if (taskDef.id === 'jammed_fan') {
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 18), bodyMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 10), baseMat);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.018), baseMat);
      blade.rotation.z = (i * Math.PI) / 4;
      g.add(blade);
    }
    g.add(shroud, hub);
  } else if (taskDef.id === 'squeaky_shock') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12), bodyMat);
    const spring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 14), baseMat);
    spring.rotation.x = Math.PI / 2;
    spring.position.y = 0.06;
    const springB = spring.clone();
    springB.position.y = -0.04;
    g.add(tube, spring, springB);
  } else if (taskDef.id === 'rear_brake_line') {
    const block = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.14, 0.14, 2, 0.02), bodyMat);
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.026, 8, 16, Math.PI), baseMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.04, 0.08, 0);
    g.add(block, tube);
  } else if (taskDef.id === 'ev_battery_tray') {
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.1, 0.26, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 }));
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), baseMat);
    bolt.position.y = 0.06;
    g.add(tray, bolt);
  } else if (taskDef.id === 'stuck_shifter') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.08, 0.22, 2, 0.02), bodyMat);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), bodyMat);
    stalk.position.y = 0.14;
    stalk.rotation.z = -0.22;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), baseMat);
    knob.position.set(0.03, 0.25, 0);
    g.add(base, stalk, knob);
  } else if (taskDef.id === 'ac_vent_leak') {
    const frame = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.2, 0.12, 2, 0.02), bodyMat);
    for (const ry of [-0.045, 0, 0.045]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.14), baseMat);
      slat.position.y = ry;
      g.add(slat);
    }
    g.add(frame);
  } else if (taskDef.id === 'ev_dash_glitch') {
    const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.18, 0.06, 2, 0.02), bodyMat);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.04), baseMat);
    screen.position.z = 0.03;
    g.add(bezel, screen);
  } else if (taskDef.id === 'oil_hose_leak') {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.042, 10, 18, Math.PI * 1.2), bodyMat);
    hose.rotation.y = Math.PI / 2;
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.075, 10), baseMat);
    clamp.position.set(0, 0.11, 0);
    g.add(hose, clamp);
  } else {
    const fuse = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 0.14, 2, 0.02), bodyMat);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), baseMat);
    cover.position.z = 0.07;
    g.add(fuse, cover);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.19, 0.24, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.11;
  ring.name = 'repair_ring';
  g.add(ring);

  g.userData.baseMat = baseMat;
  return g;
}

/**
 * Builds sculpted rounded OEM car with full Stage 3 9-category live 3D mods,
 * animated features (scissor doors, soft-top, pop-up lights, chameleon, RGB, flames, subwoofer bounce),
 * and custom front/rear logo plaques.
 */
export function buildStarterChassis3D(chassis, mods = null, customLogo = null, options = null) {
  const m = chassis.model3d;
  const opts = options || {};
  const activeMods = {
    paint: 'stock',
    wheels: 'stock',
    spoiler: 'stock',
    stance: 'stock',
    body: 'stock',
    lights: 'stock',
    exhaust: 'stock',
    decal: 'none',
    plate: 'HK 1997',
    special: 'none',
    softTopOpen: false,
    scissorDoorsOpen: false,
    ...(mods || {}),
  };

  const paintMod = getModItem('paint', activeMods.paint);
  const wheelMod = opts.wheelStyleOverride || getModItem('wheels', activeMods.wheels);
  const stanceMod = getModItem('stance', activeMods.stance);

  const rideY = Math.max(0.18, m.rideHeight + (stanceMod ? stanceMod.rideDelta : 0));
  const camber = stanceMod ? stanceMod.camber : 0;
  const hw = m.width * 0.5;
  const hl = m.length * 0.5;
  const wz = m.wheelBase * 0.5;
  const wx = hw + 0.02;

  const isPandaSkirt = Boolean(opts.isPanda || (paintMod && paintMod.isPanda));
  const showPandaDoorText = Boolean(opts.isPanda);
  const isRwb = Boolean(paintMod && paintMod.isRwbBag);
  const isCarbon = Boolean(paintMod && paintMod.isCarbon);
  const isTaxiPaint = Boolean(opts.isTaxi || (paintMod && paintMod.isTaxiPaint));
  const isChameleon = Boolean(paintMod && paintMod.isChameleon);
  const isEv = Boolean(opts.isEv);
  const spId = activeMods.special || 'none';
  const hasInteriorMod = spId === 'taxi_dash' || spId === 'takumi_cup' || spId === 'subwoofer';

  const paintHex = opts.paintOverride || (paintMod && paintMod.color ? paintMod.color : m.basePaint);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isRwb || isCarbon ? '#FFFFFF' : paintHex),
    map: isRwb ? createRwbBagTexture() : isCarbon ? createCarbonWeaveTexture() : null,
    roughness: paintMod && paintMod.matte ? 0.68 : paintMod && paintMod.metallic ? 0.12 : 0.22,
    metalness: paintMod && paintMod.metallic ? 0.94 : paintMod && paintMod.matte ? 0.12 : isCarbon ? 0.42 : 0.24,
    clearcoat: paintMod && paintMod.matte ? 0.08 : 0.96,
    clearcoatRoughness: 0.08,
  });

  const roofMat = isTaxiPaint
    ? new THREE.MeshPhysicalMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.72, clearcoat: 0.94 })
    : opts.isRedVan
      ? new THREE.MeshPhysicalMaterial({ color: 0xc81e1e, roughness: 0.24, clearcoat: 0.9 })
      : bodyMat;

  const root = new THREE.Group();
  const bodyBounceGroup = new THREE.Group();
  root.add(bodyBounceGroup);

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.46, metalness: 0.3 });
  const darkCarbonMat = new THREE.MeshPhysicalMaterial({
    map: createCarbonWeaveTexture(),
    roughness: 0.22,
    metalness: 0.45,
    clearcoat: 0.9,
  });
  // Keep glass semi-transparent so interior mods (lucky cat, paper cup, subwoofer) are visible inside the cabin
  const glassMat = makeWindowGlassMaterial({ opacity: hasInteriorMod ? 0.36 : 0.58 });
  const spec = getBodyAndGreenhouseSpecs(chassis.id, m, rideY);

  // Sculpted beveled lower body shell
  const bodyGeo = createProfileGeometry(spec.lower, m.width, { bevelThickness: 0.09, bevelSize: 0.05, bevelSegments: 3 });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyBounceGroup.add(bodyMesh);

  if (opts.isRedVan) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, m.length - 0.16), stripeMat);
      st.position.set(sx * (hw + 0.015), rideY + m.bodyHeight * 0.62, 0);
      bodyBounceGroup.add(st);
    }
  }

  const cabinBaseY = rideY + m.bodyHeight;
  const roofY = cabinBaseY + m.cabinHeight;
  const wsZ = m.cabinOffsetZ + m.cabinLength * 0.48;
  let softTopPivot = null;
  let roofTopY = roofY + 0.05;

  if (m.isConvertible) {
    roofTopY = cabinBaseY + 0.46;
    const tub = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.82, 0.14, m.cabinLength), new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.8 }));
    tub.position.set(0, cabinBaseY + 0.02, m.cabinOffsetZ);
    bodyBounceGroup.add(tub);

    for (const sx of [-0.34, 0.34]) {
      const seatBack = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.44, 0.14, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0x8b4f24, roughness: 0.65 }));
      seatBack.position.set(sx, cabinBaseY + 0.24, m.cabinOffsetZ - 0.25);
      seatBack.rotation.x = -0.18;
      bodyBounceGroup.add(seatBack);
    }

    const wsGlass = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.78, 0.42, 0.04, 2, 0.015), glassMat);
    wsGlass.position.set(0, cabinBaseY + 0.23, wsZ);
    wsGlass.rotation.x = -0.52;
    bodyBounceGroup.add(wsGlass);

    for (const sx of [-1, 1]) {
      addSlantedPillar(bodyBounceGroup, sx * m.width * 0.41, cabinBaseY + 0.04, wsZ + 0.1, cabinBaseY + 0.4, wsZ - 0.1, 0.055, 0.065, roofMat);
    }
    const wsHeader = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.86, 0.055, 0.065, 2, 0.015), roofMat);
    wsHeader.position.set(0, cabinBaseY + 0.41, wsZ - 0.1);
    bodyBounceGroup.add(wsHeader);

    // Articulated Convertible Soft-Top (opens/closes smoothly in garage!)
    softTopPivot = new THREE.Group();
    softTopPivot.position.set(0, cabinBaseY + 0.06, m.cabinOffsetZ - m.cabinLength * 0.5);
    const canvasMat = isTaxiPaint ? roofMat : new THREE.MeshStandardMaterial({ color: 0x2a2c32, roughness: 0.86 });
    const topCanopy = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.83, 0.14, m.cabinLength * 0.88, 3, 0.05), canvasMat);
    topCanopy.position.set(0, 0.36, m.cabinLength * 0.42);
    const rearSlope = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.82, 0.34, 0.12, 2, 0.04), canvasMat);
    rearSlope.position.set(0, 0.2, 0.05);
    rearSlope.rotation.x = 0.28;
    softTopPivot.add(topCanopy, rearSlope);
    softTopPivot.rotation.x = activeMods.softTopOpen ? -1.42 : 0;
    softTopPivot.scale.y = activeMods.softTopOpen ? 0.35 : 1.0;
    bodyBounceGroup.add(softTopPivot);

    const stowBoot = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.84, 0.16, 0.44, 3, 0.05), canvasMat);
    stowBoot.position.set(0, cabinBaseY + 0.1, m.cabinOffsetZ - m.cabinLength * 0.52);
    bodyBounceGroup.add(stowBoot);
  } else if (spec.glass) {
    // Dark cabin interior floor & dashboard so transparent windows look realistic and frame interior mods
    const innerFloor = new THREE.Mesh(
      new THREE.BoxGeometry(m.width * 0.78, 0.08, m.cabinLength * 0.8),
      new THREE.MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.9 }),
    );
    innerFloor.position.set(0, cabinBaseY + 0.04, m.cabinOffsetZ);
    const innerDash = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.74, 0.18, 0.34, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x2c2724, roughness: 0.78 }),
    );
    innerDash.position.set(0, cabinBaseY + 0.12, m.cabinOffsetZ + m.cabinLength * 0.26);
    bodyBounceGroup.add(innerFloor, innerDash);

    const glassW = m.width * 0.84;
    const glassGeo = createProfileGeometry(spec.glass, glassW, { bevelThickness: 0.035, bevelSize: 0.02, bevelSegments: 2 });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    bodyBounceGroup.add(glassMesh);

    const [rBack, rFront] = spec.roofZ;
    const roofLen = Math.max(0.4, rFront - rBack);
    const roofCap = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.86, 0.085, roofLen + 0.08, 3, 0.035), roofMat);
    roofCap.position.set(0, roofY + 0.005, (rBack + rFront) * 0.5);
    roofCap.castShadow = true;
    roofCap.receiveShadow = true;
    bodyBounceGroup.add(roofCap);

    const gRearB = spec.glass[0][0];
    const gFrontB = spec.glass[1][0];
    const sillLen = Math.max(0.6, gFrontB - gRearB);
    for (const sx of [-1, 1]) {
      const sill = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.038, sillLen, 1, 0.01), trimMat);
      sill.position.set(sx * (glassW * 0.5 + 0.01), cabinBaseY + 0.02, (gRearB + gFrontB) * 0.5);
      bodyBounceGroup.add(sill);

      for (const p of spec.pillars) {
        addSlantedPillar(
          bodyBounceGroup,
          sx * (glassW * 0.5 + 0.008),
          p.yB, p.zB, p.yT, p.zT,
          0.048, p.depth,
          p.body ? roofMat : trimMat,
        );
      }
    }
  }

  const flames = [];
  const rgbHeadMats = [];
  const rgbTailMats = [];

  addScaleModelDetails(bodyBounceGroup, chassis.id, m, rideY, bodyMat, {
    plateText: activeMods.plate || 'HK 1997',
    isPanda: isPandaSkirt,
    showPandaDoorText,
    isEv,
    exhaustId: activeMods.exhaust,
    decalId: activeMods.decal,
    isGoldPlate: activeMods.decal === 'gold_plate',
    lightsId: activeMods.lights,
    flamesOut: flames,
    tailRgbOut: rgbTailMats,
  });

  // ===== Body Kit Mods =====
  const bodyId = activeMods.body || 'stock';
  const scissorPivots = [];
  if (bodyId === 'drift_stitch') {
    const stitchMat = new THREE.MeshStandardMaterial({ map: createDriftStitchTexture(), roughness: 0.65 });
    const patches = [
      { pos: [hw * 0.58, rideY + 0.24, hl + 0.09], rotY: 0.14, size: [0.42, 0.16, 0.028] },
      { pos: [-hw * 0.6, rideY + 0.25, -hl - 0.09], rotY: Math.PI - 0.14, size: [0.42, 0.16, 0.028] },
      { pos: [hw + 0.025, rideY + 0.28, wz - 0.3], rotY: Math.PI / 2, size: [0.42, 0.15, 0.026] },
      { pos: [-hw - 0.025, rideY + 0.28, -wz + 0.3], rotY: -Math.PI / 2, size: [0.42, 0.15, 0.026] },
    ];
    for (const pt of patches) {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(...pt.size), stitchMat);
      patch.position.set(...pt.pos);
      patch.rotation.y = pt.rotY;
      bodyBounceGroup.add(patch);
    }
  } else if (bodyId === 'carbon_hood') {
    // Derive exact hood endpoints & slope angle directly from spec.lower so it hugs every chassis nose cleanly
    const lPts = spec.lower || [];
    const frontUpper = lPts[3] || [hl - 0.1, cabinBaseY];
    const hoodRear = lPts[4] || [m.cabinOffsetZ + m.cabinLength * 0.5, cabinBaseY + 0.03];
    const dz = frontUpper[0] - hoodRear[0];
    const dy = frontUpper[1] - hoodRear[1];
    const hoodLen = Math.max(0.32, Math.hypot(dz, dy) - 0.06);
    const hoodPitch = -Math.atan2(dy, dz);
    const hoodOverlay = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.84, 0.048, hoodLen, 2, 0.015),
      darkCarbonMat,
    );
    hoodOverlay.position.set(
      0,
      (frontUpper[1] + hoodRear[1]) * 0.5 + 0.062,
      (frontUpper[0] + hoodRear[0]) * 0.5,
    );
    hoodOverlay.rotation.x = hoodPitch;
    hoodOverlay.castShadow = true;
    bodyBounceGroup.add(hoodOverlay);
  } else if (bodyId === 'widebody') {
    const flareR = m.wheelRadius + 0.075;
    const flareY = Math.min(m.wheelRadius + 0.03, cabinBaseY - flareR - 0.04);
    for (const sx of [-1, 1]) {
      for (const sz of [-wz, wz]) {
        const flare = new THREE.Mesh(
          new THREE.TorusGeometry(flareR, 0.075, 10, 18, Math.PI),
          bodyMat,
        );
        flare.rotation.y = Math.PI / 2;
        flare.position.set(sx * (hw + 0.06), flareY, sz);
        flare.castShadow = true;
        bodyBounceGroup.add(flare);
      }
      const skirt = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.1, wz * 1.45, 2, 0.025), darkCarbonMat);
      skirt.position.set(sx * (hw + 0.05), rideY + 0.08, 0);
      bodyBounceGroup.add(skirt);
    }
    const splitter = new THREE.Mesh(new RoundedBoxGeometry(m.width + 0.2, 0.055, 0.28, 2, 0.015), darkCarbonMat);
    splitter.position.set(0, rideY + 0.05, hl + 0.12);
    const diffuser = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.94, 0.11, 0.2, 2, 0.02), darkCarbonMat);
    diffuser.position.set(0, rideY + 0.08, -hl - 0.08);
    bodyBounceGroup.add(splitter, diffuser);
  } else if (bodyId === 'scissor_doors') {
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * (hw + 0.018), rideY + m.bodyHeight * 0.62, m.cabinOffsetZ + 0.42);
      const panel = new THREE.Mesh(new RoundedBoxGeometry(0.065, m.bodyHeight * 0.72, 0.86, 2, 0.02), bodyMat);
      panel.position.set(sx * 0.02, -m.bodyHeight * 0.12, -0.43);
      panel.castShadow = true;
      const winRail = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.04, 0.78, 1, 0.01), trimMat);
      winRail.position.set(sx * 0.02, m.bodyHeight * 0.28, -0.43);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));
      strut.position.set(sx * 0.01, -0.06, -0.2);
      strut.rotation.x = -0.52;
      pivot.add(panel, winRail, strut);
      // Positive X rotation lifts the rear (-Z) edge UPWARD skyward like real Lamborghini scissor doors!
      pivot.rotation.x = activeMods.scissorDoorsOpen ? 1.02 : 0;
      pivot.rotation.z = activeMods.scissorDoorsOpen ? sx * -0.14 : 0;
      bodyBounceGroup.add(pivot);
      scissorPivots.push({ pivot, side: sx });
    }
  }

  // ===== Roof Rack / Rear Spare (SUV defaults) =====
  if (m.hasRoofRack || (activeMods.special === 'roof_cargo' && !m.isConvertible)) {
    const rackY = roofTopY + 0.04;
    const rackMat = new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.5 });
    for (const rx of [-m.width * 0.34, m.width * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, m.cabinLength * 0.7), rackMat);
      rail.position.set(rx, rackY, m.cabinOffsetZ);
      bodyBounceGroup.add(rail);
    }
  }

  if (m.hasRearSpare) {
    const spare = makeWheelMesh(m.wheelRadius * 0.84, 0.22, { wheelStyle: wheelMod, side: 1 });
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, rideY + m.bodyHeight * 0.78, -hl - 0.14);
    bodyBounceGroup.add(spare);
  }

  // ===== Special Easter-Egg Mods =====
  let underglowLight = null;
  let underglowMats = [];
  if (spId === 'taxi_dash') {
    const cat = makePartMesh('lucky_cat', false);
    cat.scale.setScalar(0.85);
    cat.position.set(-0.28, cabinBaseY + 0.18, m.cabinOffsetZ + m.cabinLength * 0.28);
    const phones = makePartMesh('phone_mounts_5', false);
    phones.scale.setScalar(0.95);
    phones.position.set(0.16, cabinBaseY + 0.16, m.cabinOffsetZ + m.cabinLength * 0.28);
    bodyBounceGroup.add(cat, phones);
  } else if (spId === 'takumi_cup') {
    const cup = makePartMesh('paper_cup', false);
    cup.scale.setScalar(1.22);
    cup.position.set(0, cabinBaseY + 0.22, m.cabinOffsetZ + m.cabinLength * 0.22);
    bodyBounceGroup.add(cup);
  } else if (spId === 'mk_underglow') {
    for (const sx of [-1, 1]) {
      const tubeMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, wz * 1.65), tubeMat);
      tube.position.set(sx * (hw - 0.06), Math.max(0.06, rideY - 0.02), 0);
      bodyBounceGroup.add(tube);
      underglowMats.push(tubeMat);
    }
    underglowLight = new THREE.PointLight(0x06b6d4, 5.8, 5.2, 1.5);
    underglowLight.position.set(0, 0.16, 0);
    root.add(underglowLight);
  } else if (spId === 'taxi_sign') {
    const sign = makePartMesh('taxi_sign', false);
    sign.scale.setScalar(1.08);
    if (m.isConvertible) {
      sign.position.set(0, cabinBaseY + 0.5, wsZ - 0.1);
    } else {
      sign.position.set(0, roofTopY + 0.12, m.cabinOffsetZ + 0.1);
    }
    bodyBounceGroup.add(sign);
  } else if (spId === 'roof_cargo') {
    const boxMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.35, clearcoat: 0.8 });
    if (m.isConvertible) {
      const rack = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.56, 0.04, 0.44, 2, 0.01), trimMat);
      rack.position.set(0, cabinBaseY + 0.08, -hl + 0.34);
      const caseBox = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.48, 0.18, 0.36, 3, 0.04), boxMat);
      caseBox.position.set(0, cabinBaseY + 0.16, -hl + 0.34);
      caseBox.castShadow = true;
      bodyBounceGroup.add(rack, caseBox);
    } else {
      const box = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.56, 0.26, m.cabinLength * 0.62, 3, 0.06), boxMat);
      box.position.set(0, roofTopY + 0.2, m.cabinOffsetZ - 0.04);
      box.castShadow = true;
      bodyBounceGroup.add(box);
    }
    if (chassis.id === 'suv') {
      const spots = makePartMesh('roof_spotlights', false);
      spots.position.set(0, roofTopY + 0.08, m.cabinOffsetZ + m.cabinLength * 0.42);
      const ladder = makePartMesh('side_ladder', false);
      ladder.rotation.y = Math.PI / 2;
      ladder.position.set(hw + 0.07, rideY + m.bodyHeight * 0.88, m.cabinOffsetZ - 0.38);
      const cover = makePartMesh('spare_cover', false);
      cover.position.set(0, rideY + m.bodyHeight * 0.78, -hl - 0.22);
      bodyBounceGroup.add(spots, ladder, cover);
    }
  } else if (spId === 'subwoofer') {
    for (const sx of [-0.28, 0.28]) {
      const cab = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.32, 0.28, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 }));
      cab.position.set(sx, cabinBaseY + 0.18, m.cabinOffsetZ - m.cabinLength * 0.28);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.25 }));
      cone.rotation.x = Math.PI / 2;
      cone.position.set(sx, cabinBaseY + 0.19, m.cabinOffsetZ - m.cabinLength * 0.28 + 0.14);
      bodyBounceGroup.add(cab, cone);
    }
  }

  // ===== Spoiler Mod (with active wing anim handle) =====
  const spoilerAnim = addSpoilerMod(bodyBounceGroup, activeMods.spoiler, chassis, m, rideY, bodyMat);

  // ===== Headlight Mods =====
  const lightsId = activeMods.lights || 'stock';
  const headlightGroup = new THREE.Group();
  bodyBounceGroup.add(headlightGroup);
  const popupPivots = [];

  if (lightsId === 'popup_86') {
    const popY = cabinBaseY + (chassis.id === 'van' ? 0.14 : 0.085);
    for (const sx of [-1, 1]) {
      const podPivot = new THREE.Group();
      podPivot.position.set(sx * m.width * 0.32, popY, hl - 0.24);
      const housing = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.18, 0.24, 2, 0.02), bodyMat);
      housing.position.set(0, 0.08, 0.06);
      const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfde047, emissiveIntensity: 0.72 });
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.04), lensMat);
      lens.position.set(0, 0.08, 0.18);
      podPivot.add(housing, lens);
      headlightGroup.add(podPivot);
      popupPivots.push(podPivot);
    }
  } else if (lightsId === 'frog_911') {
    for (const sx of [-1, 1]) {
      const pod = makePartMesh('frog_light', false);
      pod.scale.setScalar(1.22);
      pod.position.set(sx * m.width * 0.34, cabinBaseY + 0.01, hl + 0.045);
      headlightGroup.add(pod);
    }
  } else if (lightsId === 'cyber_led') {
    const bar = new THREE.Mesh(
      new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.05, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.5 }),
    );
    bar.position.set(0, rideY + m.bodyHeight * 0.6, hl + 0.088);
    headlightGroup.add(bar);
  } else {
    for (const sx of [-1, 1]) {
      const hlMesh = makePartMesh('headlight', false);
      hlMesh.position.set(sx * m.width * 0.34, rideY + m.bodyHeight * 0.58, hl + 0.04);
      if (lightsId === 'mk_rgb') {
        hlMesh.traverse((ch) => {
          if (ch.isMesh && ch.material && ch.material.emissiveIntensity > 0) {
            ch.material = ch.material.clone();
            ch.material.emissiveIntensity = 1.25;
            rgbHeadMats.push(ch.material);
          }
        });
      }
      headlightGroup.add(hlMesh);
    }
  }

  // ===== Custom Hand-Drawn Logo Plaques (Front & Rear) =====
  if (customLogo && customLogo.dataUrl) {
    const logoTex = createLogoCanvasTexture(customLogo);
    const logoMat = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true });
    const badgeBackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.25 });

    const frontLogoG = new THREE.Group();
    const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.025), badgeBackMat);
    const fFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), logoMat);
    fFace.position.z = 0.015;
    frontLogoG.add(fBack, fFace);
    frontLogoG.position.set(0, rideY + m.bodyHeight * 0.62, hl + 0.082);
    bodyBounceGroup.add(frontLogoG);

    const rearLogoG = new THREE.Group();
    const rBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.025), badgeBackMat);
    const rFace = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), logoMat);
    rFace.position.z = 0.015;
    rearLogoG.add(rBack, rFace);
    rearLogoG.rotation.y = Math.PI;
    rearLogoG.position.set(0, rideY + m.bodyHeight * 0.62, -hl - 0.082);
    bodyBounceGroup.add(rearLogoG);
  }

  // ===== Wheels with stance camber (left/right properly mirrored!) =====
  const wheelRefs = {};
  for (const sx of [-1, 1]) {
    for (const z of [-wz, wz]) {
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth, {
        wheelStyle: wheelMod,
        camber: sx * camber,
        side: sx,
      });
      w.position.set(sx * wx, m.wheelRadius, z);
      root.add(w);
      if (sx === 1 && z === wz) wheelRefs.frontRight = w;
      if (sx === -1 && z === wz) wheelRefs.frontLeft = w;
    }
  }

  // Attach live animation updater for Garage / Turntable / Title
  root.userData.updateShowcase = (dt, elapsedSec, beatPulse = 0) => {
    if (isChameleon) {
      bodyMat.color.setHSL((elapsedSec * 0.14) % 1, 0.72, 0.52);
    }
    if (rgbHeadMats.length > 0 || rgbTailMats.length > 0) {
      const hue = (elapsedSec * 0.65) % 1;
      for (const mat of rgbHeadMats) {
        mat.color.setHSL(hue, 0.95, 0.62);
        mat.emissive.setHSL(hue, 1.0, 0.52);
      }
      if (lightsId === 'mk_rgb') {
        for (const mat of rgbTailMats) {
          const th = (hue + 0.5) % 1;
          mat.color.setHSL(th, 0.95, 0.58);
          mat.emissive.setHSL(th, 1.0, 0.45);
        }
      }
    }
    if (underglowLight) {
      const hue = (elapsedSec * 0.38) % 1;
      underglowLight.color.setHSL(hue, 0.95, 0.56);
      for (const mat of underglowMats) {
        mat.color.setHSL(hue, 0.95, 0.58);
      }
    }
    if (popupPivots.length > 0) {
      // Gentle winking / open-close cycle (0 = open upright, +0.52 = closed down)
      const wave = Math.sin(elapsedSec * 1.15);
      const ang = wave > 0.35 ? 0 : (0.35 - wave) * 0.56;
      for (const p of popupPivots) p.rotation.x = Math.min(0.52, Math.max(0, ang));
    }
    if (softTopPivot) {
      const tRot = activeMods.softTopOpen ? -1.42 : 0;
      const tScale = activeMods.softTopOpen ? 0.35 : 1.0;
      softTopPivot.rotation.x += (tRot - softTopPivot.rotation.x) * Math.min(1, dt * 6);
      softTopPivot.scale.y += (tScale - softTopPivot.scale.y) * Math.min(1, dt * 6);
    }
    if (scissorPivots.length > 0) {
      const targetX = activeMods.scissorDoorsOpen ? 1.02 : 0;
      for (const entry of scissorPivots) {
        const targetZ = activeMods.scissorDoorsOpen ? entry.side * -0.14 : 0;
        entry.pivot.rotation.x += (targetX - entry.pivot.rotation.x) * Math.min(1, dt * 7);
        entry.pivot.rotation.z += (targetZ - entry.pivot.rotation.z) * Math.min(1, dt * 7);
      }
    }
    if (flames.length > 0) {
      for (let i = 0; i < flames.length; i += 1) {
        const flicker = 0.72 + Math.sin(elapsedSec * 28 + i * 1.7) * 0.38;
        flames[i].scale.set(0.85 + Math.random() * 0.25, flicker, 0.85 + Math.random() * 0.25);
        flames[i].material.opacity = 0.45 + flicker * 0.36;
      }
    }
    if (spoilerAnim && spoilerAnim.kind === 'active_wing') {
      spoilerAnim.group.position.y = Math.sin(elapsedSec * 1.5) * 0.055;
    }
    if (spId === 'subwoofer') {
      const pump = Math.max(0, beatPulse) * 0.055;
      bodyBounceGroup.position.y = pump;
      bodyBounceGroup.scale.set(1 + pump * 0.35, 1 + pump * 0.22, 1 + pump * 0.15);
    } else {
      bodyBounceGroup.position.y = 0;
      bodyBounceGroup.scale.setScalar(1);
    }
  };

  root.userData.headlightGroup = headlightGroup;
  root.userData.wheelRefs = wheelRefs;
  return root;
}

/**
 * Builds the exact crashed customer car for the 3D moving newspaper photo.
 */
export function buildCrashVehicle3D(customerCar, _crashKind = 'brakes') {
  const chassis = getChassis(customerCar ? customerCar.chassisRef : 'hatchback');
  const mods = {
    paint: 'stock',
    wheels: 'stock',
    spoiler: customerCar && customerCar.spoilerStyle ? customerCar.spoilerStyle : customerCar && customerCar.isExotic ? 'active_wing' : 'stock',
    stance: 'stock',
    body: 'stock',
    lights: 'stock',
    exhaust: customerCar && customerCar.isEv ? 'stock' : 'cannon',
    decal: 'none',
    plate: customerCar ? customerCar.plateText : 'HK 888',
    special: 'none',
  };
  const group = buildStarterChassis3D(chassis, mods, null, {
    paintOverride: customerCar ? customerCar.paint : null,
    isPanda: Boolean(customerCar && customerCar.isPanda),
    isRedVan: Boolean(customerCar && customerCar.isRedVan),
    isTaxi: Boolean(customerCar && customerCar.isTaxi),
    isEv: Boolean(customerCar && customerCar.isEv),
    wheelStyleOverride: customerCar && customerCar.goldRims ? { rimColor: '#EAB308', style: 'mesh' } : null,
  });
  return {
    group,
    frontRightWheel: group.userData.wheelRefs ? group.userData.wheelRefs.frontRight : null,
    hideHeadlights: () => {
      if (group.userData.headlightGroup) group.userData.headlightGroup.visible = false;
    },
  };
}

/**
 * Builds sculpted glossy customer car with open hood, outward door, open-spoke wheel,
 * 5 lugnuts, stealable parts, and lighter translucent 3D repair FX.
 */
export function buildCustomerCar3D(customerCar, shiftParts, shiftRepairs = []) {
  const chassis = getChassis(customerCar.chassisRef);
  const m = chassis.model3d;
  const rideY = m.rideHeight;
  const root = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(customerCar.paint),
    roughness: 0.2,
    metalness: 0.22,
    clearcoat: 0.94,
    clearcoatRoughness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.48, metalness: 0.28 });
  const glassMat = makeWindowGlassMaterial({ opacity: 0.72 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.82 });

  const fz = m.length * 0.5;
  const wx = m.width * 0.5 + 0.02;
  const wz = m.wheelBase * 0.5;
  const bodyCenterY = rideY + m.bodyHeight * 0.5;
  const bodyTopY = rideY + m.bodyHeight;

  // Sculpted lower body shell (allows open hood & open right door)
  const lower = new THREE.Mesh(
    new RoundedBoxGeometry(m.width, m.bodyHeight, m.length, 4, 0.12),
    paintMat,
  );
  lower.position.y = bodyCenterY;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  // Detailed open engine bay (kept strictly below bodyTopY + 0.14 so parts/repairs stay unobstructed!)
  const bayDarkMat = new THREE.MeshStandardMaterial({ color: 0x262423, roughness: 0.82 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.84, roughness: 0.28 });
  const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.25 });
  const bayTray = new THREE.Mesh(
    new THREE.BoxGeometry(m.width * 0.82, 0.12, 0.82),
    bayDarkMat,
  );
  bayTray.position.set(0, bodyTopY - 0.005, fz - 0.5);
  root.add(bayTray);

  // Radiator core support bar & twin strut tower caps with mounting bolts
  const coreBar = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.8, 0.045, 0.075, 1, 0.012), trimMat);
  coreBar.position.set(0, bodyTopY + 0.075, fz - 0.14);
  root.add(coreBar);
  for (const sx of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.075, 14), paintMat);
    tower.position.set(sx * m.width * 0.33, bodyTopY + 0.068, fz - 0.68);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 12), trimMat);
    cap.position.set(sx * m.width * 0.33, bodyTopY + 0.11, fz - 0.68);
    root.add(tower, cap);
    for (let bi = 0; bi < 3; bi += 1) {
      const ang = (bi * Math.PI * 2) / 3;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 6), alumMat);
      bolt.position.set(sx * m.width * 0.33 + Math.cos(ang) * 0.08, bodyTopY + 0.11, fz - 0.68 + Math.sin(ang) * 0.08);
      root.add(bolt);
    }
  }
  if (customerCar.isEv) {
    // EV frunk tray + orange high-voltage braided conduit + silver power-unit shroud
    const frunk = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.06, 0.38, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }));
    frunk.position.set(0, bodyTopY + 0.068, fz - 0.48);
    const hvCable = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 18, Math.PI * 0.72), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    hvCable.rotation.x = Math.PI / 2;
    hvCable.position.set(0.02, bodyTopY + 0.095, fz - 0.56);
    const pdu = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.055, 0.22, 2, 0.015), alumMat);
    pdu.position.set(-0.08, bodyTopY + 0.072, fz - 0.72);
    root.add(frunk, hvCable, pdu);
  } else {
    // ICE ribbed aluminum valve cover, red oil cap, silver intake manifold & coolant hoses
    const block = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.08, 0.36, 2, 0.02), alumMat);
    block.position.set(-0.04, bodyTopY + 0.08, fz - 0.54);
    root.add(block);
    for (const rz of [-0.64, -0.57, -0.5, -0.43]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.022), trimMat);
      rib.position.set(-0.04, bodyTopY + 0.125, fz + rz);
      root.add(rib);
    }
    const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 12), redAccentMat);
    oilCap.position.set(-0.14, bodyTopY + 0.125, fz - 0.44);
    const intake = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.06, 0.34, 2, 0.015), alumMat);
    intake.position.set(0.16, bodyTopY + 0.095, fz - 0.52);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 16, Math.PI * 0.6), trimMat);
    hose.rotation.x = Math.PI / 2;
    hose.rotation.z = 0.5;
    hose.position.set(-0.06, bodyTopY + 0.092, fz - 0.3);
    root.add(oilCap, intake, hose);
  }

  // Hood pivoted wide open + dark sound-deadening insulation pad underneath
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, bodyTopY + 0.04, fz - 0.94);
  const hoodPanel = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.88, 0.06, 0.9, 3, 0.025), paintMat);
  hoodPanel.position.set(0, 0.02, 0.45);
  hoodPanel.castShadow = true;
  const hoodPad = new THREE.Mesh(
    new RoundedBoxGeometry(m.width * 0.72, 0.022, 0.72, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x1e1e20, roughness: 0.95 }),
  );
  hoodPad.position.set(0, -0.012, 0.46);
  hoodPivot.add(hoodPanel, hoodPad);
  hoodPivot.rotation.x = -0.9;
  root.add(hoodPivot);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 6), new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.8 }));
  rod.position.set(-m.width * 0.36, bodyTopY + 0.38, fz - 0.28);
  rod.rotation.x = 0.25;
  root.add(rod);

  // Cabin roof / convertible open-top framing + clear pillars + crisp tinted glass
  const roofY = bodyTopY + m.cabinHeight;
  const winFrontB = m.cabinOffsetZ + m.cabinLength * 0.52;
  const winFrontT = m.cabinOffsetZ + m.cabinLength * 0.36;
  const winRearB = m.cabinOffsetZ - m.cabinLength * 0.52;
  const winRearT = m.cabinOffsetZ - m.cabinLength * 0.36;
  const sideX = m.width * 0.42;

  const roofPaintMat = customerCar.isRedVan
    ? new THREE.MeshPhysicalMaterial({ color: 0xc81e1e, roughness: 0.24, clearcoat: 0.9 })
    : customerCar.isTaxi
      ? new THREE.MeshPhysicalMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.65, clearcoat: 0.92 })
      : paintMat;

  if (m.isConvertible) {
    // Open-top roadster: crisp framed windshield + rear stowed soft-top deck
    const wsDy = roofY - bodyTopY;
    const wsDz = winFrontB - winFrontT;
    const wsLen = Math.hypot(wsDy, wsDz);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.8, wsLen, 0.04), glassMat);
    ws.position.set(0, (bodyTopY + roofY) * 0.5, (winFrontB + winFrontT) * 0.5);
    ws.rotation.x = -Math.atan2(wsDz, wsDy);
    root.add(ws);
    for (const sx of [-1, 1]) {
      addSlantedPillar(root, sx * sideX, bodyTopY + 0.02, winFrontB, roofY - 0.01, winFrontT, 0.055, 0.07, paintMat);
    }
    const wsHeader = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.86, 0.05, 0.06, 2, 0.015), paintMat);
    wsHeader.position.set(0, roofY - 0.02, winFrontT);
    root.add(wsHeader);
    const softDeck = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.82, 0.14, 0.46, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.85 }));
    softDeck.position.set(0, bodyTopY + 0.08, m.cabinOffsetZ - m.cabinLength * 0.5);
    root.add(softDeck);
  } else {
    const roof = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.86, 0.1, m.cabinLength * 0.9, 4, 0.042), roofPaintMat);
    roof.position.set(0, roofY, m.cabinOffsetZ);
    roof.castShadow = true;
    root.add(roof);

    const leftWin = new THREE.Mesh(new RoundedBoxGeometry(0.045, m.cabinHeight - 0.06, m.cabinLength * 0.84, 2, 0.015), glassMat);
    leftWin.position.set(-sideX, bodyTopY + m.cabinHeight * 0.5, m.cabinOffsetZ);
    root.add(leftWin);

    // Left side sill & A/B/C pillars
    const leftSill = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.036, m.cabinLength * 0.94, 1, 0.01), trimMat);
    leftSill.position.set(-sideX, bodyTopY + 0.03, m.cabinOffsetZ);
    root.add(leftSill);
    addSlantedPillar(root, -sideX, bodyTopY + 0.02, winFrontB, roofY - 0.01, winFrontT, 0.055, 0.075, roofPaintMat);
    addSlantedPillar(root, -sideX, bodyTopY + 0.02, m.cabinOffsetZ - 0.02, roofY - 0.01, m.cabinOffsetZ - 0.05, 0.055, 0.07, trimMat);
    addSlantedPillar(root, -sideX, bodyTopY + 0.02, winRearB, roofY - 0.01, winRearT, 0.06, 0.1, roofPaintMat);

    // Right side (+X) has A & C pillars, leaving wide open doorway to inspect/tap cabin parts!
    addSlantedPillar(root, sideX, bodyTopY + 0.02, winFrontB, roofY - 0.01, winFrontT, 0.055, 0.075, roofPaintMat);
    addSlantedPillar(root, sideX, bodyTopY + 0.02, winRearB, roofY - 0.01, winRearT, 0.06, 0.1, roofPaintMat);

    // Sloped windshield glass + header trim
    const wsDy = roofY - bodyTopY;
    const wsDz = winFrontB - winFrontT;
    const wsLen = Math.hypot(wsDy, wsDz);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.82, wsLen, 0.04), glassMat);
    ws.position.set(0, (bodyTopY + roofY) * 0.5, (winFrontB + winFrontT) * 0.5);
    ws.rotation.x = -Math.atan2(wsDz, wsDy);
    root.add(ws);

    const wsHeader = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.85, 0.05, 0.06, 2, 0.015), trimMat);
    wsHeader.position.set(0, roofY - 0.02, winFrontT);
    root.add(wsHeader);

    // Sloped rear window glass
    const rwDz = winRearT - winRearB;
    const rwLen = Math.hypot(wsDy, rwDz);
    const rw = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.82, rwLen, 0.04), glassMat);
    rw.position.set(0, (bodyTopY + roofY) * 0.5, (winRearB + winRearT) * 0.5);
    rw.rotation.x = Math.atan2(rwDz, wsDy);
    root.add(rw);
  }

  // Interior rear-view mirror
  const rvStem = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.02), trimMat);
  rvStem.position.set(0, roofY - 0.08, winFrontT + 0.02);
  const rvMirror = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.055, 0.024, 1, 0.008), trimMat);
  rvMirror.position.set(0, roofY - 0.12, winFrontT + 0.03);
  root.add(rvStem, rvMirror);

  // HK red minibus red belt stripe
  if (customerCar.isRedVan) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.35 });
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, m.length - 0.16), stripeMat);
    stripeL.position.set(-m.width * 0.505, bodyCenterY + 0.12, 0);
    const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, m.length * 0.36), stripeMat);
    stripeR.position.set(m.width * 0.505, bodyCenterY + 0.12, -m.length * 0.3);
    root.add(stripeL, stripeR);
  }

  const dash = new THREE.Mesh(new RoundedBoxGeometry(m.width * 0.78, 0.24, 0.44, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0x2c2724, roughness: 0.72 }));
  dash.position.set(0, bodyTopY + 0.14, m.cabinOffsetZ + m.cabinLength * 0.28);
  root.add(dash);

  // Instrument cluster hood + twin glowing gauge rings
  const gaugeHood = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.11, 0.16, 2, 0.03), trimMat);
  gaugeHood.position.set(0.36, bodyTopY + 0.28, m.cabinOffsetZ + m.cabinLength * 0.24);
  root.add(gaugeHood);
  for (const gx of [0.29, 0.43]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    ring.position.set(gx, bodyTopY + 0.275, m.cabinOffsetZ + m.cabinLength * 0.24 - 0.082);
    root.add(ring);
  }

  // Center console + gear shifter + handbrake lever
  const consoleBox = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.14, 0.58, 2, 0.025), trimMat);
  consoleBox.position.set(0, bodyTopY + 0.06, m.cabinOffsetZ - 0.04);
  const shifterStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.16, 8), alumMat);
  shifterStalk.position.set(0, bodyTopY + 0.19, m.cabinOffsetZ + 0.08);
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), redAccentMat);
  shifterKnob.position.set(0, bodyTopY + 0.27, m.cabinOffsetZ + 0.08);
  const handbrake = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.032, 0.18, 1, 0.008), trimMat);
  handbrake.position.set(0.03, bodyTopY + 0.15, m.cabinOffsetZ - 0.16);
  handbrake.rotation.x = 0.28;
  root.add(consoleBox, shifterStalk, shifterKnob, handbrake);

  // Twin seats with chrome headrest posts & sculpted headrests scaled strictly below roof underside
  const maxSeatTop = m.isConvertible ? m.cabinHeight + 0.12 : m.cabinHeight - 0.08;
  const headrestH = Math.min(0.1, Math.max(0.065, maxSeatTop * 0.24));
  const headrestY = bodyTopY + maxSeatTop - headrestH * 0.5;
  const postH = 0.04;
  const postY = headrestY - headrestH * 0.5 - 0.015;
  const backTop = postY - 0.015;
  const backBottom = bodyTopY + 0.02;
  const backH = Math.max(0.15, backTop - backBottom);
  const backY = (backTop + backBottom) * 0.5;
  for (const sx of [-0.34, 0.34]) {
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.44, 2, 0.04), interiorMat);
    seat.position.set(sx, bodyTopY + 0.04, m.cabinOffsetZ - 0.16);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.42, backH, 0.12, 2, 0.04), interiorMat);
    back.position.set(sx, backY, m.cabinOffsetZ - 0.34);
    back.rotation.x = -0.15;
    for (const px of [-0.08, 0.08]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, postH, 8), alumMat);
      post.position.set(sx + px, postY, m.cabinOffsetZ - 0.37);
      root.add(post);
    }
    const headrest = new THREE.Mesh(new RoundedBoxGeometry(0.24, headrestH, 0.1, 2, 0.03), interiorMat);
    headrest.position.set(sx, headrestY, m.cabinOffsetZ - 0.38);
    root.add(seat, back, headrest);
  }

  // 3-spoke steering wheel with hub cap
  const steerWheelGroup = new THREE.Group();
  steerWheelGroup.position.set(0.36, bodyTopY + 0.26, m.cabinOffsetZ + 0.16);
  steerWheelGroup.rotation.x = -0.45;
  const steerRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 10, 22), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 }));
  const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 12), trimMat);
  steerHub.rotation.x = Math.PI / 2;
  steerWheelGroup.add(steerRim, steerHub);
  for (const ang of [Math.PI, Math.PI / 2 - 0.35, -Math.PI / 2 + 0.35]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.13, 0.02), alumMat);
    sp.position.set(Math.sin(ang) * 0.068, Math.cos(ang) * 0.068, 0);
    sp.rotation.z = -ang;
    steerWheelGroup.add(sp);
  }
  root.add(steerWheelGroup);

  // Outward swung (+X) driver door with upper window frame & glass pane (frameless on convertible)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(m.width * 0.5, bodyCenterY, m.cabinOffsetZ + 0.42);
  const doorPanel = new THREE.Mesh(
    new RoundedBoxGeometry(0.08, m.bodyHeight * 0.88, 0.92, 3, 0.03),
    customerCar.isPanda ? new THREE.MeshStandardMaterial({ map: createPandaDoorTexture(), roughness: 0.26 }) : paintMat,
  );
  doorPanel.position.set(0, 0, -0.46);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);

  if (!m.isConvertible) {
    const doorGlassH = m.cabinHeight * 0.72;
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.025, doorGlassH, 0.74), glassMat);
    doorGlass.position.set(0, m.bodyHeight * 0.44 + doorGlassH * 0.5, -0.47);
    const doorTopRail = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.04, 0.82, 1, 0.01), trimMat);
    doorTopRail.position.set(0, m.bodyHeight * 0.44 + doorGlassH + 0.01, -0.48);
    const doorPostBack = new THREE.Mesh(new RoundedBoxGeometry(0.045, doorGlassH + 0.02, 0.045, 1, 0.01), trimMat);
    doorPostBack.position.set(0, m.bodyHeight * 0.44 + doorGlassH * 0.5, -0.86);
    const doorPostFront = new THREE.Mesh(new RoundedBoxGeometry(0.045, doorGlassH + 0.02, 0.045, 1, 0.01), trimMat);
    doorPostFront.position.set(0, m.bodyHeight * 0.44 + doorGlassH * 0.5, -0.1);
    doorPivot.add(doorGlass, doorTopRail, doorPostBack, doorPostFront);
  }

  doorPivot.rotation.y = -1.08;
  root.add(doorPivot);

  addScaleModelDetails(root, chassis.id, m, rideY, paintMat, {
    openSidePlusX: true,
    plateText: customerCar.plateText,
    isPanda: Boolean(customerCar.isPanda),
    showPandaDoorText: Boolean(customerCar.isPanda),
    isEv: Boolean(customerCar.isEv),
  });

  // Skip fixed factory spoiler if this car already places a stealable wing in rearWing slot!
  const hasStealableWing = Boolean(customerCar.loadout && customerCar.loadout.rearWing);
  if (!hasStealableWing && (customerCar.spoilerStyle || customerCar.isExotic || m.hasWing)) {
    addSpoilerMod(root, customerCar.spoilerStyle || (customerCar.isExotic ? 'active_wing' : 'stock'), chassis, m, rideY, paintMat);
  }

  // Wheels (support EVO gold rims and properly mirrored left/right spokes!)
  const wheelStyle = customerCar.goldRims ? { rimColor: '#EAB308', style: 'mesh' } : null;
  for (const x of [-wx, wx]) {
    for (const z of [-wz, wz]) {
      if (x === wx && z === wz) continue;
      const w = makeWheelMesh(m.wheelRadius, m.wheelWidth, { wheelStyle, side: x < 0 ? -1 : 1 });
      w.position.set(x, m.wheelRadius, z);
      root.add(w);
    }
  }

  const frontWheelGroup = new THREE.Group();
  frontWheelGroup.position.set(wx, m.wheelRadius, wz);
  frontWheelGroup.add(makeWheelMesh(m.wheelRadius, m.wheelWidth, { openSpoke: true, wheelStyle, side: 1 }));
  // Upgraded ventilated brake rotor disc (dark hat + 2 score rings) sitting right behind the caliper
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(m.wheelRadius * 0.65, m.wheelRadius * 0.65, 0.036, 28),
    new THREE.MeshStandardMaterial({ color: 0xb0b8c2, metalness: 0.88, roughness: 0.24 }),
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = m.wheelWidth * 0.14;
  frontWheelGroup.add(rotor);
  const rotorHat = new THREE.Mesh(
    new THREE.CylinderGeometry(m.wheelRadius * 0.28, m.wheelRadius * 0.28, 0.052, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 }),
  );
  rotorHat.rotation.z = Math.PI / 2;
  rotorHat.position.x = m.wheelWidth * 0.14;
  frontWheelGroup.add(rotorHat);
  for (const ringMul of [0.45, 0.57]) {
    const score = new THREE.Mesh(
      new THREE.TorusGeometry(m.wheelRadius * ringMul, 0.005, 6, 28),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.42 }),
    );
    score.rotation.y = Math.PI / 2;
    score.position.x = m.wheelWidth * 0.14 + 0.019;
    frontWheelGroup.add(score);
  }
  root.add(frontWheelGroup);

  // ===== Stealable Parts (generous ~1.5x padded mobile touch colliders; 12 non-overlapping slots) =====
  const partEntries = [];
  const slotWorldOffsets = {
    engine_bay: { pos: new THREE.Vector3(0.36, bodyTopY + 0.22, fz - 0.54), colSize: [0.76, 0.62, 0.72] },
    front_badge: { pos: new THREE.Vector3(0, rideY + m.bodyHeight * 0.62, fz + 0.07), colSize: [0.68, 0.5, 0.44] },
    roof_front: { pos: new THREE.Vector3(0, roofY + 0.16, m.cabinOffsetZ + m.cabinLength * 0.18), colSize: [0.68, 0.44, 0.56] },
    headlight_l: { pos: new THREE.Vector3(-m.width * 0.36, rideY + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.74, 0.56, 0.48] },
    headlight_r: { pos: new THREE.Vector3(m.width * 0.36, rideY + m.bodyHeight * 0.62, fz + 0.06), colSize: [0.74, 0.56, 0.48] },
    exhaust_pipe: { pos: new THREE.Vector3(wx + 0.04, rideY * 0.6, wz - 1.06), colSize: [0.78, 0.52, 0.74] },
    side_ext: { pos: new THREE.Vector3(wx + 0.06, bodyTopY - 0.06, m.cabinOffsetZ - 0.28), colSize: [0.46, 0.52, 0.62] },
    rear_wing_slot: { pos: new THREE.Vector3(0.32, m.isConvertible ? bodyTopY + 0.24 : bodyTopY + 0.34, -fz + 0.36), colSize: [0.82, 0.52, 0.56] },
    dash_item: { pos: new THREE.Vector3(-0.08, bodyTopY + 0.34, m.cabinOffsetZ + m.cabinLength * 0.26), colSize: [0.68, 0.54, 0.56] },
    cabin_safety: { pos: new THREE.Vector3(0.36, bodyTopY + 0.32, m.cabinOffsetZ + 0.12), colSize: [0.62, 0.58, 0.52] },
    cabin_floor: { pos: new THREE.Vector3(0.14, bodyTopY + 0.02, m.cabinOffsetZ - 0.16), colSize: [0.68, 0.42, 0.68] },
    cabin_roof: { pos: new THREE.Vector3(0.0, m.isConvertible ? bodyTopY + 0.22 : roofY - 0.12, m.cabinOffsetZ - (m.isConvertible ? m.cabinLength * 0.44 : 0.12)), colSize: [0.58, 0.38, 0.54] },
  };

  for (const slot of shiftParts) {
    const def = getPartDef(slot.partId);
    if (!def) continue;

    if (def.hiddenCategory === 'limit_lugnut') {
      for (let i = 0; i < 5; i += 1) {
        // Match the 5 open spokes exactly at (i * 2π) / 5
        const ang = (i * Math.PI * 2) / 5;
        const rBolt = m.wheelRadius * 0.44;
        const meshGroup = makePartMesh('lugnut', false);
        const localPos = new THREE.Vector3(m.wheelWidth * 0.56, Math.cos(ang) * rBolt, Math.sin(ang) * rBolt);
        meshGroup.position.copy(localPos);

        const collider = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), new THREE.MeshBasicMaterial({ visible: false }));
        collider.position.copy(localPos);
        collider.userData = { kind: 'steal', partSlotIndex: slot.slotIndex, partId: slot.partId, lugnutIndex: i, viewZone: 'wheel' };
        frontWheelGroup.add(meshGroup, collider);

        partEntries.push({
          slotIndex: slot.slotIndex, lugnutIndex: i, viewZone: 'wheel',
          meshGroup, collider, basePos: localPos.clone(), isRare: false, removed: false, holding: false,
        });
      }
      continue;
    }

    if (def.slotKey === 'brake_caliper') {
      // Positioned cleanly at 3:36 (252 deg) between spokes 3 (216°) & 4 (288°) with upright BRAKE text inside rim barrel
      const calAng = -1.885; // 252 deg
      const rCal = m.wheelRadius * 0.58;
      const localPos = new THREE.Vector3(m.wheelWidth * 0.34, Math.cos(calAng) * rCal, Math.sin(calAng) * rCal);
      const meshGroup = makePartMesh(def.meshKind, false);
      meshGroup.position.copy(localPos);
      meshGroup.rotation.x = -0.18;
      const collider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.16), new THREE.MeshBasicMaterial({ visible: false }));
      collider.position.copy(localPos);
      collider.rotation.x = -0.18;
      collider.userData = { kind: 'steal', partSlotIndex: slot.slotIndex, partId: slot.partId, lugnutIndex: null, viewZone: 'wheel' };
      frontWheelGroup.add(meshGroup, collider);
      partEntries.push({
        slotIndex: slot.slotIndex, lugnutIndex: null, isCaliper: true, viewZone: 'wheel',
        meshGroup, collider, basePos: localPos.clone(), isRare: false, removed: false, holding: false,
      });
      continue;
    }

    const cfg = slotWorldOffsets[def.slotKey];
    if (!cfg) continue;
    const meshGroup = makePartMesh(def.meshKind, def.isRare);
    meshGroup.position.copy(cfg.pos);
    const collider = new THREE.Mesh(new THREE.BoxGeometry(...cfg.colSize), new THREE.MeshBasicMaterial({ visible: false }));
    collider.position.copy(cfg.pos);
    collider.userData = { kind: 'steal', partSlotIndex: slot.slotIndex, partId: slot.partId, lugnutIndex: null, viewZone: def.viewZone };
    root.add(meshGroup, collider);
    partEntries.push({
      slotIndex: slot.slotIndex, lugnutIndex: null, viewZone: def.viewZone,
      meshGroup, collider, basePos: cfg.pos.clone(), isRare: Boolean(def.isRare), removed: false, holding: false,
    });
  }

  // ===== Broken Repair Tasks (9 distinct non-overlapping slots across front / wheel / cabin!) =====
  const repairOffsets = {
    repair_engine: { pos: new THREE.Vector3(-0.34, bodyTopY + 0.24, fz - 0.36), colSize: [0.5, 0.46, 0.44] },
    repair_engine_mid: { pos: new THREE.Vector3(-0.42, bodyTopY + 0.24, fz - 0.82), colSize: [0.46, 0.44, 0.44] },
    repair_front_grille: { pos: new THREE.Vector3(0.0, bodyTopY + 0.22, fz - 0.14), colSize: [0.46, 0.42, 0.4] },
    repair_wheel: { pos: new THREE.Vector3(wx + 0.14, rideY + 0.24, wz - 0.54), colSize: [0.46, 0.44, 0.46] },
    repair_wheel_rear: { pos: new THREE.Vector3(wx + 0.14, rideY + 0.32, -wz + 0.52), colSize: [0.46, 0.44, 0.46] },
    repair_rear_arch: { pos: new THREE.Vector3(wx + 0.12, m.wheelRadius + 0.42, -wz), colSize: [0.44, 0.42, 0.48] },
    repair_cabin: { pos: new THREE.Vector3(0.42, bodyTopY + 0.08, m.cabinOffsetZ + m.cabinLength * 0.28), colSize: [0.44, 0.38, 0.4] },
    repair_cabin_console: { pos: new THREE.Vector3(-0.22, bodyTopY + 0.16, m.cabinOffsetZ - 0.2), colSize: [0.42, 0.38, 0.42] },
    repair_cabin_vent: { pos: new THREE.Vector3(0.46, bodyTopY + 0.26, m.cabinOffsetZ - 0.42), colSize: [0.42, 0.38, 0.42] },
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
    const collider = new THREE.Mesh(new THREE.BoxGeometry(...cfg.colSize), new THREE.MeshBasicMaterial({ visible: false }));
    collider.position.copy(cfg.pos);
    collider.userData = { kind: 'repair', repairIndex: rep.repairIndex, taskId: rep.taskId, viewZone: def.viewZone };
    root.add(meshGroup, collider);

    repairEntries.push({
      repairIndex: rep.repairIndex, taskId: rep.taskId, def, viewZone: def.viewZone,
      meshGroup, collider, basePos: cfg.pos.clone(), fixed: Boolean(rep.fixed), holding: false, fxTimer: 0,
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
      if (!r.holding) r.meshGroup.position.copy(r.basePos);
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
    if (r.meshGroup.userData.baseMat) r.meshGroup.userData.baseMat.emissiveIntensity = 0.08;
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
        pos.y += 0.28;
        return { repairIndex: r.repairIndex, name: r.def.name, worldPos: pos };
      });
  }

  function getActiveStealEntries(viewZone) {
    return partEntries
      .filter((e) => !e.removed && e.viewZone === viewZone)
      .map((e) => {
        const pos = new THREE.Vector3();
        e.meshGroup.getWorldPosition(pos);
        pos.y += e.lugnutIndex !== null ? 0.01 : e.isCaliper ? 0.07 : 0.14;
        return {
          slotIndex: e.slotIndex,
          lugnutIndex: e.lugnutIndex,
          isRare: e.isRare,
          worldPos: pos,
        };
      });
  }

  function setWheelWobble(enabled) {
    wheelWobble = Boolean(enabled);
    if (!wheelWobble) frontWheelGroup.rotation.set(0, 0, 0);
  }

  function spawnRepairParticle(entry) {
    const fxKind = entry.def.fxKind;
    let mesh;
    let vel;
    let maxLife = 0.72;
    if (fxKind === 'steam') {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.032 + Math.random() * 0.02, 7, 7),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.36 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 0.14, 0.55 + Math.random() * 0.22, (Math.random() - 0.5) * 0.14);
      maxLife = 0.85;
    } else if (fxKind === 'spark') {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.024, 0.024),
        new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xfacc15 : 0x38bdf8 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.65 + Math.random() * 0.45, (Math.random() - 0.5) * 0.9);
      maxLife = 0.34;
    } else {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 7, 7),
        new THREE.MeshBasicMaterial({ color: 0x1c1917, transparent: true, opacity: 0.85 }),
      );
      vel = new THREE.Vector3((Math.random() - 0.5) * 0.12, -0.28, (Math.random() - 0.5) * 0.12);
      maxLife = 0.58;
    }
    mesh.position.copy(entry.basePos).add(new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.12, (Math.random() - 0.5) * 0.08));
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
        const pulse = 1 + Math.sin(elapsedSec * (e.isRare ? 5.2 : 2.8) + e.slotIndex) * (e.isRare ? 0.08 : 0.03);
        e.meshGroup.scale.setScalar(pulse);
      }
    }

    for (const r of repairEntries) {
      if (r.fixed) continue;
      const ring = r.meshGroup.getObjectByName('repair_ring');
      if (ring) ring.scale.setScalar(1 + Math.sin(elapsedSec * 5.0 + r.repairIndex) * 0.14);
      if (r.holding) {
        r.meshGroup.position.set(
          r.basePos.x + (Math.random() - 0.5) * 0.018,
          r.basePos.y + (Math.random() - 0.5) * 0.018,
          r.basePos.z + (Math.random() - 0.5) * 0.018,
        );
      }
      r.fxTimer -= dt;
      if (r.fxTimer <= 0) {
        r.fxTimer = r.def.fxKind === 'spark' ? 0.28 : 0.34;
        spawnRepairParticle(r);
      }
    }

    for (let i = repairFx.length - 1; i >= 0; i -= 1) {
      const fx = repairFx[i];
      fx.life -= dt;
      if (fx.fxKind === 'spark') fx.vel.y -= 3.2 * dt;
      if (fx.fxKind === 'oil') fx.vel.y -= 2.0 * dt;
      fx.mesh.position.addScaledVector(fx.vel, dt);
      const t = Math.max(0, fx.life / fx.maxLife);
      if (fx.fxKind === 'steam') {
        fx.mesh.scale.setScalar(1 + (1 - t) * 0.65);
        fx.mesh.material.opacity = t * 0.36;
      } else {
        fx.mesh.scale.setScalar(Math.max(0.08, t));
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

    if (fakeBadgeGroup && fakeBadgePop < 1) {
      fakeBadgePop = Math.min(1, fakeBadgePop + dt * 6.5);
      const s = 0.2 + Math.sin(fakeBadgePop * Math.PI * 0.65) * 0.88;
      fakeBadgeGroup.scale.setScalar(Math.min(1.06, Math.max(0.2, s)));
    }
  }

  let fakeBadgeGroup = null;
  let fakeBadgePop = 1;

  function applyFakeBadge(customDataUrl = null) {
    if (fakeBadgeGroup) {
      root.remove(fakeBadgeGroup);
      fakeBadgeGroup = null;
    }
    const cfg = slotWorldOffsets.front_badge;
    if (!cfg) return null;
    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.2, 0.04, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.35 }),
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.18),
      new THREE.MeshBasicMaterial({ map: createFakeBadgeTexture(customDataUrl) }),
    );
    face.position.z = 0.025;
    g.add(plate, face);
    g.position.copy(cfg.pos);
    g.scale.setScalar(0.2);
    root.add(g);
    fakeBadgeGroup = g;
    fakeBadgePop = 0.001;

    const worldPos = new THREE.Vector3();
    g.getWorldPosition(worldPos);
    return worldPos;
  }

  return {
    group: root,
    getInteractableColliders,
    setPartHolding,
    setRepairHolding,
    markRepairFixed,
    detachPart,
    applyFakeBadge,
    getPartWorldPos,
    getRepairWorldPos,
    getActiveRepairEntries,
    getActiveStealEntries,
    setWheelWobble,
    update,
  };
}
