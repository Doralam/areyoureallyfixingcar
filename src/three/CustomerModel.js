import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

export function buildCustomer3D(customerDef) {
  const v = customerDef.visual;
  const root = new THREE.Group();
  root.scale.setScalar(1.18); // Large readable silhouette in upper half of phone frame

  const skinMat = new THREE.MeshStandardMaterial({ color: v.skin, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: v.shirt, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: v.pants, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: v.hair, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.42 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.7 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.7 });

  // Legs
  for (const lx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.62, 0.17, 2, 0.04), pantsMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.1, 0.26, 2, 0.03), shoeMat);
    shoe.position.set(lx, 0.05, 0.05);
    shoe.castShadow = true;
    root.add(shoe);
  }

  // Torso
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.56, 0.28, 3, 0.07), shirtMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  root.add(torso);

  // Arms pivot group
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 1.16, 0.05);
  const leftArm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.42, 0.14, 2, 0.04), shirtMat);
  leftArm.position.set(-0.29, -0.14, 0.12);
  leftArm.rotation.x = -0.92;
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.42, 0.14, 2, 0.04), shirtMat);
  rightArm.position.set(0.29, -0.14, 0.12);
  rightArm.rotation.x = -0.92;
  rightArm.castShadow = true;
  armsGroup.add(leftArm, rightArm);

  // Prop held in hands
  const propGroup = new THREE.Group();
  if (v.propType === 'paper') {
    const page = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.34, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
    );
    page.position.set(0, -0.14, 0.34);
    page.rotation.x = -0.35;
    propGroup.add(page);
  } else if (v.propType === 'cap_phone') {
    const phone = new THREE.Mesh(
      new RoundedBoxGeometry(0.13, 0.23, 0.024, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.4 }),
    );
    phone.position.set(0, -0.12, 0.34);
    phone.rotation.x = -0.45;
    propGroup.add(phone);
  } else if (v.propType === 'shades') {
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.016, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 }),
    );
    chain.rotation.z = Math.PI;
    chain.position.set(0, -0.02, 0.13);
    armsGroup.add(chain);
  } else if (v.propType === 'cctv') {
    leftArm.position.set(-0.1, -0.18, 0.19);
    leftArm.rotation.set(0, 0, Math.PI * 0.45);
    rightArm.position.set(0.1, -0.22, 0.22);
    rightArm.rotation.set(0, 0, -Math.PI * 0.45);
  }
  armsGroup.add(propGroup);

  // Hong Kong Iced Lemon Tea cup (shown when player uses 凍檸茶)
  const teaCupGroup = new THREE.Group();
  teaCupGroup.position.set(0.12, -0.02, 0.34);
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.068, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, transparent: true, opacity: 0.88 }),
  );
  const cupRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.024, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  );
  cupRim.position.y = 0.125;
  const lemon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.014, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
  );
  lemon.position.set(-0.02, 0.06, 0.025);
  lemon.rotation.set(0.8, 0.4, 0.2);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
  );
  straw.position.set(0.025, 0.19, 0.01);
  straw.rotation.z = -0.18;
  teaCupGroup.add(cupBody, cupRim, lemon, straw);
  teaCupGroup.visible = false;
  armsGroup.add(teaCupGroup);

  root.add(armsGroup);

  // Expressive enlarged head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.46, 0);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.42, 4, 0.13), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.17, 0.45, 3, 0.06), hairMat);
  hair.position.set(0, 0.2, -0.02);
  headPivot.add(hair);

  // Expressive white sclera eyes + movable pupils
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: v.propType === 'cctv' ? 0xdc2626 : 0x161210 });
  const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pupilMat);
  const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pupilMat);

  for (const [ex, pupil] of [[-0.105, leftPupil], [0.105, rightPupil]]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), scleraMat);
    sclera.position.set(ex, 0.02, 0.195);
    headPivot.add(sclera);
    pupil.position.set(ex, 0.02, 0.244);
    headPivot.add(pupil);
  }

  // Thick dark movable 3D eyebrows!
  const leftBrow = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.04, 0.042, 2, 0.012), browMat);
  leftBrow.position.set(-0.105, 0.115, 0.22);
  const rightBrow = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.04, 0.042, 2, 0.012), browMat);
  rightBrow.position.set(0.105, 0.115, 0.22);
  headPivot.add(leftBrow, rightBrow);

  // Mouth bar
  const mouth = new THREE.Mesh(
    new RoundedBoxGeometry(0.12, 0.028, 0.028, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 }),
  );
  mouth.position.set(0, -0.105, 0.205);
  headPivot.add(mouth);

  // Cap brim (enthusiast) or lower shades (rich_kid, keeps eyebrows clearly visible above!)
  if (v.propType === 'cap_phone') {
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.045, 0.22, 2, 0.012), accentMat);
    brim.position.set(0, 0.19, 0.21);
    headPivot.add(brim);
  } else if (v.propType === 'shades') {
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.075, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 }),
    );
    glasses.position.set(0, -0.015, 0.228);
    headPivot.add(glasses);
  }

  root.add(headPivot);

  // Positioned in back-left-center of the garage so customer is ALWAYS visible in upper half of 9:16 screen!
  const posBase = new THREE.Vector3(-1.32, 0, -1.55);
  const posAway = new THREE.Vector3(-3.65, 0, -2.55);
  const posPeek = new THREE.Vector3(-2.02, 0, -1.92);
  const currentPos = posBase.clone();
  const targetPos = posBase.clone();
  root.position.copy(posBase);

  let targetRotY = -0.35;
  let targetHeadPitch = 0.28;
  let targetHeadYaw = 0;
  let targetArmPitch = 0;

  let lBrowY = 0.115;
  let rBrowY = 0.115;
  let lBrowRotZ = 0;
  let rBrowRotZ = 0;
  let pupilOffsetX = 0;
  let pupilOffsetY = -0.015;
  let mouthScaleX = 1;

  function update(dt, elapsedSec, aiState, cameraPos, { drinkingTea = false } = {}) {
    const isCctv = customerDef.id === 'cctv';
    targetPos.copy(posBase);

    // Angle directly toward active camera position
    const angleToCam = cameraPos
      ? Math.atan2(cameraPos.x - currentPos.x, cameraPos.z - currentPos.z)
      : 0.35;

    propGroup.visible = !drinkingTea;
    teaCupGroup.visible = drinkingTea;

    if (drinkingTea) {
      targetPos.set(-2.55, 0, -2.05);
      targetRotY = -Math.PI * 0.35;
      targetHeadPitch = -0.14 + Math.sin(elapsedSec * 5.2) * 0.08;
      targetHeadYaw = 0;
      targetArmPitch = -0.45 + Math.sin(elapsedSec * 5.2) * 0.14;
      lBrowY = 0.142;
      rBrowY = 0.142;
      lBrowRotZ = -0.06;
      rBrowRotZ = 0.06;
      pupilOffsetX = 0;
      pupilOffsetY = 0.008;
      mouthScaleX = 0.6;
      teaCupGroup.position.y = -0.02 + Math.sin(elapsedSec * 5.2) * 0.06;
    } else if (aiState === 'away') {
      targetPos.copy(posAway);
      targetRotY = -Math.PI * 0.55;
      targetHeadPitch = 0.05;
      targetHeadYaw = 0;
      targetArmPitch = 0;
      lBrowY = 0.115;
      rBrowY = 0.115;
      lBrowRotZ = 0;
      rBrowRotZ = 0;
      pupilOffsetX = 0;
      pupilOffsetY = 0;
      mouthScaleX = 1;
    } else if (aiState === 'fakeout_warning' || aiState === 'warning') {
      // Suspicious telegraph! Head turns halfway, brows cock/furrow dramatically, pupils side-eye the camera!
      targetPos.copy(aiState === 'fakeout_warning' ? posPeek : posBase);
      targetRotY = angleToCam * 0.65;
      targetHeadPitch = 0.02;
      targetHeadYaw = 0.22;
      targetArmPitch = v.propType === 'cctv' ? 0 : 0.62; // Lowers newspaper/phone
      lBrowY = 0.145; // One brow cocked UP!
      rBrowY = 0.095; // Other brow furrowed DOWN!
      lBrowRotZ = 0.24;
      rBrowRotZ = -0.34;
      pupilOffsetX = 0.024; // Darting side-eye!
      pupilOffsetY = 0.008;
      mouthScaleX = 0.72;
    } else if (aiState === 'watching' || aiState === 'fakeout_peek') {
      // Full stare! Head & body locked directly onto player camera, angry V-brows!
      targetPos.copy(aiState === 'fakeout_peek' ? posPeek : posBase);
      targetRotY = angleToCam;
      targetHeadPitch = -0.04;
      targetHeadYaw = 0;
      targetArmPitch = v.propType === 'cctv' ? 0 : 0.9;
      lBrowY = 0.088;
      rBrowY = 0.088;
      lBrowRotZ = -0.36; // Fierce angry V glare
      rBrowRotZ = 0.36;
      pupilOffsetX = 0;
      pupilOffsetY = 0.006;
      mouthScaleX = 1.25;
    } else {
      // Distracted (SAFE): head tilted down reading paper / scrolling phone, relaxed level brows
      targetPos.copy(posBase);
      targetRotY = -0.45;
      targetHeadPitch = 0.34;
      targetHeadYaw = 0.12;
      targetArmPitch = 0;
      lBrowY = 0.12;
      rBrowY = 0.12;
      lBrowRotZ = 0.02;
      rBrowRotZ = -0.02;
      pupilOffsetX = 0;
      pupilOffsetY = -0.02;
      mouthScaleX = 0.9;
    }

    const posLerp = Math.min(1, dt * (isCctv && aiState === 'fakeout_peek' ? 12 : 6.2));
    currentPos.lerp(targetPos, posLerp);
    root.position.copy(currentPos);
    const bounceRate = !drinkingTea && (aiState === 'warning' || aiState === 'fakeout_warning') ? 16 : 2.6;
    root.position.y = Math.sin(elapsedSec * bounceRate) * (!drinkingTea && (aiState === 'warning' || aiState === 'fakeout_warning') ? 0.04 : 0.02);

    let diff = targetRotY - root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    root.rotation.y += diff * Math.min(1, dt * 8.5);

    const f = Math.min(1, dt * 11);
    headPivot.rotation.x += (targetHeadPitch - headPivot.rotation.x) * f;
    headPivot.rotation.y += (targetHeadYaw - headPivot.rotation.y) * f;
    if (v.propType !== 'cctv' || drinkingTea) {
      armsGroup.rotation.x += (targetArmPitch - armsGroup.rotation.x) * Math.min(1, dt * 8);
    }

    leftBrow.position.y += (lBrowY - leftBrow.position.y) * f;
    rightBrow.position.y += (rBrowY - rightBrow.position.y) * f;
    leftBrow.rotation.z += (lBrowRotZ - leftBrow.rotation.z) * f;
    rightBrow.rotation.z += (rBrowRotZ - rightBrow.rotation.z) * f;

    leftPupil.position.x += (-0.105 + pupilOffsetX - leftPupil.position.x) * f;
    rightPupil.position.x += (0.105 + pupilOffsetX - rightPupil.position.x) * f;
    leftPupil.position.y += (0.02 + pupilOffsetY - leftPupil.position.y) * f;
    rightPupil.position.y += (0.02 + pupilOffsetY - rightPupil.position.y) * f;
    mouth.scale.x += (mouthScaleX - mouth.scale.x) * f;
  }

  return { group: root, update };
}
