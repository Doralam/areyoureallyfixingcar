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
    const sleeve = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.11, 0.34, 3, 0.03), sleeveMat);
    sleeve.position.set(0, 0, 0.18);
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.12, 0.06, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
    cuff.position.set(0, 0, 0.02);
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.08, 0.13, 3, 0.03), gloveMat);
    hand.position.set(sideSign * 0.01, 0, -0.06);
    g.add(sleeve, cuff, hand);
    return g;
  }

  // Left hand + yellow wiping cloth
  const leftHand = makeArm(-1);
  const cloth = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.04, 0.16, 3, 0.02), clothMat);
  cloth.position.set(0.02, 0.04, -0.1);
  cloth.rotation.y = 0.35;
  leftHand.add(cloth);
  root.add(leftHand);

  // Right hand + steel ratchet wrench / cordless silent power drill
  const rightHand = makeArm(1);
  const wrench = new THREE.Group();
  wrench.position.set(-0.02, 0.03, -0.12);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.025, 0.26, 2, 0.01), steelMat);
  handle.position.z = -0.06;
  const grip = new THREE.Mesh(
    new RoundedBoxGeometry(0.045, 0.035, 0.11, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
  );
  grip.position.z = 0.04;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), steelMat);
  head.position.set(0, 0, -0.18);
  wrench.add(handle, grip, head);
  wrench.visible = false;
  rightHand.add(wrench);

  const drillGroup = new THREE.Group();
  drillGroup.position.set(-0.02, 0.05, -0.12);
  const drillBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.075, 0.085, 0.19, 3, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34, metalness: 0.25 }),
  );
  drillBody.position.set(0, 0.035, -0.04);
  const drillGrip = new THREE.Mesh(
    new RoundedBoxGeometry(0.048, 0.12, 0.06, 2, 0.016),
    new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.72 }),
  );
  drillGrip.position.set(0, -0.04, 0.02);
  drillGrip.rotation.x = 0.22;
  const drillBattery = new THREE.Mesh(
    new RoundedBoxGeometry(0.072, 0.048, 0.095, 2, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 }),
  );
  drillBattery.position.set(0, -0.1, 0.04);
  const drillChuck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.055, 10), steelMat);
  drillChuck.rotation.x = Math.PI / 2;
  drillChuck.position.set(0, 0.035, -0.16);
  const drillBit = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 6), steelMat);
  drillBit.rotation.x = Math.PI / 2;
  drillBit.position.set(0, 0.035, -0.24);
  drillGroup.add(drillBody, drillGrip, drillBattery, drillChuck, drillBit);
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
