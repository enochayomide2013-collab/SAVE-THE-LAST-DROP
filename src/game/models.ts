/**
 * Composite Multi-Part Procedural 3D Models & Terrain Elevation for Aqualand
 */
import * as THREE from 'three';
import { NPCData, InteractiveObject } from '../types';
import { WorldTextures } from './textures';

/**
 * Deterministic terrain height function so every actor, building, and prop
 * sits flush on the ground with zero floating.
 */
export function groundHeightAt(x: number, z: number): number {
  // River channel around x = -32
  const riverDist = Math.abs(x + 32);
  let h = 0;
  if (riverDist < 10) {
    const t = 1 - riverDist / 10;
    h -= t * t * 1.4;
  }

  // Hilltop Reservoir elevation north-west/north (z < -40)
  if (z < -38) {
    const hillT = Math.min(1, (-38 - z) / 22);
    // Smoothstep ramp
    const smooth = hillT * hillT * (3 - 2 * hillT);
    h += smooth * 4.5;
  }

  // Gentle rolling outer terrain perimeter (> 55m from center)
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > 65) {
    const rim = Math.min(1, (distFromCenter - 65) / 35);
    h += rim * rim * 6.0;
  }

  // Subtle organic undulation outside flat village square & treatment pad
  const inVillageSquare = Math.abs(x) < 16 && z > -24 && z < 14;
  const inStationPad = x > 12 && x < 32 && z > -34 && z < -12;
  const onHilltopPad = Math.abs(x) < 12 && z < -56 && z > -76;
  if (!inVillageSquare && !inStationPad && !onHilltopPad && riverDist >= 10) {
    h += Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.25;
  }

  return h;
}

export interface TobiRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashlight: THREE.SpotLight;
  contactShadow: THREE.Mesh;
}

export function createTobiRig(textures: WorldTextures, isSoftwareGl: boolean): TobiRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2d6a42, roughness: 0.58 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2a38, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.62 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xb0bac4, metalness: 0.85, roughness: 0.22 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x7c5234, roughness: 0.65 });

  // Torso (Jacket + inner collar + utility pockets)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.36), jacketMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.12, 12), shirtMat);
  collar.position.y = 1.59;
  bodyPivot.add(collar);

  const pocketL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.04), jacketMat);
  pocketL.position.set(-0.16, 1.08, 0.19);
  bodyPivot.add(pocketL);

  const pocketR = pocketL.clone();
  pocketR.position.x = 0.16;
  bodyPivot.add(pocketR);

  // Engineering Backpack + strapped wrench
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), packMat);
  pack.position.set(0, 1.2, -0.28);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.26), new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.7 }));
  packFlap.position.set(0, 1.44, -0.28);
  bodyPivot.add(packFlap);

  const wrenchShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), metalMat);
  wrenchShaft.position.set(0.18, 1.28, -0.41);
  wrenchShaft.rotation.z = 0.35;
  bodyPivot.add(wrenchShaft);

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 1.78, 0);
  bodyPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.y = 0.03;
  head.add(hair);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeL.position.set(-0.08, 0.02, 0.21);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  head.add(eyeR);

  // Left & Right Arms (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.5, 0);
  bodyPivot.add(leftArm);

  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 6, 10), jacketMat);
  lSleeve.position.y = -0.24;
  lSleeve.castShadow = true;
  leftArm.add(lSleeve);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  lHand.position.y = -0.52;
  leftArm.add(lHand);

  // Wristwatch on left wrist
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.05, 12), metalMat);
  watch.position.y = -0.44;
  leftArm.add(watch);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.5, 0);
  bodyPivot.add(rightArm);

  const rSleeve = lSleeve.clone();
  rightArm.add(rSleeve);
  const rHand = lHand.clone();
  rightArm.add(rHand);

  // Left & Right Legs (pivoted at hip)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.8, 0);
  bodyPivot.add(leftLeg);

  const lPant = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 6, 10), pantsMat);
  lPant.position.y = -0.28;
  lPant.castShadow = true;
  leftLeg.add(lPant);

  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.3), bootMat);
  lBoot.position.set(0, -0.71, 0.04);
  lBoot.castShadow = true;
  leftLeg.add(lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.8, 0);
  bodyPivot.add(rightLeg);

  const rPant = lPant.clone();
  rightLeg.add(rPant);
  const rBoot = lBoot.clone();
  rightLeg.add(rBoot);

  // Flashlight attached to Tobi's chest/hand direction
  const flashlight = new THREE.SpotLight(0xfff4d6, 4.0, 32, Math.PI / 5.5, 0.45, 1.2);
  flashlight.position.set(0.24, 1.35, 0.25);
  flashlight.target.position.set(0.24, 1.0, 10);
  flashlight.castShadow = !isSoftwareGl;
  flashlight.visible = false;
  bodyPivot.add(flashlight);
  bodyPivot.add(flashlight.target);

  // Ground contact shadow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashlight,
    contactShadow,
  };
}

