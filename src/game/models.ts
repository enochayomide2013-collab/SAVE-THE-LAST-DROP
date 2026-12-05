/**
 * Composite Multi-Part Procedural 3D Models & Terrain Elevation for Aqualand
 */
import * as THREE from 'three';
import { NPCData, InteractiveObject, BuildingInteriorDef, SpeedsterRacerProfile } from '../types';
import { WorldTextures } from './textures';
import { WildlifeSpec } from './worldCatalog';

/**
 * Deterministic terrain height function so every actor, building, and prop
 * sits flush on the ground with zero floating across all 13 Aqualand districts.
 */
export function groundHeightAt(x: number, z: number): number {
  // River channel around x = -32 (stops before southern harbor)
  const riverDist = Math.abs(x + 32);
  let h = 0;
  if (riverDist < 10 && z < 102) {
    const t = 1 - riverDist / 10;
    h -= t * t * 1.4;
  }

  // Hilltop Reservoir elevation north (z < -38, central ridge)
  if (z < -38 && x > -34 && x < 34) {
    const hillT = Math.min(1, (-38 - z) / 22);
    const smooth = hillT * hillT * (3 - 2 * hillT);
    h += smooth * 4.5;
  }

  // Highland Ridge plateau northeast (around x=66, z=-74, elevation 5.0)
  const highlandDist = Math.hypot(x - 66, z + 74);
  if (highlandDist < 34) {
    const ht = Math.max(0, Math.min(1, (34 - highlandDist) / 14));
    const smooth = ht * ht * (3 - 2 * ht);
    h = Math.max(h, smooth * 5.0);
  }

  // Windmill Valley plateau northwest (around x=-62, z=-58, elevation 4.0)
  const windmillDist = Math.hypot(x + 62, z + 58);
  if (windmillDist < 32) {
    const wt = Math.max(0, Math.min(1, (32 - windmillDist) / 14));
    const smooth = wt * wt * (3 - 2 * wt);
    h = Math.max(h, smooth * 4.0);
  }

  // Gentle rolling outer terrain perimeter (> 138m from center)
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > 138) {
    const rim = Math.min(1, (distFromCenter - 138) / 38);
    h += rim * rim * 6.0;
  }

  // Subtle organic undulation outside flat village, market, west bank, harbor, greenfields & pads
  const inVillageSquare = Math.abs(x) < 20 && z > -34 && z < 18;
  const inMarketQuarter = x >= 14 && x < 56 && z > -8 && z < 34;
  const inWestOrchard = x <= -40 && x > -76 && z > -28 && z < 30;
  const inStationPad = x > 12 && x < 32 && z > -34 && z < -8;
  const onHilltopPad = Math.abs(x) < 16 && z < -54 && z > -78;
  const inFishermansHaven = Math.hypot(x + 24, z - 114) < 24;
  const inRiverDelta = Math.hypot(x + 38, z - 88) < 24;
  const inGreenfields = Math.hypot(x - 54, z + 48) < 24;
  const inSavanna = Math.hypot(x - 72, z - 10) < 28;
  if (
    !inVillageSquare &&
    !inMarketQuarter &&
    !inWestOrchard &&
    !inStationPad &&
    !onHilltopPad &&
    !inFishermansHaven &&
    !inRiverDelta &&
    !inGreenfields &&
    !inSavanna &&
    highlandDist >= 22 &&
    windmillDist >= 22 &&
    riverDist >= 10
  ) {
    h += Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.22;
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

export interface NPCLimbRig {
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm?: THREE.Group;
  rightForearm?: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function createNPCModel(npc: NPCData, textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: npc.skinColor, roughness: 0.72, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: npc.shirtColor, roughness: 0.62, metalness: 0.06 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x28323e, roughness: 0.88, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.42, metalness: 0.12 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.35, metalness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.1 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.76, 0.36), shirtMat);
  torso.position.y = 1.17;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.38), beltMat);
  belt.position.y = 0.82;
  bodyPivot.add(belt);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.78, 0);
  bodyPivot.add(leftLeg);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.44, 6, 8), pantsMat);
  legLMesh.position.y = -0.31;
  legLMesh.castShadow = true;
  leftLeg.add(legLMesh);
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.28), shoeMat);
  shoeL.position.set(0, -0.71, 0.04);
  leftLeg.add(shoeL);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.78, 0);
  bodyPivot.add(rightLeg);
  const legRMesh = legLMesh.clone();
  rightLeg.add(legRMesh);
  const shoeR = shoeL.clone();
  rightLeg.add(shoeR);

  // Articulated Left Arm + Forearm + Hand
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.39, 1.48, 0);
  bodyPivot.add(leftArm);
  const upperArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 6, 8), shirtMat);
  upperArmL.position.y = -0.12;
  upperArmL.castShadow = true;
  leftArm.add(upperArmL);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.24, 0);
  leftArm.add(leftForearm);
  const lowerArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 6, 8), skinMat);
  lowerArmL.position.y = -0.12;
  leftForearm.add(lowerArmL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinMat);
  handL.position.y = -0.26;
  leftForearm.add(handL);

  // Articulated Right Arm + Forearm + Hand
  const rightArm = new THREE.Group();
  rightArm.position.set(0.39, 1.48, 0);
  bodyPivot.add(rightArm);
  const upperArmR = upperArmL.clone();
  rightArm.add(upperArmR);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.24, 0);
  rightArm.add(rightForearm);
  const lowerArmR = lowerArmL.clone();
  rightForearm.add(lowerArmR);
  const handR = handL.clone();
  rightForearm.add(handR);

  // Expressive Head + Eyes
  const head = new THREE.Group();
  head.position.y = 1.78;
  bodyPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.085, 0.03, 0.215);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  head.add(eyeR);

  if (npc.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: npc.hatColor, roughness: 0.65 });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.18, 16), hatMat);
    hat.position.y = 0.2;
    head.add(hat);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.9 }),
    );
    hair.position.y = 0.03;
    head.add(hair);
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

  const rig: NPCLimbRig = {
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
  };
  group.userData.rig = rig;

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
  badge?: 'clinic' | 'school' | 'workshop',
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

  // Architectural Signifiers (Clinic Red Cross / School Bell Cupola / Workshop Pipe Rack)
  if (badge === 'clinic') {
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
    );
    signBoard.position.set(0, 0.35 + h - 0.35, d / 2 + 0.08);
    group.add(signBoard);

    const crossMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.08), crossMat);
    crossH.position.set(0, 0.35 + h - 0.35, d / 2 + 0.14);
    group.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.08), crossMat);
    crossV.position.set(0, 0.35 + h - 0.35, d / 2 + 0.14);
    group.add(crossV);
  } else if (badge === 'school') {
    const cupola = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
    );
    cupola.position.y = 0.35 + h + h * 0.48;
    group.add(cupola);
    const bell = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.85, roughness: 0.25 }),
    );
    bell.position.y = 0.35 + h + h * 0.42;
    group.add(bell);
  } else if (badge === 'workshop') {
    const rackPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.8, 12),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.3 }),
    );
    rackPipe.rotation.z = Math.PI / 2;
    rackPipe.position.set(0, 1.35, d / 2 + 0.35);
    group.add(rackPipe);
  }

  const [bx, , bz] = pos;
  group.position.set(bx, groundHeightAt(bx, bz), bz);
  group.rotation.y = rotY;
  group.userData.buildingMeta = {
    originalColor: wallTint,
    originalPos: group.position.clone(),
    originalRotY: rotY,
    wallsMesh: walls,
    roofMesh: roof,
    damaged: false,
  };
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
  } else if (obj.type === 'well') {
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0x9ca3af, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.78 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16, 1, true), stoneMat);
    rim.position.y = 0.45;
    rim.castShadow = true;
    group.add(rim);

    const waterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 16),
      new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.15, metalness: 0.2 }),
    );
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.52;
    group.add(waterDisc);

    [-0.95, 0.95].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), woodMat);
      post.position.set(px, 1.35, 0);
      post.castShadow = true;
      group.add(post);
    });

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 0.95, 4),
      new THREE.MeshStandardMaterial({ map: textures.corrugatedRoof, roughness: 0.6 }),
    );
    roof.position.y = 2.65;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    const windlass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 10), brassMat);
    windlass.rotation.z = Math.PI / 2;
    windlass.position.set(0, 1.75, 0);
    group.add(windlass);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), statusMat);
    beacon.position.set(0, 3.25, 0);
    beacon.name = 'status_accent';
    group.add(beacon);
  } else if (obj.type === 'lore_plaque') {
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0x78716c, roughness: 0.88 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 1.2), stoneMat);
    base.position.y = 0.175;
    group.add(base);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.55), stoneMat);
    pedestal.position.y = 0.95;
    pedestal.castShadow = true;
    group.add(pedestal);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.08), brassMat);
    plate.position.set(0, 1.48, 0.18);
    plate.rotation.x = -0.38;
    group.add(plate);

    [-0.75, 0.75].forEach((px) => {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.16, 0.42, 12),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }),
      );
      pot.position.set(px, 0.55, 0.25);
      group.add(pot);
    });
  } else if (obj.type === 'grove_shrine') {
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.concrete,
      color: 0x6b7280,
      roughness: 0.9,
    });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.2,
    });

    // Mossy stone spring basin ring
    const basinWall = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.28, 10, 24), stoneMat);
    basinWall.rotation.x = Math.PI / 2;
    basinWall.position.y = 0.24;
    basinWall.castShadow = true;
    basinWall.receiveShadow = true;
    group.add(basinWall);

    // Inner mineral spring water disc
    const springDisc = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), springMat);
    springDisc.rotation.x = -Math.PI / 2;
    springDisc.position.y = 0.18;
    group.add(springDisc);

    // Three carved standing sanctuary stones
    [-0.85, 0, 0.85].forEach((sx, idx) => {
      const h = idx === 1 ? 1.8 : 1.35;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, 0.36), stoneMat);
      pillar.position.set(sx, h / 2 + 0.12, -1.5);
      pillar.castShadow = true;
      group.add(pillar);

      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mossMat);
      foliage.position.set(sx, h + 0.18, -1.5);
      group.add(foliage);
    });

    // Floating status crystal above central stone
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), statusMat);
    crystal.position.set(0, 2.55, -1.5);
    crystal.name = 'status_accent';
    group.add(crystal);
  } else if (obj.type === 'speed_arena') {
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.8,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.85,
    });

    const basePad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.4, 24), new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.8 }));
    basePad.position.y = 0.2;
    basePad.receiveShadow = true;
    group.add(basePad);

    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.18, 12, 32, Math.PI), domeMat);
    arch.position.y = 0.2;
    arch.rotation.x = Math.PI / 2;
    group.add(arch);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16), ringMat);
    core.position.y = 2.2;
    core.name = 'status_accent';
    group.add(core);
  } else if (obj.type === 'door') {
    const portalFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.35, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.35,
      }),
    );
    portalFrame.position.y = 1.2;
    portalFrame.name = 'status_accent';
    group.add(portalFrame);
  } else if (obj.type === 'rebuild_site') {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.25, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 }),
    );
    slab.position.y = 0.125;
    group.add(slab);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.7, 8),
      statusMat,
    );
    cone.position.set(0, 0.6, 0);
    cone.name = 'status_accent';
    group.add(cone);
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

