import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import {
  createFloorTexture,
  createTileWallTexture,
  createGarageSignTexture,
  createPosterTexture,
  createCalendarTexture,
  createShutterTexture,
  createWoodTexture,
} from './textures.js';

export function buildGarageEnvironment() {
  const group = new THREE.Group();

  // Floor (terrazzo concrete with warm bay lines)
  const floorTex = createFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 10.5),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88, metalness: 0.04 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle sunlit warm patch pouring through the right shutter opening
  const sunPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.4),
    new THREE.MeshBasicMaterial({
      color: 0xffe4ad,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.rotation.z = -0.22;
  sunPatch.position.set(2.3, 0.008, 0.55);
  group.add(sunPatch);

  // Walls (warm cream plaster + mint-jade ceramic half-wall tiles)
  const wallTex = createTileWallTexture();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.8 });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.1, 0.24), wallMat);
  backWall.position.set(0, 2.05, -4.1);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left wall
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.1, 9.2), wallMat);
  leftWall.position.set(-4.1, 2.05, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Right wall with wide open roller-shutter entrance (customer/CCTV area)
  const rightWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.1, 2.9), wallMat);
  rightWallBack.position.set(3.45, 2.05, -2.68);
  rightWallBack.castShadow = true;
  rightWallBack.receiveShadow = true;
  group.add(rightWallBack);

  const rightHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 4.8), wallMat);
  rightHeader.position.set(3.45, 3.6, 1.15);
  group.add(rightHeader);

  // Doorway pillar (Lv.4 Human CCTV hides behind & peeks around this!)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x9b8c76, roughness: 0.85 });
  const doorwayPillar = new THREE.Mesh(new RoundedBoxGeometry(0.42, 3.25, 0.42, 2, 0.03), pillarMat);
  doorwayPillar.position.set(3.38, 1.62, -1.18);
  doorwayPillar.castShadow = true;
  doorwayPillar.receiveShadow = true;
  group.add(doorwayPillar);

  // Partially rolled-up corrugated iron shutter above doorway
  const shutterTex = createShutterTexture();
  const shutter = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.56, 4.55),
    new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.48, metalness: 0.58 }),
  );
  shutter.position.set(3.42, 2.86, 1.12);
  shutter.castShadow = true;
  group.add(shutter);

  // Outside sunny warm courtyard backdrop so shutter looks bright & alive
  const outsideGround = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 9),
    new THREE.MeshStandardMaterial({ color: 0xdcc49c, roughness: 0.95 }),
  );
  outsideGround.rotation.x = -Math.PI / 2;
  outsideGround.position.set(7.0, -0.01, 0.5);
  group.add(outsideGround);

  const outsideSky = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe9c2 }),
  );
  outsideSky.rotation.y = -Math.PI / 2;
  outsideSky.position.set(8.6, 3.2, 0.5);
  group.add(outsideSky);

  // Ceiling slab & warm wooden beams
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.2, 9.2),
    new THREE.MeshStandardMaterial({ color: 0xd8cab2, roughness: 0.95 }),
  );
  ceiling.position.set(0, 4.12, 0);
  group.add(ceiling);

  for (const z of [-2.4, 0.1, 2.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.18, 0.2), trimMat);
    beam.position.set(0, 3.92, z);
    group.add(beam);
  }

  // Enamel signboard on back wall
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.72, 0.08),
    new THREE.MeshStandardMaterial({
      map: createGarageSignTexture('有記汽車維修', '童叟無欺・現金交易'),
      roughness: 0.35,
      metalness: 0.08,
    }),
  );
  signMesh.position.set(-0.2, 2.95, -3.95);
  signMesh.castShadow = true;
  group.add(signMesh);

  // Cheeky HK wall poster on left wall
  const poster1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.18),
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
  poster1.position.set(-3.96, 2.22, -0.55);
  group.add(poster1);

  // Tear-off 通勝日曆 next to signboard
  const calendar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.92),
    new THREE.MeshStandardMaterial({ map: createCalendarTexture(), roughness: 0.8 }),
  );
  calendar.position.set(1.75, 2.38, -3.95);
  group.add(calendar);

  // Hanging green-white enamel pendant lamp over car bay
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.92, 8),
    new THREE.MeshStandardMaterial({ color: 0x26201b }),
  );
  cord.position.set(0, 3.62, 0.1);
  group.add(cord);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.56, 0.28, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2f6857, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }),
  );
  shade.position.set(0, 3.12, 0.1);
  shade.castShadow = true;
  group.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
  );
  bulb.position.set(0, 3.04, 0.1);
  group.add(bulb);

  // Wooden workbench along back wall
  const woodTex = createWoodTexture('#8D613C');
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-1.35, 0, -3.45);
  const benchTop = new THREE.Mesh(
    new RoundedBoxGeometry(2.6, 0.12, 0.88, 2, 0.025),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }),
  );
  benchTop.position.y = 0.86;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  benchGroup.add(benchTop);

  for (const lx of [-1.14, 1.14]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.84, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.65, metalness: 0.3 }),
      );
      leg.position.set(lx, 0.42, lz);
      leg.castShadow = true;
      benchGroup.add(leg);
    }
  }

  // Iced Lemon Tea (凍檸茶) prop on workbench!
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.058, 0.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.9 }),
  );
  cup.position.set(0.75, 1.02, 0.16);
  benchGroup.add(cup);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0xef4444 }),
  );
  straw.position.set(0.77, 1.15, 0.16);
  straw.rotation.z = -0.18;
  benchGroup.add(straw);
  const lemon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
  );
  lemon.position.set(0.75, 1.09, 0.16);
  lemon.rotation.x = 0.25;
  benchGroup.add(lemon);

  // Retro oscillating mint desk fan on workbench
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-0.78, 0.92, 0.05);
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

  group.add(benchGroup);

  // Rolling red mechanic toolbox (left side)
  const toolbox = new THREE.Group();
  toolbox.position.set(-2.95, 0, -1.65);
  toolbox.rotation.y = 0.35;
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
  for (const wx of [-0.36, 0.36]) {
    for (const wz of [-0.2, 0.2]) {
      const w = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10),
        new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 }),
      );
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.06, wz);
      toolbox.add(w);
    }
  }
  group.add(toolbox);

  // Classic HK Red Plastic Stool (紅膠凳)
  const stool = new THREE.Group();
  stool.position.set(-2.35, 0, 1.35);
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
      leg.castShadow = true;
      stool.add(leg);
    }
  }
  group.add(stool);

  // Stacked spare tires (left back corner)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x262422, roughness: 0.92 });
  for (let i = 0; i < 3; i += 1) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.13, 12, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-3.1, 0.13 + i * 0.23, -3.2);
    tire.castShadow = true;
    tire.receiveShadow = true;
    group.add(tire);
  }

  // Timber & brass rotating display turntable plinth (visible during 360° chassis picker)
  const turntableGroup = new THREE.Group();
  const baseWood = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.52, 0.14, 48),
    new THREE.MeshStandardMaterial({ map: createWoodTexture('#5C3E2A'), roughness: 0.55 }),
  );
  baseWood.position.y = 0.07;
  baseWood.receiveShadow = true;
  turntableGroup.add(baseWood);
  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.38, 0.032, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0xe6b447, metalness: 0.82, roughness: 0.26 }),
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.14;
  turntableGroup.add(brassRim);
  turntableGroup.visible = false;
  group.add(turntableGroup);

  // Warm floating dust motes near sunlight beam
  const moteCount = 34;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    motePos[i * 3] = 0.5 + Math.random() * 3.1;
    motePos[i * 3 + 1] = 0.5 + Math.random() * 2.4;
    motePos[i * 3 + 2] = -1.2 + Math.random() * 3.2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xffe8b0, size: 0.045, transparent: true, opacity: 0.55 }),
  );
  group.add(motes);

  function update(elapsedSec) {
    fanBlades.rotation.z = elapsedSec * 9.5;
    fanHead.rotation.y = Math.sin(elapsedSec * 1.1) * 0.55;
    motes.position.y = Math.sin(elapsedSec * 0.55) * 0.08;
  }

  return { group, turntableGroup, update };
}
