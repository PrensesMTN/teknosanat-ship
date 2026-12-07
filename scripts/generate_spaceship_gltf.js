import * as THREE from 'three';
import fs from 'fs';
import path from 'path';

// Polyfill FileReader for Node.js GLTFExporter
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

async function buildSpaceshipGLB() {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');

  const rootScene = new THREE.Scene();
  rootScene.name = 'Mothership_Vessel_Root';

  // =========================================================================
  // 1. PBR MATERIALS MATCHING public/mothership_concept.jpg
  // =========================================================================
  const matTitaniumArmor = new THREE.MeshStandardMaterial({
    name: 'Mat_Titanium_Armor',
    color: 0x94a3b8,
    metalness: 0.78,
    roughness: 0.28,
  });

  const matHullChassis = new THREE.MeshStandardMaterial({
    name: 'Mat_Hull_Chassis',
    color: 0x475569,
    metalness: 0.75,
    roughness: 0.36,
  });

  const matPlateTrim = new THREE.MeshStandardMaterial({
    name: 'Mat_Plate_Trim',
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.2,
  });

  const matDarkRecess = new THREE.MeshStandardMaterial({
    name: 'Mat_Dark_Recess',
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.5,
  });

  const matBrainTissue = new THREE.MeshStandardMaterial({
    name: 'Mat_Brain_Tissue',
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.26,
    metalness: 0.12,
  });

  const matBrainPink = new THREE.MeshStandardMaterial({
    name: 'Mat_Brain_Synapse_Pink',
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.2,
    roughness: 0.3,
    metalness: 0.1,
  });

  const matNeonCyan = new THREE.MeshStandardMaterial({
    name: 'Mat_Neon_Cyan',
    color: 0x22d3ee,
    emissive: 0x00f0ff,
    emissiveIntensity: 2.5,
    roughness: 0.15,
    metalness: 0.2,
  });

  const matNeonAmber = new THREE.MeshStandardMaterial({
    name: 'Mat_Neon_Amber',
    color: 0xf59e0b,
    emissive: 0xff8c00,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.2,
  });

  const matCutawayGold = new THREE.MeshStandardMaterial({
    name: 'Mat_Cutaway_Gold',
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 1.35,
    roughness: 0.32,
    metalness: 0.15,
  });

  const matNeonGreen = new THREE.MeshStandardMaterial({
    name: 'Mat_Neon_Green',
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  const matGlassCanopy = new THREE.MeshStandardMaterial({
    name: 'Mat_Glass_Canopy',
    color: 0xbae6fd,
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.26,
  });

  const matGlassBiosphere = new THREE.MeshStandardMaterial({
    name: 'Mat_Glass_Biosphere',
    color: 0xd1fae5,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.24,
  });

  const matFloraLight = new THREE.MeshStandardMaterial({
    name: 'Mat_Flora_Light',
    color: 0x4ade80,
    roughness: 0.65,
    metalness: 0.05,
  });

  const matFloraDark = new THREE.MeshStandardMaterial({
    name: 'Mat_Flora_Dark',
    color: 0x15803d,
    roughness: 0.72,
    metalness: 0.05,
  });

  const matWoodTrunk = new THREE.MeshStandardMaterial({
    name: 'Mat_Wood_Trunk',
    color: 0x784b2a,
    roughness: 0.85,
    metalness: 0.05,
  });

  const matFlowerAccent = new THREE.MeshStandardMaterial({
    name: 'Mat_Flower_Accent',
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.6,
    roughness: 0.5,
  });

  const matPlasmaEngine = new THREE.MeshStandardMaterial({
    name: 'Mat_Plasma_Engine',
    color: 0x38bdf8,
    emissive: 0x00d2ff,
    emissiveIntensity: 3.5,
    roughness: 0.1,
    metalness: 0.4,
  });

  function createCurvedTube(points, radius, material, name, radialSegments = 10) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geom = new THREE.TubeGeometry(curve, 44, radius, radialSegments, false);
    const mesh = new THREE.Mesh(geom, material);
    mesh.name = name;
    return mesh;
  }

  // =========================================================================
  // 2. BOW SECTOR (PRUVA): SLEEK TAPERED NOSE, GLASS CANOPY & 3D BRAIN
  // =========================================================================
  const bowGroup = new THREE.Group();
  bowGroup.name = 'Bow_Cognitive_Sector';

  // Sleek aerodynamic tapered fuselage chin & nose cradle
  const noseConeGeom = new THREE.CylinderGeometry(2.3, 0.55, 8.2, 32);
  noseConeGeom.rotateZ(Math.PI / 2);
  const noseConeMesh = new THREE.Mesh(noseConeGeom, matTitaniumArmor);
  noseConeMesh.position.set(-11.4, -0.55, 0);
  noseConeMesh.scale.set(1.05, 0.55, 0.92);
  bowGroup.add(noseConeMesh);

  // Lower prow chin fairing
  const prowFairing = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.7, 2.2), matHullChassis);
  prowFairing.position.set(-10.0, -1.15, 0);
  prowFairing.rotation.z = -0.14;
  bowGroup.add(prowFairing);

  // Forward Twin Chin Sensor Probes (matching bottom-left needles in concept)
  [-0.32, 0.32].forEach((zOff, idx) => {
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 4.6, 12), matPlateTrim);
    probe.rotation.z = Math.PI / 2;
    probe.position.set(-15.2, -1.35, zOff);
    probe.name = `Bow_Sensor_Probe_${idx + 1}`;
    bowGroup.add(probe);
  });

  // Collar arch framing the glass cockpit dome
  const collarGeom = new THREE.TorusGeometry(2.45, 0.28, 16, 48, Math.PI * 1.12);
  collarGeom.rotateY(Math.PI / 2);
  collarGeom.rotateX(-0.2);
  const collarMesh = new THREE.Mesh(collarGeom, matPlateTrim);
  collarMesh.position.set(-7.6, 0.9, 0);
  collarMesh.scale.set(1.0, 1.15, 1.05);
  bowGroup.add(collarMesh);

  // Elongated horizontal glass nose canopy dome
  const canopyGeom = new THREE.SphereGeometry(2.95, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.56);
  canopyGeom.scale(1.62, 0.78, 0.88);
  canopyGeom.rotateZ(Math.PI / 2.25);
  const canopyMesh = new THREE.Mesh(canopyGeom, matGlassCanopy);
  canopyMesh.position.set(-10.9, 0.95, 0);
  canopyMesh.name = 'Glass_Cockpit_Canopy';
  bowGroup.add(canopyMesh);

  // Subtle metallic window frame ribs over glass nose
  for (let i = -1; i <= 1; i++) {
    const ribPoints = [
      [-14.6, -0.3, i * 0.35],
      [-12.5, 1.45, i * 1.1],
      [-9.5, 2.35, i * 1.4],
      [-7.7, 2.2, i * 1.3],
    ];
    bowGroup.add(createCurvedTube(ribPoints, 0.055, matPlateTrim, `Canopy_Rib_${i}`, 8));
  }

  // Detailed 3D Glowing Anatomical Brain inside nose glass
  const brainGroup = new THREE.Group();
  brainGroup.name = 'Cognitive_Brain_Assembly';
  brainGroup.position.set(-11.2, 0.95, 0);

  function createBrainHemisphere(isLeft) {
    const hemi = new THREE.Group();
    const zSign = isLeft ? 1 : -1;

    const frontal = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 20), matBrainTissue);
    frontal.scale.set(1.25, 0.95, 0.78);
    frontal.position.set(-0.75, 0.18, zSign * 0.42);
    hemi.add(frontal);

    const parietal = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 20), matBrainTissue);
    parietal.scale.set(1.05, 1.05, 0.82);
    parietal.position.set(0.25, 0.42, zSign * 0.44);
    hemi.add(parietal);

    const occipital = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 20), matBrainTissue);
    occipital.scale.set(0.95, 0.85, 0.74);
    occipital.position.set(0.95, 0.05, zSign * 0.38);
    hemi.add(occipital);

    const temporal = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 20), matBrainTissue);
    temporal.scale.set(1.12, 0.72, 0.76);
    temporal.position.set(0.05, -0.35, zSign * 0.48);
    hemi.add(temporal);

    // Pink-magenta inner cortical synapse accents
    const innerLobe = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), matBrainPink);
    innerLobe.scale.set(1.3, 0.78, 0.6);
    innerLobe.position.set(0.05, 0.12, zSign * 0.24);
    hemi.add(innerLobe);

    // Gyri wrinkle tubes
    for (let i = 0; i < 10; i++) {
      const pts = [];
      const start = (i / 10) * Math.PI * 1.9;
      for (let step = 0; step < 5; step++) {
        const u = start + step * 0.32;
        pts.push([
          Math.cos(u) * 0.85 + Math.sin(step * 2.1) * 0.14,
          Math.sin(u) * 0.62 + Math.cos(step * 2.7) * 0.12 + 0.08,
          zSign * 0.72 + Math.sin(step * 1.4) * 0.14,
        ]);
      }
      hemi.add(createCurvedTube(pts, 0.06, i % 3 === 0 ? matBrainPink : matBrainTissue, `Brain_Gyrus_${isLeft}_${i}`, 6));
    }

    return hemi;
  }

  brainGroup.add(createBrainHemisphere(true));
  brainGroup.add(createBrainHemisphere(false));

  // Brain stem & synaptic core
  const brainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.25, 16), matBrainTissue);
  brainStem.position.set(0.55, -0.82, 0);
  brainStem.rotation.z = -0.35;
  brainGroup.add(brainStem);

  const synapseCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 24), matNeonCyan);
  synapseCore.position.set(0, 0.1, 0);
  synapseCore.name = 'Synapse_Core_Light';
  brainGroup.add(synapseCore);

  bowGroup.add(brainGroup);
  rootScene.add(bowGroup);

  // =========================================================================
  // 3. NEURAL CYAN CONDUITS & AMBER CUTAWAY ENERGY HIGHWAYS
  // =========================================================================
  const conduitsGroup = new THREE.Group();
  conduitsGroup.name = 'Neon_Energy_Conduits';

  [1, -1].forEach((zSign) => {
    const side = zSign > 0 ? 'Starboard' : 'Port';

    // 6 branching electric cyan neural conduits radiating aft from the brain
    conduitsGroup.add(
      createCurvedTube(
        [[-10.2, 1.4, zSign * 0.85], [-8.4, 2.05, zSign * 1.25], [-5.2, 2.35, zSign * 1.68], [-2.2, 2.55, zSign * 1.85]],
        0.09,
        matNeonCyan,
        `Cyan_Neural_Top_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-10.0, 1.05, zSign * 0.95], [-7.8, 1.45, zSign * 1.5], [-4.8, 1.75, zSign * 1.9], [-2.5, 1.95, zSign * 1.95]],
        0.085,
        matNeonCyan,
        `Cyan_Neural_UpperMid_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-10.4, 0.55, zSign * 0.95], [-8.0, 0.85, zSign * 1.65], [-5.5, 1.05, zSign * 2.02], [-3.2, 1.25, zSign * 2.1]],
        0.1,
        matNeonCyan,
        `Cyan_Neural_Center_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-10.5, 0.15, zSign * 0.9], [-8.2, 0.25, zSign * 1.65], [-5.8, -0.05, zSign * 2.02], [-3.4, -0.35, zSign * 2.08]],
        0.085,
        matNeonCyan,
        `Cyan_Neural_LowerMid_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-11.2, -0.2, zSign * 0.75], [-9.2, -0.55, zSign * 1.45], [-6.2, -1.05, zSign * 1.85], [-3.4, -1.4, zSign * 1.95]],
        0.075,
        matNeonCyan,
        `Cyan_Neural_Belly_${side}`
      )
    );
    // Vertical neural synapse connector near collar
    conduitsGroup.add(
      createCurvedTube(
        [[-7.8, 0.1, zSign * 1.68], [-7.2, 0.9, zSign * 1.8], [-6.6, 1.75, zSign * 1.85]],
        0.065,
        matNeonCyan,
        `Cyan_Neural_Branch_${side}`
      )
    );

    // Warm Orange-Amber Power Conduits framing the 3-tier cutaway & running aft
    conduitsGroup.add(
      createCurvedTube(
        [[-2.2, 2.35, zSign * 2.15], [0.8, 2.35, zSign * 2.15], [2.4, 1.55, zSign * 2.12], [6.2, 1.55, zSign * 2.02], [9.5, 1.55, zSign * 1.78]],
        0.095,
        matNeonAmber,
        `Amber_Upper_Loop_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-3.1, 1.3, zSign * 2.18], [-2.5, 1.6, zSign * 2.18], [-2.0, 2.35, zSign * 2.15]],
        0.085,
        matNeonAmber,
        `Amber_Front_Step_Top_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[-3.1, 1.3, zSign * 2.18], [-3.2, 0.0, zSign * 2.18], [-2.4, -1.5, zSign * 2.12], [1.0, -1.5, zSign * 2.12], [2.5, -0.7, zSign * 2.08], [6.4, -0.7, zSign * 1.98]],
        0.095,
        matNeonAmber,
        `Amber_Lower_Loop_${side}`
      )
    );
    conduitsGroup.add(
      createCurvedTube(
        [[1.4, -1.5, zSign * 2.08], [1.4, -0.7, zSign * 2.08], [6.8, -0.7, zSign * 1.92], [8.5, -0.4, zSign * 1.75]],
        0.08,
        matNeonAmber,
        `Amber_Aft_Return_${side}`
      )
    );
  });

  rootScene.add(conduitsGroup);

  // =========================================================================
  // 4. MIDSHIP: CONTOURED HULL, RADAR & 3-TIER ILLUMINATED INTERIOR CUTAWAY
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'Midsection_Hull_Sector';

  // Forward contoured silver hull shoulder (between nose dome and cutaway)
  const fwdHullGeom = new THREE.CylinderGeometry(2.15, 2.5, 7.2, 24);
  fwdHullGeom.rotateZ(Math.PI / 2);
  const fwdHull = new THREE.Mesh(fwdHullGeom, matTitaniumArmor);
  fwdHull.position.set(-5.6, 0.9, 0);
  fwdHull.scale.set(1.0, 0.88, 0.92);
  midGroup.add(fwdHull);

  // Upper beveled dorsal armor spine
  const spineMesh = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.5, 3.3), matTitaniumArmor);
  spineMesh.position.set(-0.6, 2.35, 0);
  midGroup.add(spineMesh);

  // Raised dorsal command ridge + radar dish + dual antenna masts
  const bridgeCap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 2.2), matPlateTrim);
  bridgeCap.position.set(0.2, 3.35, 0);
  midGroup.add(bridgeCap);

  // Radar Dish Assembly
  const dishPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.65, 12), matPlateTrim);
  dishPedestal.position.set(-0.6, 3.95, 0.2);
  midGroup.add(dishPedestal);

  const radarDish = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.36),
    matPlateTrim
  );
  radarDish.position.set(-0.6, 4.3, 0.2);
  radarDish.rotation.set(0.55, 0, 0.45);
  radarDish.name = 'Dorsal_Radar_Dish';
  midGroup.add(radarDish);

  // Dual slender dorsal antenna masts
  [0.85, 1.75].forEach((xPos, idx) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 2.3 - idx * 0.55, 10), matPlateTrim);
    mast.position.set(xPos, 4.55 - idx * 0.25, -0.2 + idx * 0.35);
    midGroup.add(mast);
  });

  // Main midship core block & tapered ventral keel
  const coreBlock = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.1, 3.8), matHullChassis);
  coreBlock.position.set(0.2, 0.35, 0);
  midGroup.add(coreBlock);

  const keelGeom = new THREE.CylinderGeometry(1.75, 2.25, 14.8, 24);
  keelGeom.rotateZ(Math.PI / 2);
  const keelMesh = new THREE.Mesh(keelGeom, matHullChassis);
  keelMesh.position.set(-0.6, -1.0, 0);
  keelMesh.scale.set(1.0, 0.55, 0.85);
  midGroup.add(keelMesh);

  // Ventral Belly Sensor / Auxiliary Thruster Pod (matching bottom-center pod)
  const bellyPod = new THREE.Group();
  bellyPod.name = 'Escort_Scout_Shuttle';
  bellyPod.position.set(1.2, -2.25, 0);
  const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 3.2, 20), matTitaniumArmor);
  podBody.rotation.z = Math.PI / 2;
  bellyPod.add(podBody);
  const podProbe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 2.4, 10), matPlateTrim);
  podProbe.rotation.z = Math.PI / 2;
  podProbe.position.set(-2.3, -0.1, 0);
  bellyPod.add(podProbe);
  const podThruster = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.45, 16), matPlasmaEngine);
  podThruster.rotation.z = Math.PI / 2;
  podThruster.position.set(1.75, 0, 0);
  bellyPod.add(podThruster);
  midGroup.add(bellyPod);

  // 3-Tier Illuminated Cutaway Interior Bays on BOTH Starboard (+Z) and Port (-Z)
  function createThreeTierCutaway(isStarboard) {
    const zSign = isStarboard ? 1 : -1;
    const bay = new THREE.Group();
    const zBase = zSign * 2.02;

    // Dark recessed cutaway surrounds
    const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.05, 0.16), matDarkRecess);
    upperFrame.position.set(-0.4, 2.1, zBase);
    bay.add(upperFrame);

    const upperGlow = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.82, 0.18), matCutawayGold);
    upperGlow.position.set(-0.4, 2.1, zBase + zSign * 0.02);
    bay.add(upperGlow);

    // Central wide lounge + aft extended corridor
    const midFrame = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.25, 0.16), matDarkRecess);
    midFrame.position.set(2.5, 0.55, zBase);
    bay.add(midFrame);

    const midGlowLeft = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.96, 0.18), matCutawayGold);
    midGlowLeft.position.set(-0.6, 0.55, zBase + zSign * 0.02);
    bay.add(midGlowLeft);

    // Panoramic window inside central lounge
    const loungeWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, 0.2), matGlassCanopy);
    loungeWin.position.set(-0.7, 0.62, zBase + zSign * 0.04);
    bay.add(loungeWin);

    // Extended aft corridor compartments (with cyan lab console glow!)
    const midGlowRight = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.82, 0.18), matCutawayGold);
    midGlowRight.position.set(5.1, 0.5, zBase + zSign * 0.02);
    bay.add(midGlowRight);

    const labScreen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.21), matNeonCyan);
    labScreen.position.set(5.4, 0.55, zBase + zSign * 0.03);
    bay.add(labScreen);

    // Lower deck engineering / cabin bay
    const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 0.16), matDarkRecess);
    lowerFrame.position.set(-0.3, -0.78, zBase);
    bay.add(lowerFrame);

    const lowerGlow = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.82, 0.18), matCutawayGold);
    lowerGlow.position.set(-0.3, -0.78, zBase + zSign * 0.02);
    bay.add(lowerGlow);

    // Partition divider mullions inside bays for crisp multi-room cutaway look
    [-1.4, 0.6, 2.3, 4.2, 6.2].forEach((mx) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.21), matDarkRecess);
      mullion.position.set(mx, 0.55, zBase + zSign * 0.025);
      bay.add(mullion);
    });

    return bay;
  }

  midGroup.add(createThreeTierCutaway(true));
  midGroup.add(createThreeTierCutaway(false));
  rootScene.add(midGroup);

  // =========================================================================
  // 5. STERN SECTOR (PUPA): HEMISPHERICAL GEODESIC BIOSPHERE & STACKED ENGINES
  // =========================================================================
  const sternGroup = new THREE.Group();
  sternGroup.name = 'Stern_Arboretum_Sector';

  // Rear deck housing supporting the biosphere dome
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.9, 4.4), matTitaniumArmor);
  rearDeck.position.set(8.2, 0.35, 0);
  sternGroup.add(rearDeck);

  // Botanical Terraced Garden Base
  const gardenBed = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.15, 0.35, 36), matFloraDark);
  gardenBed.position.set(7.9, 1.35, 0);
  gardenBed.scale.set(1.22, 1.0, 0.88);
  sternGroup.add(gardenBed);

  // Iconic Full Hemisphere Biosphere Glass Dome
  const domeCenter = new THREE.Vector3(7.9, 1.35, 0);
  const bioDomeGeom = new THREE.SphereGeometry(4.25, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const bioDome = new THREE.Mesh(bioDomeGeom, matGlassBiosphere);
  bioDome.position.copy(domeCenter);
  bioDome.scale.set(1.22, 1.02, 0.88);
  bioDome.name = 'Grand_Parasol_Canopy';
  sternGroup.add(bioDome);

  // Base rim ring
  const baseRimGeom = new THREE.TorusGeometry(4.25, 0.16, 14, 48);
  baseRimGeom.rotateX(Math.PI / 2);
  const baseRim = new THREE.Mesh(baseRimGeom, matPlateTrim);
  baseRim.position.copy(domeCenter);
  baseRim.scale.set(1.22, 0.88, 1.0);
  sternGroup.add(baseRim);

  // Mid-latitude geodesic ring + apex cap
  const midLatGeom = new THREE.TorusGeometry(3.05, 0.09, 12, 48);
  midLatGeom.rotateX(Math.PI / 2);
  const midLatRing = new THREE.Mesh(midLatGeom, matPlateTrim);
  midLatRing.position.set(7.9, 4.32, 0);
  midLatRing.scale.set(1.22, 0.88, 1.0);
  sternGroup.add(midLatRing);

  const apexCap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 0.22, 24), matPlateTrim);
  apexCap.position.set(7.9, 5.66, 0);
  sternGroup.add(apexCap);

  // Metallic Geodesic Meridian Arches + Glowing Emerald-Green Interior Ribs
  const archCount = 8;
  for (let i = 0; i < archCount; i++) {
    const theta = (i / archCount) * Math.PI * 2;
    const ptsMetal = [];
    const ptsGreen = [];
    for (let s = 0; s <= 12; s++) {
      const phi = (s / 12) * (Math.PI * 0.48);
      const r = 4.26;
      const x = domeCenter.x + Math.sin(phi) * Math.cos(theta) * r * 1.22;
      const y = domeCenter.y + Math.cos(phi) * r * 1.02;
      const z = domeCenter.z + Math.sin(phi) * Math.sin(theta) * r * 0.88;
      ptsMetal.push([x, y, z]);
      if (s >= 1 && s <= 11) {
        const rg = 4.02;
        ptsGreen.push([
          domeCenter.x + Math.sin(phi) * Math.cos(theta) * rg * 1.22,
          domeCenter.y + Math.cos(phi) * rg * 1.02,
          domeCenter.z + Math.sin(phi) * Math.sin(theta) * rg * 0.88,
        ]);
      }
    }
    sternGroup.add(createCurvedTube(ptsMetal, 0.07, matPlateTrim, `Biosphere_Arch_${i}`, 8));
    if (i % 2 === 0) {
      sternGroup.add(createCurvedTube(ptsGreen, 0.075, matNeonGreen, `Biosphere_Green_Rib_${i}`, 8));
    }
  }

  // Prominent Central Sculptural Tree inside Biosphere
  const mainTree = new THREE.Group();
  mainTree.position.set(7.8, 1.45, 0);
  const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 1.9, 10), matWoodTrunk);
  mainTrunk.position.y = 0.9;
  mainTree.add(mainTrunk);

  const branchSpecs = [
    [-0.55, 1.75, 0.25, 0.45],
    [0.65, 1.85, -0.2, -0.5],
    [0.15, 2.0, 0.45, -0.2],
  ];
  branchSpecs.forEach(([bx, by, bz, rz]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.1, 8), matWoodTrunk);
    br.position.set(bx * 0.5, by - 0.15, bz * 0.5);
    br.rotation.z = rz;
    mainTree.add(br);
  });

  const canopyClusters = [
    [0, 2.75, 0, 1.25, matFloraLight],
    [-0.95, 2.35, 0.25, 0.9, matFloraLight],
    [0.95, 2.4, -0.2, 0.95, matFloraDark],
    [0.1, 2.3, 0.75, 0.8, matFloraLight],
    [-0.15, 2.25, -0.7, 0.85, matFloraDark],
  ];
  canopyClusters.forEach(([cx, cy, cz, r, mat]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    puff.scale.set(1.15, 0.75, 1.0);
    puff.position.set(cx, cy, cz);
    mainTree.add(puff);
  });
  sternGroup.add(mainTree);

  // Flanking smaller trees, bushes & flower accents
  const smallTrees = [
    [5.2, 1.45, 0.6, 0.95],
    [5.6, 1.45, -0.7, 0.85],
    [10.2, 1.45, 0.45, 1.0],
    [10.6, 1.45, -0.6, 0.9],
    [6.6, 1.45, 1.5, 0.72],
    [9.2, 1.45, -1.45, 0.75],
  ];
  smallTrees.forEach(([tx, ty, tz, s]) => {
    const t = new THREE.Group();
    t.position.set(tx, ty, tz);
    t.scale.setScalar(s);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8), matWoodTrunk);
    tr.position.y = 0.45;
    t.add(tr);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), matFloraLight);
    cr.scale.set(1.1, 0.85, 1.0);
    cr.position.y = 1.1;
    t.add(cr);
    sternGroup.add(t);
  });

  // Colorful botanical undergrowth & flowers
  [
    [4.6, 1.55, 0.3],
    [6.1, 1.55, 1.1],
    [8.9, 1.55, 1.2],
    [11.3, 1.55, -0.3],
  ].forEach(([fx, fy, fz]) => {
    const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matFlowerAccent);
    flower.position.set(fx, fy, fz);
    sternGroup.add(flower);
  });

  // Stacked Stern Ion Thrusters (Upper, Mid-Dual, and Large Lower Nacelle)
  function addThrusterNozzle(x, y, z, radius, length, name) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(x, y, z);

    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, length, 24), matTitaniumArmor);
    cowl.rotation.z = Math.PI / 2;
    grp.add(cowl);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.84, 0.08, 12, 24), matPlateTrim);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = length * 0.45;
    grp.add(ring);

    const plasma = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.25, 20), matPlasmaEngine);
    plasma.rotation.z = Math.PI / 2;
    plasma.position.x = length * 0.46;
    grp.add(plasma);

    const plume = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.65, length * 1.15, 20), matPlasmaEngine);
    plume.rotation.z = -Math.PI / 2;
    plume.position.x = length * 0.95;
    grp.add(plume);

    sternGroup.add(grp);
  }

  // Upper thruster
  addThrusterNozzle(13.6, 1.95, 0, 0.72, 1.7, 'Stern_Thruster_Upper');
  // Mid twin thrusters
  addThrusterNozzle(13.9, 0.25, 1.15, 0.88, 2.0, 'Stern_Thruster_Mid_Starboard');
  addThrusterNozzle(13.9, 0.25, -1.15, 0.88, 2.0, 'Stern_Thruster_Mid_Port');

  // Large Lower-Slung Nacelle Housing + Nozzle + Ventral Fin (matching bottom-right concept)
  const lowerNacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 4.4, 24), matHullChassis);
  lowerNacelle.rotation.z = Math.PI / 2;
  lowerNacelle.position.set(10.8, -1.55, 0);
  lowerNacelle.scale.set(1.0, 0.85, 1.25);
  sternGroup.add(lowerNacelle);

  addThrusterNozzle(13.5, -1.55, 0, 0.92, 1.8, 'Stern_Thruster_Lower_Main');

  // Swept Ventral Stabilizer Fin beneath lower engine
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(2.4, 0);
  finShape.lineTo(1.1, -1.45);
  finShape.lineTo(-0.3, -1.35);
  finShape.closePath();
  const finGeom = new THREE.ExtrudeGeometry(finShape, { depth: 0.16, bevelEnabled: false });
  const ventralFin = new THREE.Mesh(finGeom, matTitaniumArmor);
  ventralFin.position.set(10.2, -2.05, -0.08);
  ventralFin.name = 'Stern_Ventral_Fin';
  sternGroup.add(ventralFin);

  rootScene.add(sternGroup);

  // =========================================================================
  // 6. EXPORT SCENE TO GLB (BINARY GLTF)
  // =========================================================================
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      rootScene,
      (gltf) => {
        const outDir = path.resolve(process.cwd(), 'public/models');
        if (!fs.existsSync(outDir)) {
          fs.mkdirSync(outDir, { recursive: true });
        }
        const filePath = path.join(outDir, 'spaceship_hull.glb');
        fs.writeFileSync(filePath, Buffer.from(gltf));
        console.log(`GLB exported successfully to: ${filePath} (${gltf.byteLength} bytes)`);
        resolve(filePath);
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

buildSpaceshipGLB()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed to generate spaceship GLB:', err);
    process.exit(1);
  });