export function createMarketStall(
  pos: [number, number, number],
  awningColorA: number,
  awningColorB: number,
  textures: WorldTextures,
  rotY = 0,
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.82 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const produceMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

  [
    [-1.4, -0.8],
    [1.4, -0.8],
    [-1.4, 0.8],
    [1.4, 0.8],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.3, 0.11), woodMat);
    post.position.set(px, 1.15, pz);
    post.castShadow = true;
    group.add(post);
  });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.78, 0.85), woodMat);
  counter.position.set(0, 0.39, 0.35);
  counter.castShadow = true;
  group.add(counter);

  const canopyA = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.1, 2.2),
    new THREE.MeshStandardMaterial({ color: awningColorA, roughness: 0.72 }),
  );
  canopyA.position.set(-0.78, 2.35, 0);
  canopyA.rotation.x = 0.14;
  canopyA.castShadow = true;
  group.add(canopyA);

  const canopyB = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.1, 2.2),
    new THREE.MeshStandardMaterial({ color: awningColorB, roughness: 0.72 }),
  );
  canopyB.position.set(0.78, 2.35, 0);
  canopyB.rotation.x = 0.14;
  canopyB.castShadow = true;
  group.add(canopyB);

  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.42, 12), clayMat);
  jar.position.set(-0.7, 0.99, 0.35);
  group.add(jar);

  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.28, 12), produceMat);
  basket.position.set(0.65, 0.92, 0.35);
  group.add(basket);

  const [sx, , sz] = pos;
  group.position.set(sx, groundHeightAt(sx, sz), sz);
  group.rotation.y = rotY;
  return group;
}

