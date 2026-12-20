import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { BuildingCollider, buildCity, CityHandles } from './cityBuilder';
import {
  CITY_HALF_EXTENT,
  getVehicleById,
  LANE_OFFSETS,
  ROAD_COORDS,
} from './data';
import { getSkinById } from '../../shared/catalog';
import { getMissionById } from './missions';
import { createTextureLibrary, TextureLibrary } from './textures';
import {
  CameraMode,
  GameScreen,
  GameSettings,
  HudSnapshot,
  InputState,
  MinimapEntity,
  MissionResult,
  MissionSpec,
  SkinId,
  TimeOfDay,
  VehicleId,
  VehicleSpec,
  WeatherMode,
} from './types';
import { buildVehicle, VehicleRig } from './vehicleBuilder';

// Pre-allocated math helpers for zero GC inside render loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

type CardinalDir = 0 | 1 | 2 | 3; // 0: +Z, 1: +X, 2: -Z, 3: -X
const DIR_DX = [0, 1, 0, -1];
const DIR_DZ = [1, 0, -1, 0];
const DIR_YAW = [Math.PI, -Math.PI / 2, 0, Math.PI / 2]; // car forward is local -Z

function laneOffsetVector(dir: CardinalDir, laneIndex: 0 | 1): [number, number] {
  const off = laneIndex === 0 ? LANE_OFFSETS.inner : LANE_OFFSETS.outer;
  // Right-hand side of travel direction
  if (dir === 0) return [-off, 0]; // moving +Z -> right is -X
  if (dir === 1) return [0, off]; // moving +X -> right is +Z
  if (dir === 2) return [off, 0]; // moving -Z -> right is +X
  return [0, -off]; // moving -X -> right is -Z
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function nearestRoadIndex(val: number): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ROAD_COORDS.length; i++) {
    const d = Math.abs(ROAD_COORDS[i] - val);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

interface AICar {
  rig: VehicleRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
  dir: CardinalDir;
  lane: 0 | 1;
  roadIdxX: number;
  roadIdxZ: number;
  nextIx: number;
  nextIz: number;
  steerVisual: number;
  wheelSpin: number;
  turnCooldown: number;
  maxSpeed: number;
  stunTimer: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'smoke';
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionEnd: (result: MissionResult) => void;
  onReady: () => void;
  onContextLost: (lost: boolean) => void;
}

const TRAFFIC_COLORS = [
  0x94a3b8, 0xd6d3d1, 0x334155, 0x475569, 0x1e3a5f,
  0x6b2d2c, 0x3f6212, 0xb45309, 0x52525b, 0x293845,
];

export class PoliceChaseEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: TextureLibrary;
  private city: CityHandles;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private playerRig: VehicleRig;
  private currentVehicleSpec: VehicleSpec;
  private currentMission: MissionSpec;
  private criminalRig: VehicleRig | null = null;
  private criminal: AICar | null = null;
  private traffic: AICar[] = [];

  private screen: GameScreen = 'loading';
  private settings: GameSettings;
  private cameraMode: CameraMode = 'chase';
  private sirenOn = true;
  private coins = 200;
  private currentSkinId: SkinId = 'classic';
  private engineUpgradeLevel = 0;

  // Player physics state
  private px = -60;
  private pz = 120;
  private pvx = 0;
  private pvz = 0;
  private pyaw = 0; // 0 faces -Z
  private pSpeed = 0;
  private pSteerAngle = 0;
  private pWheelSpin = 0;
  private pPitch = 0;
  private pRoll = 0;
  private pHealth = 100;

  // Pursuit state
  private pursuitProgress = 0;
  private timeLeft = 120;
  private timeTaken = 0;
  private ramHits = 0;
  private ramCooldown = 0;
  private damageFlash = 0;
  private hitLabel = '';
  private hitLabelTimer = 0;
  private twistTriggered = false;
  private twistAlertText = '';
  private twistAlertTimer = 0;
  private suspectSurgeTimer = 0;
  private suspectWeaveBoost = 0;
  private cameraShake = 0;
  private sirenAnimTime = 0;
  private showcaseAngle = 0.65;

  // Weather & particles
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainCount = 650;
  private rainActive = false;

  private sparkGeo: THREE.BufferGeometry;
  private sparkPositions: Float32Array;
  private sparkMesh: THREE.Points;
  private smokeGroup: THREE.Group;
  private smokeMeshes: THREE.Mesh[] = [];
  private particles: Particle[] = [];

  // Input state
  private input: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
    steerAxis: 0,
  };

  // Loop management
  private frameId = 0;
  private lastTime = 0;
  private hudAccumulator = 0;
  private disposed = false;
  private currentTimeOfDay: TimeOfDay = 'day';
  private currentWeather: WeatherMode = 'clear';
  private currentCamPos = new THREE.Vector3(-52, 8, 134);
  private currentLookAt = new THREE.Vector3(-60, 1, 120);
  private keydownHandler: (e: KeyboardEvent) => void;
  private keyupHandler: (e: KeyboardEvent) => void;
  private resizeHandler: () => void;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: (e: Event) => void;
  private onTogglePause?: () => void;
  private onCameraChanged?: (mode: CameraMode) => void;
  private onSirenChanged?: (on: boolean) => void;

  constructor(
    container: HTMLElement,
    initialVehicleId: VehicleId,
    initialMissionId: number,
    initialSettings: GameSettings,
    initialCoins: number,
    callbacks: EngineCallbacks,
    hooks?: {
      onTogglePause?: () => void;
      onCameraChanged?: (mode: CameraMode) => void;
      onSirenChanged?: (on: boolean) => void;
    }
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = { ...initialSettings };
    this.coins = initialCoins;
    this.currentVehicleSpec = getVehicleById(initialVehicleId);
    this.currentMission = getMissionById(initialMissionId);
    this.onTogglePause = hooks?.onTogglePause;
    this.onCameraChanged = hooks?.onCameraChanged;
    this.onSirenChanged = hooks?.onSirenChanged;

    // Detect software WebGL strictly by GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyGraphicsSettings();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x88b4dc, 0.0024);
    this.scene.fog = this.fog;

    // Procedural studio environment map for crisp vehicle paint & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 1600);
    this.camera.position.copy(this.currentCamPos);

    // 3-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xbdd7ff, 0x3b4048, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dd, 2.2);
    this.sunLight.position.set(120, 180, 90);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.graphics !== 'performance';
    this.sunLight.shadow.mapSize.width = this.settings.graphics === 'high' ? 1024 : 512;
    this.sunLight.shadow.mapSize.height = this.settings.graphics === 'high' ? 1024 : 512;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 420;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    this.rimLight.position.set(-100, 60, -110);
    this.scene.add(this.rimLight);

    // Procedural texture library & modern city
    const maxAniso = this.isSoftwareGl ? 2 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createTextureLibrary(maxAniso);
    this.city = buildCity(this.textures);
    this.scene.add(this.city.group);

    // Audio synthesizer
    this.sound = new SoundEngine();
    this.sound.setVolumes(this.settings.sfxVolume, this.settings.musicVolume, this.settings.muted);

    // Player vehicle
    this.playerRig = buildVehicle(this.textures, {
      style: this.currentVehicleSpec.bodyStyle,
      role: 'police',
      enableDynamicSirenLights: !this.isSoftwareGl,
    });
    this.scene.add(this.playerRig.root);
    this.placePlayerAtStart();

    // Rain particle sheet (LineSegments moving around camera)
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 90;
      const ry = Math.random() * 44;
      const rz = (Math.random() - 0.5) * 90;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.25;
      this.rainPositions[idx + 4] = ry - 2.3;
      this.rainPositions[idx + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Impact sparks point cloud
    this.sparkPositions = new Float32Array(60 * 3);
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.45,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparkMesh = new THREE.Points(this.sparkGeo, sparkMat);
    this.sparkMesh.frustumCulled = false;
    this.scene.add(this.sparkMesh);

    // Tire smoke sprite pool
    this.smokeGroup = new THREE.Group();
    const smokeGeo = new THREE.SphereGeometry(0.45, 6, 6);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xdbe2ea,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(smokeGeo, mat);
      m.visible = false;
      this.smokeGroup.add(m);
      this.smokeMeshes.push(m);
    }
    this.scene.add(this.smokeGroup);

    // Apply initial atmosphere & spawn ambient city traffic for live menu backdrop
    this.applyAtmosphereForMission(this.currentMission);
    this.spawnTraffic(10);

    // Event listeners
    this.keydownHandler = (e) => this.handleKey(e, true);
    this.keyupHandler = (e) => this.handleKey(e, false);
    this.resizeHandler = () => this.handleResize();
    this.contextLostHandler = (e) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.contextRestoredHandler = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);
    window.addEventListener('resize', this.resizeHandler);
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.screen = 'menu';
    this.sound.setMenuMusic(true);
    queueMicrotask(() => {
      if (!this.disposed) this.callbacks.onReady();
    });
    this.tick();
  }

  private applyGraphicsSettings(): void {
    const q = this.settings.graphics;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (q === 'performance') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'balanced') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyGraphicsSettings();
    this.sunLight.castShadow = !this.isSoftwareGl && next.graphics !== 'performance';
    this.sound.setVolumes(next.sfxVolume, next.musicVolume, next.muted);
    this.applyAtmosphereForMission(this.currentMission);
  }

  public setCoins(coins: number): void {
    this.coins = coins;
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    const isMenuMusic = screen === 'menu' || screen === 'missions' || screen === 'garage' || screen === 'settings' || screen === 'briefing';
    this.sound.setMenuMusic(isMenuMusic);
    if (screen !== 'playing') {
      this.sound.updateDriving(0.016, false, 0, 0, false, 0);
    }
    if (screen === 'menu' || screen === 'garage') {
      this.applyAtmosphereForMission(this.currentMission);
    }
    if (screen !== 'playing') {
      this.clearInputs();
    }
  }

  public setSkin(skinId: SkinId): void {
    if (this.currentSkinId === skinId) return;
    this.currentSkinId = skinId;
    this.rebuildPlayerRig();
  }

  public setEngineUpgradeLevel(level: number): void {
    this.engineUpgradeLevel = Math.max(0, Math.min(5, Math.floor(level)));
  }

  private rebuildPlayerRig(): void {
    const spec = this.currentVehicleSpec;
    const skin = getSkinById(this.currentSkinId);
    const oldPos = this.playerRig.root.position.clone();
    const oldRot = this.playerRig.root.rotation.y;
    this.scene.remove(this.playerRig.root);
    this.playerRig.dispose();

    this.playerRig = buildVehicle(this.textures, {
      style: spec.bodyStyle,
      role: 'police',
      primaryColor: skin.bodyColor,
      accentColor: skin.accentColor,
      enableDynamicSirenLights: !this.isSoftwareGl,
    });
    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.rotation.y = oldRot;
    this.scene.add(this.playerRig.root);
    this.updateHeadlightVisuals();
  }

  public selectVehicle(vehicleId: VehicleId): void {
    const spec = getVehicleById(vehicleId);
    if (spec.id === this.currentVehicleSpec.id) return;
    this.currentVehicleSpec = spec;
    this.rebuildPlayerRig();
  }

  public reviveMission(): void {
    if (this.screen !== 'gameover') return;
    this.pHealth = Math.max(this.pHealth, this.currentVehicleSpec.armor * 0.65);
    this.timeLeft = Math.max(this.timeLeft, 30);
    this.damageFlash = 0;
    this.hitLabel = 'UNIT REVIVED';
    this.hitLabelTimer = 1.6;
    this.screen = 'playing';
    this.sound.setMenuMusic(false);
    this.clearInputs();
  }

  public previewMission(missionId: number): void {
    this.currentMission = getMissionById(missionId);
    this.applyAtmosphereForMission(this.currentMission);
  }

  public startMission(missionId: number): void {
    this.sound.unlock();
    this.currentMission = getMissionById(missionId);
    this.applyAtmosphereForMission(this.currentMission);
    this.placePlayerAtStart();

    this.pHealth = this.currentVehicleSpec.armor;
    this.pursuitProgress = 0;
    this.timeLeft = this.currentMission.timeLimit;
    this.timeTaken = 0;
    this.ramHits = 0;
    this.ramCooldown = 0;
    this.damageFlash = 0;
    this.hitLabel = '';
    this.hitLabelTimer = 0;
    this.twistTriggered = false;
    this.twistAlertText = '';
    this.twistAlertTimer = 0;
    this.suspectSurgeTimer = 0;
    this.suspectWeaveBoost = 0;
    this.sirenOn = true;
    this.onSirenChanged?.(true);
    this.clearInputs();

    this.spawnTraffic(this.currentMission.trafficCount);
    this.spawnCriminal(this.currentMission);
    this.screen = 'playing';
    this.sound.setMenuMusic(false);

    // Frame camera behind player immediately for clean mission launch
    const fx = -Math.sin(this.pyaw);
    const fz = -Math.cos(this.pyaw);
    this.currentCamPos.set(this.px - fx * 11, 5.2, this.pz - fz * 11);
    this.currentLookAt.set(this.px + fx * 6, 1.3, this.pz + fz * 6);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  public setTouchInput(partial: Partial<InputState>): void {
    this.sound.unlock();
    Object.assign(this.input, partial);
  }

  public toggleSiren(): boolean {
    this.sound.unlock();
    this.sirenOn = !this.sirenOn;
    this.onSirenChanged?.(this.sirenOn);
    return this.sirenOn;
  }

  public cycleCamera(): CameraMode {
    const modes: CameraMode[] = ['chase', 'close', 'hood'];
    const idx = modes.indexOf(this.cameraMode);
    this.cameraMode = modes[(idx + 1) % modes.length];
    this.onCameraChanged?.(this.cameraMode);
    return this.cameraMode;
  }

  public unlockAudio(): void {
    this.sound.unlock();
  }

  private clearInputs(): void {
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.handbrake = false;
    this.input.steerAxis = 0;
  }

  private handleKey(e: KeyboardEvent, down: boolean): void {
    if (down) this.sound.unlock();
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      if (this.screen === 'playing') e.preventDefault();
    }

    if (k === 'w' || k === 'arrowup') this.input.forward = down;
    if (k === 's' || k === 'arrowdown') this.input.backward = down;
    if (k === 'a' || k === 'arrowleft') this.input.left = down;
    if (k === 'd' || k === 'arrowright') this.input.right = down;
    if (k === ' ') this.input.handbrake = down;

    if (down && !e.repeat && this.screen === 'playing') {
      if (k === 'h') this.toggleSiren();
      if (k === 'c') this.cycleCamera();
      if (k === 'p' || k === 'escape') this.onTogglePause?.();
    } else if (down && !e.repeat && this.screen === 'paused') {
      if (k === 'p' || k === 'escape') this.onTogglePause?.();
    }
  }

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private placePlayerAtStart(): void {
    const sp = this.currentMission.startPos;
    this.px = sp.x;
    this.pz = sp.z;
    this.pvx = 0;
    this.pvz = 0;
    this.pyaw = sp.yaw;
    this.pSpeed = 0;
    this.pSteerAngle = 0;
    this.pPitch = 0;
    this.pRoll = 0;
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.set(0, this.pyaw, 0);
    this.playerRig.bodyGroup.rotation.set(0, 0, 0);
  }

  private applyAtmosphereForMission(mission: MissionSpec): void {
    const time: TimeOfDay = this.settings.timeOverride === 'mission' ? mission.timeOfDay : this.settings.timeOverride;
    const weather: WeatherMode = this.settings.weatherOverride === 'mission' ? mission.weather : this.settings.weatherOverride;
    this.currentTimeOfDay = time;
    this.currentWeather = weather;
    this.rainActive = weather === 'rain';
    this.rainLines.visible = this.rainActive;

    this.city.applyAtmosphere(time, weather);

    if (time === 'day') {
      const sky = weather === 'rain' ? 0x6c7c8d : 0x7cb1e4;
      this.scene.background = new THREE.Color(sky);
      this.fog.color.setHex(weather === 'rain' ? 0x728294 : 0x9ec4e8);
      this.fog.density = weather === 'rain' ? 0.0042 : 0.0021;
      this.sunLight.color.setHex(weather === 'rain' ? 0xdbeafe : 0xfff5e0);
      this.sunLight.intensity = weather === 'rain' ? 1.35 : 2.3;
      this.sunLight.position.set(110, 175, 85);
      this.hemiLight.color.setHex(0xcbe2ff);
      this.hemiLight.groundColor.setHex(0x475569);
      this.hemiLight.intensity = weather === 'rain' ? 0.95 : 0.95;
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.5;
      this.renderer.toneMappingExposure = 1.04;
    } else if (time === 'sunset') {
      this.scene.background = new THREE.Color(0x52394f);
      this.fog.color.setHex(0x9e5e5e);
      this.fog.density = weather === 'rain' ? 0.0045 : 0.0028;
      this.sunLight.color.setHex(0xffb46e);
      this.sunLight.intensity = weather === 'rain' ? 1.65 : 2.5;
      this.sunLight.position.set(-140, 48, -95);
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x272738);
      this.hemiLight.intensity = 0.72;
      this.rimLight.color.setHex(0xc084fc);
      this.rimLight.intensity = 0.55;
      this.renderer.toneMappingExposure = 1.1;
    } else {
      // Night
      this.scene.background = new THREE.Color(0x0b1220);
      this.fog.color.setHex(0x10192b);
      this.fog.density = weather === 'rain' ? 0.0052 : 0.0036;
      this.sunLight.color.setHex(0x93b8f5);
      this.sunLight.intensity = 0.95;
      this.sunLight.position.set(-80, 140, 90);
      this.hemiLight.color.setHex(0x4a6fa5);
      this.hemiLight.groundColor.setHex(0x111827);
      this.hemiLight.intensity = 0.65;
      this.rimLight.color.setHex(0x3b82f6);
      this.rimLight.intensity = 0.75;
      this.renderer.toneMappingExposure = 1.18;
    }

    this.updateHeadlightVisuals();
  }

  private updateHeadlightVisuals(): void {
    const coneOpacity = this.currentTimeOfDay === 'night' ? 0.14 : this.currentTimeOfDay === 'sunset' ? 0.07 : 0.0;
    const setCones = (rig: VehicleRig) => {
      for (const cone of rig.headlightCones) {
        const mat = cone.material as THREE.MeshBasicMaterial;
        mat.opacity = coneOpacity;
        cone.visible = coneOpacity > 0.01;
      }
    };
    setCones(this.playerRig);
    if (this.criminalRig) setCones(this.criminalRig);
    for (const t of this.traffic) setCones(t.rig);
  }

  private clearTraffic(): void {
    for (const t of this.traffic) {
      this.scene.remove(t.rig.root);
      t.rig.dispose();
    }
    this.traffic = [];
  }

  private spawnTraffic(count: number): void {
    this.clearTraffic();
    const styles: Array<'sedan' | 'suv' | 'sports'> = ['sedan', 'sedan', 'suv', 'sports'];

    for (let i = 0; i < count; i++) {
      const style = styles[i % styles.length];
      const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
      const rig = buildVehicle(this.textures, { style, role: 'traffic', primaryColor: color });

      const ix = Math.floor(Math.random() * ROAD_COORDS.length);
      const iz = Math.floor(Math.random() * ROAD_COORDS.length);
      const dir = (Math.floor(Math.random() * 4)) as CardinalDir;
      const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
      const [ox, oz] = laneOffsetVector(dir, lane);

      const tDist = 20 + Math.random() * 55;
      let sx = ROAD_COORDS[ix] + ox + DIR_DX[dir] * tDist;
      let sz = ROAD_COORDS[iz] + oz + DIR_DZ[dir] * tDist;

      // Avoid spawning right on top of the player
      if (Math.hypot(sx - this.px, sz - this.pz) < 30) {
        sx = ROAD_COORDS[(ix + 2) % ROAD_COORDS.length] + ox;
        sz = ROAD_COORDS[(iz + 2) % ROAD_COORDS.length] + oz;
      }

      const nextIx = Math.max(0, Math.min(ROAD_COORDS.length - 1, ix + DIR_DX[dir]));
      const nextIz = Math.max(0, Math.min(ROAD_COORDS.length - 1, iz + DIR_DZ[dir]));

      rig.root.position.set(sx, 0, sz);
      rig.root.rotation.y = DIR_YAW[dir];
      this.scene.add(rig.root);

      this.traffic.push({
        rig,
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        yaw: DIR_YAW[dir],
        speed: 12 + Math.random() * 6,
        dir,
        lane,
        roadIdxX: ix,
        roadIdxZ: iz,
        nextIx,
        nextIz,
        steerVisual: 0,
        wheelSpin: 0,
        turnCooldown: 0,
        maxSpeed: 13 + Math.random() * 5.5,
        stunTimer: 0,
      });
    }
    this.updateHeadlightVisuals();
  }

  private spawnCriminal(mission: MissionSpec): void {
    if (this.criminalRig) {
      this.scene.remove(this.criminalRig.root);
      this.criminalRig.dispose();
      this.criminalRig = null;
      this.criminal = null;
    }

    const rig = buildVehicle(this.textures, {
      style: mission.suspectStyle,
      role: 'criminal',
      primaryColor: mission.suspectColor,
    });
    const sp = mission.startPos;
    const dir: CardinalDir = sp.dir;
    const sx = sp.suspectX;
    const sz = sp.suspectZ;

    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = DIR_YAW[dir];
    this.scene.add(rig.root);
    this.criminalRig = rig;

    this.criminal = {
      rig,
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      yaw: DIR_YAW[dir],
      speed: mission.suspectTopSpeed * 0.72,
      dir,
      lane: 0,
      roadIdxX: sp.roadIdxX,
      roadIdxZ: sp.roadIdxZ,
      nextIx: sp.nextIx,
      nextIz: sp.nextIz,
      steerVisual: 0,
      wheelSpin: 0,
      turnCooldown: 0,
      maxSpeed: mission.suspectTopSpeed,
      stunTimer: 0,
    };
    this.updateHeadlightVisuals();
  }

  private spawnSparks(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 78) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 10;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 3 + Math.random() * 6,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.25,
        kind: 'spark',
      });
    }
  }

  private spawnSmoke(x: number, z: number): void {
    if (this.particles.length > 78) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 0.6,
      y: 0.28,
      z: z + (Math.random() - 0.5) * 0.6,
      vx: (Math.random() - 0.5) * 1.2,
      vy: 1.0 + Math.random() * 0.9,
      vz: (Math.random() - 0.5) * 1.2,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.35,
      kind: 'smoke',
    });
  }

  private resolveBuildingCollision(
    x: number,
    z: number,
    radius: number
  ): { x: number; z: number; hit: boolean; nx: number; nz: number } {
    let rx = x;
    let rz = z;
    let hit = false;
    let nx = 0;
    let nz = 0;

    // Outer perimeter highway barrier
    const limit = CITY_HALF_EXTENT - radius - 1.2;
    if (rx < -limit) {
      rx = -limit;
      hit = true;
      nx = 1;
    } else if (rx > limit) {
      rx = limit;
      hit = true;
      nx = -1;
    }
    if (rz < -limit) {
      rz = -limit;
      hit = true;
      nz = 1;
    } else if (rz > limit) {
      rz = limit;
      hit = true;
      nz = -1;
    }

    const colliders: BuildingCollider[] = this.city.colliders;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx = dx / dist;
          nz = dz / dist;
          rx += nx * push;
          rz += nz * push;
        } else {
          // Inside box fallback: eject along shortest axis
          const dl = Math.abs(rx - b.minX);
          const dr = Math.abs(b.maxX - rx);
          const dt = Math.abs(rz - b.minZ);
          const db = Math.abs(b.maxZ - rz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) { rx = b.minX - radius; nx = -1; nz = 0; }
          else if (m === dr) { rx = b.maxX + radius; nx = 1; nz = 0; }
          else if (m === dt) { rz = b.minZ - radius; nx = 0; nz = -1; }
          else { rz = b.maxZ + radius; nx = 0; nz = 1; }
        }
      }
    }

    return { x: rx, z: rz, hit, nx, nz };
  }

  private stepPlayer(dt: number): number {
    const spec = this.currentVehicleSpec;
    const wetGrip = this.currentWeather === 'rain' ? 0.78 : 1.0;
    const speedBoost = 1 + this.engineUpgradeLevel * 0.05;
    const accelBoost = 1 + this.engineUpgradeLevel * 0.06;
    const handlingBoost = 1 + this.engineUpgradeLevel * 0.03;
    const effMaxSpeed = spec.maxSpeed * speedBoost;
    const effAccel = spec.acceleration * accelBoost;
    const effHandling = spec.handling * handlingBoost;

    const throttle = this.input.forward ? 1 : 0;
    const brake = this.input.backward ? 1 : 0;
    let steerInput = 0;
    if (this.input.left) steerInput += 1;
    if (this.input.right) steerInput -= 1;
    if (Math.abs(this.input.steerAxis) > 0.05) {
      steerInput = -this.input.steerAxis;
    }
    steerInput = Math.max(-1, Math.min(1, steerInput));

    // Smooth steering angle
    this.pSteerAngle = THREE.MathUtils.damp(this.pSteerAngle, steerInput * 0.52, 9.5, dt);

    // Local forward & right vectors (car forward = -Z when yaw = 0)
    const fx = -Math.sin(this.pyaw);
    const fz = -Math.cos(this.pyaw);
    const rx = Math.cos(this.pyaw);
    const rz = -Math.sin(this.pyaw);

    // Decompose velocity into forward & lateral components
    let forwardVel = this.pvx * fx + this.pvz * fz;
    let lateralVel = this.pvx * rx + this.pvz * rz;

    if (throttle > 0) {
      const accelCurve = 1.0 - Math.max(0, forwardVel) / (effMaxSpeed * 1.15);
      forwardVel += effAccel * Math.max(0.28, accelCurve) * dt;
    } else if (brake > 0) {
      if (forwardVel > 1.2) {
        forwardVel -= spec.braking * wetGrip * dt;
      } else {
        forwardVel -= effAccel * 0.58 * dt;
      }
    } else {
      // Natural rolling drag
      forwardVel *= Math.exp(-0.9 * dt);
    }

    if (this.input.handbrake) {
      forwardVel *= Math.exp(-2.3 * dt);
    }

    // Clamp top speed & reverse speed
    forwardVel = Math.max(-16, Math.min(effMaxSpeed, forwardVel));

    // Steering angular velocity
    const speedFactor = Math.min(1, Math.abs(forwardVel) / 6.5);
    const reverseSign = forwardVel >= -0.2 ? 1 : -1;
    const driftTurnBoost = this.input.handbrake ? 1.55 : 1.0;
    const highSpeedDamp = 1.0 / (1.0 + Math.abs(forwardVel) * 0.017);
    const yawRate = steerInput * 2.35 * effHandling * driftTurnBoost * speedFactor * highSpeedDamp * reverseSign;
    this.pyaw = wrapAngle(this.pyaw + yawRate * dt);

    // Recompute basis after turning
    const nfx = -Math.sin(this.pyaw);
    const nfz = -Math.cos(this.pyaw);
    const nrx = Math.cos(this.pyaw);
    const nrz = -Math.sin(this.pyaw);

    // Lateral tire grip (lower during handbrake or rain for thrilling controllable drifts!)
    const lateralGrip = (this.input.handbrake ? 2.4 : 7.8) * wetGrip;
    lateralVel *= Math.exp(-lateralGrip * dt);

    this.pvx = nfx * forwardVel + nrx * lateralVel;
    this.pvz = nfz * forwardVel + nrz * lateralVel;
    this.pSpeed = Math.hypot(this.pvx, this.pvz);

    // Integrate position
    const nextX = this.px + this.pvx * dt;
    const nextZ = this.pz + this.pvz * dt;
    const col = this.resolveBuildingCollision(nextX, nextZ, this.playerRig.halfWidth + 0.55);

    this.px = col.x;
    this.pz = col.z;

    if (col.hit) {
      const vn = this.pvx * col.nx + this.pvz * col.nz;
      if (vn < -2.2) {
        const impact = Math.min(1, Math.abs(vn) / 24);
        this.pvx -= (1.32 * vn) * col.nx;
        this.pvz -= (1.32 * vn) * col.nz;
        this.pvx *= 0.82;
        this.pvz *= 0.82;
        this.cameraShake = Math.max(this.cameraShake, impact * 0.55);
        this.sound.playCollision(impact);
        this.spawnSparks(this.px - col.nx * 1.1, 0.7, this.pz - col.nz * 1.1, 9);
        if (impact > 0.35) {
          const modeDmgMult = this.currentMission.mode === 'zero_damage' ? 1.45 : 1.0;
          const dmg = impact * 9.5 * modeDmgMult;
          this.pHealth = Math.max(0, this.pHealth - dmg);
          this.damageFlash = Math.min(1, this.damageFlash + impact * 0.8);
        }
      }
    }

    // Visual wheel spin, front steering & suspension pitch/roll
    this.pWheelSpin -= (forwardVel / 0.38) * dt;
    for (const w of this.playerRig.wheelMeshes) w.rotation.x = this.pWheelSpin;
    for (const p of this.playerRig.frontWheelPivots) p.rotation.y = this.pSteerAngle;

    const targetPitch = throttle > 0 ? -0.042 : brake > 0 && forwardVel > 2 ? 0.068 : 0;
    const targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.018 + steerInput * speedFactor * 0.048, -0.11, 0.11);
    this.pPitch = THREE.MathUtils.damp(this.pPitch, targetPitch, 8, dt);
    this.pRoll = THREE.MathUtils.damp(this.pRoll, targetRoll, 9, dt);

    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pyaw;
    this.playerRig.bodyGroup.rotation.set(this.pPitch, 0, this.pRoll);

    // Brighten brake lights when braking or handbraking
    this.playerRig.brakeMat.emissiveIntensity = brake > 0 || this.input.handbrake ? 3.2 : 0.65;

    // Tire slip & smoke particles
    const slip = Math.max(0, (Math.abs(lateralVel) - 3.2) / 9) + (this.input.handbrake && Math.abs(forwardVel) > 6 ? 0.65 : 0);
    if (slip > 0.32 && Math.random() < 0.65) {
      const backX = this.px - nfx * 1.5;
      const backZ = this.pz - nfz * 1.5;
      this.spawnSmoke(backX + nrx * 0.8, backZ + nrz * 0.8);
      this.spawnSmoke(backX - nrx * 0.8, backZ - nrz * 0.8);
    }

    return Math.min(1, slip);
  }

  private pickNextIntersection(car: AICar, evadePlayer: boolean): void {
    const candidates: CardinalDir[] = [];
    const reverseDir = ((car.dir + 2) % 4) as CardinalDir;

    for (let d = 0; d < 4; d++) {
      const cd = d as CardinalDir;
      const tx = car.roadIdxX + DIR_DX[cd];
      const tz = car.roadIdxZ + DIR_DZ[cd];
      if (tx < 0 || tx >= ROAD_COORDS.length || tz < 0 || tz >= ROAD_COORDS.length) continue;
      if (cd === reverseDir && candidates.length > 0) continue;
      candidates.push(cd);
    }

    if (candidates.length === 0) {
      // Fallback: allow reverse if stuck in corner
      const tx = car.roadIdxX + DIR_DX[reverseDir];
      const tz = car.roadIdxZ + DIR_DZ[reverseDir];
      if (tx >= 0 && tx < ROAD_COORDS.length && tz >= 0 && tz < ROAD_COORDS.length) {
        candidates.push(reverseDir);
      } else {
        return;
      }
    }

    let chosen: CardinalDir = candidates[0];
    if (evadePlayer) {
      // Pick intersection direction that maximizes escape distance from player (with slight unpredictability)
      let bestScore = -Infinity;
      for (const cd of candidates) {
        const nx = ROAD_COORDS[car.roadIdxX + DIR_DX[cd]];
        const nz = ROAD_COORDS[car.roadIdxZ + DIR_DZ[cd]];
        const distFromPlayer = Math.hypot(nx - this.px, nz - this.pz);
        const turnBonus = cd === car.dir ? 8 : 0;
        const score = distFromPlayer + turnBonus + Math.random() * 52;
        if (score > bestScore && cd !== reverseDir) {
          bestScore = score;
          chosen = cd;
        }
      }
      // Aggressively weave lanes during escape
      if (Math.random() < 0.4 + this.currentMission.suspectAggression * 0.4) {
        car.lane = car.lane === 0 ? 1 : 0;
      }
    } else {
      // Civilian prefers going straight (65%) or turning cleanly
      if (candidates.includes(car.dir) && Math.random() < 0.65) {
        chosen = car.dir;
      } else {
        const filtered = candidates.filter((c) => c !== reverseDir);
        const pool = filtered.length > 0 ? filtered : candidates;
        chosen = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    car.dir = chosen;
    car.nextIx = Math.max(0, Math.min(ROAD_COORDS.length - 1, car.roadIdxX + DIR_DX[chosen]));
    car.nextIz = Math.max(0, Math.min(ROAD_COORDS.length - 1, car.roadIdxZ + DIR_DZ[chosen]));
    car.turnCooldown = 0.85;
  }

  private stepAICar(car: AICar, dt: number, isCriminal: boolean): void {
    car.turnCooldown = Math.max(0, car.turnCooldown - dt);

    if (car.stunTimer > 0) {
      car.stunTimer -= dt;
      car.vx *= Math.exp(-3.2 * dt);
      car.vz *= Math.exp(-3.2 * dt);
      const nx = car.x + car.vx * dt;
      const nz = car.z + car.vz * dt;
      const col = this.resolveBuildingCollision(nx, nz, car.rig.halfWidth + 0.55);
      car.x = col.x;
      car.z = col.z;
      car.speed = Math.hypot(car.vx, car.vz);
      car.rig.root.position.set(car.x, 0, car.z);
      car.rig.root.rotation.y = car.yaw;
      if (car.stunTimer <= 0) {
        // Re-sync road indices smoothly
        car.roadIdxX = nearestRoadIndex(car.x);
        car.roadIdxZ = nearestRoadIndex(car.z);
        this.pickNextIntersection(car, isCriminal);
      }
      return;
    }

    const [ox, oz] = laneOffsetVector(car.dir, car.lane);
    const targetX = ROAD_COORDS[car.nextIx] + ox;
    const targetZ = ROAD_COORDS[car.nextIz] + oz;
    const dx = targetX - car.x;
    const dz = targetZ - car.z;
    const distToTarget = Math.hypot(dx, dz);

    if (distToTarget < 11.5 && car.turnCooldown <= 0) {
      car.roadIdxX = car.nextIx;
      car.roadIdxZ = car.nextIz;
      this.pickNextIntersection(car, isCriminal);
    }

    // Criminal obstacle avoidance / lane weaving when police or traffic is close
    if (isCriminal) {
      const distPlayer = Math.hypot(this.px - car.x, this.pz - car.z);
      if (distPlayer < 24 && Math.random() < dt * (1.2 + this.currentMission.suspectAggression)) {
        car.lane = car.lane === 0 ? 1 : 0;
      }
      // Check ahead traffic
      for (let i = 0; i < this.traffic.length; i++) {
        const tc = this.traffic[i];
        const tdx = tc.x - car.x;
        const tdz = tc.z - car.z;
        const d = Math.hypot(tdx, tdz);
        if (d < 18 && d > 1) {
          const forwardDot = (tdx * DIR_DX[car.dir] + tdz * DIR_DZ[car.dir]) / d;
          if (forwardDot > 0.72) {
            car.lane = car.lane === 0 ? 1 : 0;
            break;
          }
        }
      }
    }

    // Smooth steering toward target waypoint
    const desiredYaw = Math.atan2(-dx, -dz);
    const yawDiff = wrapAngle(desiredYaw - car.yaw);
    const turnRate = isCriminal ? 3.5 : 2.6;
    car.yaw = wrapAngle(car.yaw + THREE.MathUtils.clamp(yawDiff, -turnRate * dt, turnRate * dt));
    car.steerVisual = THREE.MathUtils.damp(car.steerVisual, THREE.MathUtils.clamp(yawDiff, -0.5, 0.5), 8, dt);

    // Desired speed logic
    let targetSpeed = car.maxSpeed;
    if (Math.abs(yawDiff) > 0.45) {
      targetSpeed *= 0.62;
    }

    if (isCriminal) {
      // Dynamic chase rubber-banding + suspense speed surge twist
      const distToPlayer = Math.hypot(this.px - car.x, this.pz - car.z);
      if (this.suspectSurgeTimer > 0) {
        targetSpeed *= 1.18;
      } else if (distToPlayer > 78) {
        targetSpeed *= 0.62; // Slow slightly when way ahead so player can catch back up
      } else if (distToPlayer < 22) {
        targetSpeed *= 1.06; // Floor it when police close in!
      }
      if (this.suspectWeaveBoost > 0 && Math.random() < dt * 2.2) {
        car.lane = car.lane === 0 ? 1 : 0;
      }
    } else {
      // Civilian slows down if player or another car is right in front
      const fx = -Math.sin(car.yaw);
      const fz = -Math.cos(car.yaw);
      const pdx = this.px - car.x;
      const pdz = this.pz - car.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < 13 && (pdx * fx + pdz * fz) / Math.max(pd, 0.01) > 0.72) {
        targetSpeed = 3.5;
      }
      for (let i = 0; i < this.traffic.length; i++) {
        const other = this.traffic[i];
        if (other === car) continue;
        const odx = other.x - car.x;
        const odz = other.z - car.z;
        const od = Math.hypot(odx, odz);
        if (od < 11 && (odx * fx + odz * fz) / Math.max(od, 0.01) > 0.75) {
          targetSpeed = Math.min(targetSpeed, 4.0);
        }
      }
    }

    car.speed = THREE.MathUtils.damp(car.speed, targetSpeed, isCriminal ? 2.6 : 2.2, dt);
    car.vx = -Math.sin(car.yaw) * car.speed;
    car.vz = -Math.cos(car.yaw) * car.speed;

    const nx = car.x + car.vx * dt;
    const nz = car.z + car.vz * dt;
    const col = this.resolveBuildingCollision(nx, nz, car.rig.halfWidth + 0.55);
    car.x = col.x;
    car.z = col.z;
    if (col.hit) {
      car.roadIdxX = nearestRoadIndex(car.x);
      car.roadIdxZ = nearestRoadIndex(car.z);
      this.pickNextIntersection(car, isCriminal);
      car.speed *= 0.65;
    }

    car.wheelSpin -= (car.speed / 0.38) * dt;
    for (const w of car.rig.wheelMeshes) w.rotation.x = car.wheelSpin;
    for (const p of car.rig.frontWheelPivots) p.rotation.y = car.steerVisual;

    car.rig.root.position.set(car.x, 0, car.z);
    car.rig.root.rotation.y = car.yaw;
    car.rig.brakeMat.emissiveIntensity = targetSpeed < car.speed - 2 ? 2.8 : 0.6;
  }

  private handleVehicleCollision(other: AICar, isCriminal: boolean): void {
    const dx = other.x - this.px;
    const dz = other.z - this.pz;
    const dist = Math.hypot(dx, dz);
    const minDist = this.playerRig.halfWidth + other.rig.halfWidth + 1.05;

    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      // Separate cleanly based on vehicle mass
      const massRatio = this.currentVehicleSpec.mass / (this.currentVehicleSpec.mass + 1.0);
      this.px -= nx * overlap * (1 - massRatio * 0.65);
      this.pz -= nz * overlap * (1 - massRatio * 0.65);
      other.x += nx * overlap * (massRatio * 0.85);
      other.z += nz * overlap * (massRatio * 0.85);

      const relVx = this.pvx - other.vx;
      const relVz = this.pvz - other.vz;
      const closing = relVx * nx + relVz * nz;

      if (closing > 1.2) {
        const impact = Math.min(1, closing / 26);
        const knock = Math.min(22, closing * 1.15);

        other.vx += nx * knock * (isCriminal ? 0.95 : 1.15);
        other.vz += nz * knock * (isCriminal ? 0.95 : 1.15);
        other.stunTimer = isCriminal ? 0.42 : 0.85;

        this.pvx -= nx * knock * (isCriminal ? 0.28 : 0.34);
        this.pvz -= nz * knock * (isCriminal ? 0.28 : 0.34);

        this.cameraShake = Math.max(this.cameraShake, impact * 0.72);
        this.sound.playCollision(impact);
        this.spawnSparks((this.px + other.x) * 0.5, 0.85, (this.pz + other.z) * 0.5, 14);

        if (isCriminal && this.ramCooldown <= 0) {
          const modeRamBonus = this.currentMission.mode === 'ram_blitz'
            ? 100 / Math.max(1, this.currentMission.targetRams)
            : (10 + impact * 16) / (this.currentMission.suspectDurability / 100);
          this.pursuitProgress = Math.min(100, this.pursuitProgress + modeRamBonus);
          this.ramHits++;
          this.ramCooldown = 0.85;
          this.hitLabel =
            this.currentMission.mode === 'ram_blitz'
              ? `RAM ${Math.min(this.ramHits, this.currentMission.targetRams)}/${this.currentMission.targetRams}`
              : impact > 0.55
              ? 'HEAVY RAM'
              : 'SUSPECT HIT';
          this.hitLabelTimer = 1.35;
          // Minor player damage during hard ram
          const ramSelfDmg = this.currentMission.mode === 'zero_damage' ? 6.8 : 5.2;
          this.pHealth = Math.max(0, this.pHealth - impact * ramSelfDmg);
          this.damageFlash = Math.min(1, this.damageFlash + impact * 0.45);
        } else if (!isCriminal && impact > 0.3) {
          const trafMult = this.currentMission.mode === 'zero_damage' ? 1.45 : 1.0;
          this.pHealth = Math.max(0, this.pHealth - impact * 8.5 * trafMult);
          this.damageFlash = Math.min(1, this.damageFlash + impact * 0.65);
        }
      }
    }
  }

  private updateLightbars(dt: number): void {
    this.sirenAnimTime += dt * (this.sirenOn || this.screen !== 'playing' ? 10.5 : 3.2);
    const phase = Math.floor(this.sirenAnimTime) % 4;
    const redHot = this.sirenOn || this.screen !== 'playing' ? (phase === 0 || phase === 1 ? 1 : 0.12) : 0.1;
    const blueHot = this.sirenOn || this.screen !== 'playing' ? (phase === 2 || phase === 3 ? 1 : 0.12) : 0.1;

    if (this.playerRig.redLensMat) this.playerRig.redLensMat.emissiveIntensity = redHot * 4.5;
    if (this.playerRig.blueLensMat) this.playerRig.blueLensMat.emissiveIntensity = blueHot * 4.5;
    if (this.playerRig.redGlow) (this.playerRig.redGlow.material as THREE.SpriteMaterial).opacity = redHot * 0.92;
    if (this.playerRig.blueGlow) (this.playerRig.blueGlow.material as THREE.SpriteMaterial).opacity = blueHot * 0.92;

    const ptScale = this.currentTimeOfDay === 'night' ? 32 : this.currentTimeOfDay === 'sunset' ? 18 : 6;
    if (this.playerRig.sirenPointRed) this.playerRig.sirenPointRed.intensity = redHot * ptScale;
    if (this.playerRig.sirenPointBlue) this.playerRig.sirenPointBlue.intensity = blueHot * ptScale;
  }

  private updateRainAndParticles(dt: number): void {
    if (this.rainActive) {
      const cx = this.camera.position.x;
      const cz = this.camera.position.z;
      const pos = this.rainPositions;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        let y = pos[idx + 1] - 42 * dt;
        let x = pos[idx] - 3 * dt;
        let z = pos[idx + 2];
        if (y < 0) {
          y = 34 + Math.random() * 14;
          x = cx + (Math.random() - 0.5) * 90;
          z = cz + (Math.random() - 0.5) * 90;
        }
        // Keep sheet centered near camera horizontally
        if (Math.abs(x - cx) > 48) x = cx + (Math.random() - 0.5) * 90;
        if (Math.abs(z - cz) > 48) z = cz + (Math.random() - 0.5) * 90;

        pos[idx] = x;
        pos[idx + 1] = y;
        pos[idx + 2] = z;
        pos[idx + 3] = x - 0.25;
        pos[idx + 4] = y - 2.3;
        pos[idx + 5] = z;
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Update sparks & smoke particles
    let sparkIdx = 0;
    let smokeIdx = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.kind === 'spark') {
        p.vy -= 18 * dt;
        if (sparkIdx < 60) {
          this.sparkPositions[sparkIdx * 3] = p.x;
          this.sparkPositions[sparkIdx * 3 + 1] = Math.max(0.05, p.y);
          this.sparkPositions[sparkIdx * 3 + 2] = p.z;
          sparkIdx++;
        }
      } else {
        if (smokeIdx < this.smokeMeshes.length) {
          const m = this.smokeMeshes[smokeIdx++];
          const t = p.life / p.maxLife;
          m.visible = true;
          m.position.set(p.x, p.y, p.z);
          const sc = 0.65 + t * 2.1;
          m.scale.set(sc, sc, sc);
          (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.35;
        }
      }
    }
    for (let i = sparkIdx; i < 60; i++) {
      this.sparkPositions[i * 3 + 1] = -999;
    }
    (this.sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    for (let i = smokeIdx; i < this.smokeMeshes.length; i++) {
      this.smokeMeshes[i].visible = false;
    }
  }

  private updateCamera(dt: number): void {
    // Keep shadow map tightly anchored around the active player car
    this.sunLight.target.position.set(this.px, 0, this.pz);
    if (this.currentTimeOfDay === 'sunset') {
      this.sunLight.position.set(this.px - 140, 52, this.pz - 95);
    } else if (this.currentTimeOfDay === 'night') {
      this.sunLight.position.set(this.px - 80, 140, this.pz + 90);
    } else {
      this.sunLight.position.set(this.px + 100, 165, this.pz + 80);
    }

    if (this.screen === 'menu' || this.screen === 'missions' || this.screen === 'settings' || this.screen === 'briefing') {
      this.showcaseAngle += dt * 0.22;
      const dist = 10.5;
      _targetCamPos.set(
        this.px + Math.sin(this.showcaseAngle) * dist,
        3.4 + Math.sin(this.showcaseAngle * 0.7) * 0.35,
        this.pz + Math.cos(this.showcaseAngle) * dist
      );
      _targetLookAt.set(this.px, 1.35, this.pz - 0.5);
      this.currentCamPos.lerp(_targetCamPos, 1 - Math.exp(-3.5 * dt));
      this.currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-4.5 * dt));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.screen === 'garage') {
      this.showcaseAngle += dt * 0.36;
      const dist = 7.8;
      _targetCamPos.set(
        this.px + Math.sin(this.showcaseAngle) * dist,
        2.35,
        this.pz + Math.cos(this.showcaseAngle) * dist
      );
      _targetLookAt.set(this.px, 1.1, this.pz);
      this.currentCamPos.lerp(_targetCamPos, 1 - Math.exp(-5.0 * dt));
      this.currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-6.0 * dt));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48, 5, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    // Active driving camera modes
    const fx = -Math.sin(this.pyaw);
    const fz = -Math.cos(this.pyaw);
    const rx = Math.cos(this.pyaw);
    const rz = -Math.sin(this.pyaw);
    const speedRatio = Math.min(1, this.pSpeed / this.currentVehicleSpec.maxSpeed);

    let targetFov = 62 + speedRatio * 14;

    if (this.cameraMode === 'chase') {
      const dist = 10.2 + speedRatio * 1.6;
      const height = 4.6 + speedRatio * 0.4;
      _targetCamPos.set(this.px - fx * dist, height, this.pz - fz * dist);
      _targetLookAt.set(this.px + fx * 7.5, 1.25, this.pz + fz * 7.5);
      this.currentCamPos.lerp(_targetCamPos, 1 - Math.exp(-7.2 * dt));
      this.currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-10.5 * dt));
    } else if (this.cameraMode === 'close') {
      const dist = 6.6 + speedRatio * 0.9;
      const height = 2.75;
      _targetCamPos.set(this.px - fx * dist, height, this.pz - fz * dist);
      _targetLookAt.set(this.px + fx * 10, 1.05, this.pz + fz * 10);
      this.currentCamPos.lerp(_targetCamPos, 1 - Math.exp(-9.5 * dt));
      this.currentLookAt.lerp(_targetLookAt, 1 - Math.exp(-13 * dt));
      targetFov = 68 + speedRatio * 16;
    } else {
      // First-person hood / cockpit driving camera
      const off = this.playerRig.hoodCameraOffset;
      _targetCamPos.set(
        this.px + fx * (-off.z) + rx * off.x,
        off.y + Math.sin(this.pWheelSpin * 0.12) * 0.015,
        this.pz + fz * (-off.z) + rz * off.x
      );
      _targetLookAt.set(this.px + fx * 26, off.y - 0.18, this.pz + fz * 26);
      this.currentCamPos.copy(_targetCamPos);
      this.currentLookAt.copy(_targetLookAt);
      targetFov = 72 + speedRatio * 12;
    }

    // Apply micro camera shake on collision
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 8.5, dt);
    _vec3A.set(
      (Math.random() - 0.5) * this.cameraShake,
      (Math.random() - 0.5) * this.cameraShake * 0.7,
      0
    );

    this.camera.position.copy(this.currentCamPos).add(_vec3A);
    this.camera.lookAt(this.currentLookAt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
    this.camera.updateProjectionMatrix();
  }

  private finishMission(victory: boolean, reason: 'arrested' | 'timeout' | 'wrecked'): void {
    this.screen = victory ? 'complete' : 'gameover';
    this.clearInputs();
    this.sound.updateDriving(0.016, false, 0, 0, false, 0);
    this.sound.playChime(victory);

    const baseReward = victory ? this.currentMission.rewardCoins : Math.min(40, this.ramHits * 10);
    const timeBonus = victory ? Math.round(this.timeLeft * 3) : 0;
    const ramBonus = victory ? this.ramHits * 25 : this.ramHits * 10;
    const totalEarned = baseReward + timeBonus + ramBonus;

    this.callbacks.onMissionEnd({
      victory,
      reason,
      missionId: this.currentMission.id,
      timeTaken: this.timeTaken,
      timeLeft: Math.max(0, this.timeLeft),
      baseReward,
      timeBonus,
      ramBonus,
      totalEarned,
      ramHits: this.ramHits,
      bestTime: victory ? this.timeTaken : null,
      isNewBest: false,
    });
  }

  private emitHudSnapshot(): void {
    let dist = 0;
    let status: HudSnapshot['pursuitStatus'] = 'tracking';
    let relAngle = 0;

    if (this.criminal) {
      dist = Math.hypot(this.criminal.x - this.px, this.criminal.z - this.pz);
      if (dist < 17) status = 'ramming';
      else if (dist < 30) status = 'closing';
      else if (dist < 52) status = 'tracking';
      else status = 'losing';

      // Relative angle from player heading to criminal for edge indicator arrow
      const worldAngle = Math.atan2(-(this.criminal.x - this.px), -(this.criminal.z - this.pz));
      relAngle = wrapAngle(this.pyaw - worldAngle);
    }

    const minimap: MinimapEntity[] = [
      { x: this.px, z: this.pz, yaw: this.pyaw, type: 'player' },
    ];
    if (this.criminal) {
      minimap.push({ x: this.criminal.x, z: this.criminal.z, yaw: this.criminal.yaw, type: 'criminal' });
    }
    for (let i = 0; i < this.traffic.length; i++) {
      const t = this.traffic[i];
      minimap.push({ x: t.x, z: t.z, yaw: t.yaw, type: 'traffic' });
    }

    const speedKmh = Math.round(this.pSpeed * 3.6);
    const gear = speedKmh < 3 ? 1 : Math.min(6, 1 + Math.floor(speedKmh / 34));

    this.callbacks.onHudUpdate({
      speedKmh,
      gear,
      timeLeft: Math.max(0, this.timeLeft),
      pursuitProgress: Math.round(this.pursuitProgress),
      distanceToSuspect: Math.round(dist),
      pursuitStatus: status,
      health: Math.round((this.pHealth / this.currentVehicleSpec.armor) * 100),
      sirenOn: this.sirenOn,
      cameraMode: this.cameraMode,
      coins: this.coins,
      ramHits: this.ramHits,
      mode: this.currentMission.mode,
      targetRams: this.currentMission.targetRams,
      minimap,
      suspectHeadingAngle: relAngle,
      damageFlash: this.damageFlash,
      speedBoostFlash: Math.max(0, (this.pSpeed / this.currentVehicleSpec.maxSpeed - 0.72) / 0.28),
      hitLabel: this.hitLabelTimer > 0 ? this.hitLabel : '',
      twistAlert: this.twistAlertTimer > 0 ? this.twistAlertText : '',
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      // Wait for CPU WebGL draw completion before scheduling next frame
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Update flashing rooftop lights
    this.updateLightbars(dt);

    // Animate ambient traffic in menus or during active gameplay
    if (this.screen === 'menu' || this.screen === 'missions' || this.screen === 'settings' || this.screen === 'briefing') {
      for (let i = 0; i < this.traffic.length; i++) {
        this.stepAICar(this.traffic[i], dt, false);
      }
      if (this.rainActive) this.updateRainAndParticles(dt);
    } else if (this.screen === 'playing') {
      this.ramCooldown = Math.max(0, this.ramCooldown - dt);
      this.damageFlash = THREE.MathUtils.damp(this.damageFlash, 0, 3.8, dt);
      if (this.hitLabelTimer > 0) this.hitLabelTimer -= dt;
      if (this.twistAlertTimer > 0) this.twistAlertTimer -= dt;
      if (this.suspectSurgeTimer > 0) this.suspectSurgeTimer -= dt;
      if (this.suspectWeaveBoost > 0) this.suspectWeaveBoost -= dt;

      // Mid-pursuit suspense twist trigger (~45% progress or ~45% time elapsed)
      if (
        !this.twistTriggered &&
        (this.pursuitProgress >= 42 || this.timeLeft <= this.currentMission.timeLimit * 0.55)
      ) {
        this.twistTriggered = true;
        this.twistAlertText = this.currentMission.suspenseTwist;
        this.twistAlertTimer = 5.5;
        this.sound.playAlert();
        const fx = this.currentMission.twistEffect;
        if (fx === 'speed_surge' || fx === 'backup_rush') {
          this.suspectSurgeTimer = 9.0;
        } else if (fx === 'aggressive_weave') {
          this.suspectWeaveBoost = 12.0;
        } else if (fx === 'storm_break') {
          this.rainActive = true;
          this.currentWeather = 'rain';
          this.rainLines.visible = true;
          this.city.applyAtmosphere(this.currentTimeOfDay, 'rain');
          this.fog.density = Math.max(this.fog.density, 0.0046);
        } else if (fx === 'night_blackout') {
          this.fog.density = Math.min(0.0072, this.fog.density + 0.0022);
          this.sunLight.intensity *= 0.68;
        }
      }

      const slip = this.stepPlayer(dt);

      // Update traffic & check collisions
      for (let i = 0; i < this.traffic.length; i++) {
        const t = this.traffic[i];
        this.stepAICar(t, dt, false);
        this.handleVehicleCollision(t, false);
      }

      // Update criminal pursuit AI & target indicators
      if (this.criminal) {
        this.stepAICar(this.criminal, dt, true);
        this.handleVehicleCollision(this.criminal, true);

        const rig = this.criminal.rig;
        if (rig.targetArrow) {
          rig.targetArrow.rotation.y += dt * 3.0;
          rig.targetArrow.position.y = (this.currentMission.suspectStyle === 'suv' ? 4.3 : 3.9) + Math.sin(now * 0.007) * 0.35;
        }
        if (rig.targetRing) {
          const pulse = 1 + Math.sin(now * 0.008) * 0.14;
          rig.targetRing.scale.set(pulse, pulse, 1);
        }

        // Pursuit progress gauge logic (adapted per mission mode)
        const dist = Math.hypot(this.criminal.x - this.px, this.criminal.z - this.pz);
        const durScale = this.currentMission.suspectDurability / 100;
        const mode = this.currentMission.mode;
        if (mode === 'ram_blitz') {
          // Ram blitz advances primarily via tactical hits, slight slow proximity pressure
          if (dist < 17) {
            this.pursuitProgress = Math.min(100, this.pursuitProgress + 2.2 * dt);
          }
        } else {
          const trackBoost = mode === 'shadow_track' ? 1.38 : 1.0;
          if (dist < 17) {
            this.pursuitProgress = Math.min(100, this.pursuitProgress + ((15.5 * trackBoost) / durScale) * dt);
          } else if (dist < 30) {
            this.pursuitProgress = Math.min(100, this.pursuitProgress + ((9.2 * trackBoost) / durScale) * dt);
          } else if (dist < 48) {
            this.pursuitProgress = Math.min(100, this.pursuitProgress + ((3.6 * trackBoost) / durScale) * dt);
          } else if (dist > 64) {
            this.pursuitProgress = Math.max(0, this.pursuitProgress - 3.0 * dt);
          }
        }
      }

      // Update countdown timer
      this.timeTaken += dt;
      this.timeLeft -= dt;

      // Audio feedback
      const speedNorm = this.pSpeed / this.currentVehicleSpec.maxSpeed;
      this.sound.updateDriving(dt, true, speedNorm, this.input.forward ? 1 : 0, this.sirenOn, slip);

      // Update weather & spark/smoke particles
      this.updateRainAndParticles(dt);

      // Check end-state conditions
      const ramWin =
        this.currentMission.mode === 'ram_blitz' &&
        this.currentMission.targetRams > 0 &&
        this.ramHits >= this.currentMission.targetRams;

      if (this.pursuitProgress >= 100 || ramWin) {
        this.finishMission(true, 'arrested');
      } else if (this.pHealth <= 0) {
        this.finishMission(false, 'wrecked');
      } else if (this.timeLeft <= 0) {
        this.finishMission(false, 'timeout');
      }

      this.hudAccumulator += dt;
      if (this.hudAccumulator >= 0.06) {
        this.hudAccumulator = 0;
        this.emitHudSnapshot();
      }
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.keydownHandler);
    window.removeEventListener('keyup', this.keyupHandler);
    window.removeEventListener('resize', this.resizeHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.sound.dispose();
    this.clearTraffic();
    if (this.criminalRig) this.criminalRig.dispose();
    this.playerRig.dispose();
    this.city.dispose();
    this.textures.dispose();
    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.sparkGeo.dispose();
    (this.sparkMesh.material as THREE.Material).dispose();
    this.smokeMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

// Unused pre-alloc warning guard
void _vec3B;
void _vec3C;
