import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ShipHullOptions {
  hullGlbUrl: string;
  conceptImageUrl: string;
  scale?: number;
  enableConceptOverlay?: boolean;
}

export class ShipHull {
  public group: THREE.Group;
  public realisticGroup: THREE.Group;

  // GLTF loaded model reference
  public gltfModel: THREE.Group | null = null;
  public isLoaded: boolean = false;

  private hullGlbUrl: string;
  private conceptImageUrl: string;

  // Emissive dynamic pulsing materials
  private emissiveMaterials: Array<{
    material: THREE.MeshStandardMaterial;
    baseIntensity: number;
    pulseSpeed: number;
    colorChannel: 'cyan' | 'amber' | 'green' | 'plasma' | 'brain';
  }> = [];

  // Procedural animated texture offsets
  private animatedTextures: THREE.Texture[] = [];

  // Brain & cockpit lights
  private brainPointLight!: THREE.PointLight;
  private enginePointLightStarboard!: THREE.PointLight;
  private enginePointLightPort!: THREE.PointLight;

  // Escort shuttle reference
  private escortShuttle: THREE.Group | null = null;

  // Authentic Concept Artwork Decal Group
  public decalGroup: THREE.Group = new THREE.Group();
  public isConceptOverlayEnabled: boolean = true;

  // Theme tracking
  public currentTheme: 'dark' | 'light' = 'dark';

  constructor(options: ShipHullOptions) {
    this.hullGlbUrl = options.hullGlbUrl || './models/spaceship_hull.glb';
    this.conceptImageUrl = options.conceptImageUrl || './mothership_concept_nobg.png';
    this.isConceptOverlayEnabled = options.enableConceptOverlay ?? true;

    this.group = new THREE.Group();
    this.group.name = 'Mothership_Vessel_Root';
    if (options.scale && Number.isFinite(options.scale) && options.scale !== 1) {
      this.group.scale.setScalar(options.scale);
    }

    this.realisticGroup = new THREE.Group();
    this.realisticGroup.name = 'Mothership_Realistic_PBR_Group';

    this.group.add(this.realisticGroup);
    this.realisticGroup.add(this.decalGroup);
    this.decalGroup.visible = this.isConceptOverlayEnabled;

    // Load High-Fidelity GLTF model and set up PBR materials
    this.loadGLTFSpaceshipModel();
  }