export function createBlacksmithForge(pos: [number, number, number], textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0x57534e, roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.28 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });

  const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.6), stoneMat);
  hearth.position.set(0, 0.55, 0);
  hearth.castShadow = true;
  group.add(hearth);

  const embers = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.14, 0.75),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
  );
  embers.position.set(0, 1.12, 0.1);
  group.add(embers);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 2.5, 8), stoneMat);
  chimney.position.set(0, 2.25, -0.35);
  chimney.castShadow = true;
  group.add(chimney);

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.65, 10), woodMat);
  stump.position.set(1.85, 0.325, 0.7);
  group.add(stump);

  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.34), metalMat);
  anvil.position.set(1.85, 0.82, 0.7);
  anvil.castShadow = true;
  group.add(anvil);

  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.6), woodMat);
  trough.position.set(-1.6, 0.25, 0.65);
  group.add(trough);

  const [fx, , fz] = pos;
  group.position.set(fx, groundHeightAt(fx, fz), fz);
  return group;
}

export function createPalaverPavilion(pos: [number, number, number], textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.8 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xb48a4e, roughness: 0.92 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.3, 18), stoneMat);
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  group.add(plinth);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 8), woodMat);
    post.position.set(Math.cos(a) * 3.1, 1.5, Math.sin(a) * 3.1);
    post.castShadow = true;
    group.add(post);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.1, 12), thatchMat);
  roof.position.y = 3.85;
  roof.castShadow = true;
  group.add(roof);

  const ringBench = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.24, 6, 18, Math.PI * 1.45),
    woodMat,
  );
  ringBench.rotation.x = Math.PI / 2;
  ringBench.position.y = 0.65;
  group.add(ringBench);

  const [px, , pz] = pos;
  group.position.set(px, groundHeightAt(px, pz), pz);
  return group;
}

