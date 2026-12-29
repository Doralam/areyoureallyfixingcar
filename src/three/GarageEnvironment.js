import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import {
  createFloorTexture,
  createTileWallTexture,
  createGarageSignTexture,
  createPosterTexture,
  createCalendarTexture,
  createWoodTexture,
} from './textures.js';

export function buildGarageEnvironment() {
  const group = new THREE.Group();

  // Wide clean warm terrazzo floor (no dark oil blotches, generous cutaway stage!)
  const floorTex = createFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 14.0),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86, metalness: 0.04 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.35);
  floor.receiveShadow = true;
  group.add(floor);

  // Yellow/black safety bay corner markings & recessed slatted drain grate
  const bayYellowMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
  const bayDarkMat = new THREE.MeshBasicMaterial({ color: 0x26262a });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.008, 0.09), bayYellowMat);
      lx.position.set(sx * 1.48, 0.004, sz * 2.15);
      const lz = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.85), bayYellowMat);
      lz.position.set(sx * 1.92, 0.004, sz * 1.76);
      group.add(lx, lz);
    }
  }
  const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.008, 0.44), bayDarkMat);
  grateFrame.position.set(1.38, 0.003, 0.45);
  group.add(grateFrame);
  for (let i = -3; i <= 3; i += 1) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.012, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.38 }),
    );
    slat.position.set(1.38 + i * 0.11, 0.005, 0.45);
    group.add(slat);
  }

  const wallTex = createTileWallTexture();
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.34 });
  const baseTrimMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.78 });
  const steelToolMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.24 });

  // Back cutaway wall (single-sided inward facing, pushed far back to z = -5.2)
  const backWallGroup = new THREE.Group();
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 4.6), wallMat);
  backWall.position.set(0.3, 2.3, -5.2);
  backWall.receiveShadow = true;
  backWallGroup.add(backWall);

  // Back wall baseboard & horizontal conduit pipe with brackets
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.18, 0.06), baseTrimMat);
  backBase.position.set(0.3, 0.09, -5.17);
  backWallGroup.add(backBase);

  const backPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 13.4, 10), pipeMat);
  backPipe.rotation.z = Math.PI / 2;
  backPipe.position.set(0.3, 3.85, -5.12);
  backWallGroup.add(backPipe);
  for (const bx of [-4.2, -1.6, 1.0, 3.6]) {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), bayDarkMat);
    brk.position.set(bx, 3.85, -5.14);
    backWallGroup.add(brk);
  }

  // Back wall signboard & calendar
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.78, 0.08),
    new THREE.MeshStandardMaterial({
      map: createGarageSignTexture('有記汽車維修', '童叟無欺・現金交易'),
      roughness: 0.35,
      metalness: 0.08,
    }),
  );
  signMesh.position.set(-0.2, 3.25, -5.12);
  backWallGroup.add(signMesh);

  const calendar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.96),
    new THREE.MeshStandardMaterial({ map: createCalendarTexture(), roughness: 0.8 }),
  );
  calendar.position.set(2.15, 2.6, -5.15);
  backWallGroup.add(calendar);

  // Vintage round HK wall clock (above-right of signboard)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(3.45, 3.28, -5.11);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 10, 24), new THREE.MeshStandardMaterial({ color: 0x2f6857, roughness: 0.36 }));
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 }));
  clockFace.rotation.x = Math.PI / 2;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.02), bayDarkMat);
  hourHand.position.set(-0.025, 0.045, 0.022);
  hourHand.rotation.z = 0.52;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.18, 0.02), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
  minHand.position.set(0.06, 0.04, 0.026);
  minHand.rotation.z = -1.0;
  clockGroup.add(clockRim, clockFace, hourHand, minHand);
  backWallGroup.add(clockGroup);

  // Pegboard tool rack mounted above workbench
  const pegGroup = new THREE.Group();
  pegGroup.position.set(0.58, 1.85, -5.14);
  const pegBoard = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.86, 0.04, 1, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.25 }),
  );
  pegGroup.add(pegBoard);
  for (let i = 0; i < 4; i += 1) {
    const wx = -0.68 + i * 0.14;
    const len = 0.28 + i * 0.055;
    const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.035, len, 0.02), steelToolMat);
    wrench.position.set(wx, 0.12 - len * 0.2, 0.032);
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 6, 12, Math.PI * 1.4), steelToolMat);
    jaw.position.set(wx, 0.12 + len * 0.3, 0.032);
    pegGroup.add(wrench, jaw);
  }
  const sdColors = [0xdc2626, 0xf59e0b, 0x2563eb];
  for (let i = 0; i < 3; i += 1) {
    const sx = 0.06 + i * 0.14;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 10), new THREE.MeshStandardMaterial({ color: sdColors[i], roughness: 0.45 }));
    handle.position.set(sx, 0.16, 0.034);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), steelToolMat);
    shaft.position.set(sx, -0.02, 0.034);
    pegGroup.add(handle, shaft);
  }
  // Hanging pliers
  const plierL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: 0xea580c }));
  plierL.position.set(0.56, 0.02, 0.034);
  plierL.rotation.z = -0.14;
  const plierR = plierL.clone();
  plierR.position.x = 0.63;
  plierR.rotation.z = 0.14;
  pegGroup.add(plierL, plierR);
  backWallGroup.add(pegGroup);

  // Upper wooden shelf with motor oil jugs & WD-40 aerosol cans
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-2.65, 2.25, -4.92);
  const shelfPlank = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 0.07, 0.46, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x785233, roughness: 0.72 }),
  );
  shelfGroup.add(shelfPlank);
  for (const bx of [-0.62, 0.62]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.34), bayDarkMat);
    br.position.set(bx, -0.14, -0.05);
    shelfGroup.add(br);
  }
  for (const [ox, col] of [[-0.5, 0xfacc15], [-0.22, 0xdc2626], [0.06, 0x2563eb]]) {
    const jug = new THREE.Mesh(
      new RoundedBoxGeometry(0.18, 0.3, 0.14, 2, 0.025),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.36 }),
    );
    jug.position.set(ox, 0.185, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10), bayDarkMat);
    cap.position.set(ox - 0.04, 0.355, 0);
    shelfGroup.add(jug, cap);
  }
  for (const cx of [0.36, 0.56]) {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.28, metalness: 0.45 }),
    );
    can.position.set(cx, 0.155, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    band.position.set(cx, 0.17, 0.02);
    shelfGroup.add(can, band);
  }
  backWallGroup.add(shelfGroup);

  // Wooden workbench against back wall
  const woodTex = createWoodTexture('#8D613C');
  const benchGroup = new THREE.Group();
  benchGroup.position.set(0.95, 0, -4.62);
  const benchTop = new THREE.Mesh(
    new RoundedBoxGeometry(2.7, 0.12, 0.86, 2, 0.025),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }),
  );
  benchTop.position.y = 0.86;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  benchGroup.add(benchTop);

  // Lower bench shelf + stored oil jugs
  const benchLower = new THREE.Mesh(
    new RoundedBoxGeometry(2.48, 0.06, 0.68, 1, 0.015),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 }),
  );
  benchLower.position.y = 0.28;
  benchGroup.add(benchLower);
  for (const [jx, col] of [[-0.62, 0xea580c], [-0.36, 0x0f766e], [0.42, 0xfacc15]]) {
    const j = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.16, 2, 0.025), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    j.position.set(jx, 0.48, 0.05);
    benchGroup.add(j);
  }

  // Heavy blue steel bench vise
  const viseMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.62, roughness: 0.32 });
  const viseBase = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.1, 0.22, 2, 0.015), viseMat);
  viseBase.position.set(-1.12, 0.96, 0.22);
  const viseJaw = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.14, 0.08, 1, 0.01), viseMat);
  viseJaw.position.set(-1.12, 1.05, 0.3);
  const viseBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), steelToolMat);
  viseBar.rotation.z = Math.PI / 2;
  viseBar.position.set(-1.12, 0.99, 0.38);
  benchGroup.add(viseBase, viseJaw, viseBar);

  for (const lx of [-1.18, 1.18]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.84, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.65, metalness: 0.3 }),
      );
      leg.position.set(lx, 0.42, lz);
      benchGroup.add(leg);
    }
  }

  // Iced Lemon Tea (凍檸茶) prop on workbench
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.06, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, transparent: true, opacity: 0.92 }),
  );
  cup.position.set(0.8, 1.03, 0.14);
  benchGroup.add(cup);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.25, 6),
    new THREE.MeshStandardMaterial({ color: 0xef4444 }),
  );
  straw.position.set(0.82, 1.16, 0.14);
  straw.rotation.z = -0.18;
  benchGroup.add(straw);
  const lemon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
  );
  lemon.position.set(0.8, 1.1, 0.14);
  lemon.rotation.x = 0.25;
  benchGroup.add(lemon);

  // Oscillating retro mint desk fan
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-0.78, 0.92, 0.06);
  const fanBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.06, 14),
    new THREE.MeshStandardMaterial({ color: 0x4f8a76, roughness: 0.42 }),
  );
  fanGroup.add(fanBase);
  const fanNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x4f8a76, roughness: 0.42 }),
  );
  fanNeck.position.set(0, 0.13, -0.02);
  fanGroup.add(fanNeck);
  const fanHead = new THREE.Group();
  fanHead.position.set(0, 0.28, 0);
  const fanCage = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.015, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.35, metalness: 0.4 }),
  );
  fanCage.position.z = 0.06;
  fanHead.add(fanCage);
  const fanBlades = new THREE.Group();
  fanBlades.position.z = 0.05;
  for (let i = 0; i < 3; i += 1) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.13, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x3f7e6a, roughness: 0.4 }),
    );
    const ang = (i * Math.PI * 2) / 3;
    blade.position.set(Math.sin(ang) * 0.075, Math.cos(ang) * 0.075, 0);
    blade.rotation.z = -ang;
    fanBlades.add(blade);
  }
  fanHead.add(fanBlades);
  fanGroup.add(fanHead);
  benchGroup.add(fanGroup);

  backWallGroup.add(benchGroup);
  group.add(backWallGroup);

  // Left cutaway wall (single-sided inward facing, pushed far back to x = -5.8)
  const leftWallGroup = new THREE.Group();
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 4.6), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-5.8, 2.3, 0.35);
  leftWall.receiveShadow = true;
  leftWallGroup.add(leftWall);

  // Left wall baseboard & conduit pipe
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 13.8), baseTrimMat);
  leftBase.position.set(-5.77, 0.09, 0.35);
  leftWallGroup.add(leftBase);
  const leftPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 13.4, 10), pipeMat);
  leftPipe.rotation.x = Math.PI / 2;
  leftPipe.position.set(-5.72, 3.85, 0.35);
  leftWallGroup.add(leftPipe);

  const poster1 = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.3),
    new THREE.MeshStandardMaterial({
      map: createPosterTexture(
        [
          { text: '唔好問', big: true },
          { text: '點解多咗', color: '#C8372D' },
          { text: '粒螺絲', big: true, color: '#C8372D' },
          { text: '師傅手勢', color: '#2F6857' },
        ],
        '#FEF3C7',
      ),
      roughness: 0.78,
    }),
  );
  poster1.rotation.y = Math.PI / 2;
  poster1.position.set(-5.74, 2.45, -1.35);
  leftWallGroup.add(poster1);

  const poster2 = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.25),
    new THREE.MeshStandardMaterial({
      map: createPosterTexture(
        [
          { text: '現金八折', big: true, color: '#B91C1C' },
          { text: '唔包手尾', big: true },
          { text: '離閘恕不負責', color: '#334155' },
        ],
        '#E0F2FE',
      ),
      roughness: 0.78,
    }),
  );
  poster2.rotation.y = Math.PI / 2;
  poster2.position.set(-5.74, 2.42, 0.45);
  leftWallGroup.add(poster2);

  // Red rolling toolbox pushed against left wall (casters, drawer seams, lock, top rubber mat & sockets)
  const toolbox = new THREE.Group();
  toolbox.position.set(-4.75, 0, -2.25);
  toolbox.rotation.y = 0.28;
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc2332a, roughness: 0.36, metalness: 0.35 });
  for (const cx of [-0.36, 0.36]) {
    for (const cz of [-0.2, 0.2]) {
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), bayDarkMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(cx, 0.055, cz);
      toolbox.add(caster);
    }
  }
  const chestBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.86, 0.56, 3, 0.03), redMat);
  chestBody.position.y = 0.52;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  toolbox.add(chestBody);
  const topMat = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.03, 0.51, 1, 0.01), bayDarkMat);
  topMat.position.y = 0.96;
  toolbox.add(topMat);
  for (const sx of [-0.22, -0.1, 0.02]) {
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 10), steelToolMat);
    sock.position.set(sx, 1.0, 0.04);
    toolbox.add(sock);
  }
  for (const dy of [0.24, 0.45, 0.66, 0.82]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.012, 0.015), bayDarkMat);
    seam.position.set(0, dy + 0.07, 0.285);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.03, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.78, roughness: 0.24 }),
    );
    handle.position.set(0, dy, 0.295);
    toolbox.add(seam, handle);
  }
  const lockCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10), steelToolMat);
  lockCyl.rotation.x = Math.PI / 2;
  lockCyl.position.set(0.36, 0.9, 0.285);
  toolbox.add(lockCyl);
  leftWallGroup.add(toolbox);

  // Stacked spare tires (far back-left corner)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x262422, roughness: 0.92 });
  for (let i = 0; i < 3; i += 1) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.13, 12, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-4.8, 0.13 + i * 0.23, -3.9);
    tire.castShadow = true;
    leftWallGroup.add(tire);
  }

  // Classic HK Red Plastic Stool (紅膠凳)
  const stool = new THREE.Group();
  stool.position.set(-4.5, 0, -0.35);
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0xd6362c, roughness: 0.42 });
  const stoolTop = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.05, 0.42, 2, 0.02), stoolMat);
  stoolTop.position.y = 0.46;
  stoolTop.castShadow = true;
  stool.add(stoolTop);
  for (const lx of [-0.14, 0.14]) {
    for (const lz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), stoolMat);
      leg.position.set(lx, 0.23, lz);
      leg.rotation.z = lx > 0 ? -0.08 : 0.08;
      leg.rotation.x = lz > 0 ? 0.08 : -0.08;
      stool.add(leg);
    }
  }
  leftWallGroup.add(stool);

  // Blue hydraulic floor jack tucked along left wall
  const jackGroup = new THREE.Group();
  jackGroup.position.set(-4.2, 0, 0.9);
  jackGroup.rotation.y = 0.4;
  const jackBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.55, roughness: 0.34 });
  const jackBody = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.11, 0.72, 2, 0.02), jackBlueMat);
  jackBody.position.y = 0.09;
  jackBody.castShadow = true;
  const jackArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.46), jackBlueMat);
  jackArm.position.set(0, 0.18, 0.06);
  jackArm.rotation.x = -0.22;
  const jackPad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.04, 14), steelToolMat);
  jackPad.position.set(0, 0.25, 0.24);
  const jackHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8), steelToolMat);
  jackHandle.position.set(0, 0.52, -0.45);
  jackHandle.rotation.x = -0.32;
  jackGroup.add(jackBody, jackArm, jackPad, jackHandle);
  for (const [wx, wz, wr] of [[-0.18, 0.26, 0.055], [0.18, 0.26, 0.055], [-0.17, -0.26, 0.042], [0.17, -0.26, 0.042]]) {
    const jw = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.04, 12), bayDarkMat);
    jw.rotation.z = Math.PI / 2;
    jw.position.set(wx, wr, wz);
    jackGroup.add(jw);
  }
  leftWallGroup.add(jackGroup);

  group.add(leftWallGroup);

  // Back-left doorway pillar for Lv.4 Human CCTV to hide behind & peek around (ONLY visible in play mode so 360° title orbit stays unobstructed!)
  const cctvPropsGroup = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xb7a890, roughness: 0.85 });
  const cctvPillar = new THREE.Mesh(new RoundedBoxGeometry(0.46, 3.1, 0.46, 2, 0.03), pillarMat);
  cctvPillar.position.set(-2.65, 1.55, -2.35);
  cctvPillar.castShadow = true;
  cctvPillar.receiveShadow = true;
  cctvPropsGroup.add(cctvPillar);

  // Short doorway screen behind pillar to mask CCTV when away
  const sideScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.8, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x9ec5b5, roughness: 0.82 }),
  );
  sideScreen.position.set(-3.55, 1.4, -2.42);
  cctvPropsGroup.add(sideScreen);
  group.add(cctvPropsGroup);

  // Elevated enamel pendant lamp (high above all camera sightlines)
  const playPropsGroup = new THREE.Group();
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.54, 0.26, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2f6857, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }),
  );
  shade.position.set(0, 4.05, 0.35);
  playPropsGroup.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
  );
  bulb.position.set(0, 3.96, 0.35);
  playPropsGroup.add(bulb);
  group.add(playPropsGroup);

  // Timber & brass rotating display turntable plinth (shown only in select_chassis / garage)
  const turntableGroup = new THREE.Group();
  const baseWood = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.7, 0.16, 48),
    new THREE.MeshStandardMaterial({ map: createWoodTexture('#6A4730'), roughness: 0.52 }),
  );
  baseWood.position.y = 0.08;
  baseWood.receiveShadow = true;
  turntableGroup.add(baseWood);
  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.036, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0xe6b447, metalness: 0.82, roughness: 0.26 }),
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.16;
  turntableGroup.add(brassRim);
  turntableGroup.visible = false;
  group.add(turntableGroup);

  function update(elapsedSec, cameraPos, mode = 'title') {
    fanBlades.rotation.z = elapsedSec * 9.5;
    fanHead.rotation.y = Math.sin(elapsedSec * 1.1) * 0.55;

    // Dynamic cutaway hiding so walls NEVER block camera from any angle!
    if (cameraPos) {
      backWallGroup.visible = cameraPos.z > -4.2;
      leftWallGroup.visible = cameraPos.x > -4.6;
    }
    cctvPropsGroup.visible = mode === 'play';
    playPropsGroup.visible = mode === 'title' || mode === 'play';
    turntableGroup.visible = mode === 'select_chassis' || mode === 'garage';
  }

  return { group, turntableGroup, update };
}