export function createNPCModel(npc: NPCData, textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: npc.skinColor, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: npc.shirtColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x28323e, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.36), shirtMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.52, 6, 8), pantsMat);
  legL.position.set(-0.15, 0.4, 0);
  legL.castShadow = true;
  group.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.15;
  group.add(legR);

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.45, 6, 8), shirtMat);
  armL.position.set(-0.39, 1.12, 0);
  group.add(armL);

  const armR = armL.clone();
  armR.position.x = 0.39;
  group.add(armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  group.add(head);

  if (npc.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: npc.hatColor, roughness: 0.65 });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.18, 16), hatMat);
    hat.position.y = 1.98;
    group.add(hat);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.9 }),
    );
    hair.position.y = 1.81;
    group.add(hair);
  }

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Subtle floating quest diamond marker above NPC head
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    }),
  );
  marker.position.y = 2.45;
  marker.name = 'npc_marker';
  group.add(marker);

  const [nx, , nz] = npc.position;
  group.position.set(nx, groundHeightAt(nx, nz), nz);
  return group;
}

export function createBuilding(
  pos: [number, number, number],
  w: number,
  h: number,
  d: number,
  wallTint: number,
  textures: WorldTextures,
  rotY = 0,
): { group: THREE.Group; windowMaterials: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  // Stone plinth foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4),
    new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 }),
  );
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main mud-brick / plaster walls
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      map: textures.mudBrick,
      color: wallTint,
      roughness: 0.85,
    }),
  );
  walls.position.y = 0.35 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Overhanging pitched roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * 0.55, 4),
    new THREE.MeshStandardMaterial({
      map: textures.corrugatedRoof,
      roughness: 0.55,
      metalness: 0.35,
    }),
  );
  roof.position.y = 0.35 + h + h * 0.26;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // Wooden door on front face
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.1, 0.12),
    new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.75 }),
  );
  door.position.set(0, 0.35 + 1.05, d / 2 + 0.04);
  group.add(door);

  // Porch overhang & wooden pillars
  const porchRoof = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.65, 0.12, 1.3),
    new THREE.MeshStandardMaterial({ map: textures.corrugatedRoof, roughness: 0.6, metalness: 0.3 }),
  );
  porchRoof.position.set(0, 0.35 + 2.45, d / 2 + 0.65);
  porchRoof.castShadow = true;
  group.add(porchRoof);

  const pillarGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.45, 8);
  const pillarMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.8 });
  [-w * 0.28, w * 0.28].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, 0.35 + 1.225, d / 2 + 1.15);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Two warm glowing windows
  [-w * 0.28, w * 0.28].forEach((wx) => {
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d5e,
      emissive: 0xffb347,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    windowMaterials.push(winMat);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.1), winMat);
    win.position.set(wx, 0.35 + h * 0.55, d / 2 + 0.03);
    group.add(win);
  });

  const [bx, , bz] = pos;
  group.position.set(bx, groundHeightAt(bx, bz), bz);
  group.rotation.y = rotY;
  return { group, windowMaterials };
}