export function createVillageArchway(
  pos: [number, number, number],
  rotY: number,
  textures: WorldTextures,
): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ map: textures.mudBrick, color: 0xd6b58d, roughness: 0.88 });
  const beamMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.78 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });

  [-2.6, 2.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), pillarMat);
    col.position.set(px, 1.8, 0);
    col.castShadow = true;
    group.add(col);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.42, 0.75), beamMat);
  lintel.position.set(0, 3.7, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.16), signMat);
  plaque.position.set(0, 3.72, 0.36);
  group.add(plaque);

  const [ax, , az] = pos;
  group.position.set(ax, groundHeightAt(ax, az), az);
  group.rotation.y = rotY;
  return group;
}

export function createFarmPlots(scene: THREE.Scene, textures: WorldTextures): THREE.Group {
  const group = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ map: textures.dirt, color: 0x5c3d28, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

  const plotCoords: [number, number][] = [
    [-21, 13],
    [-21, 17],
    [-21, 21],
    [-46, 23],
    [-51, 23],
  ];

  for (const [px, pz] of plotCoords) {
    const py = groundHeightAt(px, pz);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 1.6), soilMat);
    bed.position.set(px, py + 0.12, pz);
    bed.receiveShadow = true;
    group.add(bed);

    for (let c = -1.5; c <= 1.5; c += 0.75) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), leafMat);
      bush.position.set(px + c, py + 0.42, pz);
      bush.castShadow = true;
      group.add(bush);
    }
  }

  scene.add(group);
  return group;
}

