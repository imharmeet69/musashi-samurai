import * as THREE from 'three';

function roadCenterX(z) {
  return Math.sin(z * 0.045) * 4.2 + Math.cos(z * 0.022) * 1.4;
}

export function getTerrainHeight(x, z) {
  // Ravine channel under the fortified bridge
  if (z < -72 && z > -90 && Math.abs(x) < 10) {
    return 0; // bridge deck height
  }
  const roadX = roadCenterX(z);
  const distFromRoad = Math.abs(x - roadX);
  const roadFlatness = Math.min(1, Math.max(0, (distFromRoad - 5.5) / 14));

  // Keep allied castle outskirts & boss arena flat
  let zoneFlat = 1;
  if (z > 40) zoneFlat = Math.min(zoneFlat, Math.max(0, (z - 40) < 35 ? 0.15 : 0.4));
  if (z < -50 && z > -73 && Math.abs(x) < 22) zoneFlat = 0.05;

  // Gentle rolling hills + valley walls on east/west
  const rolling =
    (Math.sin(x * 0.08) * Math.cos(z * 0.06) * 1.6 +
      Math.sin((x + z) * 0.05) * 0.9) *
    roadFlatness *
    zoneFlat;

  const sideWall = Math.pow(Math.max(0, (Math.abs(x) - 34) / 28), 2.0) * 14;
  let ravineDip = 0;
  if (z < -72 && z > -90) {
    const t = 1 - Math.abs(z + 81) / 9;
    ravineDip = -Math.max(0, t) * 4.5;
    if (Math.abs(x) < 6.5) return 0; // keep bridge flat
  }

  return Math.max(-4.5, rolling + sideWall + ravineDip);
}

export function getWorldBounds() {
  return {
    minX: -40,
    maxX: 40,
    minZ: -74,
    maxZ: 68,
  };
}

function makeSeededRandom(seed = 1600) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function buildAlliedCastle(scene, colliders) {
  const group = new THREE.Group();
  const baseZ = 78;
  group.position.set(0, 0, baseZ);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.92 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.72, metalness: 0.15 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.88 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.7 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x264b6e, roughness: 0.8, side: THREE.DoubleSide });
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffd082,
    emissive: 0xff9b38,
    emissiveIntensity: 1.5,
  });

  // Left & Right stone wall ramparts
  for (const dir of [-1, 1]) {
    addBox(group, 22, 6, 8, stoneMat, dir * 16, 3, 0);
    addBox(group, 21, 5, 5.5, plasterMat, dir * 16, 8.2, 0.4);
    addBox(group, 23, 1.4, 7.6, roofMat, dir * 16, 11.2, 0.4);
    // Corner tower
    addBox(group, 7.5, 9, 7.5, stoneMat, dir * 24, 4.5, 0);
    addBox(group, 7, 6.5, 7, plasterMat, dir * 24, 11.5, 0);
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.6, 4), roofMat);
    towerRoof.position.set(dir * 24, 16.5, 0);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.castShadow = true;
    group.add(towerRoof);
  }

  // Gate opening framing
  addBox(group, 1.5, 7.5, 1.5, timberMat, -4.5, 3.75, -2.5);
  addBox(group, 1.5, 7.5, 1.5, timberMat, 4.5, 3.75, -2.5);
  addBox(group, 11.6, 1.6, 2.2, timberMat, 0, 7.8, -2.5);
  addBox(group, 13.5, 1.2, 4.8, roofMat, 0, 9.2, -2.5);
  // Open wooden gates angled back
  addBox(group, 4, 6.5, 0.5, timberMat, -5.2, 3.25, -4.3, 0, 0.55, 0);
  addBox(group, 4, 6.5, 0.5, timberMat, 5.2, 3.25, -4.3, 0, -0.55, 0);

  // Allied Castle Keep behind the wall
  addBox(group, 18, 9, 14, stoneMat, 0, 4.5, 13);
  addBox(group, 15, 7, 12, plasterMat, 0, 12.2, 13);
  addBox(group, 18.5, 1.5, 15.5, roofMat, 0, 16.2, 13);
  addBox(group, 11, 6, 9, plasterMat, 0, 19.5, 13);
  addBox(group, 14, 1.4, 12, roofMat, 0, 23, 13);
  addBox(group, 7.5, 5, 6.5, plasterMat, 0, 25.8, 13);
  const topRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.4, 4), roofMat);
  topRoof.position.set(0, 30.2, 13);
  topRoof.rotation.y = Math.PI / 4;
  group.add(topRoof);

  // Warm lanterns flanking gate
  for (const dir of [-1, 1]) {
    addBox(group, 0.35, 3.2, 0.35, timberMat, dir * 5.6, 1.6, -5.2);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), lanternGlow);
    l.position.set(dir * 5.6, 3.5, -5.2);
    group.add(l);
    const pl = new THREE.PointLight(0xffa44c, 18, 18, 1.5);
    pl.position.set(dir * 5.6, 3.8, -5.2);
    group.add(pl);

    // Blue allied war banners
    addBox(group, 0.18, 6.2, 0.18, timberMat, dir * 7.8, 3.1, -4.8);
    addBox(group, 1.35, 3.6, 0.08, bannerMat, dir * 7.8, 4.2, -4.8);
  }

  // Vermilion welcome arch outside gate
  addBox(group, 0.65, 5.6, 0.65, vermilionMat, -4.4, 2.8, -10.5);
  addBox(group, 0.65, 5.6, 0.65, vermilionMat, 4.4, 2.8, -10.5);
  addBox(group, 11.4, 0.6, 0.9, vermilionMat, 0, 5.6, -10.5);
  addBox(group, 12.2, 0.32, 1.15, roofMat, 0, 6.05, -10.5);

  scene.add(group);
  colliders.push({ x: -16, z: baseZ - 1, r: 9 });
  colliders.push({ x: 16, z: baseZ - 1, r: 9 });
  colliders.push({ x: 0, z: baseZ + 2, r: 5.5 });
}

