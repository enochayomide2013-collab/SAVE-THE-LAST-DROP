/**
 * Three.js 3D Game Engine for SAVE THE LAST DROP
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AreaId,
  BattleAbilityId,
  BuildingInteriorDef,
  CatastrophicStrikeReport,
  EmergenDisasterReport,
  EmergenDisasterType,
  GameSettings,
  InteractiveObject,
  NPCData,
  NPCDialogueGesture,
  RaceCameraView,
  RaceHudState,
  RaceMode,
  RaceTrackId,
  SpeedsterId,
  SurfaceType,
  TimeAbilityState,
  WeatherType,
} from '../types';
import { soundManager } from '../audio/soundManager';
import { spatialAudioManager, SpatialNpcInput } from '../audio/spatialAudioManager';
import { TimeManipulationManager, WorldTimeSnapshot } from './timeManager';
import { PhysicalRaceManager } from './raceSystem';
import { BUILDING_INTERIORS, WILDLIFE_SPECS, WildlifeSpec } from './worldCatalog';
import { createWorldTextures, WorldTextures } from './textures';
import {
  createBlacksmithForge,
  createBuilding,
  createBuildingInteriorGroup,
  createEmergencyVehicleRig,
  createFarmPlots,
  createInstancedLamps,
  createInstancedRocks,
  createInstancedTrees,
  createInteractiveProp,
  createMarketStall,
  createNPCModel,
  createPalaverPavilion,
  createTobiRig,
  createVillageArchway,
  createWildlifeRig,
  createWoodenBridge,
  groundHeightAt,
  NPCLimbRig,
  TobiRig,
} from './models';
import { INTERACTIVE_OBJECTS, NPCS } from './gameData';

export type InteractTarget =
  | { kind: 'npc'; npc: NPCData }
  | { kind: 'object'; obj: InteractiveObject }
  | { kind: 'exit_interior'; buildingName: string };

export interface EngineStateUpdate {
  pos: [number, number, number];
  area: AreaId;
  stamina: number;
  isRunning: boolean;
  runToggled: boolean;
  exhausted: boolean;
  turboActive: boolean;
  flightActive: boolean;
  flightLockedHoursRemaining: number;
  speedMph: number;
  speedLimitMph: number;
  missionTrailEnabled: boolean;
  missionTargetLabel: string | null;
  missionTargetDist: number;
  prompt: string | null;
  target: InteractTarget | null;
  timeOfDay: number;
  timeAbilities: TimeAbilityState;
  raceState: RaceHudState;
  activeInteriorName: string | null;
}

export interface GameEngineCallbacks {
  onInteract: (target: InteractTarget) => void;
  onStateTick: (state: EngineStateUpdate) => void;
  onRobberDefeated?: () => void;
  onNotice?: (message: string) => void;
  onRaceFinished?: (state: RaceHudState) => void;
  onAbilityUsed?: (kind: 'time_stop' | 'reverse_time') => void;
}

interface Collider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _moveDir = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _velDir = new THREE.Vector3();
const _backVec = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _skyClear = new THREE.Color(0x7cc4eb);
const _skySunset = new THREE.Color(0xe88a56);
const _skyNight = new THREE.Color(0x101c33);
const _skyRain = new THREE.Color(0x526373);
const _skyAcid = new THREE.Color(0x4d7c0f);
const _skyCurr = new THREE.Color();

export class GameEngine {
  private container: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock: THREE.Clock;
  private frameId = 0;
  private isSoftwareGl = false;
  private disposed = false;

  private textures: WorldTextures;
  private settings: GameSettings;
  private callbacks: GameEngineCallbacks;

  // Lighting & Sky
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private villageLantern!: THREE.PointLight;
  private marketLantern!: THREE.PointLight;
  private westLantern!: THREE.PointLight;
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private windowMaterials: THREE.MeshStandardMaterial[] = [];

  // Player state
  private tobi: TobiRig;
  private tobiPos = new THREE.Vector3(0, 0, 5);
  private tobiVel = new THREE.Vector3();
  private verticalVel = 0;
  private isGrounded = true;
  private tobiRotY = 0;
  private stamina = 100;
  private runToggled = false;
  private exhausted = false;
  private isCurrentlyRunning = false;
  private turboActive = false;
  private flightActive = false;
  private speedMph = 0;
  private maxTurboSpeedMph = 2000;
  private shiftHeld = false;
  private walkCycle = 0;
  private stepTimer = 0;
  private flashlightOn = false;
  private paused = false;

  // Camera state
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 7.0;
  private camShake = 0;

  // World & Entities
  private colliders: Collider[] = [];
  private buildingGroups: { group: THREE.Group; area: AreaId; center: [number, number] }[] = [];
  private npcEntries: {
    mesh: THREE.Group;
    data: NPCData;
    basePos: THREE.Vector3;
    waypoints: THREE.Vector3[];
    wpIdx: number;
    walkPhase: number;
    pauseTimer: number;
    ambientWaveTimer: number;
    greetCooldown: number;
    evacuated: boolean;
  }[] = [];
  private spatialNpcInputs: SpatialNpcInput[] = [];
  private activeDialogueNpcId: string | null = null;
  private activeDialogueGesture: NPCDialogueGesture = 'idle';
  private dialogueGestureTimer = 0;
  private dialogueGestureElapsed = 0;
  private objEntries: { mesh: THREE.Group; data: InteractiveObject }[] = [];
  private wildlifeEntries: {
    mesh: THREE.Group;
    spec: WildlifeSpec;
    angle: number;
  }[] = [];
  private vehicleEntries: {
    mesh: THREE.Group;
    kind: 'police' | 'fire' | 'ambulance';
    route: [number, number][];
    routeIdx: number;
    dispatchTarget: THREE.Vector3 | null;
    dispatchTimer: number;
  }[] = [];
  private interiorRooms: Map<
    string,
    { def: BuildingInteriorDef; group: THREE.Group; spawnPos: THREE.Vector3; exitDoorPos: THREE.Vector3 }
  > = new Map();
  private activeInteriorId: string | null = null;
  private disasterDebrisGroup: THREE.Group = new THREE.Group();
  private robbers: {
    mesh: THREE.Group;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    rotVel: THREE.Vector3;
    defeated: boolean;
    airborne: boolean;
    hitsTaken: number;
    bounced: boolean;
    trailTimer: number;
  }[] = [];
  private combatAnimTimer = 0;
  private combatAnimKind: 'punch' | 'kick' = 'punch';
  private combatComboStep = 0;
  private acidRainTimerSec = 0;
  private disasterFireClusters: {
    group: THREE.Group;
    flames: THREE.Mesh[];
    smoke: THREE.Mesh[];
    phase: number;
  }[] = [];
  private tsunamiWaves: {
    mesh: THREE.Group;
    dirX: number;
    dirZ: number;
    life: number;
    maxLife: number;
  }[] = [];
  private acidPools: { mesh: THREE.Mesh; phase: number }[] = [];
  private riverMesh!: THREE.Mesh;
  private riverMat!: THREE.MeshStandardMaterial;
  private rainPoints!: THREE.Points;
  private leakParticles: THREE.Points[] = [];
  private cleanWaterParticles: THREE.Points[] = [];
  private turboTrailPoints!: THREE.Points;
  private streakLines!: THREE.LineSegments;
  private afterimageMeshes: THREE.Mesh[] = [];
  private turboShockRings: THREE.Mesh[] = [];
  private temporalAuraRing!: THREE.Mesh;
  private posHistory: THREE.Vector3[] = [];
  private missionTrailEnabled = true;
  private missionTargetPos: THREE.Vector3 | null = null;
  private missionTargetLabel: string | null = null;
  private missionTrailNodes: THREE.Mesh[] = [];
  private missionBeaconRing!: THREE.Mesh;
  private missionBeaconPillar!: THREE.Mesh;
  private scanRing!: THREE.Mesh;
  private scanRingTimer = 0;

  // Time Manipulation, Race System & Step-Up Flight Lock
  private timeManager = new TimeManipulationManager();
  private raceManager!: PhysicalRaceManager;
  private flightLockHoursRemaining = 0;

  // Time & Weather
  private timeOfDay = 9.5; // Start morning 9:30 AM
  private weather: WeatherType = 'clear';
  private waterQuality = 40;
  private repairedIds = new Set<string>();
  private collectedIds = new Set<string>();

  // Input state
  private keys: Record<string, boolean> = {};
  private isDragging = false;
  private prevMouseX = 0;
  private prevMouseY = 0;
  private currentTarget: InteractTarget | null = null;
  private tickEmitTimer = 0;

  // Bound listeners for clean removal
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundResize: () => void;
  private boundBlur: () => void;

  constructor(
    container: HTMLDivElement,
    initialPos: [number, number, number],
    settings: GameSettings,
    callbacks: GameEngineCallbacks,
  ) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;
    this.camDist = settings.cameraDistance;
    this.clock = new THREE.Clock();

    // Detect software WebGL
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } else {
      this.isSoftwareGl = true;
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.applyGraphicsSettings(settings);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cc4eb);
    this.scene.fog = new THREE.FogExp2(0x7cc4eb, 0.011);

    this.camera = new THREE.PerspectiveCamera(
      settings.cameraFov,
      container.clientWidth / container.clientHeight,
      0.1,
      400,
    );

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.textures = createWorldTextures(this.renderer);
    this.setupLighting();
    this.buildWorld();
    this.setupWeatherParticles();

    // Create Tobi
    this.tobi = createTobiRig(this.textures, this.isSoftwareGl);
    this.tobiPos.set(initialPos[0], groundHeightAt(initialPos[0], initialPos[2]), initialPos[2]);
    this.tobi.root.position.copy(this.tobiPos);
    this.scene.add(this.tobi.root);

    // Scan pulse ring
    this.scanRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.1, 36),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.scanRing.rotation.x = -Math.PI / 2;
    this.scanRing.visible = false;
    this.scene.add(this.scanRing);

    // Flash Turbo / Flight glowing additive spark particles
    const trailCount = 120;
    const trailPos = new Float32Array(trailCount * 3);
    const trailColors = new Float32Array(trailCount * 3);
    for (let i = 0; i < trailCount; i++) {
      trailPos[i * 3] = (Math.random() - 0.5) * 1.8;
      trailPos[i * 3 + 1] = 0.2 + Math.random() * 1.6;
      trailPos[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
      _tempColor.setHex(i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0x38bdf8 : 0xfacc15);
      trailColors[i * 3] = _tempColor.r;
      trailColors[i * 3 + 1] = _tempColor.g;
      trailColors[i * 3 + 2] = _tempColor.b;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
    const trailMat = new THREE.PointsMaterial({
      map: this.textures.sparkSprite,
      vertexColors: true,
      size: 0.42,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.turboTrailPoints = new THREE.Points(trailGeo, trailMat);
    this.turboTrailPoints.visible = false;
    this.scene.add(this.turboTrailPoints);

    // Directional 3D Light Streak Lines for 677 MPH Flash Turbo
    const streakCount = 64;
    const streakPositions = new Float32Array(streakCount * 6);
    const streakColors = new Float32Array(streakCount * 6);
    for (let i = 0; i < streakCount; i++) {
      const ox = (Math.random() - 0.5) * 2.6;
      const oy = 0.2 + Math.random() * 1.8;
      const oz = (Math.random() - 0.5) * 2.6;
      streakPositions[i * 6] = ox;
      streakPositions[i * 6 + 1] = oy;
      streakPositions[i * 6 + 2] = oz;
      streakPositions[i * 6 + 3] = ox;
      streakPositions[i * 6 + 4] = oy;
      streakPositions[i * 6 + 5] = oz - 2.2;

      _tempColor.setHex(i % 2 === 0 ? 0xfef08a : 0x38bdf8);
      streakColors[i * 6] = _tempColor.r;
      streakColors[i * 6 + 1] = _tempColor.g;
      streakColors[i * 6 + 2] = _tempColor.b;
      _tempColor.setHex(0xffffff);
      streakColors[i * 6 + 3] = _tempColor.r;
      streakColors[i * 6 + 4] = _tempColor.g;
      streakColors[i * 6 + 5] = _tempColor.b;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
    streakGeo.setAttribute('color', new THREE.BufferAttribute(streakColors, 3));
    const streakMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakLines = new THREE.LineSegments(streakGeo, streakMat);
    this.streakLines.visible = false;
    this.scene.add(this.streakLines);

    // Translucent Afterimage Ghost Trail for Flash Turbo motion blur
    const ghostGeo = new THREE.CapsuleGeometry(0.28, 0.85, 4, 8);
    for (let i = 0; i < 12; i++) {
      const ghostMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfacc15 : 0x38bdf8,
        transparent: true,
        opacity: Math.max(0.06, 0.58 - i * 0.044),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ghost = new THREE.Mesh(ghostGeo, ghostMat);
      ghost.visible = false;
      this.scene.add(ghost);
      this.afterimageMeshes.push(ghost);
    }

    // Sonic Shockwave Rings expanding behind Tobi in Flash Turbo mode
    const ringGeo = new THREE.TorusGeometry(0.95, 0.055, 8, 28);
    for (let i = 0; i < 2; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xfef08a : 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.visible = false;
      this.scene.add(ring);
      this.turboShockRings.push(ring);
    }

    // 3D Guiding Mission Trail Nodes & Destination Beacon
    const nodeGeo = new THREE.SphereGeometry(0.18, 10, 10);
    for (let i = 0; i < 18; i++) {
      const nodeMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x2dd4bf : 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.visible = false;
      this.scene.add(node);
      this.missionTrailNodes.push(node);
    }

    this.missionBeaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.missionBeaconRing.rotation.x = Math.PI / 2;
    this.missionBeaconRing.visible = false;
    this.scene.add(this.missionBeaconRing);

    this.missionBeaconPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.45, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.missionBeaconPillar.visible = false;
    this.scene.add(this.missionBeaconPillar);

    // Temporal Manipulation Ring around Tobi (Blue for Time Stop, Gold/Cyan for Reverse Time)
    this.temporalAuraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.temporalAuraRing.rotation.x = Math.PI / 2;
    this.temporalAuraRing.visible = false;
    this.scene.add(this.temporalAuraRing);

    this.scene.add(this.disasterDebrisGroup);

    // Initialize Physical 3D Speedster Racing Manager
    this.raceManager = new PhysicalRaceManager(
      this.scene,
      (finalState) => {
        this.callbacks.onRaceFinished?.(finalState);
      },
      (lockHours) => {
        this.flightLockHoursRemaining = Math.max(this.flightLockHoursRemaining, lockHours);
        if (this.flightActive) {
          this.flightActive = false;
        }
        this.callbacks.onNotice?.(
          `Step Up Boost (+300 MPH) engaged! Flight disabled for ${lockHours} in-game hours.`
        );
      }
    );

    // Pre-warm shaders when hardware GPU is available
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    this.container.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    this.container.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('resize', this.boundResize);

    this.tick();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x5c4d3c, 0.85);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.35);
    this.sunLight.position.set(35, 55, 30);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 170;
    const d = 55;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.villageLantern = new THREE.PointLight(0xffb347, 0, 28, 1.5);
    this.villageLantern.position.set(0, 4.2, -4.5);
    this.scene.add(this.villageLantern);

    this.marketLantern = new THREE.PointLight(0xff9f43, 0, 32, 1.4);
    this.marketLantern.position.set(32, 4.5, 13);
    this.scene.add(this.marketLantern);

    this.westLantern = new THREE.PointLight(0xffb347, 0, 30, 1.4);
    this.westLantern.position.set(-53, 4.5, 2);
    this.scene.add(this.westLantern);
  }

  private buildWorld() {
    // Displaced Terrain Mesh matching groundHeightAt (expanded 360x360 across all 13 districts)
    const terrainGeo = new THREE.PlaneGeometry(360, 360, 120, 120);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(x, z));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.textures.grass,
      roughness: 0.92,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Laterite Dirt Roads & Pads (elevated +0.03 to avoid Z-fighting)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.dirt,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Village Square Circular Plaza
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(12.5, 32), roadMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.03, -4);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Expanded East-West Main Road (West Bank School <-> Bridge <-> Village <-> Oja Market)
    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(116, 4.4), roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.set(-10, 0.03, 2);
    ewRoad.receiveShadow = true;
    this.scene.add(ewRoad);

    // Oja Market Quarter Plaza & Connector
    const marketPlaza = new THREE.Mesh(new THREE.CircleGeometry(13.5, 32), roadMat);
    marketPlaza.rotation.x = -Math.PI / 2;
    marketPlaza.position.set(32, 0.03, 14);
    marketPlaza.receiveShadow = true;
    this.scene.add(marketPlaza);

    const marketConnector = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 14), roadMat);
    marketConnector.rotation.x = -Math.PI / 2;
    marketConnector.position.set(32, 0.03, 7);
    marketConnector.receiveShadow = true;
    this.scene.add(marketConnector);

    // West Bank School & Clinic Courtyard Plaza
    const westPlaza = new THREE.Mesh(new THREE.CircleGeometry(11.0, 32), roadMat);
    westPlaza.rotation.x = -Math.PI / 2;
    westPlaza.position.set(-53, 0.03, 2);
    westPlaza.receiveShadow = true;
    this.scene.add(westPlaza);

    // Station Pad
    const stationPad = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 20),
      new THREE.MeshStandardMaterial({
        map: this.textures.concrete,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    stationPad.rotation.x = -Math.PI / 2;
    stationPad.position.set(21, 0.04, -22);
    stationPad.receiveShadow = true;
    this.scene.add(stationPad);

    // Forest Trail Dirt Path
    const forestRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 44), roadMat);
    forestRoad.rotation.x = -Math.PI / 2;
    forestRoad.position.set(-1, 0.03, 25);
    forestRoad.receiveShadow = true;
    this.scene.add(forestRoad);

    // Flowing River
    this.riverMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e68,
      normalMap: this.textures.waterNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    this.riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(15, 280), this.riverMat);
    this.riverMesh.rotation.x = -Math.PI / 2;
    this.riverMesh.position.set(-32, -0.38, 0);
    this.riverMesh.receiveShadow = true;
    this.scene.add(this.riverMesh);

    // Wooden Bridge across River
    const bridge = createWoodenBridge(this.textures);
    this.scene.add(bridge);

    // Village Archways framing main roads
    this.scene.add(createVillageArchway([0, 0, 10], 0, this.textures));
    this.scene.add(createVillageArchway([15.5, 0, 2], Math.PI / 2, this.textures));
    this.scene.add(createVillageArchway([-41, 0, 2], Math.PI / 2, this.textures));

    // Expanded Village Buildings across Village Centre, Market Quarter, West Bank & New Communities
    const buildings: {
      pos: [number, number, number];
      w: number;
      h: number;
      d: number;
      tint: number;
      rot?: number;
      badge?: 'clinic' | 'school' | 'workshop';
      area: AreaId;
    }[] = [
      // Village Centre
      { pos: [-11, 0, -10], w: 6.5, h: 3.6, d: 5.5, tint: 0xe6ccb2, rot: 0.2, area: 'village_centre' },
      { pos: [10.5, 0, -9], w: 7.0, h: 3.8, d: 5.5, tint: 0xdcb996, rot: -0.25, area: 'village_centre' },
      { pos: [-10, 0, -22], w: 6.0, h: 3.5, d: 5.0, tint: 0xd4a373, rot: 0.1, area: 'village_centre' },
      { pos: [6, 0, -23], w: 5.5, h: 3.2, d: 5.0, tint: 0xead2ac, rot: -0.1, area: 'village_centre' },
      { pos: [-14, 0, 12], w: 5.4, h: 3.2, d: 4.8, tint: 0xdeb887, rot: 0.35, area: 'village_centre' },
      { pos: [-3, 0, -30], w: 6.2, h: 3.5, d: 4.8, tint: 0xe3c6a8, rot: 0, area: 'village_centre' },
      // Oja Market Quarter
      { pos: [44, 0, -4], w: 6.4, h: 3.7, d: 5.4, tint: 0xd9b38c, rot: -0.25, area: 'market_quarter' },
      { pos: [49, 0, 15], w: 6.0, h: 3.5, d: 5.5, tint: 0xe6ccb2, rot: -Math.PI / 2, area: 'market_quarter' },
      { pos: [31, 0, 31], w: 6.8, h: 3.6, d: 5.2, tint: 0xd4a373, rot: Math.PI, area: 'market_quarter' },
      // West Bank School, Health Clinic & Grandfather's Old Workshop
      { pos: [-52, 0, -12], w: 7.5, h: 3.8, d: 5.8, tint: 0xf1f5f9, rot: 0, badge: 'clinic', area: 'west_orchard' },
      { pos: [-59, 0, 18], w: 8.5, h: 4.0, d: 6.2, tint: 0xf5deb3, rot: Math.PI - 0.1, badge: 'school', area: 'west_orchard' },
      { pos: [-66, 0, -19], w: 6.2, h: 3.4, d: 5.2, tint: 0xc29b70, rot: 0.35, badge: 'workshop', area: 'west_orchard' },
      { pos: [-43, 0, -11], w: 5.2, h: 3.1, d: 4.6, tint: 0xe3c6a8, rot: -0.25, area: 'west_orchard' },
      // Fisherman's Haven
      { pos: [-26, 0, 108], w: 6.2, h: 3.3, d: 5.0, tint: 0xdbeafe, rot: 0, area: 'fishermans_haven' },
      { pos: [-14, 0, 118], w: 5.6, h: 3.0, d: 4.8, tint: 0xe2e8f0, rot: -0.4, area: 'fishermans_haven' },
      // Greenfields Agricultural Belt
      { pos: [50, 0, -56], w: 7.4, h: 3.6, d: 5.2, tint: 0xdcfce7, rot: 0, area: 'greenfields' },
      { pos: [62, 0, -42], w: 6.4, h: 3.2, d: 4.8, tint: 0xecfccb, rot: -0.3, area: 'greenfields' },
      // Highland Ridge Overlook
      { pos: [65, 5, -81], w: 6.5, h: 3.9, d: 5.4, tint: 0xe0e7ff, rot: 0, area: 'highland_ridge' },
      { pos: [74, 5, -69], w: 5.4, h: 3.2, d: 4.6, tint: 0xe2e8f0, rot: -0.5, area: 'highland_ridge' },
    ];
    for (const b of buildings) {
      const built = createBuilding(b.pos, b.w, b.h, b.d, b.tint, this.textures, b.rot || 0, b.badge);
      this.scene.add(built.group);
      this.windowMaterials.push(...built.windowMaterials);
      this.buildingGroups.push({ group: built.group, area: b.area, center: [b.pos[0], b.pos[2]] });
      this.colliders.push({
        x: b.pos[0],
        z: b.pos[2],
        halfW: b.w / 2 + 0.6,
        halfD: b.d / 2 + 0.6,
      });
    }

    // Southern Fisherman's Haven Harbor Pier & Boat
    const pierDeck = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.35, 16),
      new THREE.MeshStandardMaterial({ map: this.textures.woodPlank, roughness: 0.78 }),
    );
    pierDeck.position.set(-24, groundHeightAt(-24, 122) + 0.35, 122);
    pierDeck.receiveShadow = true;
    this.scene.add(pierDeck);

    const seaWater = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 50),
      this.riverMat,
    );
    seaWater.rotation.x = -Math.PI / 2;
    seaWater.position.set(-24, -0.35, 146);
    this.scene.add(seaWater);

    // Highland Ridge Brass Bell Pavilion
    const bellArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.18, 10, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
    );
    bellArch.position.set(63, groundHeightAt(63, -71) + 1.8, -71);
    this.scene.add(bellArch);
    const brassBell = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 }),
    );
    brassBell.position.set(63, groundHeightAt(63, -71) + 3.2, -71);
    this.scene.add(brassBell);

    // Greenfields Solar Greenhouse Domes
    [48, 59].forEach((gx) => {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xa7f3d0,
          transparent: true,
          opacity: 0.45,
          roughness: 0.15,
          metalness: 0.2,
        }),
      );
      dome.position.set(gx, groundHeightAt(gx, -44), -44);
      this.scene.add(dome);
    });

    // Oja Market Quarter Stalls, Forge & Palaver Pavilion
    const stalls: { pos: [number, number, number]; a: number; b: number; rot: number }[] = [
      { pos: [25, 0, 23], a: 0xdc2626, b: 0xfef3c7, rot: Math.PI },
      { pos: [32, 0, 24], a: 0x0f766e, b: 0xfef3c7, rot: Math.PI },
      { pos: [39, 0, 23], a: 0xd97706, b: 0x78350f, rot: Math.PI - 0.2 },
      { pos: [42, 0, 11], a: 0x15803d, b: 0xfde047, rot: -Math.PI / 2 },
      { pos: [42, 0, 16], a: 0x9f1239, b: 0xfef3c7, rot: -Math.PI / 2 },
    ];
    for (const st of stalls) {
      this.scene.add(createMarketStall(st.pos, st.a, st.b, this.textures, st.rot));
      this.colliders.push({ x: st.pos[0], z: st.pos[2], halfW: 1.7, halfD: 1.2 });
    }

    this.scene.add(createBlacksmithForge([38, 0, -1], this.textures));
    this.colliders.push({ x: 38, z: -1, halfW: 2.3, halfD: 1.5 });

    this.scene.add(createPalaverPavilion([22, 0, 15], this.textures));
    this.colliders.push({ x: 22, z: 15, halfW: 3.1, halfD: 3.1 });

    // Treatment Station Storage Tanks (decorative + colliders)
    const bigTankMat = new THREE.MeshStandardMaterial({
      map: this.textures.brushedMetal,
      metalness: 0.65,
      roughness: 0.35,
    });
    const bigTank = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.5, 24), bigTankMat);
    bigTank.position.set(27, groundHeightAt(27, -15) + 2.25, -15);
    bigTank.castShadow = true;
    this.scene.add(bigTank);
    this.colliders.push({ x: 27, z: -15, halfW: 2.6, halfD: 2.6 });

    // Farm Crop Plots, Streetlamps, Instanced Savanna/Orchard Trees & Rocks
    createFarmPlots(this.scene, this.textures);
    const lamps = createInstancedLamps(this.scene, this.textures);
    this.lampBulbMat = lamps.bulbMat;
    createInstancedTrees(this.scene);
    createInstancedRocks(this.scene);

    // Build 6 Enterable Building Interiors at elevated y=200 space
    BUILDING_INTERIORS.forEach((def, idx) => {
      const offsetX = idx * 32;
      const roomGroup = createBuildingInteriorGroup(def, this.textures, 200);
      roomGroup.position.set(offsetX, 200, 0);
      this.scene.add(roomGroup);
      this.interiorRooms.set(def.id, {
        def,
        group: roomGroup,
        spawnPos: new THREE.Vector3(offsetX, 200.05, def.roomSize[2] * 0.25),
        exitDoorPos: new THREE.Vector3(offsetX, 200.05, def.roomSize[2] * 0.5 - 0.5),
      });
    });

    // Spawn all NPCs with walkable obstacle-avoiding patrol loops
    for (const npc of NPCS) {
      const mesh = createNPCModel(npc, this.textures);
      this.scene.add(mesh);
      const base = mesh.position.clone();
      const waypoints = [
        new THREE.Vector3(base.x, base.y, base.z),
        new THREE.Vector3(base.x + 2.6, base.y, base.z + 1.8),
        new THREE.Vector3(base.x + 1.8, base.y, base.z - 2.4),
        new THREE.Vector3(base.x - 2.2, base.y, base.z - 1.2),
      ].map((wp) => {
        const [cx, cz] = this.resolveCollisions(wp.x, wp.z);
        return new THREE.Vector3(cx, groundHeightAt(cx, cz), cz);
      });
      const entry = {
        mesh,
        data: npc,
        basePos: base,
        waypoints,
        wpIdx: 1,
        walkPhase: Math.random() * Math.PI * 2,
        pauseTimer: 0.5 + Math.random() * 2,
        ambientWaveTimer: 0,
        greetCooldown: 0,
        evacuated: false,
      };
      this.npcEntries.push(entry);
      this.spatialNpcInputs.push({
        data: npc,
        position: mesh.position,
        active: true,
      });
    }

    // Spawn Wildlife entities (Lion, Tiger, Antelopes, Emerald Python)
    for (const spec of WILDLIFE_SPECS) {
      const wMesh = createWildlifeRig(spec);
      this.scene.add(wMesh);
      this.wildlifeEntries.push({
        mesh: wMesh,
        spec,
        angle: Math.random() * Math.PI * 2,
      });
    }

    // Spawn Emergency & Village Patrol Vehicles
    const vehicleConfigs: Array<{ kind: 'police' | 'fire' | 'ambulance'; route: [number, number][] }> = [
      { kind: 'police', route: [[0, 2], [28, 2], [32, 16], [12, 2], [-18, 2]] },
      { kind: 'fire', route: [[14, -12], [28, -14], [52, -4], [64, 6], [24, -12]] },
      { kind: 'ambulance', route: [[-46, 2], [-56, 2], [-44, 14], [-36, 2]] },
    ];
    for (const vc of vehicleConfigs) {
      const vMesh = createEmergencyVehicleRig(vc.kind);
      const [sx, sz] = vc.route[0];
      vMesh.position.set(sx, groundHeightAt(sx, sz), sz);
      this.scene.add(vMesh);
      this.vehicleEntries.push({
        mesh: vMesh,
        kind: vc.kind,
        route: vc.route,
        routeIdx: 1,
        dispatchTarget: null,
        dispatchTimer: 0,
      });
    }

    // Spawn all 12 Interactive World Objects
    for (const obj of INTERACTIVE_OBJECTS) {
      const mesh = createInteractiveProp(obj, this.textures);
      this.scene.add(mesh);
      this.objEntries.push({ mesh, data: { ...obj } });

      // Add water leak spray particles for damaged pipes/taps
      if (obj.type === 'pipe') {
        const leakPts = this.createWaterParticles(0x7dd3fc, 28, obj.position[0], obj.position[2], 0.8);
        leakPts.userData.objId = obj.id;
        this.leakParticles.push(leakPts);
        this.scene.add(leakPts);
      }
      if (obj.type === 'tap') {
        const cleanPts = this.createWaterParticles(0x38bdf8, 22, obj.position[0], obj.position[2] + 0.25, 1.3);
        cleanPts.visible = false;
        cleanPts.userData.objId = obj.id;
        this.cleanWaterParticles.push(cleanPts);
        this.scene.add(cleanPts);
      }
    }

    // Spawn Armed Robbers for Bank & Market Heist Defense Mission
    const robberCoords: [number, number][] = [
      [2, -8],
      [28, 12],
      [-5, -18],
    ];
    for (const [rx, rz] of robberCoords) {
      this.spawnRobberAt(rx, rz, true);
    }
  }

  private spawnRobberAt(rx: number, rz: number, withLootBag = true) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.34), bodyMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), maskMat);
    head.position.y = 1.72;
    head.castShadow = true;
    g.add(head);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), limbMat);
    leftLeg.position.set(-0.14, 0.36, 0);
    g.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.14;
    g.add(rightLeg);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), limbMat);
    leftArm.position.set(-0.37, 1.12, 0);
    g.add(leftArm);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.37;
    g.add(rightArm);

    if (withLootBag) {
      const sack = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 }),
      );
      sack.position.set(0, 1.15, -0.26);
      g.add(sack);
    }

    const ry = groundHeightAt(rx, rz);
    g.position.set(rx, ry, rz);
    this.scene.add(g);
    this.robbers.push({
      mesh: g,
      pos: new THREE.Vector3(rx, ry, rz),
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      defeated: false,
      airborne: false,
      hitsTaken: 0,
      bounced: false,
      trailTimer: 0,
    });
  }

  private spawnCombatBurst(pos: THREE.Vector3, colorHex: number, maxScale = 7) {
    const ringGeo = new THREE.TorusGeometry(0.45, 0.12, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(pos);
    ring.rotation.x = Math.PI / 2;
    this.scene.add(ring);

    const flashGeo = new THREE.SphereGeometry(0.35, 12, 12);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(pos);
    this.scene.add(flash);

    let elapsed = 0;
    const anim = () => {
      if (this.disposed) return;
      elapsed += 0.06;
      const s = 1 + elapsed * maxScale;
      ring.scale.set(s, s, s);
      ringMat.opacity = Math.max(0, 0.95 - elapsed * 0.95);
      const fs = 1 + elapsed * (maxScale * 0.6);
      flash.scale.set(fs, fs, fs);
      flashMat.opacity = Math.max(0, 0.9 - elapsed * 1.3);
      if (elapsed < 1) {
        requestAnimationFrame(anim);
      } else {
        this.scene.remove(ring);
        this.scene.remove(flash);
        ringGeo.dispose();
        ringMat.dispose();
        flashGeo.dispose();
        flashMat.dispose();
      }
    };
    anim();
  }

  private launchRobberDramatically(
    r: GameEngine['robbers'][number],
    kind: 'punch' | 'kick' | 'turbo',
  ) {
    r.hitsTaken += 1;
    const awayX = r.pos.x - this.tobiPos.x;
    const awayZ = r.pos.z - this.tobiPos.z;
    const awayLen = Math.hypot(awayX, awayZ);
    const dirX = awayLen > 0.05 ? awayX / awayLen : Math.sin(this.tobiRotY);
    const dirZ = awayLen > 0.05 ? awayZ / awayLen : Math.cos(this.tobiRotY);

    // Face robber on impact
    this.tobiRotY = Math.atan2(dirX, dirZ);

    const turboBonus = this.turboActive || kind === 'turbo' ? 14 : 0;
    const comboBonus = Math.min(10, (r.hitsTaken - 1) * 4);
    const horizSpeed = (kind === 'kick' ? 38 : 34) + turboBonus + comboBonus;
    const upSpeed = (kind === 'kick' ? 31 : 27) + (this.turboActive ? 7 : 0) + comboBonus * 0.4;

    r.vel.set(dirX * horizSpeed, upSpeed, dirZ * horizSpeed);
    r.rotVel.set(
      (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 6),
      9 + Math.random() * 8,
      (Math.random() > 0.5 ? 1 : -1) * (11 + Math.random() * 6),
    );
    r.pos.y = Math.max(r.pos.y, groundHeightAt(r.pos.x, r.pos.z)) + 0.35;
    r.airborne = true;
    r.bounced = false;
    r.trailTimer = 0;

    const hitPos = new THREE.Vector3(r.pos.x, r.pos.y + 1.1, r.pos.z);
    this.spawnCombatBurst(hitPos, kind === 'kick' ? 0x38bdf8 : 0xf97316, 9);
    soundManager.playCombatHit(true);
    this.camShake = Math.max(this.camShake, 0.55);

    const isFirstTakedown = !r.defeated;
    r.defeated = true;

    if (r.hitsTaken >= 2) {
      this.callbacks.onNotice?.(
        `BEAT-UP COMBO x${r.hitsTaken}! Tobi's ${kind} blasted the robber across the skyline!`,
      );
    } else {
      this.callbacks.onNotice?.(
        kind === 'kick'
          ? "BOOM! Tobi's spinning kick sent the robber flying through the air!"
          : "WHAM! Tobi's super punch launched the robber sky-high!",
      );
    }

    if (isFirstTakedown) {
      this.callbacks.onRobberDefeated?.();
    }
  }

  public performCombatAttack(kind: 'punch' | 'kick') {
    if (this.paused || this.raceManager.active) return;
    this.combatAnimKind = kind;
    this.combatAnimTimer = 0.34;
    this.combatComboStep = (this.combatComboStep + 1) % 4;

    // Visual strike burst in front of Tobi
    const strikeX = this.tobiPos.x + Math.sin(this.tobiRotY) * 1.1;
    const strikeZ = this.tobiPos.z + Math.cos(this.tobiRotY) * 1.1;
    this.spawnCombatBurst(
      new THREE.Vector3(strikeX, this.tobiPos.y + (kind === 'kick' ? 0.85 : 1.3), strikeZ),
      kind === 'kick' ? 0x38bdf8 : 0xfacc15,
      4.5,
    );

    const reach = this.turboActive ? 6.5 : 4.9;
    let struckAny = false;
    for (const r of this.robbers) {
      const dist = Math.hypot(r.pos.x - this.tobiPos.x, r.pos.z - this.tobiPos.z);
      const dy = Math.abs(r.pos.y - this.tobiPos.y);
      if (dist <= reach && dy <= 5.5) {
        this.launchRobberDramatically(r, kind);
        struckAny = true;
      }
    }

    if (!struckAny) {
      soundManager.playCombatHit(false);
    }
  }

  private createWaterParticles(color: number, count: number, x: number, z: number, startY: number): THREE.Points {
    const positions = new Float32Array(count * 3);
    const baseY = groundHeightAt(x, z) + startY;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = x + (Math.random() - 0.5) * 0.45;
      positions[i * 3 + 1] = baseY - Math.random() * 0.8;
      positions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.14, transparent: true, opacity: 0.85 });
    const pts = new THREE.Points(geo, mat);
    pts.userData.baseX = x;
    pts.userData.baseY = baseY;
    pts.userData.baseZ = z;
    return pts;
  }

  private setupWeatherParticles() {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.12,
      transparent: true,
      opacity: 0.6,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  // Public Sync Methods
  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.keys = {};
      this.shiftHeld = false;
      this.isDragging = false;
      this.isCurrentlyRunning = false;
    }
    spatialAudioManager.setPlaybackFlags({
      paused: p,
      ducked: !!this.activeDialogueNpcId,
      frozen: this.timeManager.getUiState().timeStopActive,
    });
  }

  public setDialogueAnimation(
    npcId: string | null,
    gesture: NPCDialogueGesture = 'idle',
    durationSec = 2.8,
  ) {
    this.activeDialogueNpcId = npcId;
    this.activeDialogueGesture = gesture;
    this.dialogueGestureTimer = npcId ? durationSec : 0;
    this.dialogueGestureElapsed = 0;
    spatialAudioManager.unlock();
    spatialAudioManager.setPlaybackFlags({
      paused: this.paused,
      ducked: !!npcId,
      frozen: this.timeManager.getUiState().timeStopActive,
    });
  }

  public toggleRunMode(): boolean {
    this.runToggled = !this.runToggled;
    return this.runToggled;
  }

  public toggleTurboMode(): boolean {
    this.turboActive = !this.turboActive;
    soundManager.playSonicBurst(this.turboActive);
    if (this.turboActive) {
      this.camShake = 0.25;
    }
    return this.turboActive;
  }

  public toggleFlightMode(): boolean {
    if (this.flightLockHoursRemaining > 0.05) {
      this.flightActive = false;
      this.callbacks.onNotice?.(
        `Flight disabled after Step Up Boost (${this.flightLockHoursRemaining.toFixed(1)}h remaining)`
      );
      return false;
    }
    this.flightActive = !this.flightActive;
    soundManager.playFlightWhoosh(this.flightActive);
    if (this.flightActive) {
      this.verticalVel = 0;
      const groundY = groundHeightAt(this.tobiPos.x, this.tobiPos.z);
      if (this.tobiPos.y <= groundY + 0.15) {
        this.tobiPos.y = groundY + 1.4;
      }
      this.isGrounded = false;
    }
    return this.flightActive;
  }

  public getFlightLockHours(): number {
    return this.flightLockHoursRemaining;
  }

  public setFlightLockHours(hours: number) {
    this.flightLockHoursRemaining = Math.max(0, hours);
    if (this.flightLockHoursRemaining > 0 && this.flightActive) {
      this.flightActive = false;
    }
  }

  public toggleTimeStop(): boolean {
    const res = this.timeManager.toggleTimeStop();
    if (res.activated) {
      soundManager.playTimeStop(true);
      this.callbacks.onAbilityUsed?.('time_stop');
      this.callbacks.onNotice?.('TIME STOP ACTIVATED (10s) — World frozen!');
      return true;
    }
    if (res.deactivated) {
      soundManager.playTimeStop(false);
      this.callbacks.onNotice?.('Time Stop ended.');
      return false;
    }
    if (res.reason) {
      this.callbacks.onNotice?.(res.reason);
    }
    return false;
  }

  public triggerReverseTime(): boolean {
    const res = this.timeManager.triggerReverseTime();
    if (res.started) {
      soundManager.playReverseTime();
      this.callbacks.onAbilityUsed?.('reverse_time');
      this.callbacks.onNotice?.('REVERSE TIME — Rewinding reversible world events!');
      return true;
    }
    if (res.reason) {
      this.callbacks.onNotice?.(res.reason);
    }
    return false;
  }

  public enterInterior(interiorId: string): boolean {
    const room = this.interiorRooms.get(interiorId);
    if (!room) return false;
    this.activeInteriorId = interiorId;
    this.flightActive = false;
    this.turboActive = false;
    this.tobiVel.set(0, 0, 0);
    this.tobiPos.copy(room.spawnPos);
    this.tobi.root.position.copy(this.tobiPos);
    soundManager.playClick();
    this.callbacks.onNotice?.(`Entered ${room.def.name}`);
    return true;
  }

  public exitInterior(): boolean {
    if (!this.activeInteriorId) return false;
    const room = this.interiorRooms.get(this.activeInteriorId);
    this.activeInteriorId = null;
    if (room) {
      const [ex, , ez] = room.def.exitSpawnPos;
      this.tobiPos.set(ex, groundHeightAt(ex, ez), ez);
      this.tobi.root.position.copy(this.tobiPos);
    }
    soundManager.playClick();
    this.callbacks.onNotice?.('Stepped back outside to Aqualand.');
    return true;
  }

  public startPhysicalRace(
    trackId: RaceTrackId,
    mode: RaceMode,
    rivalIds: SpeedsterId[],
    cameraView?: RaceCameraView,
  ) {
    this.activeInteriorId = null;
    this.paused = false;
    this.raceManager.startRace(trackId, mode, rivalIds, this.flightLockHoursRemaining, cameraView);
  }

  public stopPhysicalRace() {
    this.raceManager.stopRace();
    this.camera.fov = this.settings.cameraFov;
    this.camera.updateProjectionMatrix();
  }

  public setRaceCameraView(view: RaceCameraView) {
    this.raceManager.setCameraView(view);
  }

  public cycleRaceCameraView(): RaceCameraView {
    return this.raceManager.cycleCameraView();
  }

  public triggerRaceStepUp() {
    return this.raceManager.triggerStepUpBoost();
  }

  public triggerRaceAbility(id: BattleAbilityId) {
    return this.raceManager.triggerAbility(id);
  }

  public setWorldState(
    repairedIds: string[],
    collectedIds: string[],
    waterQuality: number,
    timeOfDay: number,
    weather: WeatherType,
  ) {
    this.repairedIds = new Set(repairedIds);
    this.collectedIds = new Set(collectedIds);
    this.waterQuality = waterQuality;
    this.timeOfDay = timeOfDay;
    this.weather = weather;
    soundManager.setWeatherAmbience(weather);

    // Update interactive object visual states
    for (const entry of this.objEntries) {
      const isRepaired = this.repairedIds.has(entry.data.id);
      const isCollected = this.collectedIds.has(entry.data.id);

      const accent = entry.mesh.getObjectByName('status_accent') as THREE.Mesh | undefined;
      if (accent && accent.material instanceof THREE.MeshStandardMaterial) {
        if (isRepaired) {
          accent.material.color.setHex(0x10b981);
          accent.material.emissive.setHex(0x059669);
        } else {
          accent.material.color.setHex(0xf59e0b);
          accent.material.emissive.setHex(0xd97706);
        }
      }

      if (entry.data.type === 'notebook' && isCollected) {
        const floating = entry.mesh.getObjectByName('floating_item');
        if (floating) floating.visible = false;
      }
    }

    // Toggle leak vs clean water particles
    for (const leak of this.leakParticles) {
      leak.visible = !this.repairedIds.has(leak.userData.objId);
    }
    for (const clean of this.cleanWaterParticles) {
      clean.visible = this.repairedIds.has(clean.userData.objId);
    }
  }

  public applyGraphicsSettings(settings: GameSettings) {
    this.settings = settings;
    this.camDist = settings.cameraDistance;
    if (this.camera) {
      this.camera.fov = settings.cameraFov;
      this.camera.updateProjectionMatrix();
    }
    const maxDpr = settings.graphicsQuality === 'low' ? 1 : settings.graphicsQuality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    const shadowsOn = !this.isSoftwareGl && settings.shadowsEnabled && settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    if (this.sunLight) {
      this.sunLight.castShadow = shadowsOn;
    }
    if (settings.maxSpeedLimitMph !== undefined) {
      this.maxTurboSpeedMph = Math.max(200, Math.min(2500, Math.round(settings.maxSpeedLimitMph)));
    }
    spatialAudioManager.setVolume(settings.masterVolume, settings.sfxVolume);
  }

  public setSpeedLimit(mph: number) {
    this.maxTurboSpeedMph = Math.max(200, Math.min(2500, Math.round(mph)));
  }

  public getSpeedLimit(): number {
    return this.maxTurboSpeedMph;
  }

  public toggleFlashlight(): boolean {
    this.flashlightOn = !this.flashlightOn;
    this.tobi.flashlight.visible = this.flashlightOn;
    return this.flashlightOn;
  }

  public capturePhotoDataUrl(): string {
    try {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/jpeg', 0.8);
    } catch {
      return '';
    }
  }

  public triggerScanPulse() {
    this.scanRingTimer = 1.2;
    this.scanRing.visible = true;
    this.scanRing.position.set(this.tobiPos.x, this.tobiPos.y + 0.15, this.tobiPos.z);
    soundManager.playScanPulse();
  }

  public triggerNuclearBlast(target: string): CatastrophicStrikeReport {
    const targetCoords: Record<string, { pos: [number, number]; area: AreaId }> = {
      'Village Centre Square': { pos: [0, -4], area: 'village_centre' },
      'Oja Market Quarter': { pos: [32, 14], area: 'market_quarter' },
      'Savanna Wildlife Outpost': { pos: [70, 10], area: 'savanna_outpost' },
      'River Delta Wetlands': { pos: [-35, 85], area: 'river_delta' },
      'Windmill Valley Power Station': { pos: [-60, -55], area: 'windmill_valley' },
      'Hilltop Reservoir': { pos: [0, -64], area: 'hilltop_reservoir' },
      "Fisherman's Haven Coast": { pos: [-24, 114], area: 'fishermans_haven' },
      'Greenfields Belt': { pos: [54, -48], area: 'greenfields' },
      'Highland Ridge': { pos: [66, -74], area: 'highland_ridge' },
    };
    const info = targetCoords[target] || { pos: [0, -4], area: 'village_centre' as AreaId };
    const [tx, tz] = info.pos;
    const blastPos = new THREE.Vector3(tx, groundHeightAt(tx, tz), tz);

    // Expanding thermal shock dome + crater scorch mark + rubble blocks
    const blastGeo = new THREE.SphereGeometry(5, 24, 24);
    const blastMat = new THREE.MeshBasicMaterial({
      color: 0xff6b00,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const blast = new THREE.Mesh(blastGeo, blastMat);
    blast.position.copy(blastPos);
    this.scene.add(blast);

    const ringGeo = new THREE.TorusGeometry(4, 0.45, 10, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const shockRing = new THREE.Mesh(ringGeo, ringMat);
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.set(tx, blastPos.y + 0.5, tz);
    this.scene.add(shockRing);

    const scorchDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshStandardMaterial({
        color: 0x1c1917,
        roughness: 0.98,
        transparent: true,
        opacity: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    scorchDisc.rotation.x = -Math.PI / 2;
    scorchDisc.position.set(tx, blastPos.y + 0.06, tz);
    this.disasterDebrisGroup.add(scorchDisc);

    // Spawn rubble debris blocks around impact crater
    const rubbleGeo = new THREE.DodecahedronGeometry(0.65, 0);
    const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.95 });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
      const rad = 4 + Math.random() * 14;
      const rx = tx + Math.cos(ang) * rad;
      const rz = tz + Math.sin(ang) * rad;
      const piece = new THREE.Mesh(rubbleGeo, rubbleMat);
      piece.position.set(rx, groundHeightAt(rx, rz) + 0.3, rz);
      piece.rotation.set(Math.random(), Math.random(), Math.random());
      piece.scale.set(0.8 + Math.random() * 1.1, 0.5 + Math.random() * 0.7, 0.8 + Math.random() * 1.1);
      this.disasterDebrisGroup.add(piece);
    }

    this.camShake = 1.6;
    soundManager.playStrikeShockwave();
    soundManager.playEmergencySiren();

    let t = 0;
    const animateBlast = () => {
      if (this.disposed) return;
      t += 0.05;
      const s = 1 + t * 11;
      blast.scale.set(s, s * 1.4, s);
      blast.position.y += t * 1.1;
      blastMat.opacity = Math.max(0, 0.95 - t * 0.16);
      const rs = 1 + t * 14;
      shockRing.scale.set(rs, rs, 1);
      ringMat.opacity = Math.max(0, 0.9 - t * 0.18);
      if (t < 6) {
        requestAnimationFrame(animateBlast);
      } else {
        this.scene.remove(blast);
        this.scene.remove(shockRing);
        blastGeo.dispose();
        blastMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    animateBlast();

    // Physically damage ~55% of buildings in that district (tilted, scorched, slumped)
    const zoneBuildings = this.buildingGroups.filter(
      (b) => b.area === info.area || Math.hypot(b.center[0] - tx, b.center[1] - tz) < 36
    );
    let damagedCount = 0;
    zoneBuildings.forEach((b, idx) => {
      if (idx % 2 === 0 || damagedCount < Math.ceil(zoneBuildings.length * 0.55)) {
        const meta = b.group.userData.buildingMeta;
        if (meta && !meta.damaged) {
          meta.damaged = true;
          b.group.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.14;
          b.group.rotation.x = 0.07;
          b.group.position.y -= 0.35;
          if (meta.wallsMesh?.material instanceof THREE.MeshStandardMaterial) {
            meta.wallsMesh.material.color.setHex(0x3b2f2f);
          }
          if (meta.roofMesh) {
            meta.roofMesh.rotation.z = (idx % 2 === 0 ? -0.25 : 0.25);
            meta.roofMesh.position.y -= 0.4;
          }
          damagedCount++;
        }
      }
    });

    // Safe non-lethal NPC evacuation: relocate nearby citizens smoothly to safe shelter zone!
    let evacuatedCount = 0;
    for (const n of this.npcEntries) {
      if (n.mesh.position.distanceTo(blastPos) < 42) {
        n.evacuated = true;
        const safeAngle = evacuatedCount * 0.9;
        const sx = -2 + Math.cos(safeAngle) * 7;
        const sz = 24 + Math.sin(safeAngle) * 5;
        n.mesh.position.set(sx, groundHeightAt(sx, sz), sz);
        evacuatedCount++;
      }
    }

    // Dispatch Emergency Responders to the impacted zone!
    const responders: string[] = [];
    for (const v of this.vehicleEntries) {
      v.dispatchTarget = blastPos.clone();
      v.dispatchTimer = 26;
      responders.push(
        v.kind === 'police'
          ? 'Aqualand Police Cruiser'
          : v.kind === 'fire'
          ? 'Aqualand Fire Rescue'
          : 'Health Post Ambulance'
      );
    }

    // Spawn 2 interactive Rebuild Sites so the district can be restored back!
    const rebuildPositions: [number, number][] = [
      [tx - 4, tz + 3],
      [tx + 5, tz - 3],
    ];
    rebuildPositions.forEach(([rx, rz], idx) => {
      const rebuildId = `rebuild_${info.area}_${Date.now()}_${idx}`;
      const rebuildObj: InteractiveObject = {
        id: rebuildId,
        name: `${target} Structural Rebuild Site #${idx + 1}`,
        type: 'rebuild_site',
        area: info.area,
        position: [rx, 0, rz],
        status: 'damaged',
        prompt: `Press E to rebuild ${target} Structure #${idx + 1}`,
      };
      const mesh = createInteractiveProp(rebuildObj, this.textures);
      this.scene.add(mesh);
      this.objEntries.push({ mesh, data: rebuildObj });
    });

    return {
      id: `strike_${Date.now()}`,
      district: info.area,
      districtLabel: target,
      damagedStructuresCount: damagedCount,
      totalStructuresInZone: Math.max(1, zoneBuildings.length),
      evacuatedCount,
      respondersDispatched: responders,
      timestamp: Date.now(),
    };
  }

  public triggerEmergenDisaster(
    type: EmergenDisasterType,
    target: string,
  ): EmergenDisasterReport {
    const targetCoords: Record<string, { pos: [number, number]; area: AreaId }> = {
      'Village Centre Square': { pos: [0, -4], area: 'village_centre' },
      'Oja Market Quarter': { pos: [32, 14], area: 'market_quarter' },
      'Riverbank Crossing': { pos: [-22, 5], area: 'riverbank' },
      'West Bank Orchard': { pos: [-52, 6], area: 'west_orchard' },
      'Water Treatment Station': { pos: [20, -22], area: 'water_station' },
      'Savanna Wildlife Outpost': { pos: [70, 10], area: 'savanna_outpost' },
      'River Delta Wetlands': { pos: [-35, 85], area: 'river_delta' },
      'Windmill Valley Power Station': { pos: [-60, -55], area: 'windmill_valley' },
      'Hilltop Reservoir': { pos: [0, -64], area: 'hilltop_reservoir' },
      "Fisherman's Haven Coast": { pos: [-24, 114], area: 'fishermans_haven' },
      'Greenfields Belt': { pos: [54, -48], area: 'greenfields' },
      'Highland Ridge': { pos: [66, -74], area: 'highland_ridge' },
    };
    const info = targetCoords[target] || { pos: [0, -4], area: 'village_centre' as AreaId };
    const [tx, tz] = info.pos;
    const baseY = groundHeightAt(tx, tz);
    const zonePos = new THREE.Vector3(tx, baseY, tz);

    const zoneBuildings = this.buildingGroups.filter(
      (b) => b.area === info.area || Math.hypot(b.center[0] - tx, b.center[1] - tz) < 36,
    );

    const damageDistrictBuildings = (
      ratio: number,
      wallHex: number,
      tiltAmount: number,
    ): number => {
      let damagedCount = 0;
      const targetCount = Math.max(1, Math.ceil(zoneBuildings.length * ratio));
      zoneBuildings.forEach((b, idx) => {
        if (idx % 2 === 0 || damagedCount < targetCount) {
          const meta = b.group.userData.buildingMeta;
          if (meta) {
            if (!meta.damaged) {
              meta.damaged = true;
              b.group.rotation.z = (idx % 2 === 0 ? 1 : -1) * tiltAmount;
              b.group.rotation.x = tiltAmount * 0.5;
              b.group.position.y -= 0.3;
              if (meta.roofMesh) {
                meta.roofMesh.rotation.z = idx % 2 === 0 ? -0.22 : 0.22;
                meta.roofMesh.position.y -= 0.38;
              }
            }
            if (meta.wallsMesh?.material instanceof THREE.MeshStandardMaterial) {
              meta.wallsMesh.material.color.setHex(wallHex);
            }
            damagedCount++;
          }
        }
      });
      return damagedCount;
    };

    let damagedCount = 0;
    let spawnedRobbersCount = 0;
    let summary = '';

    if (type === 'tsunami') {
      // Towering 3D Ocean Tidal Wave Wall sweeping through the district + flood slabs + debris
      const waveGroup = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.2,
        transparent: true,
        opacity: 0.82,
      });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(54, 13.5, 9), wallMat);
      wall.position.y = 6.5;
      waveGroup.add(wall);

      const foamMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 54, 14), foamMat);
      crest.rotation.z = Math.PI / 2;
      crest.position.set(0, 12.8, 2.2);
      waveGroup.add(crest);

      waveGroup.position.set(tx, baseY, tz - 44);
      this.scene.add(waveGroup);
      this.tsunamiWaves.push({ mesh: waveGroup, dirX: 0, dirZ: 18, life: 0, maxLife: 5.5 });

      // Flood puddles & floating driftwood debris
      const floodSlab = new THREE.Mesh(
        new THREE.CircleGeometry(24, 28),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          roughness: 0.15,
          transparent: true,
          opacity: 0.56,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      floodSlab.rotation.x = -Math.PI / 2;
      floodSlab.position.set(tx, baseY + 0.14, tz);
      this.disasterDebrisGroup.add(floodSlab);

      const crateGeo = new THREE.BoxGeometry(1.1, 0.7, 0.9);
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
        const rad = 5 + Math.random() * 15;
        const rx = tx + Math.cos(ang) * rad;
        const rz = tz + Math.sin(ang) * rad;
        const debris = new THREE.Mesh(crateGeo, crateMat);
        debris.position.set(rx, groundHeightAt(rx, rz) + 0.32, rz);
        debris.rotation.set(Math.random() * 0.5, Math.random() * 3, Math.random() * 0.5);
        this.disasterDebrisGroup.add(debris);
      }

      damagedCount = damageDistrictBuildings(0.6, 0x1e3a4c, 0.15);
      this.camShake = 1.45;
      soundManager.playTsunamiWave();
      soundManager.playEmergencySiren();
      summary = `Massive Tsunami tidal wave flooded ${target}, shifting ${damagedCount} buildings and scattering flood debris.`;
    } else if (type === 'fire') {
      // 6 animated blazing fire & billowing smoke clusters + scorch marks
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        const rad = i === 0 ? 1.5 : 6 + Math.random() * 10;
        const fx = tx + Math.cos(ang) * rad;
        const fz = tz + Math.sin(ang) * rad;
        const fy = groundHeightAt(fx, fz);

        const cluster = new THREE.Group();
        cluster.position.set(fx, fy, fz);

        const flames: THREE.Mesh[] = [];
        const smoke: THREE.Mesh[] = [];
        for (let f = 0; f < 3; f++) {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.95 - f * 0.22, 3.2 - f * 0.5, 8),
            new THREE.MeshBasicMaterial({
              color: f === 0 ? 0xf97316 : f === 1 ? 0xef4444 : 0xfacc15,
              transparent: true,
              opacity: 0.88,
            }),
          );
          cone.position.set((f - 1) * 0.45, 1.4 + f * 0.2, (f % 2) * 0.3);
          cluster.add(cone);
          flames.push(cone);
        }
        for (let s = 0; s < 2; s++) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(1.1 + s * 0.35, 10, 8),
            new THREE.MeshStandardMaterial({
              color: 0x292524,
              transparent: true,
              opacity: 0.65,
              roughness: 1,
            }),
          );
          puff.position.set((s - 0.5) * 0.6, 3.6 + s * 1.4, 0);
          cluster.add(puff);
          smoke.push(puff);
        }

        const scorch = new THREE.Mesh(
          new THREE.CircleGeometry(3.4, 16),
          new THREE.MeshStandardMaterial({
            color: 0x1c1917,
            roughness: 1,
            transparent: true,
            opacity: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          }),
        );
        scorch.rotation.x = -Math.PI / 2;
        scorch.position.y = 0.05;
        cluster.add(scorch);

        this.disasterDebrisGroup.add(cluster);
        this.disasterFireClusters.push({ group: cluster, flames, smoke, phase: Math.random() * 6 });
      }

      damagedCount = damageDistrictBuildings(0.6, 0x271d1a, 0.11);
      this.camShake = 1.1;
      soundManager.playStrikeShockwave();
      soundManager.playEmergencySiren();
      summary = `Inferno fires erupted across ${target}, charring ${damagedCount} buildings with heavy smoke plumes.`;
    } else if (type === 'acid_rain') {
      // Toxic green acid storm + glowing corrosive puddles + corroded structures
      this.acidRainTimerSec = 28;
      this.weather = 'acid_rain';
      soundManager.setWeatherAmbience('acid_rain');

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const rad = 3 + Math.random() * 14;
        const px = tx + Math.cos(ang) * rad;
        const pz = tz + Math.sin(ang) * rad;
        const py = groundHeightAt(px, pz);
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(2.6 + Math.random() * 1.6, 18),
          new THREE.MeshStandardMaterial({
            color: 0x84cc16,
            emissive: 0x65a30d,
            emissiveIntensity: 0.65,
            roughness: 0.25,
            transparent: true,
            opacity: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(px, py + 0.07, pz);
        this.disasterDebrisGroup.add(pool);
        this.acidPools.push({ mesh: pool, phase: Math.random() * 6 });
      }

      damagedCount = damageDistrictBuildings(0.55, 0x365314, 0.09);
      this.camShake = 0.7;
      soundManager.playAcidSizzle();
      soundManager.playEmergencySiren();
      summary = `Corrosive Acid Rain storm hit ${target}, etching ${damagedCount} structures and leaving toxic green pools.`;
    } else {
      // Robbery Gang Raid: spawn 4 robbers with loot sacks + smashed crates + vandalized buildings
      const offsets: [number, number][] = [
        [-3.5, -2.5],
        [4.0, -1.5],
        [-2.0, 4.5],
        [5.0, 3.5],
      ];
      for (const [ox, oz] of offsets) {
        this.spawnRobberAt(tx + ox, tz + oz, true);
        spawnedRobbersCount++;
      }

      // Smashed crates, scattered gold bricks & vandalism scorch marks
      const debrisBoxGeo = new THREE.BoxGeometry(0.85, 0.55, 0.7);
      const debrisBoxMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.75,
        roughness: 0.25,
      });
      for (let i = 0; i < 10; i++) {
        const rx = tx + (Math.random() - 0.5) * 16;
        const rz = tz + (Math.random() - 0.5) * 16;
        const ry = groundHeightAt(rx, rz);
        const crate = new THREE.Mesh(debrisBoxGeo, debrisBoxMat);
        crate.position.set(rx, ry + 0.24, rz);
        crate.rotation.set(0.4 + Math.random(), Math.random() * 3, 0.5);
        this.disasterDebrisGroup.add(crate);

        if (i % 2 === 0) {
          const gold = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), goldMat);
          gold.position.set(rx + 0.6, ry + 0.1, rz + 0.4);
          gold.rotation.y = Math.random() * 2;
          this.disasterDebrisGroup.add(gold);
        }
      }

      damagedCount = damageDistrictBuildings(0.45, 0x334155, 0.08);
      this.camShake = 0.65;
      soundManager.playEmergencySiren();
      summary = `Syndicate Robbery Gang raided ${target}! ${spawnedRobbersCount} armed robbers vandalized ${damagedCount} buildings. Punch [Q] or Kick [K] to launch them!`;
    }

    // Safely evacuate nearby citizens to shelter square
    let evacuatedCount = 0;
    for (const n of this.npcEntries) {
      if (n.mesh.position.distanceTo(zonePos) < 38) {
        n.evacuated = true;
        const safeAngle = evacuatedCount * 0.9;
        const sx = -2 + Math.cos(safeAngle) * 7;
        const sz = 24 + Math.sin(safeAngle) * 5;
        n.mesh.position.set(sx, groundHeightAt(sx, sz), sz);
        evacuatedCount++;
      }
    }

    // Dispatch police, fire & ambulance vehicles
    const responders: string[] = [];
    for (const v of this.vehicleEntries) {
      v.dispatchTarget = zonePos.clone();
      v.dispatchTimer = 28;
      responders.push(
        v.kind === 'police'
          ? 'Aqualand Police Cruiser'
          : v.kind === 'fire'
          ? 'Aqualand Fire Rescue'
          : 'Health Post Ambulance',
      );
    }

    // Spawn 2 interactive Rebuild Sites so players can repair the visual damage afterward
    const rebuildPositions: [number, number][] = [
      [tx - 4, tz + 3],
      [tx + 5, tz - 3],
    ];
    rebuildPositions.forEach(([rx, rz], idx) => {
      const rebuildId = `rebuild_${info.area}_${Date.now()}_${idx}`;
      const rebuildObj: InteractiveObject = {
        id: rebuildId,
        name: `${target} ${type.replace('_', ' ').toUpperCase()} Rebuild Site #${idx + 1}`,
        type: 'rebuild_site',
        area: info.area,
        position: [rx, 0, rz],
        status: 'damaged',
        prompt: `Press E to rebuild ${target} Structure #${idx + 1}`,
      };
      const mesh = createInteractiveProp(rebuildObj, this.textures);
      this.scene.add(mesh);
      this.objEntries.push({ mesh, data: rebuildObj });
    });

    return {
      id: `emergen_${type}_${Date.now()}`,
      type,
      district: info.area,
      districtLabel: target,
      damagedStructuresCount: damagedCount,
      totalStructuresInZone: Math.max(1, zoneBuildings.length),
      evacuatedCount,
      spawnedRobbersCount: spawnedRobbersCount || undefined,
      respondersDispatched: responders,
      summary,
      timestamp: Date.now(),
    };
  }

  public clearEmergenEffects() {
    this.acidRainTimerSec = 0;
    if (this.weather === 'acid_rain') {
      this.weather = 'clear';
      soundManager.setWeatherAmbience('clear');
    }
    this.disasterFireClusters = [];
    this.acidPools = [];
    for (const w of this.tsunamiWaves) {
      this.scene.remove(w.mesh);
    }
    this.tsunamiWaves = [];
    while (this.disasterDebrisGroup.children.length > 0) {
      const c = this.disasterDebrisGroup.children[0] as THREE.Mesh;
      c.geometry?.dispose();
      this.disasterDebrisGroup.remove(c);
    }
    soundManager.playSuccess();
    this.callbacks.onNotice?.('Emergen storm & disaster hazards cleared!');
  }

  public restoreDamagedDistrict(area: AreaId) {
    for (const b of this.buildingGroups) {
      if (b.area === area) {
        const meta = b.group.userData.buildingMeta;
        if (meta && meta.damaged) {
          meta.damaged = false;
          b.group.position.copy(meta.originalPos);
          b.group.rotation.set(0, meta.originalRotY, 0);
          if (meta.wallsMesh?.material instanceof THREE.MeshStandardMaterial) {
            meta.wallsMesh.material.color.setHex(meta.originalColor);
          }
          if (meta.roofMesh) {
            meta.roofMesh.rotation.z = 0;
            meta.roofMesh.position.y += 0.4;
          }
        }
      }
    }
    this.acidRainTimerSec = 0;
    if (this.weather === 'acid_rain') {
      this.weather = 'clear';
      soundManager.setWeatherAmbience('clear');
    }
    this.disasterFireClusters = [];
    this.acidPools = [];
    for (const w of this.tsunamiWaves) {
      this.scene.remove(w.mesh);
    }
    this.tsunamiWaves = [];
    // Clear debris & return evacuated NPCs home
    while (this.disasterDebrisGroup.children.length > 0) {
      const c = this.disasterDebrisGroup.children[0] as THREE.Mesh;
      c.geometry?.dispose();
      this.disasterDebrisGroup.remove(c);
    }
    for (const n of this.npcEntries) {
      if (n.evacuated) {
        n.evacuated = false;
        n.mesh.position.copy(n.basePos);
      }
    }
    soundManager.playSuccess();
    this.callbacks.onNotice?.('District buildings & community restored cleanly!');
  }

  public toggleMissionTrail(): boolean {
    this.missionTrailEnabled = !this.missionTrailEnabled;
    soundManager.playClick();
    return this.missionTrailEnabled;
  }

  public setMissionWaypoint(pos: [number, number, number] | null, label: string | null) {
    if (!pos) {
      this.missionTargetPos = null;
      this.missionTargetLabel = null;
      return;
    }
    this.missionTargetPos = new THREE.Vector3(pos[0], groundHeightAt(pos[0], pos[2]), pos[2]);
    this.missionTargetLabel = label;
  }

  public advanceTime(hours: number) {
    this.timeOfDay = (this.timeOfDay + hours) % 24;
    if (this.flightLockHoursRemaining > 0) {
      this.flightLockHoursRemaining = Math.max(0, this.flightLockHoursRemaining - hours);
    }
  }

  public teleportTo(x: number, z: number) {
    this.activeInteriorId = null;
    this.tobiPos.set(x, groundHeightAt(x, z), z);
    this.tobiVel.set(0, 0, 0);
    this.posHistory = [];
    this.tobi.root.position.copy(this.tobiPos);
  }

  // Event Handlers
  private handleBlur() {
    this.keys = {};
    this.shiftHeld = false;
    this.isDragging = false;
  }

  private handleKeyDown(e: KeyboardEvent) {
    spatialAudioManager.unlock();
    this.keys[e.code] = true;
    this.shiftHeld = e.shiftKey;
    if (this.paused) return;

    // Race-mode specific shortcuts
    if (this.raceManager.active) {
      if (e.code === 'KeyB' && !e.repeat) {
        this.raceManager.triggerStepUpBoost();
      } else if ((e.code === 'KeyC' || e.code === 'KeyV') && !e.repeat) {
        this.raceManager.cycleCameraView();
        soundManager.playClick();
      } else if (e.code === 'Digit1' && !e.repeat) this.raceManager.triggerAbility('turbo_burst');
      else if (e.code === 'Digit2' && !e.repeat) this.raceManager.triggerAbility('energy_shield');
      else if (e.code === 'Digit3' && !e.repeat) this.raceManager.triggerAbility('time_stop');
      else if (e.code === 'Digit4' && !e.repeat) this.raceManager.triggerAbility('reverse_time');
      else if (e.code === 'Digit5' && !e.repeat) this.raceManager.triggerAbility('phase_dash');
      else if (e.code === 'Digit6' && !e.repeat) this.raceManager.triggerAbility('energy_pulse');
      else if (e.code === 'Digit7' && !e.repeat) this.raceManager.triggerAbility('rival_draft');
      return;
    }

    const kb = this.settings.keyBindings;
    if (e.code === kb.flashlight && !e.repeat) {
      this.toggleFlashlight();
    } else if ((e.code === (kb.timeStop || 'KeyI')) && !e.repeat) {
      this.toggleTimeStop();
    } else if ((e.code === (kb.reverseTime || 'KeyO')) && !e.repeat) {
      this.triggerReverseTime();
    } else if (e.code === 'KeyQ' && !e.repeat) {
      this.performCombatAttack('punch');
    } else if ((e.code === 'KeyK' || e.code === 'KeyC') && !e.repeat) {
      this.performCombatAttack('kick');
    } else if (e.code === kb.runToggle && !e.repeat) {
      this.toggleRunMode();
      soundManager.playClick();
    } else if (e.code === kb.turboToggle && !e.repeat && !this.activeInteriorId) {
      this.toggleTurboMode();
    } else if (e.code === kb.flightToggle && !e.repeat && !this.activeInteriorId) {
      this.toggleFlightMode();
    } else if (e.code === kb.missionTrailToggle && !e.repeat) {
      this.toggleMissionTrail();
    } else if (e.code === kb.interact && this.currentTarget && !e.repeat) {
      if (this.currentTarget.kind === 'exit_interior') {
        this.exitInterior();
      } else if (
        this.currentTarget.kind === 'object' &&
        this.currentTarget.obj.type === 'door' &&
        this.currentTarget.obj.buildingInteriorId
      ) {
        this.enterInterior(this.currentTarget.obj.buildingInteriorId);
      } else {
        this.callbacks.onInteract(this.currentTarget);
      }
    } else if (e.code === kb.jump && this.isGrounded && !this.flightActive) {
      this.verticalVel = 7.4;
      this.isGrounded = false;
      soundManager.playJump();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
    this.shiftHeld = e.shiftKey;
  }

  private handleMouseDown(e: MouseEvent) {
    spatialAudioManager.unlock();
    if (e.button === 0 || e.button === 2) {
      this.isDragging = true;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
    }
  }

  private handleMouseUp() {
    this.isDragging = false;
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.isDragging || this.paused) return;
    const dx = e.clientX - this.prevMouseX;
    const dy = e.clientY - this.prevMouseY;
    this.prevMouseX = e.clientX;
    this.prevMouseY = e.clientY;

    const sens = 0.0045 * this.settings.mouseSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.08, 1.15);
  }

  private handleWheel(e: WheelEvent) {
    if (this.paused) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.005, 3.8, 12.5);
  }

  private handleResize() {
    if (!this.container || this.disposed) return;
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  private detectSurface(x: number, z: number): SurfaceType {
    if (Math.abs(z - 2) < 2.2 && x < -24 && x > -40) return 'wood';
    if (Math.abs(x + 32) < 7.5 && Math.abs(z - 2) >= 2.2) return 'water';
    if (x > 12 && x < 30 && z > -32 && z < -12) return 'concrete';
    if (
      Math.hypot(x, z + 4) < 12.5 ||
      Math.hypot(x - 32, z - 14) < 13.5 ||
      Math.hypot(x + 53, z - 2) < 11.0 ||
      (Math.abs(z - 2) < 2.3 && x > -68 && x < 48)
    ) {
      return 'dirt';
    }
    return 'grass';
  }

  private resolveCollisions(nextX: number, nextZ: number): [number, number] {
    if (this.activeInteriorId) {
      const room = this.interiorRooms.get(this.activeInteriorId);
      if (room) {
        const cx = room.spawnPos.x;
        const hw = room.def.roomSize[0] * 0.5 - 0.7;
        const hd = room.def.roomSize[2] * 0.5 - 0.7;
        return [
          THREE.MathUtils.clamp(nextX, cx - hw, cx + hw),
          THREE.MathUtils.clamp(nextZ, -hd, hd),
        ];
      }
    }

    let rx = THREE.MathUtils.clamp(nextX, -145, 145);
    let rz = THREE.MathUtils.clamp(nextZ, -110, 132);
    const radius = 0.55;

    // Allow flying cleanly over rooftops & tanks when airborne above 4.2m
    const localGround = groundHeightAt(rx, rz);
    if (this.flightActive && this.tobiPos.y >= localGround + 4.2) {
      return [rx, rz];
    }

    for (const c of this.colliders) {
      const closestX = THREE.MathUtils.clamp(rx, c.x - c.halfW, c.x + c.halfW);
      const closestZ = THREE.MathUtils.clamp(rz, c.z - c.halfD, c.z + c.halfD);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      }
    }
    return [rx, rz];
  }

  private updatePlayer(dt: number) {
    const kb = this.settings.keyBindings;
    _moveDir.set(0, 0, 0);

    if (this.keys[kb.forward] || this.keys['ArrowUp']) _moveDir.z -= 1;
    if (this.keys[kb.backward] || this.keys['ArrowDown']) _moveDir.z += 1;
    if (this.keys[kb.left] || this.keys['ArrowLeft']) _moveDir.x -= 1;
    if (this.keys[kb.right] || this.keys['ArrowRight']) _moveDir.x += 1;

    const wantsCrouch = !this.flightActive && !!this.keys[kb.crouch];
    const sprintKeyDown =
      !!this.keys[kb.sprint] ||
      !!this.keys['ShiftRight'] ||
      ((kb.sprint === 'ShiftLeft' || kb.sprint === 'ShiftRight') && this.shiftHeld);
    const wantsSprint = (sprintKeyDown || this.runToggled) && !wantsCrouch;
    const isMoving = _moveDir.lengthSq() > 0;

    if (wantsSprint && isMoving && !this.exhausted && !this.turboActive && !this.flightActive) {
      this.stamina = Math.max(0, this.stamina - 10 * dt);
      if (this.stamina <= 0) {
        this.exhausted = true;
      }
    } else {
      this.stamina = Math.min(100, this.stamina + (this.turboActive ? 40 : 22) * dt);
      if (this.exhausted && this.stamina >= 20) {
        this.exhausted = false;
      }
    }

    const sprinting = wantsSprint && isMoving && !this.exhausted && this.stamina > 0;
    this.isCurrentlyRunning = sprinting || (this.turboActive && isMoving);
    const turboTargetUnits = (this.maxTurboSpeedMph / 2000.0) * 175.0;
    const targetSpeed = this.turboActive && !this.activeInteriorId
      ? turboTargetUnits
      : this.flightActive
      ? sprinting
        ? 18.0
        : 11.5
      : wantsCrouch
      ? 2.6
      : sprinting
      ? 9.6
      : 5.0;

    if (isMoving) {
      _moveDir.normalize().applyAxisAngle(_upAxis, this.camYaw);
      const accel = 1 - Math.exp(-(this.turboActive ? 20 : 12) * dt);
      this.tobiVel.x = THREE.MathUtils.lerp(this.tobiVel.x, _moveDir.x * targetSpeed, accel);
      this.tobiVel.z = THREE.MathUtils.lerp(this.tobiVel.z, _moveDir.z * targetSpeed, accel);
      const desiredAngle = Math.atan2(this.tobiVel.x, this.tobiVel.z);
      let diff = desiredAngle - this.tobiRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.tobiRotY += diff * (1 - Math.exp(-16 * dt));
    } else {
      const decel = 1 - Math.exp(-(this.turboActive ? 18 : 14) * dt);
      this.tobiVel.x *= 1 - decel;
      this.tobiVel.z *= 1 - decel;
    }

    // Sub-stepped collision movement so Flash Turbo never tunnels through buildings
    const stepX = this.tobiVel.x * dt;
    const stepZ = this.tobiVel.z * dt;
    const stepDist = Math.hypot(stepX, stepZ);
    const subSteps = Math.max(1, Math.min(16, Math.ceil(stepDist / 0.45)));
    let nx = this.tobiPos.x;
    let nz = this.tobiPos.z;
    for (let s = 0; s < subSteps; s++) {
      [nx, nz] = this.resolveCollisions(nx + stepX / subSteps, nz + stepZ / subSteps);
    }
    this.tobiPos.x = nx;
    this.tobiPos.z = nz;

    // Ground height, interior floor & bridge deck elevation
    let groundY = this.activeInteriorId ? 200.05 : groundHeightAt(nx, nz);
    if (!this.activeInteriorId && Math.abs(nz - 2) < 1.9 && nx > -40 && nx < -24) {
      groundY = Math.max(groundY, 0.59); // bridge deck surface
    }

    // Flight vs Gravity & Jump
    if (this.flightActive) {
      const flyVertSpeed = this.turboActive ? 14.0 + (this.maxTurboSpeedMph / 2000.0) * 14.0 : 14.0;
      let targetVert = 0;
      if (this.keys[kb.jump]) targetVert += flyVertSpeed;
      if (this.keys[kb.crouch]) targetVert -= flyVertSpeed;
      this.verticalVel = THREE.MathUtils.damp(this.verticalVel, targetVert, 10, dt);
      this.tobiPos.y = THREE.MathUtils.clamp(
        this.tobiPos.y + this.verticalVel * dt,
        groundY,
        Math.min(82, groundY + 70),
      );
      this.isGrounded = this.tobiPos.y <= groundY + 0.05;
    } else if (!this.isGrounded || this.tobiPos.y > groundY + 0.02) {
      this.verticalVel -= 19.5 * dt;
      this.tobiPos.y += this.verticalVel * dt;
      if (this.tobiPos.y <= groundY) {
        this.tobiPos.y = groundY;
        if (!this.isGrounded && this.verticalVel < -3) {
          soundManager.playLand();
        }
        this.verticalVel = 0;
        this.isGrounded = true;
      }
    } else {
      this.tobiPos.y = groundY;
    }

    this.tobi.root.position.copy(this.tobiPos);
    this.tobi.root.rotation.y = this.tobiRotY;

    // Compute display speed in MPH (scales smoothly up to maxTurboSpeedMph)
    const horizSpeed = Math.hypot(this.tobiVel.x, this.tobiVel.z);
    if (this.turboActive && horizSpeed > 1) {
      this.speedMph = Math.min(
        this.maxTurboSpeedMph,
        Math.round((horizSpeed / turboTargetUnits) * this.maxTurboSpeedMph),
      );
    } else {
      this.speedMph = Math.round(horizSpeed * 2.237);
    }

    // Articulated Animation Blending (Flight / Turbo / Sprint / Walk / Jump / Crouch / Idle)
    const crouchScale = THREE.MathUtils.damp(
      this.tobi.bodyPivot.scale.y,
      wantsCrouch ? 0.76 : 1.0,
      12,
      dt,
    );
    this.tobi.bodyPivot.scale.y = crouchScale;
    const targetLean = this.flightActive
      ? this.turboActive
        ? 0.55
        : horizSpeed > 1.0
        ? 0.36
        : 0.06
      : this.turboActive && horizSpeed > 1.0
      ? 0.28
      : sprinting
      ? 0.14
      : wantsCrouch
      ? 0.18
      : 0;
    this.tobi.bodyPivot.rotation.x = THREE.MathUtils.damp(
      this.tobi.bodyPivot.rotation.x,
      targetLean,
      10,
      dt,
    );

    if (this.combatAnimTimer > 0) {
      this.combatAnimTimer = Math.max(0, this.combatAnimTimer - dt);
      const p = Math.sin((1 - this.combatAnimTimer / 0.34) * Math.PI);
      if (this.combatAnimKind === 'punch') {
        const useRight = this.combatComboStep % 2 === 0;
        this.tobi.rightArm.rotation.x = useRight ? -1.65 * p : 0.45 * p;
        this.tobi.leftArm.rotation.x = useRight ? 0.45 * p : -1.65 * p;
        this.tobi.bodyPivot.rotation.y = (useRight ? 0.36 : -0.36) * p;
      } else {
        this.tobi.rightLeg.rotation.x = -1.7 * p;
        this.tobi.leftLeg.rotation.x = 0.25 * p;
        this.tobi.leftArm.rotation.x = -0.8 * p;
        this.tobi.rightArm.rotation.x = 0.7 * p;
        this.tobi.bodyPivot.rotation.x = -0.32 * p;
      }
    } else {
      this.tobi.bodyPivot.rotation.y = THREE.MathUtils.damp(this.tobi.bodyPivot.rotation.y, 0, 12, dt);
      if (this.flightActive && !this.isGrounded) {
        const t = this.clock.elapsedTime;
        this.tobi.leftLeg.rotation.x = THREE.MathUtils.damp(this.tobi.leftLeg.rotation.x, 0.34, 8, dt);
        this.tobi.rightLeg.rotation.x = THREE.MathUtils.damp(this.tobi.rightLeg.rotation.x, 0.22, 8, dt);
        this.tobi.leftArm.rotation.x = THREE.MathUtils.damp(this.tobi.leftArm.rotation.x, 0.78, 8, dt);
        this.tobi.rightArm.rotation.x = THREE.MathUtils.damp(this.tobi.rightArm.rotation.x, 0.78, 8, dt);
        this.tobi.bodyPivot.position.y = Math.sin(t * 3.2) * 0.07;
      } else if (!this.isGrounded) {
        this.tobi.leftLeg.rotation.x = THREE.MathUtils.damp(this.tobi.leftLeg.rotation.x, 0.45, 10, dt);
        this.tobi.rightLeg.rotation.x = THREE.MathUtils.damp(this.tobi.rightLeg.rotation.x, -0.35, 10, dt);
        this.tobi.leftArm.rotation.x = THREE.MathUtils.damp(this.tobi.leftArm.rotation.x, -0.6, 10, dt);
        this.tobi.rightArm.rotation.x = THREE.MathUtils.damp(this.tobi.rightArm.rotation.x, -0.6, 10, dt);
      } else if (horizSpeed > 0.35) {
        const turboOnGround = this.turboActive;
        const freq = turboOnGround ? 26.0 : sprinting ? 14.0 : 8.2;
        const amp = turboOnGround ? 1.15 : sprinting ? 0.95 : 0.55;
        this.walkCycle += dt * freq;
        const swing = Math.sin(this.walkCycle) * amp;
        this.tobi.leftLeg.rotation.x = swing;
        this.tobi.rightLeg.rotation.x = -swing;
        this.tobi.leftArm.rotation.x = -swing * 0.9;
        this.tobi.rightArm.rotation.x = swing * 0.9;
        this.tobi.bodyPivot.position.y =
          Math.abs(Math.cos(this.walkCycle)) * (turboOnGround ? 0.11 : sprinting ? 0.08 : 0.05);

        this.stepTimer += dt * (turboOnGround ? 5.2 : sprinting ? 3.0 : 1.9);
        if (this.stepTimer >= 1) {
          this.stepTimer = 0;
          soundManager.playFootstep(this.detectSurface(nx, nz));
        }
      } else {
        // Idle breathing
        const t = this.clock.elapsedTime;
        this.tobi.leftLeg.rotation.x = THREE.MathUtils.damp(this.tobi.leftLeg.rotation.x, 0, 10, dt);
        this.tobi.rightLeg.rotation.x = THREE.MathUtils.damp(this.tobi.rightLeg.rotation.x, 0, 10, dt);
        this.tobi.leftArm.rotation.x = THREE.MathUtils.damp(this.tobi.leftArm.rotation.x, Math.sin(t * 1.5) * 0.04, 8, dt);
        this.tobi.rightArm.rotation.x = THREE.MathUtils.damp(this.tobi.rightArm.rotation.x, -Math.sin(t * 1.5) * 0.04, 8, dt);
        this.tobi.bodyPivot.position.y = Math.sin(t * 2) * 0.015;
      }
    }

    // Animated Flash Turbo / Flight speed trail particles, light streaks, shock rings & afterimages
    const showTrail = this.turboActive || (this.flightActive && horizSpeed > 6);
    const movingFast = horizSpeed > 1.5;
    const speedRatio = THREE.MathUtils.clamp(this.speedMph / Math.max(1, this.maxTurboSpeedMph), 0, 1);
    const elapsed = this.clock.elapsedTime;

    this.turboTrailPoints.visible = showTrail;
    this.streakLines.visible = this.turboActive;

    // Velocity-aligned backward vector (falls back to character facing direction when idle)
    if (movingFast) {
      _velDir.set(this.tobiVel.x, 0, this.tobiVel.z).normalize();
      _backVec.copy(_velDir).negate();
    } else {
      _backVec.set(-Math.sin(this.tobiRotY), 0, -Math.cos(this.tobiRotY));
    }

    if (this.turboActive && movingFast) {
      this.posHistory.unshift(this.tobiPos.clone());
      if (this.posHistory.length > this.afterimageMeshes.length) {
        this.posHistory.pop();
      }
      for (let i = 0; i < this.afterimageMeshes.length; i++) {
        const ghost = this.afterimageMeshes[i];
        const hist = this.posHistory[i];
        if (hist) {
          ghost.visible = true;
          ghost.position.set(hist.x, hist.y + 0.9, hist.z);
          ghost.rotation.y = this.tobiRotY;
          const shrink = Math.max(0.4, 1.0 - i * 0.048);
          ghost.scale.set(shrink, shrink, shrink);
        } else {
          ghost.visible = false;
        }
      }
    } else {
      this.posHistory = [];
      for (const ghost of this.afterimageMeshes) {
        ghost.visible = false;
      }
    }

    // Animated Directional Light Streaks & Pulsing Sonic Shock Rings whenever Flash Turbo is enabled
    if (this.turboActive) {
      this.streakLines.position.copy(this.tobiPos);
      const sPos = this.streakLines.geometry.attributes.position as THREE.BufferAttribute;
      const streakLen = 1.2 + speedRatio * 4.0;
      const streakSpeed = 12 + speedRatio * 44;
      for (let i = 0; i < sPos.count / 2; i++) {
        let sx = sPos.getX(i * 2) + _backVec.x * dt * streakSpeed;
        let sy = sPos.getY(i * 2) + (movingFast ? 0 : Math.sin(elapsed * 8 + i) * dt * 0.8);
        let sz = sPos.getZ(i * 2) + _backVec.z * dt * streakSpeed;
        if (Math.hypot(sx, sz) > 5.8 || sy < 0.1 || sy > 2.3) {
          const swirl = elapsed * 6 + i * 0.45;
          const rad = movingFast ? 1.3 : 0.75 + Math.sin(elapsed * 4 + i) * 0.25;
          sx = movingFast ? (Math.random() - 0.5) * 2.6 : Math.cos(swirl) * rad;
          sy = 0.2 + Math.random() * 1.75;
          sz = movingFast ? (Math.random() - 0.5) * 2.6 : Math.sin(swirl) * rad;
        }
        sPos.setXYZ(i * 2, sx, sy, sz);
        sPos.setXYZ(i * 2 + 1, sx + _backVec.x * streakLen, sy, sz + _backVec.z * streakLen);
      }
      sPos.needsUpdate = true;

      for (let i = 0; i < this.turboShockRings.length; i++) {
        const ring = this.turboShockRings[i];
        ring.visible = true;
        const phase = (elapsed * (movingFast ? 2.6 : 1.1) + i * 0.5) % 1;
        const backOffset = movingFast ? phase * (1.2 + speedRatio * 2.5) : 0;
        ring.position.set(
          this.tobiPos.x + _backVec.x * backOffset,
          this.tobiPos.y + 0.95,
          this.tobiPos.z + _backVec.z * backOffset,
        );
        ring.rotation.set(0, Math.atan2(_backVec.x, _backVec.z), elapsed * 4);
        const rScale = 0.65 + phase * (0.95 + speedRatio * 0.6);
        ring.scale.set(rScale, rScale, rScale);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * (movingFast ? 0.65 : 0.32);
      }
    } else {
      for (const ring of this.turboShockRings) {
        ring.visible = false;
      }
    }

    if (showTrail) {
      this.turboTrailPoints.position.copy(this.tobiPos);
      const tMat = this.turboTrailPoints.material as THREE.PointsMaterial;
      tMat.size = this.turboActive ? 0.34 + speedRatio * 0.22 : 0.28;
      const posAttr = this.turboTrailPoints.geometry.attributes.position as THREE.BufferAttribute;
      const pSpeed = this.turboActive ? 8 + speedRatio * 24 : 9;
      for (let i = 0; i < posAttr.count; i++) {
        let px = posAttr.getX(i);
        let py = posAttr.getY(i);
        let pz = posAttr.getZ(i);
        if (this.turboActive && !movingFast) {
          // Animated orbiting charge aura when standing ready in Flash Turbo
          const angle = elapsed * 4.5 + i * 0.35;
          const r = 0.55 + (i % 5) * 0.14;
          px = Math.cos(angle) * r;
          pz = Math.sin(angle) * r;
          py = 0.2 + ((elapsed * 1.4 + i * 0.11) % 1.8);
        } else {
          px += _backVec.x * dt * pSpeed;
          py += (Math.random() - 0.5) * dt * 2.2;
          pz += _backVec.z * dt * pSpeed;
          if (Math.hypot(px, pz) > 4.8 || py < 0.05 || py > 2.4) {
            px = (Math.random() - 0.5) * 1.3;
            py = 0.2 + Math.random() * 1.6;
            pz = (Math.random() - 0.5) * 1.3;
          }
        }
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
    }

    // Ground contact shadow stays anchored on terrain underneath jump/flight
    this.tobi.contactShadow.position.y = groundY - this.tobiPos.y + 0.04;

    // Update Robbers physics, mid-air tumbling trails & Supersonic Turbo launch impact
    for (const r of this.robbers) {
      if (r.airborne) {
        r.pos.addScaledVector(r.vel, dt);
        r.vel.y -= 20 * dt;
        r.mesh.rotation.x += r.rotVel.x * dt;
        r.mesh.rotation.y += r.rotVel.y * dt;
        r.mesh.rotation.z += r.rotVel.z * dt;

        r.trailTimer += dt;
        if (r.trailTimer >= 0.08 && r.pos.y > groundHeightAt(r.pos.x, r.pos.z) + 1.5) {
          r.trailTimer = 0;
          this.spawnCombatBurst(r.pos.clone(), 0xfb923c, 2.2);
        }

        const groundR = groundHeightAt(r.pos.x, r.pos.z);
        if (r.pos.y <= groundR) {
          r.pos.y = groundR;
          if (!r.bounced && Math.abs(r.vel.y) > 7.5) {
            r.vel.y = Math.abs(r.vel.y) * 0.44;
            r.vel.x *= 0.56;
            r.vel.z *= 0.56;
            r.bounced = true;
            this.spawnCombatBurst(r.pos.clone(), 0xfde047, 4.0);
            soundManager.playCombatHit(false);
          } else {
            r.vel.set(0, 0, 0);
            r.rotVel.set(0, 0, 0);
            r.airborne = false;
            r.mesh.rotation.set(Math.PI / 2, r.mesh.rotation.y, 0);
          }
        }
        r.mesh.position.copy(r.pos);
      } else if (!r.defeated && this.turboActive && r.mesh.position.distanceTo(this.tobiPos) < 2.8) {
        this.launchRobberDramatically(r, 'turbo');
      }
    }
  }

  private updateCamera(dt: number) {
    // Over-the-shoulder offset
    const shoulderX = Math.cos(this.camYaw) * 0.55;
    const shoulderZ = -Math.sin(this.camYaw) * 0.55;
    _camTarget.set(
      this.tobiPos.x + shoulderX,
      this.tobiPos.y + 1.55,
      this.tobiPos.z + shoulderZ,
    );

    const cx = _camTarget.x + this.camDist * Math.sin(this.camYaw) * Math.cos(this.camPitch);
    const cy = _camTarget.y + this.camDist * Math.sin(this.camPitch);
    const cz = _camTarget.z + this.camDist * Math.cos(this.camYaw) * Math.cos(this.camPitch);

    // Camera terrain collision clamp so camera never clips below ground
    const minCamY = groundHeightAt(cx, cz) + 0.65;
    _desiredCamPos.set(cx, Math.max(cy, minCamY), cz);

    const turboRatio = this.turboActive
      ? THREE.MathUtils.clamp(this.speedMph / Math.max(1, this.maxTurboSpeedMph), 0, 1)
      : 0;
    if (this.camShake > 0) {
      _desiredCamPos.x += (Math.random() - 0.5) * this.camShake;
      _desiredCamPos.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = Math.max(0, this.camShake - dt * 1.5);
    } else if (turboRatio > 0.3) {
      const microJitter = (turboRatio - 0.3) * 0.045;
      _desiredCamPos.x += (Math.random() - 0.5) * microJitter;
      _desiredCamPos.y += (Math.random() - 0.5) * microJitter;
    }

    const dampFactor = 1 - Math.exp(-16 * dt);
    this.camera.position.lerp(_desiredCamPos, dampFactor);
    this.camera.lookAt(_camTarget);

    const turboKick = this.turboActive ? 4.0 + turboRatio * 14.0 : 0;
    const runKick = !turboKick && this.isCurrentlyRunning ? 5.5 : 0;
    const targetFov = this.settings.cameraFov + turboKick + runKick;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 8, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateEnvironment(dt: number, freezeWorld = false) {
    if (!freezeWorld) {
      // Gentle progression of time of day (1 real minute = ~1 game hour)
      const deltaHours = dt * 0.02;
      this.timeOfDay = (this.timeOfDay + deltaHours) % 24;
      if (this.flightLockHoursRemaining > 0) {
        this.flightLockHoursRemaining = Math.max(0, this.flightLockHoursRemaining - deltaHours);
      }
    }

    // Sun angle from 6am (sunrise) to 6pm (sunset)
    const dayAngle = ((this.timeOfDay - 6) / 12) * Math.PI;
    const sunY = Math.sin(dayAngle) * 65;
    const sunX = Math.cos(dayAngle) * 65;
    this.sunLight.position.set(sunX, Math.max(8, sunY), 25);

    const isNight = this.timeOfDay < 5.5 || this.timeOfDay > 19.2;
    const isSunset = (this.timeOfDay >= 17.2 && this.timeOfDay <= 19.2) || (this.timeOfDay >= 5.5 && this.timeOfDay <= 7.2);

    if (this.acidRainTimerSec > 0) {
      this.acidRainTimerSec = Math.max(0, this.acidRainTimerSec - dt);
      if (this.acidRainTimerSec === 0 && this.weather === 'acid_rain') {
        this.weather = 'clear';
        soundManager.setWeatherAmbience('clear');
      }
    }

    const isAcidStorm = this.acidRainTimerSec > 0 || this.weather === 'acid_rain';
    if (isAcidStorm) {
      _skyCurr.copy(_skyAcid);
    } else if (this.weather === 'light_rain' || this.weather === 'heavy_rain' || this.weather === 'cloudy') {
      _skyCurr.copy(_skyRain);
    } else if (isNight) {
      _skyCurr.copy(_skyNight);
    } else if (isSunset) {
      _skyCurr.copy(_skySunset);
    } else {
      _skyCurr.copy(_skyClear);
    }

    (this.scene.background as THREE.Color).lerp(_skyCurr, 0.05);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_skyCurr, 0.05);
      const targetDensity =
        isAcidStorm
          ? 0.025
          : this.weather === 'morning_mist'
          ? 0.024
          : this.weather === 'heavy_rain'
          ? 0.02
          : 0.011;
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, 0.04);
    }

    this.sunLight.intensity = isNight ? 0.25 : isSunset ? 0.95 : isAcidStorm || this.weather === 'heavy_rain' ? 0.72 : 1.35;
    this.hemiLight.intensity = isNight ? 0.35 : 0.85;
    this.villageLantern.intensity = isNight ? 2.5 : 0;
    this.marketLantern.intensity = isNight ? 2.6 : 0;
    this.westLantern.intensity = isNight ? 2.4 : 0;
    if (this.lampBulbMat) {
      this.lampBulbMat.emissiveIntensity = isNight ? 1.5 : isSunset ? 0.75 : 0.15;
    }

    for (const wm of this.windowMaterials) {
      wm.emissiveIntensity = isNight ? 0.9 : 0.12;
    }

    // Temporal Aura Ring around Tobi when Time Stop or Reverse Time is active
    if (this.timeManager.timeStopActive || this.timeManager.reverseTimeActive) {
      this.temporalAuraRing.visible = true;
      this.temporalAuraRing.position.set(this.tobiPos.x, this.tobiPos.y + 0.35, this.tobiPos.z);
      const rMat = this.temporalAuraRing.material as THREE.MeshBasicMaterial;
      rMat.color.setHex(this.timeManager.timeStopActive ? 0x38bdf8 : 0xfacc15);
      this.temporalAuraRing.rotation.z += dt * 4.5;
    } else {
      this.temporalAuraRing.visible = false;
    }

    if (freezeWorld) {
      // Freeze river, rain, water particles, NPCs, wildlife & vehicles completely!
      return;
    }

    // River water animation & quality color interpolation
    this.textures.waterNormal.offset.y -= dt * 0.35;
    const qNorm = THREE.MathUtils.clamp((this.waterQuality - 35) / 65, 0, 1);
    this.riverMat.color.setRGB(
      THREE.MathUtils.lerp(0.32, 0.08, qNorm),
      THREE.MathUtils.lerp(0.42, 0.68, qNorm),
      THREE.MathUtils.lerp(0.34, 0.76, qNorm),
    );

    // Rain / Acid Rain particle animation
    const raining = this.weather === 'light_rain' || this.weather === 'heavy_rain' || isAcidStorm;
    this.rainPoints.visible = raining;
    if (raining) {
      const rainMat = this.rainPoints.material as THREE.PointsMaterial;
      rainMat.color.setHex(isAcidStorm ? 0xa3e635 : 0xcbd5e1);
      rainMat.size = isAcidStorm ? 0.17 : 0.12;
      this.rainPoints.position.set(this.tobiPos.x, 0, this.tobiPos.z);
      const pos = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      const speed = isAcidStorm || this.weather === 'heavy_rain' ? 23 : 14;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - speed * dt;
        if (y < 0) y = 24;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Animate Emergen Disaster Visual Effects (Tsunami Waves, Fires, Acid Pools)
    for (let i = this.tsunamiWaves.length - 1; i >= 0; i--) {
      const w = this.tsunamiWaves[i];
      w.life += dt;
      w.mesh.position.x += w.dirX * dt;
      w.mesh.position.z += w.dirZ * dt;
      w.mesh.position.y += Math.sin(w.life * 4) * 0.03;
      if (w.life >= w.maxLife) {
        this.scene.remove(w.mesh);
        this.tsunamiWaves.splice(i, 1);
      }
    }
    for (const fc of this.disasterFireClusters) {
      fc.phase += dt * 7;
      fc.flames.forEach((cone, idx) => {
        const s = 0.8 + Math.sin(fc.phase + idx * 1.5) * 0.28;
        cone.scale.set(1, s, 1);
      });
      fc.smoke.forEach((puff, idx) => {
        puff.position.y = 3.4 + ((fc.phase * 0.35 + idx * 1.2) % 3.4);
      });
    }
    for (const ap of this.acidPools) {
      ap.phase += dt * 3;
      if (ap.mesh.material instanceof THREE.MeshStandardMaterial) {
        ap.mesh.material.emissiveIntensity = 0.45 + Math.sin(ap.phase) * 0.25;
      }
    }

    // Animate leak & clean water particle emitters
    const animateSpray = (list: THREE.Points[]) => {
      for (const pts of list) {
        if (!pts.visible) continue;
        const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
        const bx = pts.userData.baseX as number;
        const by = pts.userData.baseY as number;
        const bz = pts.userData.baseZ as number;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - 2.4 * dt;
          if (y < by - 0.95) {
            y = by;
            pos.setX(i, bx + (Math.random() - 0.5) * 0.45);
            pos.setZ(i, bz + (Math.random() - 0.5) * 0.45);
          }
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
    };
    animateSpray(this.leakParticles);
    animateSpray(this.cleanWaterParticles);

    // Living Walking NPCs (obstacle-avoiding patrol, articulated limb swing, daily schedules & greeting/dialogue gestures)
    const elapsed = this.clock.elapsedTime;
    for (let i = 0; i < this.npcEntries.length; i++) {
      const n = this.npcEntries[i];
      const spatialEntry = this.spatialNpcInputs[i];
      const marker = n.mesh.getObjectByName('npc_marker');
      if (marker) {
        marker.position.y = 2.45 + Math.sin(elapsed * 2.5) * 0.08;
        marker.rotation.y += dt * 1.4;
      }

      if (n.greetCooldown > 0) n.greetCooldown = Math.max(0, n.greetCooldown - dt);
      if (n.ambientWaveTimer > 0) n.ambientWaveTimer = Math.max(0, n.ambientWaveTimer - dt);

      const distToTobi = n.mesh.position.distanceTo(this.tobiPos);
      const rig = n.mesh.userData.rig as NPCLimbRig | undefined;

      // Check schedule: if sleeping indoors inside an enterable room, place inside at night
      const hour = this.timeOfDay;
      const sleepSlot = n.data.schedule?.find((s) => {
        if (s.activity !== 'sleep' || !s.indoorBuildingId) return false;
        return s.startHour > s.endHour
          ? hour >= s.startHour || hour < s.endHour
          : hour >= s.startHour && hour < s.endHour;
      });
      if (sleepSlot && sleepSlot.indoorBuildingId && !n.evacuated) {
        const room = this.interiorRooms.get(sleepSlot.indoorBuildingId);
        if (room) {
          n.mesh.position.set(room.spawnPos.x - 1.6, 200.05, -room.def.roomSize[2] * 0.15);
          if (spatialEntry) spatialEntry.active = false;
          if (rig) {
            this.applyNpcGesturePose(rig, 'idle', elapsed, dt);
          }
          continue;
        }
      }

      if (spatialEntry) spatialEntry.active = !n.evacuated;

      if (distToTobi < 4.8 && !this.activeInteriorId) {
        // Trigger a friendly initial wave when Tobi walks close
        if (n.greetCooldown <= 0 && n.ambientWaveTimer <= 0 && !n.evacuated) {
          n.ambientWaveTimer = 1.9;
          n.greetCooldown = 14;
        }
        // Pause walking and turn warmly toward Tobi
        const angle = Math.atan2(this.tobiPos.x - n.mesh.position.x, this.tobiPos.z - n.mesh.position.z);
        n.mesh.rotation.y = THREE.MathUtils.damp(n.mesh.rotation.y, angle, 6, dt);
        if (rig) {
          const pose: NPCDialogueGesture = n.ambientWaveTimer > 0 ? 'wave' : 'idle';
          this.applyNpcGesturePose(rig, pose, elapsed, dt);
        }
      } else if (!n.evacuated && n.waypoints.length > 1) {
        if (n.pauseTimer > 0) {
          n.pauseTimer -= dt;
          if (rig) {
            this.applyNpcGesturePose(rig, 'idle', elapsed, dt);
          }
        } else {
          const wp = n.waypoints[n.wpIdx];
          const dx = wp.x - n.mesh.position.x;
          const dz = wp.z - n.mesh.position.z;
          const wpDist = Math.hypot(dx, dz);
          if (wpDist < 0.35) {
            n.wpIdx = (n.wpIdx + 1) % n.waypoints.length;
            n.pauseTimer = 1.5 + Math.random() * 2.5;
          } else {
            const walkSpeed = 1.35;
            const step = Math.min(wpDist, walkSpeed * dt);
            const nextX = n.mesh.position.x + (dx / wpDist) * step;
            const nextZ = n.mesh.position.z + (dz / wpDist) * step;
            n.mesh.position.set(nextX, groundHeightAt(nextX, nextZ), nextZ);
            const targetAngle = Math.atan2(dx, dz);
            n.mesh.rotation.y = THREE.MathUtils.damp(n.mesh.rotation.y, targetAngle, 7, dt);

            if (rig) {
              n.walkPhase += dt * 7.5;
              const swing = Math.sin(n.walkPhase) * 0.55;
              rig.leftLeg.rotation.x = swing;
              rig.rightLeg.rotation.x = -swing;
              rig.leftArm.rotation.x = -swing * 0.7;
              rig.rightArm.rotation.x = swing * 0.7;
              rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0, 8, dt);
              rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 8, dt);
              if (rig.leftForearm) {
                rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.22, 8, dt);
                rig.leftForearm.rotation.z = THREE.MathUtils.damp(rig.leftForearm.rotation.z, 0, 8, dt);
              }
              if (rig.rightForearm) {
                rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.22, 8, dt);
                rig.rightForearm.rotation.z = THREE.MathUtils.damp(rig.rightForearm.rotation.z, 0, 8, dt);
              }
              rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, 0, 8, dt);
              rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, 0, 8, dt);
              rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, 0, 8, dt);
              rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 8, dt);
              rig.bodyPivot.position.y = Math.abs(Math.cos(n.walkPhase)) * 0.04;
            }
          }
        }
      }
    }

    // Update 3D Spatial Audio Listener, Town Center Bustle & Nearby NPC Chatter
    spatialAudioManager.setPlaybackFlags({
      paused: this.paused,
      ducked: !!this.activeDialogueNpcId,
      frozen: freezeWorld,
    });
    if (!freezeWorld) {
      spatialAudioManager.update(
        this.tobiPos,
        this.camYaw,
        this.timeOfDay,
        !!this.activeInteriorId,
        this.spatialNpcInputs,
      );
    }

    // Roaming Wildlife animation
    for (const w of this.wildlifeEntries) {
      w.angle += dt * (w.spec.species === 'antelope' ? 0.38 : 0.22);
      const wx = w.spec.homePos[0] + Math.cos(w.angle) * w.spec.patrolRadius;
      const wz = w.spec.homePos[2] + Math.sin(w.angle) * w.spec.patrolRadius;
      w.mesh.position.set(wx, groundHeightAt(wx, wz), wz);
      w.mesh.rotation.y = -w.angle;
    }

    // Emergency & Patrol Vehicles driving along routes or responding to disaster zones
    for (const v of this.vehicleEntries) {
      let targetX: number;
      let targetZ: number;
      if (v.dispatchTarget && v.dispatchTimer > 0) {
        v.dispatchTimer -= dt;
        targetX = v.dispatchTarget.x;
        targetZ = v.dispatchTarget.z;
      } else {
        v.dispatchTarget = null;
        const pt = v.route[v.routeIdx];
        targetX = pt[0];
        targetZ = pt[1];
      }
      const dx = targetX - v.mesh.position.x;
      const dz = targetZ - v.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.2) {
        if (!v.dispatchTarget) {
          v.routeIdx = (v.routeIdx + 1) % v.route.length;
        }
      } else {
        const spd = v.dispatchTarget ? 14.0 : 6.2;
        const step = Math.min(dist, spd * dt);
        const nx = v.mesh.position.x + (dx / dist) * step;
        const nz = v.mesh.position.z + (dz / dist) * step;
        v.mesh.position.set(nx, groundHeightAt(nx, nz), nz);
        v.mesh.rotation.y = Math.atan2(dx, dz);
      }
      const siren = v.mesh.getObjectByName('siren_bar') as THREE.Mesh | undefined;
      if (siren && siren.material instanceof THREE.MeshStandardMaterial) {
        siren.material.emissiveIntensity = v.dispatchTarget
          ? 0.5 + 1.8 * Math.abs(Math.sin(elapsed * 12))
          : 0.45;
      }
    }

    for (const entry of this.objEntries) {
      if (entry.data.type === 'pump' && this.repairedIds.has(entry.data.id)) {
        const wheel = entry.mesh.getObjectByName('spinning_wheel');
        if (wheel) wheel.rotation.x += dt * 6.0;
      }
      const fl = entry.mesh.getObjectByName('floating_item');
      if (fl && fl.visible) {
        fl.rotation.y += dt * 1.6;
        fl.position.y = (entry.data.type === 'notebook' ? 0.88 : 1.2) + Math.sin(elapsed * 2.5) * 0.06;
      }
    }

    // Acoustic inspection scan ring
    if (this.scanRingTimer > 0) {
      this.scanRingTimer -= dt;
      const p = 1 - this.scanRingTimer / 1.2;
      const scale = 1 + p * 18;
      this.scanRing.scale.set(scale, scale, 1);
      (this.scanRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8;
      if (this.scanRingTimer <= 0) this.scanRing.visible = false;
    }

    // Mission Waypoint Guiding Trail & Destination Beacon
    const showMissionTrail = this.missionTrailEnabled && !!this.missionTargetPos;
    if (showMissionTrail && this.missionTargetPos) {
      const distToTarget = this.tobiPos.distanceTo(this.missionTargetPos);
      this.missionBeaconRing.visible = true;
      this.missionBeaconPillar.visible = distToTarget > 4.5;
      this.missionBeaconRing.position.set(
        this.missionTargetPos.x,
        this.missionTargetPos.y + 1.8 + Math.sin(elapsed * 3) * 0.2,
        this.missionTargetPos.z,
      );
      this.missionBeaconRing.rotation.z += dt * 1.6;
      this.missionBeaconPillar.position.set(
        this.missionTargetPos.x,
        this.missionTargetPos.y + 11,
        this.missionTargetPos.z,
      );

      for (let i = 0; i < this.missionTrailNodes.length; i++) {
        const node = this.missionTrailNodes[i];
        if (distToTarget < 3.5) {
          node.visible = false;
          continue;
        }
        node.visible = true;
        const frac = (i + 1) / (this.missionTrailNodes.length + 1);
        const nx = THREE.MathUtils.lerp(this.tobiPos.x, this.missionTargetPos.x, frac);
        const nz = THREE.MathUtils.lerp(this.tobiPos.z, this.missionTargetPos.z, frac);
        const ny = Math.max(groundHeightAt(nx, nz), THREE.MathUtils.lerp(this.tobiPos.y, this.missionTargetPos.y, frac)) + 0.55;
        node.position.set(nx, ny, nz);

        const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.5 - i * 0.55);
        const sc = 0.7 + wave * 0.65;
        node.scale.set(sc, sc, sc);
        (node.material as THREE.MeshBasicMaterial).opacity = 0.35 + wave * 0.6;
      }
    } else {
      this.missionBeaconRing.visible = false;
      this.missionBeaconPillar.visible = false;
      for (const node of this.missionTrailNodes) {
        node.visible = false;
      }
    }
  }

  private updateProximityAndArea(dt: number, raceState?: RaceHudState) {
    // Determine area across all 13 districts
    const x = this.tobiPos.x;
    const z = this.tobiPos.z;
    let area: AreaId = 'village_centre';
    if (this.activeInteriorId) {
      const room = this.interiorRooms.get(this.activeInteriorId);
      if (room) area = room.def.area;
    } else if (z >= 102 && x < 10) area = 'fishermans_haven';
    else if (x >= 36 && z <= -32 && z >= -64) area = 'greenfields';
    else if (x >= 46 && z < -58) area = 'highland_ridge';
    else if (z < -42 && x > -34 && x < 36) area = 'hilltop_reservoir';
    else if (z <= -45 && x <= -40) area = 'windmill_valley';
    else if (z >= 70 && x <= -10) area = 'river_delta';
    else if (x >= 55 && z >= -10 && z <= 35) area = 'savanna_outpost';
    else if (x <= -40) area = 'west_orchard';
    else if (x >= 14 && z > -6 && z < 36) area = 'market_quarter';
    else if (x >= 12 && z <= -6) area = 'water_station';
    else if (z > 18 && x > -16) area = 'forest_trail';
    else if (x < -14) area = 'riverbank';

    // Find closest NPC, Interactive Object, or Interior Exit within 3.6m
    let bestTarget: InteractTarget | null = null;
    let bestDist = 3.6;
    let prompt: string | null = null;

    if (this.activeInteriorId) {
      const room = this.interiorRooms.get(this.activeInteriorId);
      if (room && this.tobiPos.distanceTo(room.exitDoorPos) < 2.6) {
        bestTarget = { kind: 'exit_interior', buildingName: room.def.name };
        prompt = `Press E to exit ${room.def.name}`;
      }
    }

    for (const n of this.npcEntries) {
      const d = n.mesh.position.distanceTo(this.tobiPos);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = { kind: 'npc', npc: n.data };
        prompt = `Press E to speak with ${n.data.name} (${n.data.title})`;
      }
    }

    for (const o of this.objEntries) {
      if (o.data.type === 'notebook' && this.collectedIds.has(o.data.id)) continue;
      if (o.data.type === 'rebuild_site' && this.repairedIds.has(o.data.id)) continue;
      const d = o.mesh.position.distanceTo(this.tobiPos);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = { kind: 'object', obj: o.data };
        prompt = this.repairedIds.has(o.data.id)
          ? `Press E to inspect ${o.data.name} (Restored)`
          : o.data.prompt;
      }
    }

    this.currentTarget = bestTarget;
    this.tickEmitTimer += dt;
    if (this.tickEmitTimer >= 0.08) {
      this.tickEmitTimer = 0;
      const missionTargetDist = this.missionTargetPos
        ? Math.round(this.tobiPos.distanceTo(this.missionTargetPos))
        : 0;
      this.callbacks.onStateTick({
        pos: [this.tobiPos.x, this.tobiPos.y, this.tobiPos.z],
        area,
        stamina: this.stamina,
        isRunning: this.isCurrentlyRunning,
        runToggled: this.runToggled,
        exhausted: this.exhausted,
        turboActive: this.turboActive,
        flightActive: this.flightActive,
        flightLockedHoursRemaining: Number(this.flightLockHoursRemaining.toFixed(1)),
        speedMph: raceState?.active ? raceState.playerSpeedMph : this.speedMph,
        speedLimitMph: this.maxTurboSpeedMph,
        missionTrailEnabled: this.missionTrailEnabled,
        missionTargetLabel: this.missionTargetLabel,
        missionTargetDist,
        prompt: raceState?.active ? null : prompt,
        target: raceState?.active ? null : bestTarget,
        timeOfDay: this.timeOfDay,
        timeAbilities: this.timeManager.getUiState(),
        raceState: raceState ?? this.raceManager.getHudState(),
        activeInteriorName: this.activeInteriorId
          ? this.interiorRooms.get(this.activeInteriorId)?.def.name ?? null
          : null,
      });
    }
  }

  private captureSnapshot(): WorldTimeSnapshot {
    return {
      timeOfDay: this.timeOfDay,
      playerPos: [this.tobiPos.x, this.tobiPos.y, this.tobiPos.z],
      playerYaw: this.tobiRotY,
      npcPositions: this.npcEntries.map((n) => ({
        id: n.data.id,
        x: n.mesh.position.x,
        y: n.mesh.position.y,
        z: n.mesh.position.z,
        rotY: n.mesh.rotation.y,
      })),
      vehiclePositions: this.vehicleEntries.map((v) => ({
        x: v.mesh.position.x,
        y: v.mesh.position.y,
        z: v.mesh.position.z,
        rotY: v.mesh.rotation.y,
      })),
      wildlifePositions: this.wildlifeEntries.map((w) => ({
        x: w.mesh.position.x,
        y: w.mesh.position.y,
        z: w.mesh.position.z,
        rotY: w.mesh.rotation.y,
      })),
    };
  }

  private applySnapshot(snap: WorldTimeSnapshot) {
    this.timeOfDay = snap.timeOfDay;
    this.tobiPos.set(snap.playerPos[0], snap.playerPos[1], snap.playerPos[2]);
    this.tobiRotY = snap.playerYaw;
    this.tobi.root.position.copy(this.tobiPos);
    this.tobi.root.rotation.y = this.tobiRotY;

    snap.npcPositions.forEach((np, i) => {
      const entry = this.npcEntries[i];
      if (entry && entry.data.id === np.id) {
        entry.mesh.position.set(np.x, np.y, np.z);
        entry.mesh.rotation.y = np.rotY;
      }
    });
    snap.vehiclePositions.forEach((vp, i) => {
      const entry = this.vehicleEntries[i];
      if (entry) {
        entry.mesh.position.set(vp.x, vp.y, vp.z);
        entry.mesh.rotation.y = vp.rotY;
      }
    });
    snap.wildlifePositions.forEach((wp, i) => {
      const entry = this.wildlifeEntries[i];
      if (entry) {
        entry.mesh.position.set(wp.x, wp.y, wp.z);
        entry.mesh.rotation.y = wp.rotY;
      }
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private applyNpcGesturePose(
    rig: NPCLimbRig,
    gesture: NPCDialogueGesture,
    t: number,
    dt: number,
  ) {
    let lArmX = 0.05;
    let lArmZ = 0.06;
    let rArmX = -0.05;
    let rArmZ = -0.06;
    let lForeX = -0.1;
    let lForeZ = 0;
    let rForeX = -0.1;
    let rForeZ = 0;
    let headX = 0;
    let headY = 0;
    let headZ = 0;
    let bodyY = Math.sin(t * 2.1) * 0.012;
    let bodyZ = 0;

    if (gesture === 'wave') {
      rArmX = -0.35;
      rArmZ = 2.25; // Right arm raised high outward
      rForeX = -0.35;
      rForeZ = Math.sin(t * 9.5) * 0.42;
      lArmX = 0.08;
      lArmZ = -0.08;
      headZ = -0.08;
      headY = Math.sin(t * 2.8) * 0.1;
      bodyZ = -0.04;
      bodyY = 0.02 + Math.abs(Math.sin(t * 4.7)) * 0.025;
    } else if (gesture === 'shrug') {
      lArmX = -0.45;
      lArmZ = -0.58;
      rArmX = -0.45;
      rArmZ = 0.58;
      lForeX = -1.15;
      lForeZ = -0.38;
      rForeX = -1.15;
      rForeZ = 0.38;
      headZ = Math.sin(t * 3.8) * 0.16;
      headY = Math.sin(t * 2.5) * 0.14;
      bodyY = 0.045;
    } else if (gesture === 'talk') {
      lArmX = -0.38 + Math.sin(t * 4.8) * 0.18;
      rArmX = -0.46 + Math.cos(t * 5.4) * 0.22;
      lArmZ = -0.14;
      rArmZ = 0.14;
      lForeX = -0.78 + Math.sin(t * 5.8) * 0.2;
      rForeX = -0.82 + Math.cos(t * 6.2) * 0.22;
      headX = Math.sin(t * 5.5) * 0.09;
      headY = Math.sin(t * 2.6) * 0.08;
      bodyY = Math.sin(t * 3.2) * 0.018;
    } else if (gesture === 'nod') {
      lArmX = -0.22;
      rArmX = -0.22;
      lForeX = -0.55;
      rForeX = -0.55;
      headX = 0.08 + Math.sin(t * 6.8) * 0.22;
      bodyY = Math.sin(t * 6.8) * 0.02;
    } else if (gesture === 'point') {
      rArmX = -1.32;
      rArmZ = 0.12;
      rForeX = -0.16;
      lArmX = 0.06;
      headX = -0.04;
      headY = -0.12;
    }

    const damp = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, 9, dt);
    rig.leftLeg.rotation.x = damp(rig.leftLeg.rotation.x, 0);
    rig.rightLeg.rotation.x = damp(rig.rightLeg.rotation.x, 0);
    rig.leftArm.rotation.x = damp(rig.leftArm.rotation.x, lArmX);
    rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, lArmZ);
    rig.rightArm.rotation.x = damp(rig.rightArm.rotation.x, rArmX);
    rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, rArmZ);
    if (rig.leftForearm) {
      rig.leftForearm.rotation.x = damp(rig.leftForearm.rotation.x, lForeX);
      rig.leftForearm.rotation.z = damp(rig.leftForearm.rotation.z, lForeZ);
    }
    if (rig.rightForearm) {
      rig.rightForearm.rotation.x = damp(rig.rightForearm.rotation.x, rForeX);
      rig.rightForearm.rotation.z = damp(rig.rightForearm.rotation.z, rForeZ);
    }
    rig.head.rotation.x = damp(rig.head.rotation.x, headX);
    rig.head.rotation.y = damp(rig.head.rotation.y, headY);
    rig.head.rotation.z = damp(rig.head.rotation.z, headZ);
    rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, bodyY);
    rig.bodyPivot.rotation.z = damp(rig.bodyPivot.rotation.z, bodyZ);
  }

  private updateDialogueVisuals(dt: number) {
    if (!this.activeDialogueNpcId) return;
    this.dialogueGestureElapsed += dt;
    if (this.dialogueGestureTimer > 0) {
      this.dialogueGestureTimer -= dt;
      if (this.dialogueGestureTimer <= 0 && this.activeDialogueGesture !== 'idle') {
        this.activeDialogueGesture = 'idle';
      }
    }

    const entry = this.npcEntries.find((n) => n.data.id === this.activeDialogueNpcId);
    if (entry) {
      const angle = Math.atan2(
        this.tobiPos.x - entry.mesh.position.x,
        this.tobiPos.z - entry.mesh.position.z,
      );
      entry.mesh.rotation.y = THREE.MathUtils.damp(entry.mesh.rotation.y, angle, 8, dt);
      const rig = entry.mesh.userData.rig as NPCLimbRig | undefined;
      if (rig) {
        this.applyNpcGesturePose(
          rig,
          this.activeDialogueGesture,
          this.dialogueGestureElapsed,
          dt,
        );
      }
    }

    spatialAudioManager.update(
      this.tobiPos,
      this.camYaw,
      this.timeOfDay,
      !!this.activeInteriorId,
      this.spatialNpcInputs,
    );
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);

    if (!this.paused) {
      if (this.raceManager.active) {
        const kb = this.settings.keyBindings;
        const raceState = this.raceManager.update(
          dt,
          {
            forward: !!(this.keys[kb.forward] || this.keys['ArrowUp']),
            backward: !!(this.keys[kb.backward] || this.keys['ArrowDown']),
            left: !!(this.keys[kb.left] || this.keys['ArrowLeft']),
            right: !!(this.keys[kb.right] || this.keys['ArrowRight']),
            sprint: !!(this.keys[kb.sprint] || this.shiftHeld),
          },
          this.camera
        );
        this.updateProximityAndArea(dt, raceState);
      } else {
        const timeStep = this.timeManager.step(dt, () => this.captureSnapshot());
        if (timeStep.timeStopEnded) {
          soundManager.playTimeStop(false);
        }
        if (timeStep.rewinding && timeStep.snapshotToApply) {
          this.applySnapshot(timeStep.snapshotToApply);
          this.updateCamera(dt);
          this.updateEnvironment(dt, true);
        } else {
          this.updatePlayer(dt);
          this.updateCamera(dt);
          this.updateEnvironment(dt, timeStep.freezeWorld);
        }
        this.updateProximityAndArea(dt);
      }
    } else if (this.activeDialogueNpcId) {
      this.updateDialogueVisuals(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public destroy() {
    this.disposed = true;
    this.activeDialogueNpcId = null;
    spatialAudioManager.silence();
    this.raceManager?.stopRace();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    this.container.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.container.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('resize', this.boundResize);

    this.textures.dispose();
    this.renderer.dispose();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
