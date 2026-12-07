import * as THREE from 'three';
import { DoorConnection, RoomData, SiteConfig } from '../types';
import { parseHexColor } from '../utils/color';

export const WALK_SCALE = 1.9;
export const CEIL_HEIGHT = 3.4;
export const EYE_HEIGHT = 1.65;

interface WalkRect {
  key: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isRoom: boolean;
}

interface WallOpening {
  x: number; // world meters
  z: number; // world meters
  label: string;
  kind: 'door' | 'window';
  width: number;
  sillY: number;
  headY: number;
}

export class WalkthroughDeck {
  public group: THREE.Group;
  public floorMeshes: THREE.Mesh[] = [];
  private walkableRects: WalkRect[] = [];
  private roomRects: WalkRect[] = [];
  private disposableTextures: THREE.Texture[] = [];
  private config: SiteConfig;

  constructor(config: SiteConfig) {
    this.group = new THREE.Group();
    this.group.name = 'WalkthroughDeckGroup';
    this.group.visible = false;
    this.config = config;
    this.build(config);
  }

  public rebuild(config: SiteConfig) {
    this.dispose();
    this.config = config;
    this.build(config);
  }

  private makeSignTexture(title: string, subtitle: string, accentHex = '#38bdf8'): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

      ctx.fillStyle = accentHex;
      ctx.fillRect(4, 4, 8, canvas.height - 8);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 30px "Space Grotesk", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title.slice(0, 24), canvas.width / 2, subtitle ? 48 : 64);

      if (subtitle) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 19px Inter, sans-serif';
        ctx.fillText(subtitle.slice(0, 34), canvas.width / 2, 90);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposableTextures.push(tex);
    return tex;
  }

  private createDoubleSidedSign(
    title: string,
    subtitle: string,
    accentHex: string,
    width: number,
    height: number
  ): THREE.Group {
    const tex = this.makeSignTexture(title, subtitle, accentHex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
    const grp = new THREE.Group();

    const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    front.position.z = 0.015;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    back.position.z = -0.015;
    back.rotation.y = Math.PI;

    grp.add(front, back);
    return grp;
  }

  private collectOpenings(config: SiteConfig): WallOpening[] {
    const openings: WallOpening[] = [];
    const pushUniqueDoor = (bx: number, bz: number, label: string) => {
      const wx = bx * WALK_SCALE;
      const wz = bz * WALK_SCALE;
      if (!openings.some((o) => Math.hypot(o.x - wx, o.z - wz) < 1.0)) {
        openings.push({
          x: wx,
          z: wz,
          label,
          kind: 'door',
          width: 2.3,
          sillY: 0,
          headY: 2.65,
        });
      }
    };

    config.doorConnections.forEach((conn: DoorConnection) => {
      if (conn.pos) {
        pushUniqueDoor(conn.pos.x, conn.pos.z, conn.label || 'Geçiş');
      } else {
        const r1 = config.rooms[conn.from];
        const r2 = config.rooms[conn.to];
        if (r1 && r2) {
          pushUniqueDoor((r1.pos.x + r2.pos.x) / 2, (r1.pos.z + r2.pos.z) / 2, conn.label || 'Geçiş');
        }
      }
    });

    // Kıç Giriş Koridoru side doors into Hangar and Köprü (NO door between Hangar and Köprü!)
    if (config.rooms.hangar) {
      pushUniqueDoor(4.2, -2.8, 'Hangar Girişi');
    }
    if (config.rooms.kopru) {
      pushUniqueDoor(4.2, -0.2, 'Köprü Girişi');
    }

    // White-framed window between Kiler (z=3.0) and Keşif Güvertesi (z=3.0) at x=2.5
    if (config.rooms.kiler && config.rooms.kesif_guvertesi) {
      openings.push({
        x: 2.5 * WALK_SCALE,
        z: 3.0 * WALK_SCALE,
        label: 'Kiler Penceresi',
        kind: 'window',
        width: 2.3,
        sillY: 1.05,
        headY: 2.35,
      });
    }

    return openings;
  }

  private build(config: SiteConfig) {
    const openings = this.collectOpenings(config);

    // Calm architectural interior lighting
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 1.35);
    this.group.add(hemi);

    const dir1 = new THREE.DirectionalLight(0xffffff, 0.85);
    dir1.position.set(10, 20, 12);
    this.group.add(dir1);

    const dir2 = new THREE.DirectionalLight(0xe2e8f0, 0.5);
    dir2.position.set(-14, 15, -10);
    this.group.add(dir2);

    const subDeckMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
      metalness: 0.2,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.25,
    });
    const corridorMat = new THREE.MeshStandardMaterial({
      color: 0x263449,
      roughness: 0.55,
      metalness: 0.3,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x131c2e,
      roughness: 0.75,
      metalness: 0.2,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x283548,
      roughness: 0.62,
      metalness: 0.22,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.4,
      metalness: 0.55,
    });
    const softLightPanelMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });

    // 0. SEALED CONTINUOUS DECK FLOOR & ROOF SLABS TRIMMED EXACTLY TO SHIP BOUNDS
    // Bounds: X [-8.0, 7.8] -> center -0.1, width 15.8; Z [-5.65, 4.85] -> center -0.4, depth 10.5
    const shellW = 15.8 * WALK_SCALE;
    const shellD = 10.5 * WALK_SCALE;
    const shellCx = -0.1 * WALK_SCALE;
    const shellCz = -0.4 * WALK_SCALE;

    const subFloor = new THREE.Mesh(new THREE.BoxGeometry(shellW, 0.26, shellD), subDeckMat);
    subFloor.position.set(shellCx, -0.22, shellCz);
    this.group.add(subFloor);

    const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(shellW, 0.26, shellD), ceilingMat);
    upperRoof.position.set(shellCx, CEIL_HEIGHT + 0.22, shellCz);
    this.group.add(upperRoof);

    // 1. Corridors (Kıç Airlock + Kıç Giriş Koridoru + Merkez Omurga Koridoru)
    const corridors: WalkRect[] = [
      {
        key: 'kic_airlock',
        label: 'KIÇ GİRİŞ HAVA KİLİDİ',
        minX: 2.6 * WALK_SCALE,
        maxX: 4.2 * WALK_SCALE,
        minZ: -5.6 * WALK_SCALE,
        maxZ: -4.4 * WALK_SCALE,
        isRoom: false,
      },
      {
        key: 'kic_corridor',
        label: 'KIÇ GİRİŞ KORİDORU',
        minX: 2.6 * WALK_SCALE,
        maxX: 4.2 * WALK_SCALE,
        minZ: -4.4 * WALK_SCALE,
        maxZ: 0.8 * WALK_SCALE,
        isRoom: false,
      },
      {
        key: 'main_corridor',
        label: 'MERKEZ OMURGA KORİDORU',
        minX: -5.0 * WALK_SCALE,
        maxX: 4.2 * WALK_SCALE,
        minZ: -0.8 * WALK_SCALE,
        maxZ: 0.8 * WALK_SCALE,
        isRoom: false,
      },
    ];

    corridors.forEach((c) => {
      this.walkableRects.push(c);
      const w = c.maxX - c.minX;
      const d = c.maxZ - c.minZ;
      const cx = (c.minX + c.maxX) / 2;
      const cz = (c.minZ + c.maxZ) / 2;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), corridorMat);
      floor.position.set(cx, -0.07, cz);
      floor.userData = { walkFloor: true };
      this.group.add(floor);
      this.floorMeshes.push(floor);

      const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), ceilingMat);
      ceil.position.set(cx, CEIL_HEIGHT + 0.07, cz);
      this.group.add(ceil);

      const isVertical = c.key !== 'main_corridor';
      const lightStrip = new THREE.Mesh(
        new THREE.BoxGeometry(
          isVertical ? 0.36 : Math.max(1.2, w - 1.6),
          0.05,
          isVertical ? Math.max(1.0, d - 1.0) : 0.36
        ),
        softLightPanelMat
      );
      lightStrip.position.set(cx, CEIL_HEIGHT - 0.03, cz);
      this.group.add(lightStrip);
    });

    // Enclosed Kıç Airlock Vestibule walls + Kıç corridor side walls
    this.addWallSegment(2.6 * WALK_SCALE, -5.6 * WALK_SCALE, 2.6 * WALK_SCALE, -0.8 * WALK_SCALE, wallMat, frameMat);
    this.addWallSegment(4.2 * WALK_SCALE, -5.6 * WALK_SCALE, 4.2 * WALK_SCALE, -4.4 * WALK_SCALE, wallMat, frameMat);
    this.addWallSegment(2.6 * WALK_SCALE, -5.6 * WALK_SCALE, 4.2 * WALK_SCALE, -5.6 * WALK_SCALE, wallMat, frameMat);

    // Entrance Archway at Kıç Airlock threshold
    this.buildMainEntranceArch(3.4 * WALK_SCALE, -4.4 * WALK_SCALE, frameMat);

    // 2. Doorway walkable bridge pads (only for doors, never windows)
    openings
      .filter((o) => o.kind === 'door')
      .forEach((door) => {
        this.walkableRects.push({
          key: 'door_bridge',
          label: door.label,
          minX: door.x - 1.35,
          maxX: door.x + 1.35,
          minZ: door.z - 1.35,
          maxZ: door.z + 1.35,
          isRoom: false,
        });

        const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 2.2), frameMat);
        threshold.position.set(door.x, 0.01, door.z);
        threshold.userData = { walkFloor: true };
        this.group.add(threshold);
        this.floorMeshes.push(threshold);
      });

    // 3. White Window + Brown Wooden Table on Kiler / Keşif Güvertesi wall
    const kilerWindow = openings.find((o) => o.kind === 'window');
    if (kilerWindow) {
      this.buildWhiteWindow(kilerWindow.x, kilerWindow.z, kilerWindow.width, kilerWindow.sillY, kilerWindow.headY);
      this.buildBrownWindowTable(kilerWindow.x, kilerWindow.z + 0.72);
    }

    // 4. Build each visible room
    Object.entries(config.rooms).forEach(([key, room]) => {
      if (room.visible === false) return;
      this.buildRoom(key, room, openings, floorMat, ceilingMat, wallMat, frameMat, softLightPanelMat);
    });
  }

  private buildWhiteWindow(wx: number, wz: number, width: number, sillY: number, headY: number) {
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.1,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const winH = headY - sillY;
    const midY = (sillY + headY) / 2;
    const frameDepth = 0.28;
    const barThick = 0.09;

    const winGroup = new THREE.Group();
    winGroup.position.set(wx, 0, wz);

    // White sill ledge (slightly wider & deeper)
    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.08, frameDepth + 0.14), whiteMat);
    sill.position.set(0, sillY + 0.04, 0);

    // Top white header casing
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, barThick, frameDepth), whiteMat);
    topBar.position.set(0, headY - barThick / 2, 0);

    // Left & right white jambs
    const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(barThick, winH, frameDepth), whiteMat);
    leftJamb.position.set(-width / 2 + barThick / 2, midY, 0);
    const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(barThick, winH, frameDepth), whiteMat);
    rightJamb.position.set(width / 2 - barThick / 2, midY, 0);

    // Center white vertical + horizontal muntins
    const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, winH - barThick, 0.12), whiteMat);
    centerMullion.position.set(0, midY, 0);
    const midTransom = new THREE.Mesh(new THREE.BoxGeometry(width - barThick, 0.055, 0.12), whiteMat);
    midTransom.position.set(0, midY, 0);

    // Clear glass pane
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width - barThick, winH - barThick), glassMat);
    pane.position.set(0, midY, 0);

    winGroup.add(sill, topBar, leftJamb, rightJamb, centerMullion, midTransom, pane);
    this.group.add(winGroup);
  }

  private buildBrownWindowTable(wx: number, wz: number) {
    const woodTopMat = new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      roughness: 0.55,
      metalness: 0.08,
    });
    const woodLegMat = new THREE.MeshStandardMaterial({
      color: 0x5c351a,
      roughness: 0.65,
      metalness: 0.05,
    });
    const chairMat = new THREE.MeshStandardMaterial({
      color: 0x6d3f1f,
      roughness: 0.6,
    });

    const tableGroup = new THREE.Group();
    tableGroup.position.set(wx, 0, wz);

    const tableW = 2.25;
    const tableD = 0.92;
    const tableH = 0.76;

    const top = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.08, tableD), woodTopMat);
    top.position.set(0, tableH, 0);
    tableGroup.add(top);

    const legX = tableW / 2 - 0.12;
    const legZ = tableD / 2 - 0.12;
    [
      [-legX, -legZ],
      [legX, -legZ],
      [-legX, legZ],
      [legX, legZ],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, tableH, 0.09), woodLegMat);
      leg.position.set(lx, tableH / 2, lz);
      tableGroup.add(leg);
    });

    // Two matching wooden chairs facing the white Kiler window
    [-0.55, 0.55].forEach((cx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), chairMat);
      seat.position.set(cx, 0.45, 0.58);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), woodLegMat);
      back.position.set(cx, 0.69, 0.78);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 0.43, 10), woodLegMat);
      base.position.set(cx, 0.22, 0.58);
      tableGroup.add(seat, back, base);
    });

    this.group.add(tableGroup);
  }

  private buildMainEntranceArch(wx: number, wz: number, frameMat: THREE.Material) {
    const portalAccent = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });

    const postW = 0.28;
    const openingHalf = 1.25;
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(postW, CEIL_HEIGHT, 0.32), frameMat);
    leftPost.position.set(wx - openingHalf, CEIL_HEIGHT / 2, wz);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(postW, CEIL_HEIGHT, 0.32), frameMat);
    rightPost.position.set(wx + openingHalf, CEIL_HEIGHT / 2, wz);
    const header = new THREE.Mesh(new THREE.BoxGeometry(openingHalf * 2 + postW, 0.65, 0.34), frameMat);
    header.position.set(wx, CEIL_HEIGHT - 0.325, wz);
    const trimBar = new THREE.Mesh(new THREE.BoxGeometry(openingHalf * 2, 0.06, 0.36), portalAccent);
    trimBar.position.set(wx, CEIL_HEIGHT - 0.65, wz);
    this.group.add(leftPost, rightPost, header, trimBar);

    const sign = this.createDoubleSidedSign('TEKNOSANAT AKADEMİ', 'KIÇ ANA GİRİŞİ', '#38bdf8', 2.3, 0.54);
    sign.position.set(wx, CEIL_HEIGHT - 0.32, wz);
    this.group.add(sign);
  }

  private buildRoom(
    key: string,
    room: RoomData,
    openings: WallOpening[],
    floorMat: THREE.Material,
    ceilingMat: THREE.Material,
    wallMat: THREE.Material,
    frameMat: THREE.Material,
    softLightPanelMat: THREE.Material
  ) {
    const cx = room.pos.x * WALK_SCALE;
    const cz = room.pos.z * WALK_SCALE;
    const w = room.size.x * WALK_SCALE;
    const d = room.size.z * WALK_SCALE;

    const minX = cx - w / 2;
    const maxX = cx + w / 2;
    const minZ = cz - d / 2;
    const maxZ = cz + d / 2;

    const rect: WalkRect = {
      key,
      label: room.title,
      minX,
      maxX,
      minZ,
      maxZ,
      isRoom: true,
    };
    this.walkableRects.push(rect);
    this.roomRects.push(rect);

    const accentColor = parseHexColor(room.color);
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });

    // Floor & Ceiling (Roof stays solid even on Keşif Güvertesi!)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), floorMat);
    floor.position.set(cx, -0.07, cz);
    floor.userData = { walkFloor: true };
    this.group.add(floor);
    this.floorMeshes.push(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), ceilingMat);
    ceil.position.set(cx, CEIL_HEIGHT + 0.07, cz);
    this.group.add(ceil);

    // Soft architectural ceiling light panel
    const ceilingPanel = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(1.2, w * 0.42), 0.05, Math.max(0.4, d * 0.18)),
      softLightPanelMat
    );
    ceilingPanel.position.set(cx, CEIL_HEIGHT - 0.03, cz);
    this.group.add(ceilingPanel);

    // Double-sided FrontSide room plaque suspended from ceiling (readable from both sides!)
    const hexStr = `#${accentColor.toString(16).padStart(6, '0')}`;
    const signGroup = this.createDoubleSidedSign(
      room.title,
      room.subtitle || room.capacity,
      hexStr,
      Math.min(3.1, w * 0.58),
      0.68
    );
    signGroup.position.set(cx, CEIL_HEIGHT - 0.52, cz);
    this.group.add(signGroup);

    if (key === 'kesif_guvertesi') {
      // Inner North wall (-Z) is solid with Science Kafe doorway + Kiler white window
      this.buildWallWithOpenings('x', minZ, minX, maxX, openings, wallMat, frameMat, accentMat);
      // 3 Exterior walls (+Z, -X, +X) are panoramic glass curtain walls with roof & low parapet!
      this.buildGlassCurtainWall('x', maxZ, minX, maxX, wallMat, frameMat);
      this.buildGlassCurtainWall('z', minX, minZ, maxZ, wallMat, frameMat);
      this.buildGlassCurtainWall('z', maxX, minZ, maxZ, wallMat, frameMat);
    } else {
      // 4 Sealed Perimeter Walls with doorway / window cutouts
      this.buildWallWithOpenings('x', minZ, minX, maxX, openings, wallMat, frameMat, accentMat);
      this.buildWallWithOpenings('x', maxZ, minX, maxX, openings, wallMat, frameMat, accentMat);
      this.buildWallWithOpenings('z', minX, minZ, maxZ, openings, wallMat, frameMat, accentMat);
      this.buildWallWithOpenings('z', maxX, minZ, maxZ, openings, wallMat, frameMat, accentMat);
    }

    // Room-specific 3D furnishings
    this.addRoomProps(room, cx, cz, w, d, accentColor);
  }

  private buildGlassCurtainWall(
    axis: 'x' | 'z',
    fixedCoord: number,
    startAlong: number,
    endAlong: number,
    wallMat: THREE.Material,
    frameMat: THREE.Material
  ) {
    const len = endAlong - startAlong;
    if (len < 0.2) return;

    const parapetH = 0.72;
    const midAlong = (startAlong + endAlong) / 2;
    const isX = axis === 'x';

    // Low solid architectural knee-wall parapet
    const parapetGeom = isX
      ? new THREE.BoxGeometry(len + 0.24, parapetH, 0.24)
      : new THREE.BoxGeometry(0.24, parapetH, len + 0.24);
    const parapet = new THREE.Mesh(parapetGeom, wallMat);
    parapet.position.set(isX ? midAlong : fixedCoord, parapetH / 2, isX ? fixedCoord : midAlong);
    this.group.add(parapet);

    // Top metallic transom beam under roof
    const topBeamGeom = isX
      ? new THREE.BoxGeometry(len + 0.24, 0.2, 0.24)
      : new THREE.BoxGeometry(0.24, 0.2, len + 0.24);
    const topBeam = new THREE.Mesh(topBeamGeom, frameMat);
    topBeam.position.set(isX ? midAlong : fixedCoord, CEIL_HEIGHT - 0.1, isX ? fixedCoord : midAlong);
    this.group.add(topBeam);

    // Vertical structural mullions spaced ~2.4m apart
    const spanCount = Math.max(2, Math.round(len / 2.4));
    const mullionH = CEIL_HEIGHT - parapetH;
    for (let i = 0; i <= spanCount; i++) {
      const posAlong = startAlong + (i / spanCount) * len;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, mullionH, 0.18), frameMat);
      mullion.position.set(
        isX ? posAlong : fixedCoord,
        parapetH + mullionH / 2,
        isX ? fixedCoord : posAlong
      );
      this.group.add(mullion);
    }

    // Clear panoramic glass pane looking out into space
    const glassH = CEIL_HEIGHT - parapetH - 0.2;
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbe8ff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const glassGeom = new THREE.PlaneGeometry(len, glassH);
    const glassMesh = new THREE.Mesh(glassGeom, glassMat);
    glassMesh.position.set(
      isX ? midAlong : fixedCoord,
      parapetH + glassH / 2,
      isX ? fixedCoord : midAlong
    );
    if (!isX) {
      glassMesh.rotation.y = Math.PI / 2;
    }
    this.group.add(glassMesh);
  }

  private buildWallWithOpenings(
    axis: 'x' | 'z',
    fixedCoord: number,
    startAlong: number,
    endAlong: number,
    openings: WallOpening[],
    wallMat: THREE.Material,
    frameMat: THREE.Material,
    accentMat: THREE.Material
  ) {
    const threshold = 1.2;

    const matching = openings
      .filter((o) => {
        const perpDist = axis === 'x' ? Math.abs(o.z - fixedCoord) : Math.abs(o.x - fixedCoord);
        const alongCoord = axis === 'x' ? o.x : o.z;
        return perpDist <= threshold && alongCoord > startAlong + 0.3 && alongCoord < endAlong - 0.3;
      })
      .sort((a, b) => (axis === 'x' ? a.x - b.x : a.z - b.z));

    let cursor = startAlong;

    matching.forEach((op) => {
      const opCenter = axis === 'x' ? op.x : op.z;
      const opHalf = op.width / 2;
      const gapStart = Math.max(cursor, opCenter - opHalf);
      const gapEnd = Math.min(endAlong, opCenter + opHalf);

      if (gapStart - cursor > 0.12) {
        if (axis === 'x') {
          this.addWallSegment(cursor, fixedCoord, gapStart, fixedCoord, wallMat, frameMat);
        } else {
          this.addWallSegment(fixedCoord, cursor, fixedCoord, gapStart, wallMat, frameMat);
        }
      }

      const gapW = gapEnd - gapStart;
      if (gapW > 0.35) {
        const mid = (gapStart + gapEnd) / 2;
        const isX = axis === 'x';

        // Sill wall below opening (for windows)
        if (op.sillY > 0.05) {
          const sillWallGeom = isX
            ? new THREE.BoxGeometry(gapW + 0.1, op.sillY, 0.24)
            : new THREE.BoxGeometry(0.24, op.sillY, gapW + 0.1);
          const sillWall = new THREE.Mesh(sillWallGeom, wallMat);
          sillWall.position.set(isX ? mid : fixedCoord, op.sillY / 2, isX ? fixedCoord : mid);
          this.group.add(sillWall);
        }

        // Lintel wall above opening
        const lintelH = CEIL_HEIGHT - op.headY;
        if (lintelH > 0.05) {
          const lintelGeom = isX
            ? new THREE.BoxGeometry(gapW + 0.1, lintelH, 0.24)
            : new THREE.BoxGeometry(0.24, lintelH, gapW + 0.1);
          const lintel = new THREE.Mesh(lintelGeom, wallMat);
          lintel.position.set(isX ? mid : fixedCoord, op.headY + lintelH / 2, isX ? fixedCoord : mid);
          this.group.add(lintel);
        }

        // Doorway accent lintel trim (only for doors, windows have their own white frame)
        if (op.kind === 'door') {
          const barGeom = isX
            ? new THREE.BoxGeometry(gapW + 0.08, 0.08, 0.28)
            : new THREE.BoxGeometry(0.28, 0.08, gapW + 0.08);
          const bar = new THREE.Mesh(barGeom, accentMat);
          bar.position.set(isX ? mid : fixedCoord, op.headY, isX ? fixedCoord : mid);
          this.group.add(bar);
        }
      }

      cursor = Math.max(cursor, gapEnd);
    });

    if (endAlong - cursor > 0.12) {
      if (axis === 'x') {
        this.addWallSegment(cursor, fixedCoord, endAlong, fixedCoord, wallMat, frameMat);
      } else {
        this.addWallSegment(fixedCoord, cursor, fixedCoord, endAlong, wallMat, frameMat);
      }
    }
  }

  private addWallSegment(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    wallMat: THREE.Material,
    frameMat: THREE.Material
  ) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.08) return;

    const paddedLen = len + 0.24;
    const isX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    const geom = isX
      ? new THREE.BoxGeometry(paddedLen, CEIL_HEIGHT + 0.12, 0.24)
      : new THREE.BoxGeometry(0.24, CEIL_HEIGHT + 0.12, paddedLen);

    const mesh = new THREE.Mesh(geom, wallMat);
    mesh.position.set((x1 + x2) / 2, CEIL_HEIGHT / 2, (z1 + z2) / 2);
    this.group.add(mesh);

    const baseboardGeom = isX
      ? new THREE.BoxGeometry(paddedLen, 0.1, 0.27)
      : new THREE.BoxGeometry(0.27, 0.1, paddedLen);
    const baseboard = new THREE.Mesh(baseboardGeom, frameMat);
    baseboard.position.set((x1 + x2) / 2, 0.05, (z1 + z2) / 2);
    this.group.add(baseboard);
  }

  private addRoomProps(room: RoomData, cx: number, cz: number, w: number, d: number, accentColor: number) {
    const propMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.4 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });

    if (room.type === 'makine') {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 2.1, 20), accentMat);
      core.position.set(cx, 1.05, cz);
      this.group.add(core);
    } else if (room.type === 'kopru' || room.type === 'kosk') {
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.min(w, d) * 0.24, Math.min(w, d) * 0.26, 0.78, 24),
        propMat
      );
      table.position.set(cx, 0.39, cz);
      const centerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 20), accentMat);
      centerTop.position.set(cx, 0.82, cz);
      this.group.add(table, centerTop);
    } else if (room.type === 'kafe') {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.95, 0.85), propMat);
      counter.position.set(cx, 0.47, cz + d * 0.18);
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.08, 0.92), accentMat);
      barTop.position.set(cx, 0.98, cz + d * 0.18);
      this.group.add(counter, barTop);
    } else if (room.type === 'sinif') {
      // Place classroom desks neatly on the West half so the Kiler window + brown table stay clear,
      // and avoid blocking the panoramic glass wall on +Z!
      for (let sx = -7.8; sx <= -2.2; sx += 2.8) {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 0.78), propMat);
        desk.position.set(cx + sx, 0.36, cz - 0.15);
        this.group.add(desk);
      }
      // Low presentation console on the West end (never blocks glass)
      const consoleDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.8), accentMat);
      consoleDesk.position.set(cx - w * 0.42, 0.45, cz);
      this.group.add(consoleDesk);
    } else if (room.type === 'hangar') {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.08, d * 0.48), propMat);
      pad.position.set(cx + 0.3, 0.04, cz);
      const drone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.6, 4), accentMat);
      drone.rotation.z = Math.PI / 2;
      drone.position.set(cx + 0.3, 0.65, cz);
      this.group.add(pad, drone);
    } else if (room.type === 'kiler') {
      [-1.3, 1.3].forEach((ox) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.85, d * 0.46), propMat);
        shelf.position.set(cx + ox, 0.92, cz - 0.25);
        this.group.add(shelf);
      });
    } else if (room.type === 'seyir') {
      const winPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 1.3, 0.08), accentMat);
      winPanel.position.set(cx, 1.55, cz + d * 0.38);
      this.group.add(winPanel);
    } else if (room.type === 'tanitim') {
      const kiosk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 1.05, 16), propMat);
      kiosk.position.set(cx - 0.5, 0.52, cz);
      const display = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), accentMat);
      display.position.set(cx - 0.5, 1.42, cz);
      this.group.add(kiosk, display);
    }
  }

  public isPointWalkable(x: number, z: number, margin = 0.34): boolean {
    return this.walkableRects.some(
      (r) =>
        x >= r.minX + margin &&
        x <= r.maxX - margin &&
        z >= r.minZ + margin &&
        z <= r.maxZ - margin
    );
  }

  public clampMove(fromX: number, fromZ: number, toX: number, toZ: number): { x: number; z: number } {
    if (this.isPointWalkable(toX, toZ)) {
      return { x: toX, z: toZ };
    }
    if (this.isPointWalkable(toX, fromZ)) {
      return { x: toX, z: fromZ };
    }
    if (this.isPointWalkable(fromX, toZ)) {
      return { x: fromX, z: toZ };
    }
    return { x: fromX, z: fromZ };
  }

  public detectCurrentZone(x: number, z: number): { key: string; label: string; isRoom: boolean } | null {
    const room = this.roomRects.find((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
    if (room) {
      return { key: room.key, label: room.label, isRoom: true };
    }
    const corridor = this.walkableRects.find(
      (r) => !r.isRoom && r.key !== 'door_bridge' && x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ
    );
    if (corridor) {
      return { key: corridor.key, label: corridor.label, isRoom: false };
    }
    return null;
  }

  public getEntranceSequence(): { startX: number; startZ: number; endX: number; endZ: number; yaw: number } {
    return {
      startX: 3.4 * WALK_SCALE,
      startZ: -5.15 * WALK_SCALE,
      endX: 3.4 * WALK_SCALE,
      endZ: -3.2 * WALK_SCALE,
      yaw: Math.PI,
    };
  }

  public getRoomSpawn(roomKey: string): { x: number; z: number; yaw: number } | null {
    if (roomKey === 'entrance') {
      const seq = this.getEntranceSequence();
      return { x: seq.endX, z: seq.endZ, yaw: seq.yaw };
    }
    const room = this.config.rooms[roomKey];
    if (!room) return null;
    // For Keşif Güvertesi, spawn facing the Kiler white window + brown table + panoramic glass!
    if (roomKey === 'kesif_guvertesi') {
      return {
        x: 2.5 * WALK_SCALE,
        z: 4.15 * WALK_SCALE,
        yaw: 0.25,
      };
    }
    return {
      x: room.pos.x * WALK_SCALE,
      z: room.pos.z * WALK_SCALE,
      yaw: 0,
    };
  }

  public toBlueprintCoords(worldX: number, worldZ: number): { x: number; z: number } {
    return { x: worldX / WALK_SCALE, z: worldZ / WALK_SCALE };
  }

  public dispose() {
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      child.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      });
      this.group.remove(child);
    }
    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableTextures = [];
    this.floorMeshes = [];
    this.walkableRects = [];
    this.roomRects = [];
  }
}