export function createInstancedLamps(
  scene: THREE.Scene,
  textures: WorldTextures,
): { group: THREE.Group; bulbMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ map: textures.brushedMetal, metalness: 0.75, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });

  const lampSpots: [number, number][] = [
    [-6, 3.8],
    [6, 3.8],
    [16, 4.2],
    [28, 4.2],
    [35, 16],
    [-16, 3.8],
    [-45, 4.2],
    [-56, 4.2],
    [15, -13],
    [-4, 19],
  ];

  for (const [lx, lz] of lampSpots) {
    const y = groundHeightAt(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), poleMat);
    post.position.set(lx, y + 1.7, lz);
    post.castShadow = true;
    group.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), poleMat);
    arm.position.set(lx + 0.22, y + 3.35, lz);
    group.add(arm);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
    bulb.position.set(lx + 0.45, y + 3.22, lz);
    group.add(bulb);
  }

  scene.add(group);
  return { group, bulbMat };
}

export function createInstancedTrees(scene: THREE.Scene): THREE.InstancedMesh[] {
  const positions: [number, number][] = [];
  // Deterministic outer ring + savanna perimeter groves
  for (let i = 0; i < 120; i++) {
    const angle = (i / 120) * Math.PI * 2;
    const radius = 58 + (i % 6) * 9;
    const x = Math.cos(angle) * radius + Math.sin(i * 3.1) * 6;
    const z = Math.sin(angle) * radius + Math.cos(i * 2.7) * 6;

    // Exclude river channel, roads, market, west bank buildings, hilltop reservoir & station
    if (Math.abs(x + 32) < 10) continue;
    if (Math.abs(x) < 7 && z > -75 && z < 50) continue;
    if (Math.abs(z - 2) < 6 && x > -72 && x < 54) continue;
    if (x > 10 && x < 54 && z > -36 && z < 32) continue;
    if (x < -38 && x > -74 && z > -24 && z < 20) continue;
    positions.push([x, z]);
  }

  // Extra dense Forest Trail trees
  for (let i = 0; i < 38; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (8 + ((i * 7) % 18));
    const z = 20 + ((i * 3.7) % 36);
    if (x > 12 && z < 32) continue;
    // Keep clear of Herbalist Iya Tunde [8, 27] and Hidden Grove Shrine [12, 35]
    if (Math.hypot(x - 12, z - 35) < 4.5) continue;
    if (Math.hypot(x - 8, z - 27) < 3.5) continue;
    positions.push([x, z]);
  }

  // West Orchard Mango & Citrus Trees
  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    positions.push([-43 - col * 5.2, 26 + row * 4.8]);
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
      const rz = -32 + i * 2.4;
      if (Math.abs(rz - 2) < 3.5) continue;
      coords.push([side + Math.sin(i) * 2.2, rz]);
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

export interface SpeedsterVisualRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  trailMesh: THREE.Mesh;
  shieldMesh: THREE.Mesh;
}

