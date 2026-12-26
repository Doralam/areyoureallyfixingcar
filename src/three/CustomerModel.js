import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

export function buildCustomer3D(customerDef) {
  const v = customerDef.visual;
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: v.skin, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: v.shirt, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: v.pants, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: v.hair, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.45 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.7 });

  // Legs
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.62, 0.16, 2, 0.04), pantsMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.1, 0.25, 2, 0.03), shoeMat);
    shoe.position.set(lx, 0.05, 0.05);
    shoe.castShadow = true;
    root.add(shoe);
  }

  // Torso
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.56, 0.26, 3, 0.07), shirtMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  root.add(torso);

  // Arms pivot group
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 1.14, 0.04);
  const leftArm = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.42, 0.13, 2, 0.04), shirtMat);
  leftArm.position.set(-0.28, -0.14, 0.12);
  leftArm.rotation.x = -0.95;
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.42, 0.13, 2, 0.04), shirtMat);
  rightArm.position.set(0.28, -0.14, 0.12);
  rightArm.rotation.x = -0.95;
  rightArm.castShadow = true;
  armsGroup.add(leftArm, rightArm);

  // Character prop held in hands
  let propGroup = new THREE.Group();
  if (v.propType === 'paper') {
    // 馬經 folded newspaper
    const page = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.34, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
    );
    page.position.set(0, -0.16, 0.34);
    page.rotation.x = -0.35;
    propGroup.add(page);
  } else if (v.propType === 'cap_phone') {
    const phone = new THREE.Mesh(
      new RoundedBoxGeometry(0.12, 0.22, 0.02, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.4 }),
    );
    phone.position.set(0, -0.15, 0.33);
    phone.rotation.x = -0.5;
    propGroup.add(phone);
  } else if (v.propType === 'shades') {
    // Gold chain detail on shirt
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.015, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 }),
    );
    chain.rotation.z = Math.PI;
    chain.position.set(0, 0.01, 0.11);
    armsGroup.add(chain);
  } else if (v.propType === 'cctv') {
    // Crossed arms posture
    leftArm.position.set(-0.1, -0.18, 0.18);
    leftArm.rotation.set(0, 0, Math.PI * 0.45);
    rightArm.position.set(0.1, -0.22, 0.21);
    rightArm.rotation.set(0, 0, -Math.PI * 0.45);
  }
  armsGroup.add(propGroup);
  root.add(armsGroup);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.38, 0.34, 4, 0.12), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.16, 0.37, 3, 0.06), hairMat);
  hair.position.set(0, 0.15, -0.02);
  headPivot.add(hair);

  // Eyes (glowing subtle red dots on CCTV!)
  const eyeMat = new THREE.MeshBasicMaterial({ color: v.propType === 'cctv' ? 0xdc2626 : 0x1c1917 });
  for (const ex of [-0.08, 0.08]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(ex, 0.01, 0.165);
    headPivot.add(eye);
  }

  // Sunglasses / cap extras
  if (v.propType === 'cap_phone') {
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.04, 0.22, 2, 0.01), accentMat);
    brim.position.set(0, 0.12, 0.18);
    headPivot.add(brim);
  } else if (v.propType === 'shades') {
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.31, 0.085, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 }),
    );
    glasses.position.set(0, 0.02, 0.17);
    headPivot.add(glasses);
  }

  root.add(headPivot);

  // Target transforms
  const posBase = new THREE.Vector3(2.55, 0, 0.28);
  const posAway = new THREE.Vector3(4.35, 0, -1.05);
  const posPeek = new THREE.Vector3(2.96, 0, -0.22);
  const currentPos = posBase.clone();
  const targetPos = posBase.clone();
  root.position.copy(posBase);

  let targetRotY = Math.PI * 0.35;
  let targetHeadY = 0;
  let targetArmPitch = 0;

  function update(dt, elapsedSec, aiState) {
    const isCctv = customerDef.id === 'cctv';
    targetPos.copy(posBase);

    if (aiState === 'away') {
      targetPos.copy(posAway);
      targetRotY = Math.PI * 0.5;
      targetHeadY = 0.2;
      targetArmPitch = 0;
    } else if (aiState === 'fakeout_warning' || aiState === 'fakeout_peek') {
      targetPos.copy(posPeek);
      targetRotY = -Math.PI * 0.62;
      targetHeadY = 0;
      targetArmPitch = -0.2;
    } else if (aiState === 'watching') {
      targetPos.copy(posBase);
      targetRotY = -Math.PI * 0.6;
      targetHeadY = 0;
      targetArmPitch = v.propType === 'cctv' ? 0 : -0.45;
    } else if (aiState === 'warning') {
      targetPos.copy(posBase);
      targetRotY = -Math.PI * 0.25;
      targetHeadY = -0.45;
      targetArmPitch = -0.28;
    } else {
      // Distracted looking away toward newspaper/phone
      targetPos.copy(posBase);
      targetRotY = Math.PI * 0.42;
      targetHeadY = 0.12;
      targetArmPitch = 0;
    }

    const posLerp = Math.min(1, dt * (isCctv && aiState === 'fakeout_peek' ? 12 : 6));
    currentPos.lerp(targetPos, posLerp);
    root.position.copy(currentPos);
    root.position.y = Math.sin(elapsedSec * (aiState === 'warning' || aiState === 'fakeout_warning' ? 16 : 2.6)) * 0.025;

    // Shortest-angle lerp for smooth body turning
    let diff = targetRotY - root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    root.rotation.y += diff * Math.min(1, dt * 8.5);

    headPivot.rotation.y += (targetHeadY - headPivot.rotation.y) * Math.min(1, dt * 10);
    if (v.propType !== 'cctv') {
      armsGroup.rotation.x += (targetArmPitch - armsGroup.rotation.x) * Math.min(1, dt * 8);
    }
    // Subtle prop hide when watching
    propGroup.visible = !(aiState === 'watching' && v.propType === 'paper') || true;
  }

  return { group: root, update };
}