  /**
   * Helper: Creates procedural emissive neon light maps via HTML Canvas
   */
  private createNeonConduitTexture(coreColor: string, glowColor: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Dark cyber background
      ctx.fillStyle = '#050a14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Glowing multi-lane energy lines
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.3, glowColor);
      gradient.addColorStop(0.5, '#ffffff');
      gradient.addColorStop(0.7, glowColor);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 24, canvas.width, 80);

      // Pulsing node bands
      for (let x = 0; x < canvas.width; x += 64) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x + 32, 64, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    this.animatedTextures.push(tex);
    return tex;
  }

  /**
   * Helper: Creates procedural window grid texture
   */
  private createWindowGridTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Deck rows of warm amber lit windows
      for (let row = 0; row < 4; row++) {
        const y = 16 + row * 26;
        for (let col = 0; col < 32; col++) {
          const x = 12 + col * 15;
          const isLit = Math.sin(col * 13 + row * 7) > -0.2;
          ctx.fillStyle = isLit ? '#fbbf24' : '#1e293b';
          ctx.fillRect(x, y, 9, 14);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  /**
   * Loads high-fidelity GLTF spaceship model and configures PBR materials
   */
  private loadGLTFSpaceshipModel() {
    const loader = new GLTFLoader();

    // Procedural emissive textures matching color palette
    const cyanPulseMap = this.createNeonConduitTexture('rgba(0, 210, 255, 0.2)', 'rgba(0, 240, 255, 0.95)');
    const amberPulseMap = this.createNeonConduitTexture('rgba(255, 140, 0, 0.2)', 'rgba(255, 170, 0, 0.95)');
    const greenPulseMap = this.createNeonConduitTexture('rgba(16, 185, 129, 0.2)', 'rgba(0, 255, 136, 0.95)');
    const windowGridMap = this.createWindowGridTexture();

    loader.load(
      this.hullGlbUrl,
      (gltf) => {
        const model = gltf.scene;
        this.gltfModel = model;
        this.isLoaded = true;

        // Traverse imported GLTF model and enhance with high-fidelity PBR properties
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const name = mesh.name || '';
            const matName = (mesh.material as THREE.Material)?.name || '';

            // 1. Titanium Armor Plating (Bright silver-steel matching concept art)
            if (matName.includes('Titanium')) {
              mesh.material = new THREE.MeshStandardMaterial({
                name: 'PBR_Titanium_Armor',
                color: this.currentTheme === 'light' ? 0xcbd5e1 : 0x94a3b8,
                metalness: 0.78,
                roughness: 0.28,
                envMapIntensity: 1.3
              });
            }
            // 2. Machined Plate Trim
            else if (matName.includes('Plate_Trim')) {
              mesh.material = new THREE.MeshStandardMaterial({
                name: 'PBR_Plate_Trim',
                color: this.currentTheme === 'light' ? 0xe2e8f0 : 0xcbd5e1,
                metalness: 0.85,
                roughness: 0.2
              });
            }
            // 3. Gunmetal Chassis & Keel
            else if (matName.includes('Chassis') || name.includes('Keel')) {
              mesh.material = new THREE.MeshStandardMaterial({
                name: 'PBR_Chassis_Trim',
                color: this.currentTheme === 'light' ? 0x64748b : 0x475569,
                metalness: 0.75,
                roughness: 0.36
              });
            }
            // 4. Neon Cyan Conduits (Neural)
            else if (matName.includes('Neon_Cyan') || name.includes('Cyan') || name.includes('Visor')) {
              const pbrCyan = new THREE.MeshStandardMaterial({
                name: 'PBR_Neon_Cyan',
                color: 0x22d3ee,
                emissive: new THREE.Color(0x00f0ff),
                emissiveIntensity: 2.5,
                emissiveMap: cyanPulseMap,
                roughness: 0.15,
                metalness: 0.2
              });
              mesh.material = pbrCyan;
              this.emissiveMaterials.push({
                material: pbrCyan,
                baseIntensity: 2.5,
                pulseSpeed: 3.2,
                colorChannel: 'cyan'
              });
            }
            // 5. Neon Amber Conduits (Power)
            else if (matName.includes('Neon_Amber') || name.includes('Amber')) {
              const pbrAmber = new THREE.MeshStandardMaterial({
                name: 'PBR_Neon_Amber',
                color: 0xf59e0b,
                emissive: new THREE.Color(0xff8c00),
                emissiveIntensity: 2.2,
                emissiveMap: amberPulseMap,
                roughness: 0.15,
                metalness: 0.2
              });
              mesh.material = pbrAmber;
              this.emissiveMaterials.push({
                material: pbrAmber,
                baseIntensity: 2.2,
                pulseSpeed: 2.8,
                colorChannel: 'amber'
              });
            }
            // 6. Cutaway Warm Illuminated Interior Gold
            else if (matName.includes('Cutaway_Gold')) {
              mesh.material = new THREE.MeshStandardMaterial({
                name: 'PBR_Cutaway_Gold',
                color: 0xfde68a,
                emissive: new THREE.Color(0xd97706),
                emissiveIntensity: 1.35,
                roughness: 0.32,
                metalness: 0.15
              });
            }
            // 7. Neon Green Conduits (Biosphere)
            else if (matName.includes('Neon_Green') || name.includes('Green_Rib')) {
              const pbrGreen = new THREE.MeshStandardMaterial({
                name: 'PBR_Neon_Green',
                color: 0x34d399,
                emissive: new THREE.Color(0x10b981),
                emissiveIntensity: 2.2,
                emissiveMap: greenPulseMap,
                roughness: 0.2,
                metalness: 0.1
              });
              mesh.material = pbrGreen;
              this.emissiveMaterials.push({
                material: pbrGreen,
                baseIntensity: 2.2,
                pulseSpeed: 2.4,
                colorChannel: 'green'
              });
            }
            // 8. Cognitive Brain Tissue (Cyan & Pink Synapse Accents)
            else if (matName.includes('Brain_Synapse_Pink')) {
              const pbrPink = new THREE.MeshStandardMaterial({
                name: 'PBR_Brain_Pink',
                color: 0xf472b6,
                emissive: new THREE.Color(0xec4899),
                emissiveIntensity: 1.25,
                roughness: 0.3,
                metalness: 0.1
              });
              mesh.material = pbrPink;
              this.emissiveMaterials.push({
                material: pbrPink,
                baseIntensity: 1.25,
                pulseSpeed: 2.4,
                colorChannel: 'brain'
              });
            } else if (matName.includes('Brain') || name.includes('Synapse')) {
              const pbrBrain = new THREE.MeshStandardMaterial({
                name: 'PBR_Brain_Tissue',
                color: 0x38bdf8,
                emissive: new THREE.Color(0x0ea5e9),
                emissiveIntensity: 1.55,
                roughness: 0.26,
                metalness: 0.12
              });
              mesh.material = pbrBrain;
              this.emissiveMaterials.push({
                material: pbrBrain,
                baseIntensity: 1.55,
                pulseSpeed: 2.0,
                colorChannel: 'brain'
              });
            }
            // 9. Glass Canopies (Crystal-clear reflective glass without opaque blur)
            else if (matName.includes('Glass') || name.includes('Canopy')) {
              mesh.material = new THREE.MeshPhysicalMaterial({
                name: 'PBR_Glass_Transmission',
                color: matName.includes('Biosphere') ? 0xd1fae5 : 0xbae6fd,
                transparent: true,
                opacity: 0.24,
                roughness: 0.08,
                metalness: 0.15,
                clearcoat: 1.0,
                clearcoatRoughness: 0.05,
                depthWrite: false,
                side: THREE.DoubleSide
              });
            }
            // 10. Observation Window Deck Array
            else if (matName.includes('Window') || name.includes('Window')) {
              const pbrWindow = new THREE.MeshStandardMaterial({
                name: 'PBR_Window_Array',
                color: 0xfef08a,
                emissive: new THREE.Color(0xf59e0b),
                emissiveIntensity: 2.0,
                emissiveMap: windowGridMap,
                roughness: 0.2
              });
              mesh.material = pbrWindow;
            }
            // 11. Ion Engine Plasma Nozzles
            else if (matName.includes('Plasma') || name.includes('Engine') || name.includes('Exhaust')) {
              const pbrPlasma = new THREE.MeshStandardMaterial({
                name: 'PBR_Plasma_Thruster',
                color: 0x38bdf8,
                emissive: new THREE.Color(0x00d2ff),
                emissiveIntensity: 3.5,
                roughness: 0.1,
                metalness: 0.4
              });
              mesh.material = pbrPlasma;
              this.emissiveMaterials.push({
                material: pbrPlasma,
                baseIntensity: 3.5,
                pulseSpeed: 4.5,
                colorChannel: 'plasma'
              });
            }
          }
        });

        // Add Realistic Model
        this.realisticGroup.add(model);

        // Add Brain Point Light inside canopy
        this.brainPointLight = new THREE.PointLight(0x00f0ff, 2.5, 12);
        this.brainPointLight.position.set(-11.0, 1.2, 0);
        this.realisticGroup.add(this.brainPointLight);

        // Add Engine Exhaust Glow Lights
        this.enginePointLightStarboard = new THREE.PointLight(0x00d2ff, 3.0, 14);
        this.enginePointLightStarboard.position.set(16.5, 0.5, 1.5);
        this.realisticGroup.add(this.enginePointLightStarboard);

        this.enginePointLightPort = new THREE.PointLight(0x00d2ff, 3.0, 14);
        this.enginePointLightPort.position.set(16.5, 0.5, -1.5);
        this.realisticGroup.add(this.enginePointLightPort);

        // Track companion scout shuttle for hovering
        const shuttle = model.getObjectByName('Escort_Scout_Shuttle');
        if (shuttle) {
          this.escortShuttle = shuttle as THREE.Group;
        }

        // Apply authentic exterior concept art skin as subtle flanking panels
        this.addAuthenticExteriorDecals();
      },
      undefined,
      (error) => {
        console.warn('GLTF load failed, using procedural geometry fallback:', error);
      }
    );
  }

  /**
   * Adds the authentic concept artwork side plating onto the GLTF vessel with transparent background
   */
  private addAuthenticExteriorDecals() {
    if (!this.conceptImageUrl) return;
    const texLoader = new THREE.TextureLoader();
    texLoader.load(this.conceptImageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;

      // Pure transparent material with alphaTest to completely discard black space background
      const skinMatStarboard = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.22,
        roughness: 0.35,
        metalness: 0.45,
        transparent: true,
        alphaTest: 0.22, // Discard transparent pixels so no black rectangular quad or wall exists!
        depthWrite: false, // Prevent depth occluding 3D hull geometry
        side: THREE.FrontSide
      });

      const skinMatPort = skinMatStarboard.clone();

      const skinGeom = new THREE.PlaneGeometry(31.5, 9.8);

      // Starboard side (+Z facing)
      const decalStarboard = new THREE.Mesh(skinGeom, skinMatStarboard);
      decalStarboard.name = 'Decal_Starboard_Concept';
      decalStarboard.position.set(0.5, 1.3, 2.75);
      this.decalGroup.add(decalStarboard);

      // Port side (-Z facing with flipped UV so bow faces forward)
      const portGeom = skinGeom.clone();
      const uvs = portGeom.attributes.uv;
      for (let i = 0; i < uvs.count; i++) {
        uvs.setX(i, 1.0 - uvs.getX(i));
      }
      uvs.needsUpdate = true;

      const decalPort = new THREE.Mesh(portGeom, skinMatPort);
      decalPort.name = 'Decal_Port_Concept';
      decalPort.position.set(0.5, 1.3, -2.75);
      decalPort.rotation.y = Math.PI;
      this.decalGroup.add(decalPort);
    });
  }

  /**
   * Toggle or set concept overlay visibility
   */
  public setConceptOverlay(enabled: boolean) {
    this.isConceptOverlayEnabled = enabled;
    this.decalGroup.visible = enabled;
  }

  public toggleConceptOverlay(): boolean {
    this.setConceptOverlay(!this.isConceptOverlayEnabled);
    return this.isConceptOverlayEnabled;
  }

  /**
   * Adapts PBR materials and lighting for Dark vs Light theme
   */
  public setTheme(theme: 'dark' | 'light') {
    this.currentTheme = theme;

    if (!this.gltfModel) return;

    this.gltfModel.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat || !mat.name) return;

        if (mat.name === 'PBR_Titanium_Armor') {
          mat.color.setHex(theme === 'light' ? 0xcbd5e1 : 0x94a3b8);
          mat.roughness = theme === 'light' ? 0.32 : 0.28;
        } else if (mat.name === 'PBR_Plate_Trim') {
          mat.color.setHex(theme === 'light' ? 0xe2e8f0 : 0xcbd5e1);
        } else if (mat.name === 'PBR_Chassis_Trim') {
          mat.color.setHex(theme === 'light' ? 0x64748b : 0x475569);
        }

        // Adjust emissive intensities for light mode so neon remains crisp
        if (mat.emissive) {
          if (theme === 'light') {
            mat.emissiveIntensity *= 0.85;
          } else {
            mat.emissiveIntensity = 2.4;
          }
        }
      }
    });

    if (this.brainPointLight) {
      this.brainPointLight.intensity = theme === 'light' ? 1.8 : 2.5;
    }
  }

  public update(time: number) {
    // 1. Shift animated texture UV offsets to simulate glowing electrical pulses
    this.animatedTextures.forEach((tex, idx) => {
      tex.offset.x = (time * (0.35 + idx * 0.1)) % 1;
    });

    // 2. Pulse emissive neon light materials with neural heartbeat
    this.emissiveMaterials.forEach((item) => {
      const pulse = 1.0 + Math.sin(time * item.pulseSpeed) * 0.35;
      item.material.emissiveIntensity = item.baseIntensity * pulse;
    });

    // 3. Brain light pulse
    if (this.brainPointLight) {
      this.brainPointLight.intensity = (this.currentTheme === 'light' ? 1.8 : 2.5) + Math.sin(time * 3.0) * 0.6;
    }

    // 4. Subtle hover on ventral auxiliary pod
    if (this.escortShuttle) {
      this.escortShuttle.position.y = -2.25 + Math.sin(time * 1.5) * 0.08;
    }
  }
}