function buildDistantEnemyCastle(scene) {
  const group = new THREE.Group();
  group.position.set(0, 12, -182);

  // Mountain ridge pedestal
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x29211f, roughness: 0.96 });
  const ridge = new THREE.Mesh(new THREE.ConeGeometry(62, 34, 9), ridgeMat);
  ridge.position.set(0, -10, 0);
  ridge.scale.set(1.5, 1, 0.85);
  group.add(ridge);

  const darkStone = new THREE.MeshStandardMaterial({ color: 0x2d2827, roughness: 0.92 });
  const darkWall = new THREE.MeshStandardMaterial({ color: 0x221d1c, roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x161315, roughness: 0.7 });
  const glowWin = new THREE.MeshBasicMaterial({ color: 0xff7b36 });

  // Multi-tiered ominous enemy stronghold silhouette
  addBox(group, 34, 15, 22, darkStone, 0, 6, 0, 0, 0, 0, false, false);
  addBox(group, 28, 10, 18, darkWall, 0, 18, 0, 0, 0, 0, false, false);
  addBox(group, 34, 2.2, 23, roofMat, 0, 23.6, 0, 0, 0, 0, false, false);
  addBox(group, 20, 9, 14, darkWall, 0, 28.5, 0, 0, 0, 0, false, false);
  addBox(group, 25, 2.0, 18, roofMat, 0, 33.4, 0, 0, 0, 0, false, false);
  addBox(group, 13, 8, 10, darkWall, 0, 38, 0, 0, 0, 0, false, false);
  addBox(group, 17, 1.8, 13, roofMat, 0, 42.3, 0, 0, 0, 0, false, false);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(8.5, 7, 4), roofMat);
  spire.position.set(0, 46.2, 0);
  spire.rotation.y = Math.PI / 4;
  group.add(spire);

  // Side flanking keeps
  for (const dir of [-1, 1]) {
    addBox(group, 13, 18, 12, darkWall, dir * 24, 11, 2, 0, 0, 0, false, false);
    const sideRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 5.5, 4), roofMat);
    sideRoof.position.set(dir * 24, 22.8, 2);
    sideRoof.rotation.y = Math.PI / 4;
    group.add(sideRoof);
  }

  // Faint crimson-amber watchtower lights
  for (const wx of [-6, 0, 6]) {
    addBox(group, 1.4, 2.1, 0.4, glowWin, wx, 28, 7.2, 0, 0, 0, false, false);
  }
  addBox(group, 1.8, 2.6, 0.4, glowWin, 0, 38, 5.2, 0, 0, 0, false, false);

  scene.add(group);
}