export function createSpeedsterRacerRig(profile: SpeedsterRacerProfile): SpeedsterVisualRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: profile.primaryColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: profile.accentColor,
    emissive: profile.accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.5,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.36), primaryMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
  chestEmblem.position.set(0, 1.24, 0.21);
  bodyPivot.add(chestEmblem);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), primaryMat);
  head.position.y = 1.78;
  head.castShadow = true;
  bodyPivot.add(head);

  // Signature headgear / silhouette
  if (profile.id === 'sonic') {
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 8), primaryMat);
      spike.rotation.x = -Math.PI * 0.45;
      spike.position.set(0, 1.88 - i * 0.14, -0.26);
      bodyPivot.add(spike);
    }
  } else if (profile.id === 'flash' || profile.id === 'reverse_flash') {
    [-0.25, 0.25].forEach((ex) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.16), accentMat);
      wing.position.set(ex, 1.84, -0.02);
      wing.rotation.z = ex < 0 ? 0.3 : -0.3;
      bodyPivot.add(wing);
    });
  } else if (profile.id === 'superman') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.05, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }),
    );
    cape.position.set(0, 1.05, -0.24);
    cape.rotation.x = 0.28;
    bodyPivot.add(cape);
  } else if (profile.id === 'quicksilver') {
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.14), accentMat);
    goggles.position.set(0, 1.8, 0.21);
    bodyPivot.add(goggles);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.48, 0);
  bodyPivot.add(leftArm);
  const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.44, 6, 8), primaryMat);
  armMesh.position.y = -0.25;
  leftArm.add(armMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.48, 0);
  bodyPivot.add(rightArm);
  rightArm.add(armMesh.clone());

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.8, 0);
  bodyPivot.add(leftLeg);
  const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 6, 8), accentMat);
  legMesh.position.y = -0.3;
  leftLeg.add(legMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.8, 0);
  bodyPivot.add(rightLeg);
  rightLeg.add(legMesh.clone());

  // Glowing speed tail trail attached behind runner
  const trailMat = new THREE.MeshBasicMaterial({
    color: profile.accentColor,
    transparent: true,
    opacity: 0.45,
  });
  const trailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.4, 10), trailMat);
  trailMesh.rotation.x = Math.PI / 2;
  trailMesh.position.set(0, 1.0, -1.9);
  trailMesh.visible = false;
  root.add(trailMesh);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    }),
  );
  shieldMesh.position.y = 1.05;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    trailMesh,
    shieldMesh,
  };
}

export function createWildlifeRig(spec: WildlifeSpec): THREE.Group {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: spec.primaryColor, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.72 });

  if (spec.species === 'snake') {
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 - i * 0.025, 10, 8),
        i % 2 === 0 ? mainMat : accentMat,
      );
      seg.position.set(Math.sin(i * 0.8) * 0.25, 0.16, -i * 0.34);
      group.add(seg);
    }
  } else {
    const bodyLen = spec.species === 'antelope' ? 1.2 : 1.45;
    const legH = spec.species === 'antelope' ? 0.82 : 0.62;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.56, bodyLen), mainMat);
    torso.position.y = legH + 0.22;
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mainMat);
    head.position.set(0, legH + 0.48, bodyLen * 0.55);
    head.castShadow = true;
    group.add(head);

    if (spec.species === 'lion') {
      const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), accentMat);
      mane.position.set(0, legH + 0.48, bodyLen * 0.46);
      group.add(mane);
    } else if (spec.species === 'antelope') {
      [-0.12, 0.12].forEach((hx) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 6), accentMat);
        horn.position.set(hx, legH + 0.82, bodyLen * 0.52);
        horn.rotation.x = -0.25;
        group.add(horn);
      });
    } else if (spec.species === 'tiger') {
      for (let s = -0.4; s <= 0.4; s += 0.26) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.35, 0.08), accentMat);
        stripe.position.set(0, legH + 0.24, s);
        group.add(stripe);
      }
    }

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), accentMat);
    tail.position.set(0, legH + 0.25, -bodyLen * 0.65);
    tail.rotation.x = -0.7;
    group.add(tail);

    [
      [-0.22, bodyLen * 0.38],
      [0.22, bodyLen * 0.38],
      [-0.22, -bodyLen * 0.38],
      [0.22, -bodyLen * 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, legH, 8), mainMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });
  }

  const [wx, , wz] = spec.homePos;
  group.position.set(wx, groundHeightAt(wx, wz), wz);
  return group;
}

