import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { InteriorScanMode, RoomData } from '../types';
import { parseHexColor } from '../utils/color';
import { resolveAssetUrl } from '../services/assetResolver';

export interface ScanLoadStatus {
  state: 'idle' | 'loading' | 'ready' | 'error';
  mode: InteriorScanMode;
  progress: number;
  message?: string;
}

export class InteriorManager {
  public group: THREE.Group;
  private animatedProps: Array<(time: number) => void> = [];
  private disposableTextures: THREE.Texture[] = [];
  private dracoLoader: DRACOLoader | null = null;
  private activeLoadToken = 0;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'InteriorGroup';
    this.group.visible = false;
  }

  public buildRoomInterior(
    room: RoomData,
    assetBaseUrl = '',
    onStatus?: (status: ScanLoadStatus) => void
  ): InteriorScanMode {
    const token = ++this.activeLoadToken;
    this.clear(false);
    this.group.visible = true;

    const scanMode: InteriorScanMode = room.scan?.mode || 'procedural';

    if (scanMode === 'embed' && room.scan?.embedUrl?.trim()) {
      this.group.visible = false;
      onStatus?.({ state: 'ready', mode: 'embed', progress: 100 });
      return 'embed';
    }

    if (scanMode === 'panorama360' && room.scan?.panoramaUrl?.trim()) {
      const panoUrl = resolveAssetUrl(room.scan.panoramaUrl, assetBaseUrl);
      onStatus?.({
        state: 'loading',
        mode: 'panorama360',
        progress: 15,
        message: '360° Panorama yükleniyor...',
      });

      const texLoader = new THREE.TextureLoader();
      texLoader.setCrossOrigin('anonymous');
      texLoader.load(
        panoUrl,
        (tex) => {
          if (token !== this.activeLoadToken) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          this.disposableTextures.push(tex);

          const sphereGeom = new THREE.SphereGeometry(50, 64, 40);
          sphereGeom.scale(-1, 1, 1); // Flip horizontally so interior panorama is never mirrored
          const sphereMat = new THREE.MeshBasicMaterial({ map: tex });
          const sphere = new THREE.Mesh(sphereGeom, sphereMat);
          const yawRad = THREE.MathUtils.degToRad(room.scan?.initialYaw || 0);
          sphere.rotation.y = yawRad;
          this.group.add(sphere);

          onStatus?.({ state: 'ready', mode: 'panorama360', progress: 100 });
        },
        (xhr) => {
          if (token !== this.activeLoadToken) return;
          if (xhr.total > 0) {
            const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 100));
            onStatus?.({
              state: 'loading',
              mode: 'panorama360',
              progress: pct,
              message: `360° Panorama indiriliyor (%${pct})...`,
            });
          }
        },
        () => {
          if (token !== this.activeLoadToken) return;
          onStatus?.({
            state: 'error',
            mode: 'panorama360',
            progress: 0,
            message: `360° panorama yüklenemedi (${panoUrl}). Yedek 3D simülasyon açıldı.`,
          });
          this.buildProceduralRoom(room);
        }
      );
      return 'panorama360';
    }

    if (scanMode === 'glb' && room.scan?.glbUrl?.trim()) {
      const glbUrl = resolveAssetUrl(room.scan.glbUrl, assetBaseUrl);
      onStatus?.({
        state: 'loading',
        mode: 'glb',
        progress: 10,
        message: '3D Mekan Taraması (.glb) yükleniyor...',
      });

      // Add clean studio lighting for scanned photogrammetry / LiDAR meshes
      const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.8);
      this.group.add(hemi);
      const dirA = new THREE.DirectionalLight(0xffffff, 1.35);
      dirA.position.set(8, 14, 10);
      this.group.add(dirA);
      const dirB = new THREE.DirectionalLight(0xe0f2fe, 0.85);
      dirB.position.set(-10, 10, -8);
      this.group.add(dirB);

      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(resolveAssetUrl('draco/', assetBaseUrl));
      this.dracoLoader = dracoLoader;

      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);

      loader.load(
        glbUrl,
        (gltf) => {
          if (token !== this.activeLoadToken) return;
          const model = gltf.scene;

          // Center scan at origin & normalize scale cleanly
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const userScale = room.scan?.scale && room.scan.scale > 0 ? room.scan.scale : 1;
          const normScale = (10 / maxDim) * userScale;

          model.scale.setScalar(normScale);
          model.position.set(
            -center.x * normScale,
            -box.min.y * normScale,
            -center.z * normScale
          );

          this.group.add(model);
          onStatus?.({ state: 'ready', mode: 'glb', progress: 100 });
        },
        (xhr) => {
          if (token !== this.activeLoadToken) return;
          if (xhr.total > 0) {
            const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 100));
            onStatus?.({
              state: 'loading',
              mode: 'glb',
              progress: pct,
              message: `3D Tarama indiriliyor (%${pct})...`,
            });
          }
        },
        () => {
          if (token !== this.activeLoadToken) return;
          onStatus?.({
            state: 'error',
            mode: 'glb',
            progress: 0,
            message: `3D Tarama yüklenemedi (${glbUrl}). Yedek 3D simülasyon açıldı.`,
          });
          this.buildProceduralRoom(room);
        }
      );
      return 'glb';
    }

    // Default procedural 3D room simulation
    this.buildProceduralRoom(room);
    onStatus?.({ state: 'ready', mode: 'procedural', progress: 100 });
    return 'procedural';
  }

  private buildProceduralRoom(room: RoomData) {
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 1.1);
    this.group.add(hemi);

    const roomBoxGeom = new THREE.BoxGeometry(11, 5, 9);
    const roomBoxMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      side: THREE.BackSide,
      roughness: 0.6,
    });
    const roomShell = new THREE.Mesh(roomBoxGeom, roomBoxMat);
    roomShell.position.set(0, 2.5, 0);
    this.group.add(roomShell);

    const roomLight = new THREE.PointLight(parseHexColor(room.color), 3.5, 18);
    roomLight.position.set(0, 4.2, 0);
    this.group.add(roomLight);

    if (room.type === 'makine') {
      const coreGeom = new THREE.SphereGeometry(1.6, 32, 32);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
      });
      const core = new THREE.Mesh(coreGeom, coreMat);
      core.position.set(0, 2.2, 0);
      this.group.add(core);

      const ringGeom = new THREE.TorusGeometry(2.4, 0.12, 16, 100);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 2.2, 0);
      this.group.add(ring);

      this.animatedProps.push((time) => {
        ring.rotation.z = time * 2;
        ring.rotation.x = Math.PI / 2 + Math.sin(time) * 0.2;
        core.scale.setScalar(1 + Math.sin(time * 6) * 0.08);
      });
    } else if (room.type === 'seyir') {
      const winGeom = new THREE.PlaneGeometry(9, 4);
      const winMat = new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const windowPane = new THREE.Mesh(winGeom, winMat);
      windowPane.position.set(0, 2.5, -4.4);
      this.group.add(windowPane);

      for (let x = -2.5; x <= 2.5; x += 2.5) {
        const chair = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.8, 1.2),
          new THREE.MeshStandardMaterial({ color: 0x334155 })
        );
        chair.position.set(x, 0.4, -1.8);
        this.group.add(chair);
      }
    } else if (room.type === 'kopru' || room.type === 'sinif') {
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.4, 0.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
      );
      table.position.set(0, 0.8, 0);
      this.group.add(table);

      const holo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 2.2, 16),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          wireframe: true,
          transparent: true,
          opacity: 0.75,
        })
      );
      holo.position.set(0, 2.0, 0);
      this.group.add(holo);

      this.animatedProps.push((time) => {
        holo.rotation.y = time * 0.8;
      });
    } else if (room.type === 'hangar') {
      const dock = new THREE.Mesh(
        new THREE.BoxGeometry(6, 0.2, 5),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 })
      );
      dock.position.set(0, 0.1, 0);
      this.group.add(dock);

      const craftGeo = new THREE.ConeGeometry(1.4, 3.2, 4);
      craftGeo.rotateX(-Math.PI / 2);
      const craft = new THREE.Mesh(
        craftGeo,
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.9 })
      );
      craft.position.set(0, 1.2, 0);
      this.group.add(craft);
    } else if (room.type === 'kosk') {
      const tableGeom = new THREE.TorusGeometry(2.0, 0.35, 12, 32, Math.PI * 1.4);
      tableGeom.rotateX(Math.PI / 2);
      const table = new THREE.Mesh(
        tableGeom,
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 })
      );
      table.position.set(0, 0.85, 0);
      this.group.add(table);

      const domeLight = new THREE.PointLight(0xf59e0b, 2.2, 14);
      domeLight.position.set(0, 3.6, 0);
      this.group.add(domeLight);

      const centerOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 1),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true })
      );
      centerOrb.position.set(0, 1.8, 0);
      this.group.add(centerOrb);

      this.animatedProps.push((time) => {
        centerOrb.rotation.y = time * 0.9;
      });
    } else if (room.type === 'kafe') {
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(6, 1.1, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      counter.position.set(0, 0.55, -2);
      this.group.add(counter);

      const plant = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.3, 0.8),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      plant.position.set(0, 1.25, -2);
      this.group.add(plant);
    } else {
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 1, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      desk.position.set(0, 0.5, -2);
      this.group.add(desk);
    }
  }

  public clear(incrementToken = true) {
    if (incrementToken) {
      this.activeLoadToken++;
    }
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      });
      this.group.remove(child);
    }
    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableTextures = [];

    if (this.dracoLoader) {
      this.dracoLoader.dispose();
      this.dracoLoader = null;
    }

    this.animatedProps = [];
    this.group.visible = false;
  }

  public update(time: number) {
    this.animatedProps.forEach((fn) => fn(time));
  }
}