export function createInteractiveProp(
  obj: InteractiveObject,
  textures: WorldTextures,
): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.brushedMetal,
    metalness: 0.75,
    roughness: 0.28,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a017,
    metalness: 0.85,
    roughness: 0.22,
  });
  const statusMat = new THREE.MeshStandardMaterial({
    color: obj.status === 'repaired' ? 0x10b981 : 0xf59e0b,
    emissive: obj.status === 'repaired' ? 0x059669 : 0xd97706,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });

  if (obj.type === 'tap') {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.0, 0.35, 16),
      new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.85 }),
    );
    basin.position.y = 0.175;
    basin.castShadow = true;
    basin.receiveShadow = true;
    group.add(basin);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.3, 12), metalMat);
    post.position.y = 0.85;
    post.castShadow = true;
    group.add(post);

    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), brassMat);
    spout.rotation.x = Math.PI / 2;
    spout.position.set(0, 1.35, 0.22);
    group.add(spout);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16), statusMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 1.54, 0);
    handle.name = 'status_accent';
    group.add(handle);
  } else if (obj.type === 'pipe') {
    const pipeMain = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.2, 16), metalMat);
    pipeMain.rotation.z = Math.PI / 2;
    pipeMain.position.y = 0.55;
    pipeMain.castShadow = true;
    group.add(pipeMain);

    [-1.2, 0, 1.2].forEach((px) => {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16),
        px === 0 ? statusMat : brassMat,
      );
      collar.rotation.z = Math.PI / 2;
      collar.position.set(px, 0.55, 0);
      if (px === 0) collar.name = 'status_accent';
      group.add(collar);
    });

    const support = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 }),
    );
    support.position.set(-1.1, 0.25, 0);
    group.add(support);
    const support2 = support.clone();
    support2.position.x = 1.1;
    group.add(support2);
  } else if (obj.type === 'pump') {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.3, 2.0),
      new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 }),
    );
    pad.position.y = 0.15;
    pad.receiveShadow = true;
    group.add(pad);

    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e40af, metalness: 0.5, roughness: 0.35 }),
    );
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-0.2, 0.85, 0);
    motor.castShadow = true;
    group.add(motor);

    const flywheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 10, 20), brassMat);
    flywheel.rotation.y = Math.PI / 2;
    flywheel.position.set(0.65, 0.85, 0);
    flywheel.name = 'spinning_wheel';
    group.add(flywheel);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.35), metalMat);
    panel.position.set(-0.9, 0.9, 0.75);
    group.add(panel);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), statusMat);
    beacon.position.set(-0.9, 1.58, 0.75);
    beacon.name = 'status_accent';
    group.add(beacon);
  } else if (obj.type === 'tank') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.3, 2.4),
      new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 }),
    );
    base.position.y = 0.15;
    group.add(base);

    [-1.1, 1.1].forEach((tx) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.0, 20), metalMat);
      cyl.position.set(tx, 1.8, 0);
      cyl.castShadow = true;
      group.add(cyl);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        metalMat,
      );
      cap.position.set(tx, 3.3, 0);
      group.add(cap);
    });

    const bridgePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 10), brassMat);
    bridgePipe.rotation.z = Math.PI / 2;
    bridgePipe.position.set(0, 2.7, 0);
    group.add(bridgePipe);

    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.2), statusMat);
    indicator.position.set(0, 1.6, 0.85);
    indicator.name = 'status_accent';
    group.add(indicator);
  } else if (obj.type === 'valve') {
    const chamber = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.45, 2.0),
      new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 }),
    );
    chamber.position.y = 0.225;
    group.add(chamber);

    const pipeX = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.6, 12), metalMat);
    pipeX.rotation.z = Math.PI / 2;
    pipeX.position.y = 0.65;
    group.add(pipeX);

    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 16), statusMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0, 1.12, 0);
    wheel.name = 'status_accent';
    group.add(wheel);
  } else if (obj.type === 'reservoir') {
    // Elevated Reservoir Tower + Control Console
    const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 });
    [
      [-2.2, -2.2],
      [2.2, -2.2],
      [-2.2, 2.2],
      [2.2, 2.2],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 5.2, 10), legMat);
      leg.position.set(lx, 2.6, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.4, 3.8, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.4, roughness: 0.4 }),
    );
    tank.position.y = 7.0;
    tank.castShadow = true;
    group.add(tank);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.6, 1.3, 24),
      new THREE.MeshStandardMaterial({ map: textures.brushedMetal, metalness: 0.7, roughness: 0.3 }),
    );
    roof.position.y = 9.55;
    group.add(roof);

    // Ground-level Control Console
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.8), metalMat);
    consoleBox.position.set(0, 0.65, 2.9);
    consoleBox.castShadow = true;
    group.add(consoleBox);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), statusMat);
    beacon.position.set(0, 1.48, 2.9);
    beacon.name = 'status_accent';
    group.add(beacon);
  } else if (obj.type === 'noticeboard') {
    const postMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.8 });
    [-0.9, 0.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), postMat);
      post.position.set(px, 1.05, 0);
      post.castShadow = true;
      group.add(post);
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.2, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xe7d6b5, roughness: 0.8 }),
    );
    board.position.set(0, 1.45, 0);
    board.castShadow = true;
    group.add(board);

    const capRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.15, 0.45),
      new THREE.MeshStandardMaterial({ map: textures.corrugatedRoof, roughness: 0.6 }),
    );
    capRoof.position.set(0, 2.12, 0);
    group.add(capRoof);
  } else if (obj.type === 'bench') {
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.75 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.6), woodMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    group.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 0.1), woodMat);
    back.position.set(0, 0.85, -0.25);
    back.rotation.x = -0.15;
    group.add(back);
    [-0.8, 0.8].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.52), metalMat);
      leg.position.set(lx, 0.26, 0);
      group.add(leg);
    });
  } else if (obj.type === 'notebook') {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.48, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.85 }),
    );
    pedestal.position.y = 0.375;
    group.add(pedestal);

    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.54),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.4,
      }),
    );
    book.position.y = 0.88;
    book.rotation.y = 0.35;
    book.name = 'floating_item';
    group.add(book);
  } else if (obj.type === 'sample_point') {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), metalMat);
    stake.position.y = 0.55;
    group.add(stake);

    const flask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.38, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        roughness: 0.2,
      }),
    );
    flask.position.y = 1.2;
    flask.name = 'floating_item';
    group.add(flask);
  } else if (obj.type === 'crate') {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 1.1),
      new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.75 }),
    );
    crate.position.y = 0.45;
    crate.castShadow = true;
    group.add(crate);

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), brassMat);
    clasp.position.set(0, 0.65, 0.56);
    group.add(clasp);
  }

  const [ox, , oz] = obj.position;
  group.position.set(ox, groundHeightAt(ox, oz), oz);
  return group;
}

