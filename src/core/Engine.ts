import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { ShipHull } from '../scene/ShipHull';
import { InteriorManager, ScanLoadStatus } from '../scene/InteriorManager';
import { EYE_HEIGHT, WalkthroughDeck } from '../scene/WalkthroughDeck';
import { HotspotCoordinate, RoomData, SiteConfig } from '../types';
import { resolveAssetUrl } from '../services/assetResolver';

export type EngineViewMode = 'exterior' | 'walkthrough' | 'scan';

export interface WalkthroughState {
  x: number;
  z: number;
  yaw: number;
  currentZoneKey: string | null;
  currentZoneLabel: string | null;
  isRoom: boolean;
}

export interface EngineCallbacks {
  onRoomSelect?: (roomKey: string) => void;
  onHotspotsUpdate?: (hotspots: HotspotCoordinate[]) => void;
  onWalkthroughStateChange?: (state: WalkthroughState) => void;
  onScanStatusChange?: (status: ScanLoadStatus) => void;
}

export class Engine {
  public container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: OrbitControls;

  public shipGroup: THREE.Group;
  public hull: ShipHull;
  public interiorManager: InteriorManager;
  public walkthroughDeck: WalkthroughDeck;

  private isRunning: boolean = true;
  private animationFrameId: number = 0;
  private resizeObserver: ResizeObserver | null = null;
  private callbacks: EngineCallbacks;
  private raycaster: THREE.Raycaster;
  private pointer: THREE.Vector2;

  public selectedRoomKey: string | null = null;
  public viewMode: EngineViewMode = 'exterior';
  public currentTheme: 'dark' | 'light' = 'dark';

  private ambientLight!: THREE.AmbientLight;
  private sunBackLight!: THREE.DirectionalLight;
  private keyLight!: THREE.DirectionalLight;
  private bellyLight!: THREE.DirectionalLight;
  private starField!: THREE.Points;
  private gridHelper!: THREE.GridHelper;

  private rooms: Record<string, RoomData>;
  private config: SiteConfig;

  // Walkthrough First-Person State
  private walkYaw: number = Math.PI;
  private walkPitch: number = 0;
  private pressedKeys: Set<string> = new Set();
  private dpadState = { forward: false, backward: false, left: false, right: false };
  private walkTarget: THREE.Vector2 | null = null;
  private isDraggingWalk: boolean = false;
  private activeLookPointerId: number | null = null;
  private dragStartPos = { x: 0, y: 0 };
  private dragMoved: boolean = false;
  private lastTickTime: number = 0;
  private lastZoneEmitted: string = '';
  private lastWalkEmitTime: number = 0;
  private isWalkEntryAnimating: boolean = false;

