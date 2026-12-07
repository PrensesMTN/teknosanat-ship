import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

class PolyfillFileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      if (this.onloadend) this.onloadend();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      const base64 = Buffer.from(buf).toString('base64');
      this.result = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + base64;
      if (this.onloadend) this.onloadend();
    });
  }
}
global.FileReader = PolyfillFileReader;

async function generateSampleRoomGLB(outDir) {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');

  const scene = new THREE.Scene();
  scene.name = 'Sample_Scanned_Room';

  const matFloor = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const matWall = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25 });
  const matAccent = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const matAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.7 });

  // Floor slab (10m x 8m)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), matFloor);
  floor.position.set(0, -0.1, 0);
  scene.add(floor);

  // Back & side cutaway walls (open front so camera views cleanly)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 3.6, 0.25), matWall);
  backWall.position.set(0, 1.8, -4);
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 8), matWall);
  leftWall.position.set(-5, 1.8, 0);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 8), matWall);
  rightWall.position.set(5, 1.8, 0);
  scene.add(rightWall);

  // Ceiling structural ribs
  for (let x = -3.6; x <= 3.6; x += 2.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 7.8), matWall);
    beam.position.set(x, 3.55, 0);
    scene.add(beam);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 6.4), matAccent);
    lightBar.position.set(x, 3.4, 0);
    scene.add(lightBar);
  }

  // Central holographic lab table
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.85, 24), matWall);
  tableBase.position.set(0, 0.42, -0.4);
  scene.add(tableBase);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 32), matWood);
  tableTop.position.set(0, 0.9, -0.4);
  scene.add(tableTop);

  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 12, 32), matAccent);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0, 1.55, -0.4);
  scene.add(holoRing);

  const holoCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matAmber);
  holoCore.position.set(0, 1.75, -0.4);
  scene.add(holoCore);

  // Display pedestals & workbenches along walls
  [-3.2, 3.2].forEach((xPos) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.2), matWall);
    bench.position.set(xPos, 0.45, -2.9);
    scene.add(bench);

    const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.08), matAccent);
    monitor.position.set(xPos, 1.45, -3.35);
    scene.add(monitor);
  });

  // Back panoramic window frame
  const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 0.1), matAccent);
  windowFrame.position.set(0, 2.0, -3.84);
  scene.add(windowFrame);

  const exporter = new GLTFExporter();
  await new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (gltf) => {
        const outPath = path.join(outDir, 'sample_room_scan.glb');
        fs.writeFileSync(outPath, Buffer.from(gltf));
        console.log(`Generated sample GLB scan: ${outPath} (${gltf.byteLength} bytes)`);
        resolve(outPath);
      },
      reject,
      { binary: true }
    );
  });
}

// Pure-Node PNG encoder for a crisp 1024x512 2:1 equirectangular 360 panorama
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateSample360Panorama(outDir) {
  const width = 1024;
  const height = 512;
  const raw = Buffer.alloc(height * (1 + width * 3));

  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 3);
    raw[rowStart] = 0; // filter none
    const v = y / (height - 1); // 0 top, 1 bottom

    for (let x = 0; x < width; x++) {
      const u = x / width; // 0..1 around 360
      const angle = u * Math.PI * 2;
      const p = rowStart + 1 + x * 3;

      let r = 10;
      let g = 18;
      let b = 34;

      if (v < 0.22) {
        // Ceiling dome & skylight ribs
        const rib = Math.abs(Math.sin(angle * 4)) < 0.06;
        if (rib) {
          r = 34;
          g = 211;
          b = 238;
        } else {
          r = 15;
          g = 26;
          b = 46;
        }
      } else if (v > 0.72) {
        // Sci-fi deck floor grid
        const gridU = (u * 24) % 1;
        const gridV = ((v - 0.72) * 18) % 1;
        const onGrid = gridU < 0.05 || gridV < 0.08;
        r = onGrid ? 14 : 18;
        g = onGrid ? 165 : 28;
        b = onGrid ? 233 : 45;
      } else {
        // 360 room walls with panoramic space windows & warm amber consoles
        const wallBand = (u * 4) % 1;
        const isPillar = wallBand < 0.08 || wallBand > 0.92;
        const isWindow = v > 0.31 && v < 0.57 && wallBand > 0.16 && wallBand < 0.84;
        const isTrim = Math.abs(v - 0.24) < 0.012 || Math.abs(v - 0.7) < 0.012;

        if (isTrim) {
          r = 245;
          g = 158;
          b = 11;
        } else if (isPillar) {
          r = 51;
          g = 65;
          b = 85;
        } else if (isWindow) {
          // Starfield view outside panoramic ship window
          const starHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const isStar = starHash - Math.floor(starHash) > 0.992;
          const nebula = Math.sin(angle * 2 + v * 6) * 0.5 + 0.5;
          r = isStar ? 240 : Math.floor(8 + nebula * 18);
          g = isStar ? 249 : Math.floor(20 + nebula * 45);
          b = isStar ? 255 : Math.floor(48 + nebula * 75);
        } else {
          r = 30;
          g = 41;
          b = 59;
        }
      }

      raw[p] = r;
      raw[p + 1] = g;
      raw[p + 2] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);

  const outPath = path.join(outDir, 'sample_360_panorama.png');
  fs.writeFileSync(outPath, png);
  console.log(`Generated sample 360 panorama: ${outPath} (${png.byteLength} bytes)`);
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public/scans');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  await generateSampleRoomGLB(outDir);
  generateSample360Panorama(outDir);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed generating demo scans:', err);
    process.exit(1);
  });