export function createWoodenBridge(textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.8 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 3.6), woodMat);
  deck.position.y = 0.45;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  [-6, -2, 2, 6].forEach((px) => {
    [-1.55, 1.55].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.4, 8), woodMat);
      post.position.set(px, 0.1, pz);
      post.castShadow = true;
      group.add(post);
    });
  });

  [-1.55, 1.55].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 0.12), woodMat);
    rail.position.set(0, 1.25, rz);
    group.add(rail);
  });

  group.position.set(-32, 0, 2);
  return group;
}

export function createInstancedTrees(scene: THREE.Scene): THREE.InstancedMesh[] {
  const positions: [number, number][] = [];
  // Deterministic ring + Forest Trail groves
  for (let i = 0; i < 85; i++) {
    const angle = (i / 85) * Math.PI * 2;
    const radius = 34 + (i % 5) * 9;
    const x = Math.cos(angle) * radius + Math.sin(i * 3.1) * 5;
    const z = Math.sin(angle) * radius + Math.cos(i * 2.7) * 5;

    // Exclude river channel, roads, and Hilltop Reservoir center
    if (Math.abs(x + 32) < 9) continue;
    if (Math.abs(x) < 6 && z > -70 && z < 45) continue;
    if (Math.abs(z) < 5 && x > -30 && x < 26) continue;
    if (x > 12 && x < 32 && z > -34 && z < -12) continue;
    positions.push([x, z]);
  }

  // Extra dense Forest Trail trees
  for (let i = 0; i < 35; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (8 + ((i * 7) % 18));
    const z = 18 + ((i * 3.7) % 34);
    positions.push([x, z]);
  }

  const count = positions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.6, 8);
  trunkGeo.translate(0, 1.8, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(2.3, 1);
  crownGeo.scale(1.25, 0.72, 1.25);
  crownGeo.translate(0, 4.3, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const greens = [0x2d6a32, 0x3a7d38, 0x4b8b3b, 0x24592a];

  for (let i = 0; i < count; i++) {
    const [x, z] = positions[i];
    const y = groundHeightAt(x, z);
    const scale = 0.85 + ((i * 17) % 30) / 100; // ±15%
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, (i * 1.3) % (Math.PI * 2), 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);

    color.setHex(greens[i % greens.length]);
    crowns.setColorAt(i, color);
  }

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();

  scene.add(trunks);
  scene.add(crowns);
  return [trunks, crowns];
}

export function createInstancedRocks(scene: THREE.Scene): THREE.InstancedMesh {
  const coords: [number, number][] = [];
  for (let i = 0; i < 48; i++) {
    // Riverbank rocks + Hilltop boulders
    if (i < 28) {
      const side = i % 2 === 0 ? -24 : -40;
      coords.push([side + Math.sin(i) * 2.2, -32 + i * 2.4]);
    } else {
      const ang = ((i - 28) / 20) * Math.PI * 2;
      coords.push([Math.cos(ang) * 14, -64 + Math.sin(ang) * 11]);
    }
  }

  const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
  rockGeo.scale(1.2, 0.7, 1.0);
  rockGeo.translate(0, 0.35, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, coords.length);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const shades = [0x6c727a, 0x7c746a, 0x5c6268];

  for (let i = 0; i < coords.length; i++) {
    const [x, z] = coords[i];
    const y = groundHeightAt(x, z);
    const s = 0.7 + ((i * 23) % 60) / 100;
    dummy.position.set(x, y, z);
    dummy.rotation.set((i % 3) * 0.2, i * 0.9, 0);
    dummy.scale.set(s, s * 0.85, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    color.setHex(shades[i % shades.length]);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();

  scene.add(rocks);
  return rocks;
}