  constructor(container: HTMLElement, config: SiteConfig, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.config = config;
    this.rooms = config.rooms;
    this.callbacks = callbacks;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-999, -999);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene & Space Backdrop
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060c18);
    this.scene.fog = new THREE.FogExp2(0x060c18, 0.008);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    this.camera.position.set(0, 3.5, 34);

    // 3. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // 4. Orbit Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 1.85;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 90;
    this.controls.target.set(0, 1.0, 0);

    // 5. Lighting Setup
    this.ambientLight = new THREE.AmbientLight(0xe2e8f0, 0.95);
    this.scene.add(this.ambientLight);

    this.sunBackLight = new THREE.DirectionalLight(0xffedd5, 2.2);
    this.sunBackLight.position.set(-18, 12, -22);
    this.scene.add(this.sunBackLight);

    this.keyLight = new THREE.DirectionalLight(0xecfeff, 1.9);
    this.keyLight.position.set(15, 25, 28);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.scene.add(this.keyLight);

    this.bellyLight = new THREE.DirectionalLight(0x0284c7, 0.65);
    this.bellyLight.position.set(0, -15, 10);
    this.scene.add(this.bellyLight);

    // 6. Stars & Grid
    this.createSpaceStars();

    this.gridHelper = new THREE.GridHelper(100, 50, 0x0284c7, 0x1e293b);
    this.gridHelper.position.y = -3.5;
    this.scene.add(this.gridHelper);

    // 7. Spaceship Exterior Hierarchy
    this.shipGroup = new THREE.Group();
    this.scene.add(this.shipGroup);

    this.hull = new ShipHull({
      hullGlbUrl: resolveAssetUrl(config.exterior.hullGlbUrl, config.hosting.assetBaseUrl),
      conceptImageUrl: resolveAssetUrl(config.exterior.conceptImageUrl, config.hosting.assetBaseUrl),
      scale: config.exterior.scale,
      enableConceptOverlay: config.exterior.enableConceptOverlay,
    });
    this.shipGroup.add(this.hull.group);

    // 8. Interior Scan Scene
    this.interiorManager = new InteriorManager();
    this.scene.add(this.interiorManager.group);

    // 9. Walkable Deck Scene
    this.walkthroughDeck = new WalkthroughDeck(config);
    this.scene.add(this.walkthroughDeck.group);

    // 10. Events & Resize
    this.bindEvents();
    this.setupResizeObserver();

    this.tick(0);
  }

  private createSpaceStars() {
    const starCount = 1500;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const colorPalette = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xfef08a),
      new THREE.Color(0xc084fc),
      new THREE.Color(0xffffff),
    ];

    for (let i = 0; i < starCount; i++) {
      const idx = i * 3;
      positions[idx] = (Math.random() - 0.5) * 320;
      positions[idx + 1] = (Math.random() - 0.5) * 260;
      positions[idx + 2] = (Math.random() - 0.5) * 320;

      const clr = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[idx] = clr.r;
      colors[idx + 1] = clr.g;
      colors[idx + 2] = clr.b;
    }

    const starsGeom = new THREE.BufferGeometry();
    starsGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starsGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starsMat = new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    this.starField = new THREE.Points(starsGeom, starsMat);
    this.scene.add(this.starField);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.viewMode !== 'walkthrough') return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.pressedKeys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.pressedKeys.delete(e.code);
  };

  private bindEvents() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    el.addEventListener('pointerdown', (e) => {
      if (this.viewMode !== 'walkthrough' || this.activeLookPointerId !== null) return;
      this.activeLookPointerId = e.pointerId;
      this.isDraggingWalk = true;
      this.dragMoved = false;
      this.dragStartPos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (
        this.viewMode !== 'walkthrough' ||
        !this.isDraggingWalk ||
        e.pointerId !== this.activeLookPointerId ||
        this.isWalkEntryAnimating
      ) {
        return;
      }
      const dx = e.clientX - this.dragStartPos.x;
      const dy = e.clientY - this.dragStartPos.y;
      if (Math.hypot(dx, dy) > 4) {
        this.dragMoved = true;
      }
      this.dragStartPos = { x: e.clientX, y: e.clientY };

      this.walkYaw -= dx * 0.0045;
      this.walkPitch = THREE.MathUtils.clamp(this.walkPitch - dy * 0.0035, -0.75, 0.75);
      this.applyWalkCameraRotation();
    });

    const endWalkLook = (e: PointerEvent, allowFloorClick: boolean) => {
      if (
        this.viewMode === 'walkthrough' &&
        this.isDraggingWalk &&
        e.pointerId === this.activeLookPointerId
      ) {
        this.isDraggingWalk = false;
        this.activeLookPointerId = null;
        if (allowFloorClick && !this.dragMoved && !this.isWalkEntryAnimating && e.target === el) {
          this.handleWalkFloorClick(e.clientX, e.clientY);
        }
      }
    };

    window.addEventListener('pointerup', (e) => endWalkLook(e, true));
    window.addEventListener('pointercancel', (e) => endWalkLook(e, false));
  }

  private handleWalkFloorClick(clientX: number, clientY: number) {
    const el = this.renderer.domElement;
    const rect = el.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.walkthroughDeck.floorMeshes, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      if (this.walkthroughDeck.isPointWalkable(pt.x, pt.z, 0.25)) {
        this.walkTarget = new THREE.Vector2(pt.x, pt.z);
      }
    }
  }

  private applyWalkCameraRotation() {
    const euler = new THREE.Euler(this.walkPitch, this.walkYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  private setupResizeObserver() {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          this.camera.aspect = width / height;
          this.camera.updateProjectionMatrix();
          this.renderer.setSize(width, height);
        }
      }
    });
    this.resizeObserver.observe(this.container);
  }

  public selectRoom(key: string | null) {
    this.selectedRoomKey = key;

    if (key && this.rooms[key] && this.viewMode === 'exterior') {
      const room = this.rooms[key];
      const targetPos = new THREE.Vector3(room.pos.x, room.pos.y, room.pos.z).applyMatrix4(
        this.shipGroup.matrixWorld
      );

      gsap.to(this.controls.target, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 1.0,
        ease: 'power2.out',
      });
    }
  }

  public updateConfig(nextConfig: SiteConfig) {
    this.config = nextConfig;
    this.rooms = nextConfig.rooms;
    this.walkthroughDeck.rebuild(nextConfig);

    if (this.selectedRoomKey && !this.rooms[this.selectedRoomKey]) {
      this.selectedRoomKey = null;
    }
    this.hull.setConceptOverlay(nextConfig.exterior.enableConceptOverlay);
    if (nextConfig.exterior.scale && Number.isFinite(nextConfig.exterior.scale)) {
      this.hull.group.scale.setScalar(nextConfig.exterior.scale);
    }
  }

  // =========================================================================
  // WALKTHROUGH MODE (ENTER THROUGH KIÇ DOOR & EXPLORE ALL 11 ROOMS)
  // =========================================================================
  public enterWalkthroughFromDoor() {
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);

    this.viewMode = 'walkthrough';
    this.shipGroup.visible = false;
    this.interiorManager.clear();
    this.walkthroughDeck.group.visible = true;
    this.gridHelper.visible = false;
    if (this.starField) this.starField.visible = true;
    this.scene.background = new THREE.Color(0x050a14);
    this.scene.fog = new THREE.FogExp2(0x050a14, 0.004);
    this.controls.enabled = false;
    this.walkTarget = null;
    this.activeLookPointerId = null;
    this.isDraggingWalk = false;
    this.pressedKeys.clear();

    const seq = this.walkthroughDeck.getEntranceSequence();
    this.walkYaw = seq.yaw;
    this.walkPitch = -0.02;
    this.camera.position.set(seq.startX, EYE_HEIGHT, seq.startZ);
    this.applyWalkCameraRotation();
    this.camera.fov = 64;
    this.camera.updateProjectionMatrix();

    this.isWalkEntryAnimating = true;
    gsap.to(this.camera.position, {
      x: seq.endX,
      y: EYE_HEIGHT,
      z: seq.endZ,
      duration: 1.5,
      ease: 'power2.inOut',
      onComplete: () => {
        this.isWalkEntryAnimating = false;
        this.emitWalkthroughState(true);
      },
    });
    this.emitWalkthroughState(true);
  }

  public teleportWalkthroughToRoom(roomKey: string) {
    const spawn = this.walkthroughDeck.getRoomSpawn(roomKey);
    if (!spawn) return;

    if (this.viewMode !== 'walkthrough') {
      this.viewMode = 'walkthrough';
      this.shipGroup.visible = false;
      this.interiorManager.clear();
      this.walkthroughDeck.group.visible = true;
      this.gridHelper.visible = false;
      if (this.starField) this.starField.visible = true;
      this.scene.background = new THREE.Color(0x050a14);
      this.scene.fog = new THREE.FogExp2(0x050a14, 0.004);
      this.controls.enabled = false;
      this.camera.fov = 64;
      this.camera.updateProjectionMatrix();
    }

    this.walkTarget = null;
    this.walkYaw = spawn.yaw;
    this.walkPitch = -0.04;
    this.applyWalkCameraRotation();

    gsap.to(this.camera.position, {
      x: spawn.x,
      y: EYE_HEIGHT,
      z: spawn.z,
      duration: 0.75,
      ease: 'power2.out',
      onComplete: () => this.emitWalkthroughState(true),
    });
  }

  public setWalkInput(dir: 'forward' | 'backward' | 'left' | 'right', active: boolean) {
    this.dpadState[dir] = active;
    if (active) this.walkTarget = null;
  }

  public exitWalkthrough() {
    this.isWalkEntryAnimating = false;
    this.walkTarget = null;
    this.activeLookPointerId = null;
    this.isDraggingWalk = false;
    this.pressedKeys.clear();
    this.dpadState = { forward: false, backward: false, left: false, right: false };
    this.walkthroughDeck.group.visible = false;

    this.viewMode = 'exterior';
    this.shipGroup.visible = true;
    this.gridHelper.visible = true;
    this.controls.enabled = true;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 90;
    this.controls.maxPolarAngle = Math.PI / 1.85;
    this.camera.fov = 42;
    this.camera.updateProjectionMatrix();
    this.setTheme(this.currentTheme);
    this.resetCameraView();
  }

  private emitWalkthroughState(force = false) {
    if (!this.callbacks.onWalkthroughStateChange) return;
    const zone = this.walkthroughDeck.detectCurrentZone(this.camera.position.x, this.camera.position.z);
    const zoneKey = zone?.key || '';
    const now = performance.now();
    if (!force && zoneKey === this.lastZoneEmitted && now - this.lastWalkEmitTime < 120) {
      return;
    }
    this.lastZoneEmitted = zoneKey;
    this.lastWalkEmitTime = now;

    const bp = this.walkthroughDeck.toBlueprintCoords(this.camera.position.x, this.camera.position.z);
    this.callbacks.onWalkthroughStateChange({
      x: bp.x,
      z: bp.z,
      yaw: this.walkYaw,
      currentZoneKey: zone?.key || null,
      currentZoneLabel: zone?.label || null,
      isRoom: zone?.isRoom || false,
    });
  }

  // =========================================================================
  // INTERIOR SCAN VIEWER (GLB + DRACO, 360 PANORAMA, EMBED, PROCEDURAL)
  // =========================================================================
  public enterRoomInterior(key: string) {
    const room = this.rooms[key];
    if (!room) return;

    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);

    this.viewMode = 'scan';
    this.selectedRoomKey = key;
    this.shipGroup.visible = false;
    this.walkthroughDeck.group.visible = false;
    this.gridHelper.visible = false;

    const mode = this.interiorManager.buildRoomInterior(
      room,
      this.config.hosting.assetBaseUrl,
      this.callbacks.onScanStatusChange
    );

    if (mode === 'embed') {
      this.controls.enabled = false;
      return;
    }

    this.controls.enabled = true;

    if (mode === 'panorama360') {
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(0, 0, 0.12);
      this.controls.target.set(0, 0, 0);
      this.controls.minDistance = 0.05;
      this.controls.maxDistance = 2.0;
      this.controls.maxPolarAngle = Math.PI;
      this.controls.update();
    } else {
      this.camera.fov = 48;
      this.camera.updateProjectionMatrix();
      this.controls.minDistance = 1.5;
      this.controls.maxDistance = 24;
      this.controls.maxPolarAngle = Math.PI / 1.85;
      gsap.to(this.camera.position, {
        x: 0,
        y: 2.8,
        z: 8.2,
        duration: 1.1,
        ease: 'power2.inOut',
      });
      gsap.to(this.controls.target, {
        x: 0,
        y: 1.4,
        z: 0,
        duration: 1.1,
        ease: 'power2.inOut',
      });
    }
  }

  public exitRoomInterior(returnToWalkthrough = false) {
    this.interiorManager.clear();

    if (returnToWalkthrough && this.selectedRoomKey) {
      this.teleportWalkthroughToRoom(this.selectedRoomKey);
      return;
    }

    this.viewMode = 'exterior';
    this.shipGroup.visible = true;
    this.gridHelper.visible = true;
    this.controls.enabled = true;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 90;
    this.controls.maxPolarAngle = Math.PI / 1.85;
    this.camera.fov = 42;
    this.camera.updateProjectionMatrix();
    this.setTheme(this.currentTheme);
    this.resetCameraView();
  }

  public resetCameraView() {
    gsap.to(this.camera.position, {
      x: 0,
      y: 3.5,
      z: 34,
      duration: 1.2,
      ease: 'power2.out',
    });
    gsap.to(this.controls.target, {
      x: 0,
      y: 1.0,
      z: 0,
      duration: 1.2,
      ease: 'power2.out',
    });
  }

  public setConceptProfileView() {
    gsap.to(this.camera.position, {
      x: -0.5,
      y: 1.6,
      z: 32,
      duration: 1.2,
      ease: 'power2.out',
    });
    gsap.to(this.controls.target, {
      x: -0.5,
      y: 1.0,
      z: 0,
      duration: 1.2,
      ease: 'power2.out',
    });
  }

  public toggleConceptOverlay(): boolean {
    return this.hull.toggleConceptOverlay();
  }

  public setConceptOverlay(enabled: boolean) {
    this.hull.setConceptOverlay(enabled);
  }

  private updateHotspotPositions() {
    if (!this.callbacks.onHotspotsUpdate) return;

    if (this.viewMode !== 'exterior') {
      this.callbacks.onHotspotsUpdate([]);
      return;
    }

    const tempV = new THREE.Vector3();
    const hotspots: HotspotCoordinate[] = [];
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    Object.keys(this.rooms).forEach((key) => {
      const room = this.rooms[key];
      if (!room || room.visible === false) return;

      tempV.set(room.pos.x, room.pos.y + room.size.y / 2 + 0.6, room.pos.z);
      tempV.applyMatrix4(this.shipGroup.matrixWorld);
      tempV.project(this.camera);

      const x = (tempV.x * 0.5 + 0.5) * width;
      const y = (tempV.y * -0.5 + 0.5) * height;

      hotspots.push({
        key,
        x,
        y,
        visible: tempV.z <= 1,
      });
    });

    this.callbacks.onHotspotsUpdate(hotspots);
  }

  public setTheme(theme: 'dark' | 'light') {
    this.currentTheme = theme;

    if (theme === 'light') {
      this.scene.background = new THREE.Color(0xe2e8f0);
      this.scene.fog = new THREE.FogExp2(0xe2e8f0, 0.005);
      if (this.starField) this.starField.visible = false;

      if (this.ambientLight) {
        this.ambientLight.color.setHex(0xffffff);
        this.ambientLight.intensity = 1.45;
      }
      if (this.sunBackLight) {
        this.sunBackLight.color.setHex(0xfff7ed);
        this.sunBackLight.intensity = 1.8;
      }
      if (this.keyLight) {
        this.keyLight.color.setHex(0xffffff);
        this.keyLight.intensity = 2.2;
      }
      if (this.bellyLight) {
        this.bellyLight.color.setHex(0x94a3b8);
        this.bellyLight.intensity = 0.9;
      }
      if (this.gridHelper) {
        (this.gridHelper.material as THREE.Material).opacity = 0.25;
      }
      this.renderer.toneMappingExposure = 1.05;
    } else {
      this.scene.background = new THREE.Color(0x060c18);
      this.scene.fog = new THREE.FogExp2(0x060c18, 0.008);
      if (this.starField) this.starField.visible = true;

      if (this.ambientLight) {
        this.ambientLight.color.setHex(0xe2e8f0);
        this.ambientLight.intensity = 0.95;
      }
      if (this.sunBackLight) {
        this.sunBackLight.color.setHex(0xffedd5);
        this.sunBackLight.intensity = 2.2;
      }
      if (this.keyLight) {
        this.keyLight.color.setHex(0xecfeff);
        this.keyLight.intensity = 1.9;
      }
      if (this.bellyLight) {
        this.bellyLight.color.setHex(0x0284c7);
        this.bellyLight.intensity = 0.65;
      }
      if (this.gridHelper) {
        (this.gridHelper.material as THREE.Material).opacity = 0.45;
      }
      this.renderer.toneMappingExposure = 1.15;
    }

    if (this.hull) {
      this.hull.setTheme(theme);
    }
  }

  private updateWalkthroughMovement(dt: number) {
    if (this.viewMode !== 'walkthrough' || this.isWalkEntryAnimating) return;

    const speed = 5.6;
    let moveForward = 0;
    let moveRight = 0;

    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp') || this.dpadState.forward) {
      moveForward += 1;
    }
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown') || this.dpadState.backward) {
      moveForward -= 1;
    }
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight') || this.dpadState.right) {
      moveRight += 1;
    }
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft') || this.dpadState.left) {
      moveRight -= 1;
    }

    let moved = false;

    if (moveForward !== 0 || moveRight !== 0) {
      this.walkTarget = null;
      const forwardX = -Math.sin(this.walkYaw);
      const forwardZ = -Math.cos(this.walkYaw);
      const rightX = Math.cos(this.walkYaw);
      const rightZ = -Math.sin(this.walkYaw);

      let dx = forwardX * moveForward + rightX * moveRight;
      let dz = forwardZ * moveForward + rightZ * moveRight;
      const len = Math.hypot(dx, dz) || 1;
      dx = (dx / len) * speed * dt;
      dz = (dz / len) * speed * dt;

      const clamped = this.walkthroughDeck.clampMove(
        this.camera.position.x,
        this.camera.position.z,
        this.camera.position.x + dx,
        this.camera.position.z + dz
      );
      if (clamped.x !== this.camera.position.x || clamped.z !== this.camera.position.z) {
        this.camera.position.x = clamped.x;
        this.camera.position.z = clamped.z;
        moved = true;
      }
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.camera.position.x;
      const dz = this.walkTarget.y - this.camera.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.2) {
        this.walkTarget = null;
      } else {
        const step = Math.min(dist, speed * dt);
        const clamped = this.walkthroughDeck.clampMove(
          this.camera.position.x,
          this.camera.position.z,
          this.camera.position.x + (dx / dist) * step,
          this.camera.position.z + (dz / dist) * step
        );
        if (clamped.x === this.camera.position.x && clamped.z === this.camera.position.z) {
          this.walkTarget = null;
        } else {
          this.camera.position.x = clamped.x;
          this.camera.position.z = clamped.z;
          moved = true;
        }
      }
    }

    if (moved) {
      this.emitWalkthroughState(false);
    }
  }

  private tick = (time: number = 0) => {
    if (!this.isRunning) return;

    const dt = this.lastTickTime ? Math.min(0.05, (time - this.lastTickTime) / 1000) : 0.016;
    this.lastTickTime = time;

    if (this.viewMode === 'walkthrough') {
      this.updateWalkthroughMovement(dt);
    } else if (this.controls.enabled) {
      this.controls.update();
    }

    if (this.shipGroup && this.viewMode === 'exterior' && !this.selectedRoomKey) {
      this.shipGroup.rotation.y = Math.sin(time * 0.0003) * 0.04;
      this.shipGroup.position.y = Math.sin(time * 0.0008) * 0.18;
    }

    this.hull.update(time * 0.001);
    this.interiorManager.update(time * 0.001);

    this.updateHotspotPositions();

    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  public destroy() {
    this.isRunning = false;
    cancelAnimationFrame(this.animationFrameId);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    this.walkthroughDeck.dispose();
    this.interiorManager.clear();
    this.controls.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement && this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