function buildFortifiedBridge(scene, colliders) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4f3523, roughness: 0.9 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x2f2017, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b4642, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.72 });
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8f2e });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x8f2219, roughness: 0.8, side: THREE.DoubleSide });

  // Water plane deep in ravine
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2f4148,
    roughness: 0.35,
    metalness: 0.35,
    transparent: true,
    opacity: 0.86,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(130, 24), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -3.6, -81);
  scene.add(water);

  // Wooden bridge deck
  addBox(group, 11, 0.65, 22, woodMat, 0, -0.2, -81, 0, 0, 0, false, true);
  for (const dir of [-1, 1]) {
    addBox(group, 0.45, 1.2, 22, darkWood, dir * 5.2, 0.75, -81);
    for (let z = -72; z >= -90; z -= 4.5) {
      addBox(group, 0.6, 1.7, 0.6, darkWood, dir * 5.2, 0.85, z);
    }
  }

  // Gatehouse flanking the boss bridge entrance
  for (const dir of [-1, 1]) {
    addBox(group, 7, 5, 7, stoneMat, dir * 9.5, 2.5, -73);
    addBox(group, 6, 4.5, 6, darkWood, dir * 9.5, 7, -73);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), roofMat);
    roof.position.set(dir * 9.5, 10.6, -73);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    // Enemy crimson banners
    addBox(group, 0.16, 5.5, 0.16, darkWood, dir * 6.5, 2.75, -70);
    addBox(group, 1.25, 3.2, 0.08, bannerMat, dir * 6.5, 3.8, -70);

    // Burning braziers
    addBox(group, 1.1, 1.1, 1.1, stoneMat, dir * 6.2, 0.55, -67.5);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 6), fireMat);
    flame.position.set(dir * 6.2, 1.65, -67.5);
    group.add(flame);
    const pl = new THREE.PointLight(0xff7728, 16, 16, 1.6);
    pl.position.set(dir * 6.2, 2.1, -67.5);
    group.add(pl);

    colliders.push({ x: dir * 9.5, z: -73, r: 4.5 });
  }

  // Heavy crossbeam over bridge entrance
  addBox(group, 15, 0.9, 1.1, darkWood, 0, 8.2, -73);
  addBox(group, 16.5, 0.7, 2.6, roofMat, 0, 8.9, -73);

  scene.add(group);
}

function buildShrine(scene, colliders, x, z, rotY = 0) {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const vermilion = new THREE.MeshStandardMaterial({ color: 0xb83526, roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x62432d, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x736f67, roughness: 0.92 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd088 });

  // Torii gate
  addBox(group, 0.42, 4.4, 0.42, vermilion, -2.0, 2.2, 3.2);
  addBox(group, 0.42, 4.4, 0.42, vermilion, 2.0, 2.2, 3.2);
  addBox(group, 5.4, 0.36, 0.56, vermilion, 0, 4.3, 3.2);
  addBox(group, 5.8, 0.2, 0.72, roofMat, 0, 4.58, 3.2);
  addBox(group, 4.4, 0.26, 0.3, vermilion, 0, 3.55, 3.2);

  // Small wooden hokora shrine
  addBox(group, 3.8, 0.5, 3.4, stoneMat, 0, 0.25, -1.2);
  addBox(group, 2.8, 2.3, 2.3, woodMat, 0, 1.65, -1.2);
  const sRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.7, 4), roofMat);
  sRoof.position.set(0, 3.55, -1.2);
  sRoof.rotation.y = Math.PI / 4;
  sRoof.castShadow = true;
  group.add(sRoof);

  // Stone lantern
  addBox(group, 0.65, 1.2, 0.65, stoneMat, 2.6, 0.6, 0.2);
  addBox(group, 0.42, 0.45, 0.42, glowMat, 2.6, 1.4, 0.2, 0, 0, 0, false, false);
  addBox(group, 0.85, 0.25, 0.85, stoneMat, 2.6, 1.72, 0.2);

  scene.add(group);
  colliders.push({ x, z: z - 1.2 * Math.cos(rotY), r: 2.3 });
}

function buildBambooGrove(scene, colliders, cx, cz, count, radius, rand) {
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4b6e3c, roughness: 0.76 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c8546, roughness: 0.85 });
  const stalkGeo = new THREE.CylinderGeometry(0.11, 0.14, 1, 6);
  const leafGeo = new THREE.ConeGeometry(0.95, 2.6, 5);

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * radius;
    const x = cx + Math.cos(a) * dist;
    const z = cz + Math.sin(a) * dist;
    if (Math.abs(x - roadCenterX(z)) < 5.2) continue;

    const h = 7 + rand() * 5.5;
    const y = getTerrainHeight(x, z);
    const stalk = new THREE.Mesh(stalkGeo, stalkMat);
    stalk.scale.set(1, h, 1);
    stalk.position.set(x, y + h / 2 - 0.15, z);
    stalk.rotation.z = (rand() - 0.5) * 0.08;
    stalk.rotation.x = (rand() - 0.5) * 0.08;
    stalk.castShadow = true;
    scene.add(stalk);

    const leaves = new THREE.Mesh(leafGeo, leafMat);
    leaves.position.set(x, y + h - 0.6, z);
    leaves.scale.set(0.8 + rand() * 0.5, 0.8 + rand() * 0.4, 0.8 + rand() * 0.5);
    scene.add(leaves);

    if (i % 3 === 0) colliders.push({ x, z, r: 0.45 });
  }
}

