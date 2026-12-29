import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

export function buildCustomer3D(customerDef, variant = null) {
  const v = variant || customerDef.visual || {};
  const hairStyle = v.hairStyle || (v.propType === 'cap_phone' ? 'cap' : v.propType === 'shades' ? 'parted' : 'crew');
  const shirtStyle = v.shirtStyle || (v.propType === 'cctv' ? 'knit_vest' : 'polo');
  const glassesStyle = v.glasses || (v.propType === 'shades' ? 'shades' : 'none');
  const accessoryStyle = v.accessory || (v.propType === 'shades' ? 'gold_chain' : 'none');
  const propType =
    v.propType === 'cap_phone'
      ? 'phone'
      : v.propType === 'shades'
        ? 'phone'
        : v.propType || 'paper';

  const root = new THREE.Group();
  root.scale.setScalar(1.18); // Large readable silhouette in upper half of phone frame

  const skinMat = new THREE.MeshStandardMaterial({ color: v.skin || '#F0C095', roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: v.shirt || '#6B7280', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: v.pants || '#334155', roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: v.hair || '#292524', roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: v.accent || '#FACC15', roughness: 0.42 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.7 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.7 });

  // Legs + layered sneakers (white midsole, toe cap & tongue)
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.5 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 });
  for (const lx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.62, 0.17, 2, 0.04), pantsMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.085, 0.26, 2, 0.028), shoeMat);
    shoe.position.set(lx, 0.068, 0.05);
    shoe.castShadow = true;
    const midsole = new THREE.Mesh(new RoundedBoxGeometry(0.178, 0.032, 0.272, 1, 0.01), whiteMat);
    midsole.position.set(lx, 0.016, 0.05);
    const toeCap = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.042, 0.075, 2, 0.016), whiteMat);
    toeCap.position.set(lx, 0.045, 0.148);
    const tongue = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.055, 0.04, 1, 0.01), accentMat);
    tongue.position.set(lx, 0.115, 0.09);
    root.add(shoe, midsole, toeCap, tongue);
  }

  // Torso + belt + buckle + neck cylinder
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.56, 0.28, 3, 0.07), shirtMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  root.add(torso);
  const belt = new THREE.Mesh(new RoundedBoxGeometry(0.495, 0.055, 0.296, 1, 0.012), beltMat);
  belt.position.y = 0.68;
  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.064, 0.028, 1, 0.008), buckleMat);
  buckle.position.set(0, 0.68, 0.152);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.12, 12), skinMat);
  neck.position.set(0, 1.24, 0);
  root.add(belt, buckle, neck);

  if (shirtStyle === 'tank') {
    const skinNeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.04), skinMat);
    skinNeck.position.set(0, 1.15, 0.13);
    root.add(skinNeck);
    for (const sx of [-0.21, 0.21]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.26), whiteMat);
      strap.position.set(sx, 1.12, 0);
      root.add(strap);
    }
  } else if (shirtStyle === 'plaid') {
    for (const px of [-0.13, 0, 0.13]) {
      const stripeV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.52, 0.292), accentMat);
      stripeV.position.set(px, 0.94, 0);
      root.add(stripeV);
    }
    for (const py of [0.82, 0.96, 1.1]) {
      const stripeH = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.026, 0.292), darkMat);
      stripeH.position.set(0, py, 0);
      root.add(stripeH);
    }
  } else if (shirtStyle === 'polo') {
    const collar = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.06, 0.24, 1, 0.015), whiteMat);
    collar.position.set(0, 1.21, 0.02);
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.03), accentMat);
    placket.position.set(0, 1.1, 0.14);
    root.add(collar, placket);
  } else if (shirtStyle === 'racing_jacket') {
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.294), accentMat);
    stripeL.position.set(-0.15, 0.94, 0);
    const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.54, 0.294), whiteMat);
    stripeR.position.set(-0.08, 0.94, 0);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.52, 0.03), darkMat);
    zip.position.set(0, 0.94, 0.145);
    root.add(stripeL, stripeR, zip);
  } else if (shirtStyle === 'hoodie') {
    const hood = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.16, 0.22, 3, 0.06), shirtMat);
    hood.position.set(0, 1.24, -0.1);
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.04, 2, 0.015), accentMat);
    pocket.position.set(0, 0.8, 0.14);
    root.add(hood, pocket);
  } else if (shirtStyle === 'suit') {
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.035), whiteMat);
    shirtV.position.set(0, 1.04, 0.135);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.045), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }));
    tie.position.set(0, 1.01, 0.142);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.038), darkMat);
    lapelL.position.set(-0.11, 1.04, 0.14);
    lapelL.rotation.z = -0.16;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.11;
    lapelR.rotation.z = 0.16;
    root.add(shirtV, tie, lapelL, lapelR);
  } else if (shirtStyle === 'colorblock') {
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.495, 0.17, 0.295), accentMat);
    chestBand.position.set(0, 1.0, 0);
    const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(0.495, 0.12, 0.295), whiteMat);
    lowerBand.position.set(0, 0.78, 0);
    root.add(chestBand, lowerBand);
  } else if (shirtStyle === 'cardigan') {
    const innerTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.035), whiteMat);
    innerTop.position.set(0, 0.96, 0.135);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.04), accentMat);
    trim.position.set(-0.1, 0.96, 0.14);
    const trimR = trim.clone();
    trimR.position.x = 0.1;
    root.add(innerTop, trim, trimR);
  } else if (shirtStyle === 'floral') {
    const flowerColors = [0xfde047, 0xf8fafc, 0xfb7185, 0x38bdf8];
    const dots = [
      [-0.14, 1.06], [0.1, 1.1], [-0.04, 0.92], [0.15, 0.86],
      [-0.15, 0.78], [0.02, 1.05], [0.08, 0.76], [-0.08, 1.14],
    ];
    dots.forEach(([fx, fy], idx) => {
      const f = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 8),
        new THREE.MeshBasicMaterial({ color: flowerColors[idx % flowerColors.length] }),
      );
      f.position.set(fx, fy, 0.145);
      root.add(f);
    });
  } else if (shirtStyle === 'knit_vest') {
    const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.04), whiteMat);
    innerShirt.position.set(0, 1.11, 0.136);
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.03), accentMat);
    diamond.position.set(0, 0.9, 0.145);
    diamond.rotation.z = Math.PI / 4;
    root.add(innerShirt, diamond);
  }

  // Body accessories
  if (accessoryStyle === 'crossbody_bag') {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.64, 0.305), darkMat);
    strap.position.set(0, 0.95, 0);
    strap.rotation.z = 0.68;
    const pouch = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.15, 0.1, 2, 0.025), darkMat);
    pouch.position.set(0.2, 0.76, 0.15);
    root.add(strap, pouch);
  }

  // Arms pivot group with cuffs, rounded hands, thumbs & wristwatch
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 1.16, 0.05);
  const armMat = shirtStyle === 'tank' || shirtStyle === 'knit_vest' ? skinMat : shirtMat;
  function makeCustArm(sideSign) {
    const a = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.42, 0.14, 2, 0.04), armMat);
    a.position.set(sideSign * 0.29, -0.14, 0.12);
    a.rotation.x = -0.92;
    a.castShadow = true;
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.152, 0.048, 0.152, 1, 0.012), armMat === skinMat ? skinMat : whiteMat);
    cuff.position.y = -0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), skinMat);
    hand.position.y = -0.23;
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    thumb.position.set(-sideSign * 0.056, -0.22, 0.032);
    a.add(cuff, hand, thumb);
    if (sideSign < 0) {
      const watchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.028, 12), darkMat);
      watchBand.position.y = -0.19;
      const watchDial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 10), buckleMat);
      watchDial.rotation.x = Math.PI / 2;
      watchDial.position.set(0, -0.19, 0.072);
      a.add(watchBand, watchDial);
    }
    return a;
  }
  const leftArm = makeCustArm(-1);
  const rightArm = makeCustArm(1);
  armsGroup.add(leftArm, rightArm);

  if (accessoryStyle === 'gold_chain') {
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.018, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 }),
    );
    chain.rotation.z = Math.PI;
    chain.position.set(0, -0.02, 0.14);
    armsGroup.add(chain);
  }

  // Prop held in hands
  const propGroup = new THREE.Group();
  if (propType === 'paper') {
    const page = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.34, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
    );
    const masthead = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.035),
      new THREE.MeshBasicMaterial({ color: 0xb91c1c }),
    );
    masthead.position.set(0, 0.1, 0);
    page.add(masthead);
    page.position.set(0, -0.14, 0.34);
    page.rotation.x = -0.35;
    propGroup.add(page);
  } else if (propType === 'phone') {
    const phone = new THREE.Mesh(
      new RoundedBoxGeometry(0.13, 0.23, 0.024, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.4 }),
    );
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.19, 0.026),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    phone.add(screen);
    phone.position.set(0, -0.12, 0.34);
    phone.rotation.x = -0.45;
    propGroup.add(phone);
  } else if (propType === 'boba_cup') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.28, transparent: true, opacity: 0.92 }),
    );
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.022, 12), whiteMat);
    lid.position.y = 0.115;
    const bobaStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8), darkMat);
    bobaStraw.position.set(0.02, 0.16, 0);
    bobaStraw.rotation.z = -0.18;
    const pearls = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.055, 10), new THREE.MeshStandardMaterial({ color: 0x271913 }));
    pearls.position.y = -0.075;
    cup.add(lid, bobaStraw, pearls);
    cup.position.set(0, -0.1, 0.33);
    propGroup.add(cup);
  } else if (propType === 'cctv') {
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
    whiteMat,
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

  // 3D ears, nose & subtle warm cheek blush
  const earGeo = new THREE.SphereGeometry(0.068, 10, 10);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.55, 1.0, 0.72);
    ear.position.set(sx * 0.235, 0.0, -0.02);
    headPivot.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), skinMat);
  nose.scale.set(0.95, 0.85, 1.15);
  nose.position.set(0, -0.032, 0.215);
  headPivot.add(nose);
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.32 });
  for (const sx of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 12), blushMat);
    blush.rotation.x = Math.PI / 2;
    blush.position.set(sx * 0.145, -0.055, 0.205);
    headPivot.add(blush);
  }

  // Varied Hairstyles / Hats (kept clear above eyebrows y = 0.088..0.145)
  if (hairStyle === 'balding') {
    for (const sx of [-0.21, 0.21]) {
      const tuft = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.14, 0.3, 2, 0.03), hairMat);
      tuft.position.set(sx, 0.08, -0.05);
      headPivot.add(tuft);
    }
    const backFringe = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.16, 0.14, 2, 0.04), hairMat);
    backFringe.position.set(0, 0.08, -0.16);
    headPivot.add(backFringe);
  } else if (hairStyle === 'crew') {
    const hair = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.13, 0.44, 3, 0.05), hairMat);
    hair.position.set(0, 0.21, -0.01);
    headPivot.add(hair);
  } else if (hairStyle === 'cap') {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.18, 0.46, 3, 0.06), accentMat);
    cap.position.set(0, 0.22, -0.02);
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.042, 0.22, 2, 0.012), accentMat);
    brim.position.set(0, 0.195, 0.21);
    headPivot.add(cap, brim);
  } else if (hairStyle === 'bucket_hat') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 16), accentMat);
    crown.position.set(0, 0.24, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.036, 18), accentMat);
    brim.position.set(0, 0.185, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.04, 16), darkMat);
    band.position.set(0, 0.2, 0);
    headPivot.add(crown, brim, band);
  } else if (hairStyle === 'parted') {
    const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.16, 0.44, 3, 0.05), hairMat);
    sideL.position.set(-0.12, 0.21, -0.02);
    sideL.rotation.z = 0.08;
    const sideR = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.16, 0.44, 3, 0.05), hairMat);
    sideR.position.set(0.12, 0.21, -0.02);
    sideR.rotation.z = -0.08;
    headPivot.add(sideL, sideR);
  } else if (hairStyle === 'pompadour') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.16, 0.44, 3, 0.05), hairMat);
    base.position.set(0, 0.2, -0.02);
    const wave = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.14, 0.26, 3, 0.06), hairMat);
    wave.position.set(0, 0.29, 0.12);
    wave.rotation.x = -0.35;
    headPivot.add(base, wave);
  } else if (hairStyle === 'dyed_spiky') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.15, 0.44, 3, 0.05), hairMat);
    base.position.set(0, 0.2, -0.02);
    headPivot.add(base);
    for (const [sx, sz, rz] of [[-0.14, 0.08, 0.3], [0, 0.1, 0], [0.14, 0.08, -0.3], [-0.08, -0.08, 0.15], [0.08, -0.08, -0.15]]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 6), hairMat);
      spike.position.set(sx, 0.31, sz);
      spike.rotation.z = rz;
      headPivot.add(spike);
    }
  } else if (hairStyle === 'auntie_perm') {
    const puffOffsets = [
      [0, 0.27, 0], [-0.17, 0.22, -0.02], [0.17, 0.22, -0.02],
      [-0.22, 0.1, -0.08], [0.22, 0.1, -0.08], [0, 0.22, -0.16],
      [-0.12, 0.26, 0.09], [0.12, 0.26, 0.09],
    ];
    for (const [px, py, pz] of puffOffsets) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), hairMat);
      curl.position.set(px, py, pz);
      headPivot.add(curl);
    }
  } else if (hairStyle === 'ponytail') {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.16, 0.44, 3, 0.05), hairMat);
    cap.position.set(0, 0.21, -0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 12), accentMat);
    band.position.set(0, 0.12, -0.22);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.32, 10), hairMat);
    tail.position.set(0, 0.0, -0.28);
    tail.rotation.x = 0.28;
    headPivot.add(cap, band, tail);
  } else if (hairStyle === 'bob') {
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.17, 0.46, 3, 0.06), hairMat);
    top.position.set(0, 0.21, -0.02);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.36, 0.18, 3, 0.06), hairMat);
    back.position.set(0, 0.02, -0.16);
    headPivot.add(top, back);
    for (const sx of [-0.23, 0.23]) {
      const side = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.32, 0.3, 2, 0.04), hairMat);
      side.position.set(sx, 0.02, -0.02);
      headPivot.add(side);
    }
  } else {
    const hair = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.17, 0.45, 3, 0.06), hairMat);
    hair.position.set(0, 0.2, -0.02);
    headPivot.add(hair);
  }

  // Expressive white sclera eyes + movable pupils with specular catchlights
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: propType === 'cctv' ? 0xdc2626 : 0x161210 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pupilMat);
  const rightPupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pupilMat);

  for (const [ex, pupil] of [[-0.105, leftPupil], [0.105, rightPupil]]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), scleraMat);
    sclera.position.set(ex, 0.02, 0.195);
    headPivot.add(sclera);
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), catchMat);
    catchlight.position.set(0.011, 0.012, 0.025);
    pupil.add(catchlight);
    pupil.position.set(ex, 0.02, 0.244);
    headPivot.add(pupil);
  }

  // Eyewear — ALWAYS positioned at y <= 0.02 so thick eyebrows at y=0.088..0.145 stay unobstructed!
  if (glassesStyle === 'shades') {
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.072, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.65 }),
    );
    glasses.position.set(0, -0.015, 0.228);
    headPivot.add(glasses);
  } else if (glassesStyle === 'round_glasses') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.25 });
    for (const gx of [-0.105, 0.105]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 18), frameMat);
      ring.position.set(gx, 0.01, 0.236);
      headPivot.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.014), frameMat);
    bridge.position.set(0, 0.015, 0.236);
    headPivot.add(bridge);
  } else if (glassesStyle === 'thick_glasses') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3 });
    for (const gx of [-0.105, 0.105]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.03), frameMat);
      top.position.set(gx, 0.042, 0.236);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.03), frameMat);
      bot.position.set(gx, -0.03, 0.236);
      const out = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.088, 0.03), frameMat);
      out.position.set(gx + (gx < 0 ? -0.068 : 0.068), 0.006, 0.236);
      headPivot.add(top, bot, out);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.03), frameMat);
    bridge.position.set(0, 0.015, 0.236);
    headPivot.add(bridge);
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
      targetPos.copy(aiState === 'fakeout_warning' ? posPeek : posBase);
      targetRotY = angleToCam * 0.65;
      targetHeadPitch = 0.02;
      targetHeadYaw = 0.22;
      targetArmPitch = propType === 'cctv' ? 0 : 0.62;
      lBrowY = 0.145;
      rBrowY = 0.095;
      lBrowRotZ = 0.24;
      rBrowRotZ = -0.34;
      pupilOffsetX = 0.024;
      pupilOffsetY = 0.008;
      mouthScaleX = 0.72;
    } else if (aiState === 'watching' || aiState === 'fakeout_peek') {
      targetPos.copy(aiState === 'fakeout_peek' ? posPeek : posBase);
      targetRotY = angleToCam;
      targetHeadPitch = -0.04;
      targetHeadYaw = 0;
      targetArmPitch = propType === 'cctv' ? 0 : 0.9;
      lBrowY = 0.088;
      rBrowY = 0.088;
      lBrowRotZ = -0.36;
      rBrowRotZ = 0.36;
      pupilOffsetX = 0;
      pupilOffsetY = 0.006;
      mouthScaleX = 1.25;
    } else {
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
    if (propType !== 'cctv' || drinkingTea) {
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
