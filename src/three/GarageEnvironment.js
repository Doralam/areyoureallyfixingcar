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

  const wallTex = createTileWallTexture();
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  // Back cutaway wall (single-sided inward facing, pushed far back to z = -5.2)
  const backWallGroup = new THREE.Group();
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 4.6), wallMat);
  backWall.position.set(0.3, 2.3, -5.2);
  backWall.receiveShadow = true;
  backWallGroup.add(backWall);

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

  // Red rolling toolbox pushed against left wall
  const toolbox = new THREE.Group();
  toolbox.position.set(-4.75, 0, -2.25);
  toolbox.rotation.y = 0.28;
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc2332a, roughness: 0.36, metalness: 0.35 });
  const chestBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.88, 0.56, 3, 0.03), redMat);
  chestBody.position.y = 0.52;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  toolbox.add(chestBody);
  for (const dy of [0.24, 0.45, 0.66, 0.82]) {
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.03, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.78, roughness: 0.24 }),
    );
    handle.position.set(0, dy, 0.295);
    toolbox.add(handle);
  }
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