export function createEmergencyVehicleRig(kind: 'police' | 'fire' | 'ambulance'): THREE.Group {
  const group = new THREE.Group();
  const bodyColor = kind === 'police' ? 0x1e293b : kind === 'fire' ? 0xdc2626 : 0xf8fafc;
  const accentColor = kind === 'police' ? 0x3b82f6 : kind === 'fire' ? 0xfacc15 : 0xef4444;

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.85, 4.4),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4, metalness: 0.3 }),
  );
  chassis.position.y = 0.72;
  chassis.castShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.75, 2.2),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35 }),
  );
  cabin.position.set(0, 1.45, 0.25);
  cabin.castShadow = true;
  group.add(cabin);

  const lightbar = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.16, 0.32),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.4,
    }),
  );
  lightbar.position.set(0, 1.9, 0.25);
  lightbar.name = 'siren_bar';
  group.add(lightbar);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  [
    [-1.05, 1.35],
    [1.05, 1.35],
    [-1.05, -1.35],
    [1.05, -1.35],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 12), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.42, wz);
    group.add(wheel);
  });

  return group;
}

export function createBuildingInteriorGroup(
  def: BuildingInteriorDef,
  textures: WorldTextures,
  baseY = 200,
): THREE.Group {
  const group = new THREE.Group();
  const [rw, rh, rd] = def.roomSize;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(rw, 0.25, rd),
    new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: def.floorColor, roughness: 0.8 }),
  );
  floor.position.y = -0.125;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: def.wallColor, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, 0.3), wallMat);
  backWall.position.set(0, rh / 2, -rd / 2);
  group.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, 0.3), wallMat);
  frontWall.position.set(0, rh / 2, rd / 2);
  group.add(frontWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, rh, rd), wallMat);
  leftWall.position.set(-rw / 2, rh / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, rh, rd), wallMat);
  rightWall.position.set(rw / 2, rh / 2, 0);
  group.add(rightWall);

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(rw, 0.25, rd),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 }),
  );
  ceiling.position.y = rh;
  group.add(ceiling);

  // Glowing exit door at south wall
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.2, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    }),
  );
  exitDoor.position.set(0, 1.1, rd / 2 - 0.18);
  group.add(exitDoor);

  // Interior warm lamp
  const roomLight = new THREE.PointLight(0xfff3d6, 2.8, 16, 1.4);
  roomLight.position.set(0, rh - 0.6, 0);
  group.add(roomLight);

  // Props
  def.props.forEach((p) => {
    const col = p.color ?? 0x78350f;
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 });
    let mesh: THREE.Mesh;
    if (p.kind === 'bed' || p.kind === 'medical_bed') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 2.1), mat);
      mesh.position.set(p.offset[0], 0.275, p.offset[2]);
    } else if (p.kind === 'shelf') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.55), mat);
      mesh.position.set(p.offset[0], 1.05, p.offset[2]);
    } else if (p.kind === 'water_jar') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.95, 12), mat);
      mesh.position.set(p.offset[0], 0.475, p.offset[2]);
    } else if (p.kind === 'radio') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.6), mat);
      mesh.position.set(p.offset[0], 0.5, p.offset[2]);
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.9), mat);
      mesh.position.set(p.offset[0], 0.425, p.offset[2]);
    }
    group.add(mesh);
  });

  group.position.set(0, baseY, 0);
  return group;
}