function buildSkyAndAtmosphere(scene) {
  // Sunset gradient sky dome
  const skyGeo = new THREE.SphereGeometry(260, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x28324c) },
      midColor: { value: new THREE.Color(0xb86646) },
      bottomColor: { value: new THREE.Color(0xe69f62) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.04, 0.22, h));
        col = mix(col, topColor, smoothstep(0.18, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Glowing low setting sun behind the distant enemy castle horizon
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(22, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd594, fog: false })
  );
  sun.position.set(-28, 42, -230);
  scene.add(sun);

  scene.fog = new THREE.FogExp2(0xc48a62, 0.0085);

  const hemi = new THREE.HemisphereLight(0xf6d3a6, 0x3b3329, 0.85);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffcb8c, 2.0);
  sunLight.position.set(-26, 48, -32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 210;
  const s = 68;
  sunLight.shadow.camera.left = -s;
  sunLight.shadow.camera.right = s;
  sunLight.shadow.camera.top = s;
  sunLight.shadow.camera.bottom = -s;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x88a2c4, 0.5);
  fillLight.position.set(25, 22, 65);
  scene.add(fillLight);
}

function buildPickupMesh(type) {
  const g = new THREE.Group();
  if (type === 'choji_oil') {
    // Subtle ceramic amber Choji Oil bottle — NO loud glow or beacon!
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0x7a4c28,
      roughness: 0.45,
      metalness: 0.1,
    });
    const neckMat = new THREE.MeshStandardMaterial({ color: 0xc9a063, roughness: 0.65 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.44, 8), bottleMat);
    body.position.y = 0.22;
    body.castShadow = true;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.18, 8), bottleMat);
    neck.position.y = 0.52;
    g.add(neck);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 6), neckMat);
    cork.position.y = 0.63;
    g.add(cork);
    // Tiny oil tag band
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xd9c7a4, roughness: 0.9 }));
    band.position.y = 0.22;
    g.add(band);
  } else {
    // Onigiri rice ball with dark nori wrap
    const riceMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.9 });
    const noriMat = new THREE.MeshStandardMaterial({ color: 0x1e261f, roughness: 0.95 });
    const rice = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.4, 3), riceMat);
    rice.position.y = 0.2;
    rice.castShadow = true;
    g.add(rice);
    const nori = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), noriMat);
    nori.position.y = 0.11;
    g.add(nori);
  }
  return g;
}

