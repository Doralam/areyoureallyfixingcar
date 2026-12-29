import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

/**
 * First-person stylized mechanic hands attached directly to the camera.
 * - idle: left hand rubs yellow microfiber cloth; right hand rests relaxed.
 * - working: right hand reaches forward holding steel ratchet wrench oscillating faster with progress!
 * - caught: both hands shoot up shaking in panic!
 */
export function buildFirstPersonHands() {
  const root = new THREE.Group();
  root.scale.setScalar(0.82);

  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.78 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.92 });

  function makeArm(sideSign) {
    const g = new THREE.Group();
    const darkSlate = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
    const trimOrange = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.6 });
    const palmMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });

    const sleeve = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.11, 0.34, 3, 0.03), sleeveMat);
    sleeve.position.set(0, 0, 0.18);
    const sleeveStripe = new THREE.Mesh(new RoundedBoxGeometry(0.116, 0.025, 0.24, 1, 0.008), trimOrange);
    sleeveStripe.position.set(0, 0.044, 0.18);
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.12, 0.06, 2, 0.02), darkSlate);
    cuff.position.set(0, 0, 0.02);
    const strap = new THREE.Mesh(new RoundedBoxGeometry(0.128, 0.036, 0.035, 1, 0.008), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    strap.position.set(0, 0.046, 0.015);
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.08, 0.13, 3, 0.03), gloveMat);
    hand.position.set(sideSign * 0.01, 0, -0.06);
    const knuckle = new THREE.Mesh(new RoundedBoxGeometry(0.092, 0.026, 0.042, 2, 0.01), darkSlate);
    knuckle.position.set(sideSign * 0.01, 0.036, -0.085);
    const palmGrip = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.02, 0.09, 1, 0.008), palmMat);
    palmGrip.position.set(sideSign * 0.01, -0.036, -0.065);
    const thumb = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.036, 0.075, 2, 0.014), gloveMat);
    thumb.position.set(-sideSign * 0.048, -0.005, -0.075);
    thumb.rotation.y = sideSign * 0.45;
    g.add(sleeve, sleeveStripe, cuff, strap, hand, knuckle, palmGrip, thumb);
    return g;
  }

  // Left hand + layered yellow microfiber wiping cloth (2 folds)
  const leftHand = makeArm(-1);
  const cloth = new THREE.Group();
  cloth.position.set(0.02, 0.04, -0.1);
  cloth.rotation.y = 0.35;
  const clothBottom = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.025, 0.16, 3, 0.012), clothMat);
  const clothFold = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.022, 0.11, 3, 0.01), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.9 }));
  clothFold.position.set(0.012, 0.02, -0.015);
  clothFold.rotation.y = -0.18;
  const clothCrease = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.016), new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.95 }));
  clothCrease.position.set(0.01, 0.03, 0.02);
  cloth.add(clothBottom, clothFold, clothCrease);
  leftHand.add(cloth);
  root.add(leftHand);

  // Right hand + steel ratchet wrench / cordless silent power drill
  const rightHand = makeArm(1);
  const darkGripMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.72 });
  const wrench = new THREE.Group();
  wrench.position.set(-0.02, 0.03, -0.12);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.024, 0.26, 2, 0.01), steelMat);
  handle.position.z = -0.06;
  const grip = new THREE.Mesh(
    new RoundedBoxGeometry(0.046, 0.036, 0.11, 2, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }),
  );
  grip.position.z = 0.04;
  for (const gz of [0.01, 0.04, 0.07]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.012), darkGripMat);
    rib.position.z = gz;
    wrench.add(rib);
  }
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.034, 16), steelMat);
  head.position.set(0, 0, -0.18);
  const dirSwitch = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.018, 0.036, 1, 0.006), darkGripMat);
  dirSwitch.position.set(0, 0.022, -0.18);
  const socketCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.048, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.88, roughness: 0.2 }));
  socketCollar.position.set(0, -0.032, -0.18);
  wrench.add(handle, grip, head, dirSwitch, socketCollar);
  wrench.visible = false;
  rightHand.add(wrench);

  const drillGroup = new THREE.Group();
  drillGroup.position.set(-0.02, 0.05, -0.12);
  const drillBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.078, 0.088, 0.19, 3, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34, metalness: 0.25 }),
  );
  drillBody.position.set(0, 0.035, -0.04);
  for (const vz of [-0.01, -0.035, -0.06]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.014, 0.012), darkGripMat);
    vent.position.set(0, 0.045, vz);
    drillGroup.add(vent);
  }
  const drillGrip = new THREE.Mesh(
    new RoundedBoxGeometry(0.048, 0.12, 0.06, 2, 0.016),
    darkGripMat,
  );
  drillGrip.position.set(0, -0.04, 0.02);
  drillGrip.rotation.x = 0.22;
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.024), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  trigger.position.set(0, -0.012, -0.016);
  const ledBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.015, 10), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  ledBezel.rotation.x = Math.PI / 2;
  ledBezel.position.set(0, -0.004, -0.13);
  const drillBattery = new THREE.Mesh(
    new RoundedBoxGeometry(0.074, 0.048, 0.095, 2, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 }),
  );
  drillBattery.position.set(0, -0.1, 0.04);
  for (let i = 0; i < 3; i += 1) {
    const pip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: i < 2 ? 0x22c55e : 0xfacc15 }));
    pip.position.set(-0.018 + i * 0.018, -0.095, 0.09);
    drillGroup.add(pip);
  }
  const drillChuck = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.06, 12), darkGripMat);
  drillChuck.rotation.x = Math.PI / 2;
  drillChuck.position.set(0, 0.035, -0.16);
  const chuckRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12), steelMat);
  chuckRing.position.set(0, 0.035, -0.165);
  drillChuck.add(chuckRing);
  const drillBit = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.125, 6), steelMat);
  drillBit.rotation.x = Math.PI / 2;
  drillBit.position.set(0, 0.035, -0.242);
  drillGroup.add(drillBody, drillGrip, trigger, ledBezel, drillBattery, drillChuck, drillBit);
  drillGroup.visible = false;
  rightHand.add(drillGroup);

  root.add(rightHand);

  const lPos = new THREE.Vector3(-0.36, -0.46, -0.58);
  const rPos = new THREE.Vector3(0.38, -0.48, -0.58);
  const lTarget = lPos.clone();
  const rTarget = rPos.clone();

  leftHand.position.copy(lPos);
  rightHand.position.copy(rPos);

  function update(dt, elapsedSec, pose = 'idle', progress01 = 0, { drillLevel = 0 } = {}) {
    if (pose === 'working' || pose === 'repairing') {
      const useDrill = pose === 'working' && drillLevel > 0;
      cloth.visible = false;
      wrench.visible = !useDrill;
      drillGroup.visible = useDrill;

      if (useDrill) {
        const vib = 0.009 + progress01 * 0.01;
        lTarget.set(-0.34, -0.42, -0.58);
        rTarget.set(0.21 + Math.sin(elapsedSec * 38) * vib, -0.29 + Math.cos(elapsedSec * 42) * vib, -0.55);
        rightHand.rotation.set(0.12, 0.05, Math.sin(elapsedSec * 30) * 0.04);
        drillBit.rotation.y += dt * (28 + drillLevel * 12);
        drillChuck.rotation.y += dt * (20 + drillLevel * 10);
      } else {
        const speed = pose === 'repairing' ? 8 : 10 + progress01 * 18;
        lTarget.set(-0.34, -0.42, -0.58);
        rTarget.set(0.22 + Math.sin(elapsedSec * speed) * 0.022, -0.3 + Math.cos(elapsedSec * speed) * 0.018, -0.56);
        rightHand.rotation.z = 0.25 + Math.sin(elapsedSec * speed) * 0.28;
        rightHand.rotation.x = 0.18;
      }
      leftHand.rotation.set(0.15, -0.2, -0.2);
    } else if (pose === 'caught') {
      cloth.visible = true;
      wrench.visible = false;
      drillGroup.visible = false;
      lTarget.set(-0.28, -0.06 + Math.sin(elapsedSec * 24) * 0.02, -0.54);
      rTarget.set(0.28, -0.06 + Math.cos(elapsedSec * 24) * 0.02, -0.54);
      leftHand.rotation.set(-0.55, 0.2, 0.35);
      rightHand.rotation.set(-0.55, -0.2, -0.35);
    } else {
      // Low unobtrusive idle cloth-wiping tucked at bottom corners
      cloth.visible = true;
      wrench.visible = false;
      drillGroup.visible = false;
      const wipeX = Math.cos(elapsedSec * 3.0) * 0.05;
      const wipeY = Math.sin(elapsedSec * 3.0) * 0.025;
      lTarget.set(-0.34 + wipeX, -0.44 + wipeY, -0.58);
      rTarget.set(0.38, -0.48 + Math.sin(elapsedSec * 2.0) * 0.012, -0.6);
      leftHand.rotation.set(0.28, -0.15, -0.1 + wipeX * 0.6);
      rightHand.rotation.set(0.18, 0.2, 0.18);
    }

    // Fast recoil when releasing!
    const lerpRate = pose === 'idle' ? 16 : 12;
    lPos.lerp(lTarget, Math.min(1, dt * lerpRate));
    rPos.lerp(rTarget, Math.min(1, dt * lerpRate));
    leftHand.position.copy(lPos);
    rightHand.position.copy(rPos);
  }

  return { group: root, update };
}