export function createWorld(scene) {
  const rand = makeSeededRandom(1600);
  const colliders = [];
  const pickups = [];

  buildSkyAndAtmosphere(scene);

  // Terrain mesh with vertex colors (grass, dirt road, rocky hills)
  const terrainGeo = new THREE.PlaneGeometry(170, 260, 86, 120);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = [];
  const grassCol = new THREE.Color(0x526338);
  const grassDry = new THREE.Color(0x6d6e3e);
  const roadCol = new THREE.Color(0x7c6347);
  const rockCol = new THREE.Color(0x544b43);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 18;
    pos.setZ(i, z);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const distRoad = Math.abs(x - roadCenterX(z));
    const col = new THREE.Color();
    if (distRoad < 4.4 && z > -73 && z < 76) {
      col.copy(roadCol);
    } else if (y > 4.2 || Math.abs(x) > 36) {
      col.copy(rockCol);
    } else {
      col.copy(grassCol).lerp(grassDry, (Math.sin(x * 0.15 + z * 0.1) + 1) * 0.5);
    }
    colors.push(col.r, col.g, col.b);
  }
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0 })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Architecture
  buildAlliedCastle(scene, colliders);
  buildDistantEnemyCastle(scene);
  buildFortifiedBridge(scene, colliders);

  // Wooden shrines framing exploration
  buildShrine(scene, colliders, -16, 14, 0.45);
  buildShrine(scene, colliders, 18, -18, -0.5);

  // Bamboo groves on both valley sides
  buildBambooGrove(scene, colliders, -21, 30, 20, 8.5, rand);
  buildBambooGrove(scene, colliders, 22, 10, 26, 9.5, rand);
  buildBambooGrove(scene, colliders, -22, -16, 22, 8.5, rand);
  buildBambooGrove(scene, colliders, 23, -44, 24, 9.0, rand);

  // Subtle rocky outcrops & ruined stone walls
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.94 });
  const rockSpots = [
    [-22, 43, 2.3],
    [17, 36, 1.9],
    [-13, 28, 1.5],
    [14, -4, 2.1],
    [-21, -26, 2.4],
    [19, -51, 2.2],
    [-18, -53, 1.8],
    [25, 28, 2.6],
    [-27, 4, 2.7],
    [24, -29, 2.0],
  ];
  for (const [rx, rz, rr] of rockSpots) {
    const ry = getTerrainHeight(rx, rz);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
    rock.position.set(rx, ry + rr * 0.45, rz);
    rock.scale.set(1.25, 0.78 + rand() * 0.35, 1.05);
    rock.rotation.set(rand(), rand(), rand());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    colliders.push({ x: rx, z: rz, r: rr * 0.95 });
  }

  // Road marker stone lanterns guiding the eye north
  const lanternStone = new THREE.MeshStandardMaterial({ color: 0x767067, roughness: 0.9 });
  const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xffd088 });
  for (const lz of [46, 22, -4, -30, -54]) {
    const lx = roadCenterX(lz) + (lz % 8 === 0 ? 5.6 : -5.6);
    const ly = getTerrainHeight(lx, lz);
    const g = new THREE.Group();
    g.position.set(lx, ly, lz);
    addBox(g, 0.75, 1.6, 0.75, lanternStone, 0, 0.8, 0);
    addBox(g, 0.48, 0.5, 0.48, lanternGlow, 0, 1.85, 0, 0, 0, 0, false, false);
    addBox(g, 1.05, 0.28, 1.05, lanternStone, 0, 2.24, 0);
    scene.add(g);
    colliders.push({ x: lx, z: lz, r: 0.55 });
  }

  // Hidden Choji Oil bottles (subtle, no bright markers or minimap icons!)
  const hiddenOilSpots = [
    [-25.0, 44.2], // tucked behind the outskirts boulder
    [25.2, 8.8],   // inside eastern bamboo grove
    [-22.6, -24.0], // behind northern rock / shrine ruins
    [20.8, -53.2], // behind boulder near bridge approach
  ];
  for (const [ox, oz] of hiddenOilSpots) {
    const mesh = buildPickupMesh('choji_oil');
    mesh.position.set(ox, getTerrainHeight(ox, oz), oz);
    scene.add(mesh);
    pickups.push({ type: 'choji_oil', label: 'Choji Oil', mesh, collected: false, x: ox, z: oz });
  }

  // Onigiri pickups near shrines & safe road edges
  const onigiriSpots = [
    [-6.5, 42.0],
    [-14.2, 13.8],
    [16.5, -17.2],
    [-14.8, -52.2],
  ];
  for (const [fx, fz] of onigiriSpots) {
    const mesh = buildPickupMesh('onigiri');
    mesh.position.set(fx, getTerrainHeight(fx, fz), fz);
    scene.add(mesh);
    pickups.push({ type: 'onigiri', label: 'Onigiri', mesh, collected: false, x: fx, z: fz });
  }

  // Drifting warm dusk petals / dust motes
  const moteCount = 160;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 90;
    motePositions[i * 3 + 1] = 0.8 + rand() * 14;
    motePositions[i * 3 + 2] = -80 + rand() * 155;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffd5a6,
    size: 0.22,
    transparent: true,
    opacity: 0.55,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  function spawnDrop(type, x, z) {
    const mesh = buildPickupMesh(type);
    mesh.position.set(x, getTerrainHeight(x, z), z);
    scene.add(mesh);
    pickups.push({
      type,
      label: type === 'choji_oil' ? 'Choji Oil' : 'Onigiri',
      mesh,
      collected: false,
      x,
      z,
    });
  }

  function update(dt, time) {
    const arr = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      arr[i * 3] += Math.sin(time * 0.6 + i) * dt * 0.35;
      arr[i * 3 + 1] -= dt * 0.22;
      if (arr[i * 3 + 1] < 0.4) arr[i * 3 + 1] = 13.5;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Gentle subtle turn on onigiri only; keep Choji Oil completely still & grounded
    for (const p of pickups) {
      if (!p.collected && p.type === 'onigiri') {
        p.mesh.rotation.y += dt * 1.1;
      }
    }
  }

  return {
    colliders,
    pickups,
    spawnDrop,
    update,
    roadCenterX,
  };
}
