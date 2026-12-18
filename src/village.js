import * as THREE from 'three';

const POND_CENTER = new THREE.Vector2(-5.8, 6.2);
const POND_RADIUS = 3.4;

export function getGroundHeight(x, z) {
  const distCenter = Math.hypot(x, z);
  const flatSquare = THREE.MathUtils.smoothstep(distCenter, 5.5, 16);
  const hills =
    Math.sin(x * 0.14) * Math.cos(z * 0.14) * 1.8 +
    Math.sin(x * 0.07 + 1.2) * 1.25;
  let y = flatSquare * (hills + 0.55);

  // Carve smooth basin for the frozen village pond
  const distPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.y);
  if (distPond < POND_RADIUS + 1.6) {
    const basin = 1 - THREE.MathUtils.smoothstep(distPond, POND_RADIUS * 0.55, POND_RADIUS + 1.6);
    y = THREE.MathUtils.lerp(y, -0.35, basin);
  }
  return y;
}

export function buildVillageScene(scene, lightModes) {
  const interactiveTargets = [];
  const smokeParticles = [];
  const treeOrnaments = [];
  const garlandBulbs = [];
  const giftBoxes = [];
  const deerLegs = [];

  const pineMat = new THREE.MeshStandardMaterial({ color: 0x134e35, roughness: 0.82 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.72 });

  // -------------------------------------------------------
  // 1. Sky Stars & Glowing Full Moon
  // -------------------------------------------------------
  const starCount = 1700;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffe7a8),
    new THREE.Color(0xaecbff),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.88 + 0.08);
    const r = 72 + Math.random() * 26;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 0.44, vertexColors: true, transparent: true, opacity: 0.94 })
  );
  scene.add(starField);

  const moonGroup = new THREE.Group();
  moonGroup.position.set(-18, 20.5, -35);
  moonGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff5d6 })
    ),
    new THREE.Mesh(
      new THREE.SphereGeometry(5.4, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0x9ec5ff,
        transparent: true,
        opacity: 0.15,
        side: THREE.BackSide,
      })
    )
  );
  scene.add(moonGroup);

  // -------------------------------------------------------
  // 2. Snowy Terrain, Distant Mountain Ring & Frozen Pond
  // -------------------------------------------------------
  const groundGeo = new THREE.PlaneGeometry(120, 120, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getGroundHeight(x, z));
  }
  groundGeo.computeVertexNormals();

  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 0.84, metalness: 0.04 })
  );
  ground.receiveShadow = true;
  scene.add(ground);

  // Village Square Ring
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(4.9, 5.3, 0.12, 40),
    new THREE.MeshStandardMaterial({ color: 0xc5d4e8, roughness: 0.88 })
  );
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Snow-Capped Mountain Horizon Ring
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1b2b44, roughness: 0.92, flatShading: true });
  const mtnSnowMat = new THREE.MeshStandardMaterial({ color: 0xdce8fa, roughness: 0.8, flatShading: true });
  const mtnCount = 20;
  for (let i = 0; i < mtnCount; i++) {
    const angle = (i / mtnCount) * Math.PI * 2 + (i % 2) * 0.08;
    const dist = 46 + (i % 3) * 5;
    const height = 13 + (i % 4) * 4.2;
    const radius = 8.5 + (i % 3) * 2.5;

    const mtn = new THREE.Group();
    mtn.position.set(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist);
    mtn.rotation.y = angle;

    const base = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), rockMat);
    base.position.y = height / 2;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.46, height * 0.46, 6), mtnSnowMat);
    cap.position.y = height * 0.77;

    mtn.add(base, cap);
    scene.add(mtn);
  }

  // Reflective Frozen Pond + Wooden Arch Bridge
  const iceMesh = new THREE.Mesh(
    new THREE.CircleGeometry(POND_RADIUS + 0.35, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0x8cc8f2,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.92,
    })
  );
  iceMesh.rotation.x = -Math.PI / 2;
  iceMesh.position.set(POND_CENTER.x, -0.06, POND_CENTER.y);
  iceMesh.receiveShadow = true;
  scene.add(iceMesh);

  // Tiny Wooden Footbridge over pond edge
  const bridge = new THREE.Group();
  bridge.position.set(POND_CENTER.x + 1.4, 0.12, POND_CENTER.y - 1.5);
  bridge.rotation.y = -0.65;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.32), woodMat);
    plank.position.set(0, Math.cos(p * 0.32) * 0.24 - 0.1, p * 0.36);
    plank.castShadow = true;
    bridge.add(plank);
  }
  [-0.54, 0.54].forEach((bx) => {
    [-1.0, 1.0].forEach((bz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8), woodMat);
      post.position.set(bx, 0.28, bz);
      bridge.add(post);
    });
  });
  scene.add(bridge);

  // -------------------------------------------------------
  // 3. Hero Christmas Tree + Golden Tinsel + Candy Canes + Gifts
  // -------------------------------------------------------
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.58, 1.5, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.9 })
  );
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tierSpecs = [
    { r: 2.75, h: 2.4, y: 2.2 },
    { r: 2.24, h: 2.2, y: 3.55 },
    { r: 1.74, h: 1.95, y: 4.75 },
    { r: 1.26, h: 1.7, y: 5.85 },
    { r: 0.82, h: 1.4, y: 6.8 },
  ];

  tierSpecs.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 22), pineMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    cone.userData = { interactiveType: 'tree' };
    treeGroup.add(cone);
    interactiveTargets.push(cone);

    const snowRim = new THREE.Mesh(new THREE.TorusGeometry(t.r * 0.92, 0.09, 8, 26), snowCapMat);
    snowRim.rotation.x = Math.PI / 2;
    snowRim.position.y = t.y - t.h * 0.45;
    treeGroup.add(snowRim);
  });

  // Spiraling Golden Tinsel Ribbon
  const tinselPoints = [];
  const tinselTurns = 5.2;
  const tinselSamples = 90;
  for (let i = 0; i <= tinselSamples; i++) {
    const f = i / tinselSamples;
    const a = f * Math.PI * 2 * tinselTurns;
    const y = 1.25 + f * 5.95;
    const r = THREE.MathUtils.lerp(2.65, 0.35, f);
    tinselPoints.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const tinselCurve = new THREE.CatmullRomCurve3(tinselPoints);
  const tinselMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tinselCurve, 100, 0.045, 6, false),
    new THREE.MeshStandardMaterial({
      color: 0xffd778,
      emissive: 0xd99b26,
      emissiveIntensity: 0.45,
      metalness: 0.75,
      roughness: 0.25,
    })
  );
  treeGroup.add(tinselMesh);

  // Top Glowing Star
  const starTopper = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe89c,
      emissive: 0xffca42,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    })
  );
  starTopper.position.y = 7.78;
  starTopper.scale.set(1, 1.38, 0.55);
  starTopper.userData = { interactiveType: 'tree' };
  treeGroup.add(starTopper);
  interactiveTargets.push(starTopper);

  const treePointLight = new THREE.PointLight(0xffcf6e, 6.2, 17, 1.55);
  treePointLight.position.set(0, 4.5, 0);
  treeGroup.add(treePointLight);

  // Tree Ornaments
  const ornamentGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const totalOrnaments = 54;
  for (let i = 0; i < totalOrnaments; i++) {
    const frac = i / totalOrnaments;
    const angle = frac * Math.PI * 11.2 + 0.6;
    const y = 1.42 + frac * 5.7;
    const radius = THREE.MathUtils.lerp(2.5, 0.44, frac);

    const orb = new THREE.Mesh(
      ornamentGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xffd166,
        emissiveIntensity: 1.0,
        roughness: 0.2,
        metalness: 0.5,
      })
    );
    orb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    orb.userData = { interactiveType: 'tree', phase: i * 0.42 };
    treeGroup.add(orb);
    treeOrnaments.push(orb);
    interactiveTargets.push(orb);
  }

  // Wrapped Gifts with Tags & Custom Christmas Messages
  function createGift(x, z, w, h, d, boxColor, ribbonColor, rotY = 0, baseY = 0.08, title = 'Christmas Gift', message = 'Merry Christmas!') {
    const g = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.45 });
    const ribMat = new THREE.MeshStandardMaterial({
      color: ribbonColor,
      roughness: 0.28,
      metalness: 0.35,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, d * 0.2), ribMat);
    r1.position.y = h / 2;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, h + 0.04, d + 0.04), ribMat);
    r2.position.y = h / 2;
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(w * 0.16, 0.035, 32, 8), ribMat);
    bow.position.y = h + 0.06;
    bow.rotation.x = Math.PI / 2;

    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.02, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.8 })
    );
    tag.position.set(w * 0.22, h + 0.02, d * 0.18);
    tag.rotation.y = 0.4;

    g.add(body, r1, r2, bow, tag);
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    g.userData = { baseY, bounce: 0, title, message };

    [body, r1, r2, bow, tag].forEach((m) => {
      m.userData = { interactiveType: 'gift', giftGroup: g };
      interactiveTargets.push(m);
    });

    scene.add(g);
    giftBoxes.push(g);
  }

  // Inner & outer rings + stacked presents underneath the tree
  const giftsConfig = [
    [1.75, 1.35, 0.88, 0.74, 0.88, 0xd62839, 0xffd166, 0.4, 0.08, 'Warm Hearth & Joy', 'May your home be filled with laughter, warm cocoa, and the glow of Christmas candlelight.'],
    [-1.85, 1.15, 0.96, 0.62, 0.76, 0x1d7850, 0xffd166, -0.35, 0.08, 'Evergreen Peace', 'Wishing you quiet peace, cozy winter evenings, and bright moments with everyone you love.'],
    [0.42, 2.05, 0.72, 0.56, 0.72, 0x2c6fbb, 0xffffff, 0.8, 0.08, 'Starry Wonder', 'May the magic of this starry Christmas Eve bring hope and wonder into your heart.'],
    [-0.95, -1.9, 0.92, 0.82, 0.82, 0xc93b42, 0xf7e199, 0.2, 0.08, 'Golden Memories', 'Here is to cherished traditions, familiar carols, and memories you will treasure all year.'],
    [1.52, -1.45, 0.76, 0.52, 0.76, 0xe8a838, 0xb8242e, -0.6, 0.08, 'Bright Cheer', 'Sending you a pocketful of festive cheer and a sparkling Happy Christmas!'],
    [-2.12, -0.65, 0.66, 0.66, 0.66, 0x8d3b72, 0xffd97d, 0.5, 0.08, 'Sugarplum Dreams', 'May your holiday season be sweet, restful, and full of pleasant surprises.'],
    // Outer ring presents
    [2.65, 0.35, 0.84, 0.58, 0.7, 0x1f6e58, 0xf4d35e, -0.25, 0.08, 'Winter Blessing', 'May kindness find you at every turn and warmth follow you into the new year.'],
    [-2.68, 0.42, 0.74, 0.7, 0.74, 0xb52b38, 0xffffff, 0.62, 0.08, 'Cozy Comfort', 'Wrap up warm, slow down, and enjoy the simple magic of Christmas night.'],
    [2.28, -0.78, 0.64, 0.46, 0.64, 0x3b6998, 0xffd166, 0.95, 0.08, 'Northern Lights', 'Look up at the winter sky — wishing you a season as bright as the Northern Lights.'],
    [-0.68, 2.55, 0.86, 0.5, 0.68, 0xd94f4f, 0xffe8a3, -0.45, 0.08, 'Season of Love', 'Happy Christmas! Grateful for the warmth, friendship, and light you share.'],
    [1.32, 2.48, 0.62, 0.44, 0.62, 0x7b3e6b, 0xfff0c2, 0.3, 0.08, 'Midnight Magic', 'Listen closely — Santa’s sleigh bells are ringing across the snowy rooftops!'],
    [-1.95, -1.78, 0.78, 0.54, 0.72, 0x2e856e, 0xd62839, -0.75, 0.08, 'Fresh Snowfall', 'May your new year be as fresh, bright, and full of promise as newly fallen snow.'],
    [0.25, -2.52, 0.82, 0.6, 0.7, 0xe09f3e, 0xffffff, 0.15, 0.08, 'Festive Harmony', 'Wishing you harmony at home, joy at your table, and peace in every day ahead.'],
    // Stacked smaller gifts on top of larger boxes
    [1.75, 1.35, 0.52, 0.42, 0.52, 0x2c6fbb, 0xffd166, -0.3, 0.82, 'A Little Extra Joy', 'Sometimes the smallest gifts under the tree hold the biggest smiles. Happy Christmas!'],
    [-1.85, 1.15, 0.54, 0.44, 0.54, 0xd62839, 0xffffff, 0.55, 0.70, 'Ribboned Wish', 'Unwrap a moment of pure holiday magic — wishing you every happiness this Christmas!'],
    [-0.95, -1.9, 0.5, 0.4, 0.5, 0x1d7850, 0xffe28a, -0.4, 0.90, 'Starlight Keepsake', 'May your Christmas shine with hope, warmth, and wonderful days to come.'],
  ];

  giftsConfig.forEach((cfg) => createGift(...cfg));

  // -------------------------------------------------------
  // 4. Cottages + Stepping-Stone Paths & Pathway Lanterns
  // -------------------------------------------------------
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7e94, roughness: 0.9 });
  const lanternBulbGeo = new THREE.SphereGeometry(0.11, 8, 8);

  function createPathToCottage(cx, cz) {
    const start = new THREE.Vector2(cx, cz).normalize().multiplyScalar(5.0);
    const end = new THREE.Vector2(cx, cz);
    const steps = 5;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(start.x, end.x, t);
      const pz = THREE.MathUtils.lerp(start.y, end.y, t);
      const py = getGroundHeight(px, pz);

      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8), stoneMat);
      stone.position.set(px, py + 0.03, pz);
      stone.receiveShadow = true;
      scene.add(stone);

      if (i === 2 || i === 4) {
        const sideOffset = (i % 2 === 0 ? 1 : -1) * 0.55;
        const lx = px + sideOffset;
        const lz = pz + sideOffset * 0.3;
        const ly = getGroundHeight(lx, lz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), woodMat);
        post.position.set(lx, ly + 0.25, lz);
        const bulb = new THREE.Mesh(
          lanternBulbGeo,
          new THREE.MeshStandardMaterial({
            color: 0xffe599,
            emissive: 0xffb84d,
            emissiveIntensity: 2.0,
          })
        );
        bulb.position.set(lx, ly + 0.52, lz);
        scene.add(post, bulb);
      }
    }
  }

  function createCottage(x, z, rotY, wallColor, roofColor) {
    const cottage = new THREE.Group();
    const baseY = getGroundHeight(x, z);
    cottage.position.set(x, baseY, z);
    cottage.rotation.y = rotY;

    const w = 3.2;
    const h = 2.1;
    const d = 2.8;

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 })
    );
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    cottage.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.65, 1.7, 4),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8 })
    );
    roof.position.y = h + 0.82;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    cottage.add(roof);

    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.74, 1.55, 4), snowCapMat);
    roofSnow.position.y = h + 0.94;
    roofSnow.rotation.y = Math.PI / 4;
    cottage.add(roofSnow);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 1.15, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x542c17, roughness: 0.85 })
    );
    door.position.set(0, 0.58, d / 2 + 0.02);
    cottage.add(door);

    const doorWreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.055, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d7042, roughness: 0.7 })
    );
    doorWreath.position.set(0, 0.85, d / 2 + 0.09);
    cottage.add(doorWreath);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: 0xffb340,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    });

    [
      [-0.95, 1.1, d / 2 + 0.03, 0],
      [0.95, 1.1, d / 2 + 0.03, 0],
      [w / 2 + 0.03, 1.1, 0, Math.PI / 2],
      [-w / 2 - 0.03, 1.1, 0, -Math.PI / 2],
    ].forEach(([wx, wy, wz, ry]) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), winMat);
      win.position.set(wx, wy, wz);
      win.rotation.y = ry;
      cottage.add(win);
    });

    const porchLight = new THREE.PointLight(0xffb74d, 2.5, 8.5, 1.8);
    porchLight.position.set(0, 1.4, d / 2 + 0.8);
    cottage.add(porchLight);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 1.4, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x6f4b43, roughness: 0.9 })
    );
    chimney.position.set(0.8, h + 1.1, -0.4);
    cottage.add(chimney);

    const worldChimney = new THREE.Vector3(0.8, h + 1.85, -0.4)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
      .add(cottage.position);

    for (let s = 0; s < 7; s++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 + Math.random() * 0.12, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xdce6f5, transparent: true, opacity: 0.34 })
      );
      puff.userData = { origin: worldChimney.clone(), life: Math.random() };
      scene.add(puff);
      smokeParticles.push(puff);
    }

    scene.add(cottage);
    createPathToCottage(x, z);
  }

  createCottage(-9.5, -6.5, 0.65, 0xe2d4bf, 0x702c2c);
  createCottage(9.5, -5.8, -0.68, 0xd4c3ac, 0x294c3c);
  createCottage(-11.2, 3.8, 1.25, 0xdfd0ba, 0x68352e);
  createCottage(11.0, 4.8, -1.2, 0xe5d8c5, 0x3b4963);
  createCottage(0.2, -11.8, 0.05, 0xdccbb4, 0x752e32);

  // -------------------------------------------------------
  // 5. Streetlamps + Swooping Garland Light Strands
  // -------------------------------------------------------
  const lampTops = [];
  function createStreetlamp(x, z) {
    const g = new THREE.Group();
    const y = getGroundHeight(x, z);
    g.position.set(x, y, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x1b222e, roughness: 0.5, metalness: 0.7 })
    );
    pole.position.y = 1.3;
    g.add(pole);

    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffe49c,
        emissive: 0xffc75f,
        emissiveIntensity: 2.3,
      })
    );
    lantern.position.y = 2.72;
    g.add(lantern);

    const light = new THREE.PointLight(0xffcb6b, 2.5, 8, 1.8);
    light.position.y = 2.72;
    g.add(light);

    scene.add(g);
    lampTops.push(new THREE.Vector3(x, y + 2.62, z));
  }

  createStreetlamp(-4.6, 4.0);
  createStreetlamp(4.6, 4.0);
  createStreetlamp(5.6, -3.5);
  createStreetlamp(-5.6, -3.5);

  // Draping Garland Strands between Streetlamps
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x1d2d25 });
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);

  for (let i = 0; i < lampTops.length; i++) {
    const p1 = lampTops[i];
    const p2 = lampTops[(i + 1) % lampTops.length];
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    mid.y -= 0.75; // catenary sag

    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.02, 4, false), cableMat);
    scene.add(wire);

    const strandBulbs = 12;
    for (let b = 1; b < strandBulbs; b++) {
      const pt = curve.getPoint(b / strandBulbs);
      const bulb = new THREE.Mesh(
        bulbGeo,
        new THREE.MeshStandardMaterial({
          color: 0xffd166,
          emissive: 0xffd166,
          emissiveIntensity: 1.6,
        })
      );
      bulb.position.copy(pt);
      bulb.userData = { phase: b * 0.6 + i };
      scene.add(bulb);
      garlandBulbs.push(bulb);
    }
  }

  // -------------------------------------------------------
  // 6. Cheerful Snowman & Surrounding Pine Forest
  // -------------------------------------------------------
  const snowman = new THREE.Group();
  snowman.position.set(3.8, getGroundHeight(3.8, 2.6), 2.6);
  snowman.rotation.y = -0.45;
  const snowBodyMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.7 });

  const sBottom = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 18), snowBodyMat);
  sBottom.position.y = 0.52;
  const sMid = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), snowBodyMat);
  sMid.position.y = 1.28;
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 18), snowBodyMat);
  sHead.position.y = 1.86;
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.065, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.6 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.62;
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: 0xf77f00 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 1.86, 0.34);
  const hatBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x161922 })
  );
  hatBrim.position.y = 2.13;
  const hatTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.36, 16),
    new THREE.MeshStandardMaterial({ color: 0x161922 })
  );
  hatTop.position.y = 2.33;

  snowman.add(sBottom, sMid, sHead, scarf, carrot, hatBrim, hatTop);
  scene.add(snowman);

  function createWildPine(x, z, scale = 1) {
    const g = new THREE.Group();
    const y = getGroundHeight(x, z);
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const t = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b2f1c })
    );
    t.position.y = 0.45;
    g.add(t);

    [
      { r: 1.15, h: 1.6, y: 1.35 },
      { r: 0.88, h: 1.35, y: 2.25 },
      { r: 0.56, h: 1.1, y: 3.0 },
    ].forEach((layer) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(layer.r, layer.h, 12), pineMat);
      c.position.y = layer.y;
      c.castShadow = true;
      g.add(c);
    });

    scene.add(g);
  }

  [
    [-15, -13, 1.3], [-18, -5, 1.15], [-16, 8, 1.35], [-12, 14, 1.1],
    [-6, -17, 1.4], [5, -17, 1.25], [15, -13, 1.45], [18, -3, 1.2],
    [16, 9, 1.3], [11, 14, 1.05], [-21, 1, 1.5], [20, 2, 1.4],
    [-14, -18, 1.2], [13, -18, 1.35], [-8, 17, 1.15], [7, 16, 1.2],
    [-22, -11, 1.45], [22, -10, 1.35], [-24, 10, 1.3], [24, 10, 1.4],
  ].forEach(([x, z, s]) => createWildPine(x, z, s));

  // -------------------------------------------------------
  // 7. Articulated Santa & Galloping Reindeer Sleigh + Golden Reins
  // -------------------------------------------------------
  const sleighSystem = new THREE.Group();
  scene.add(sleighSystem);

  const sleighMat = new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.32 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0x996d14,
    emissiveIntensity: 0.4,
    metalness: 0.7,
    roughness: 0.25,
  });

  const sleighHull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 2.0), sleighMat);
  sleighHull.position.y = 0.45;
  const sleighBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.22), sleighMat);
  sleighBack.position.set(0, 0.85, -0.9);
  const runnerL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.3), goldTrimMat);
  runnerL.position.set(-0.55, 0.05, 0.1);
  const runnerR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.3), goldTrimMat);
  runnerR.position.set(0.55, 0.05, 0.1);

  const santaBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.72, 12),
    new THREE.MeshStandardMaterial({ color: 0xd62839 })
  );
  santaBody.position.set(0, 1.0, -0.15);
  const santaHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffd8be })
  );
  santaHead.position.set(0, 1.48, -0.15);
  const santaHat = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0xd62839 })
  );
  santaHat.position.set(0, 1.74, -0.2);
  santaHat.rotation.x = -0.3;

  const giftSack = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.9 })
  );
  giftSack.position.set(0, 0.95, -0.58);

  sleighSystem.add(
    sleighHull,
    sleighBack,
    runnerL,
    runnerR,
    santaBody,
    santaHead,
    santaHat,
    giftSack
  );

  const reindeerMat = new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.8 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  const reinMat = new THREE.MeshBasicMaterial({ color: 0xffe48f });

  [
    [-0.55, 0.45, 2.4, false, 0],
    [0.55, 0.45, 2.4, false, 0.7],
    [-0.55, 0.52, 4.1, false, 1.3],
    [0.55, 0.52, 4.1, true, 2.0],
  ].forEach(([rx, ry, rz, isRudolph, phase]) => {
    const deer = new THREE.Group();
    deer.position.set(rx, ry, rz);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.74), reindeerMat);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.18), reindeerMat);
    neck.position.set(0, 0.24, 0.28);
    neck.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.3), reindeerMat);
    head.position.set(0, 0.42, 0.42);
    const antlerL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), antlerMat);
    antlerL.position.set(-0.09, 0.6, 0.38);
    antlerL.rotation.z = 0.35;
    const antlerR = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), antlerMat);
    antlerR.position.set(0.09, 0.6, 0.38);
    antlerR.rotation.z = -0.35;

    deer.add(body, neck, head, antlerL, antlerR);

    // 4 Articulated Galloping Legs
    const legGeo = new THREE.BoxGeometry(0.07, 0.34, 0.07);
    [
      [-0.1, -0.22, 0.24, 0],
      [0.1, -0.22, 0.24, 0.4],
      [-0.1, -0.22, -0.24, Math.PI],
      [0.1, -0.22, -0.24, Math.PI + 0.4],
    ].forEach(([lx, ly, lz, legPhase]) => {
      const leg = new THREE.Mesh(legGeo, reindeerMat);
      leg.position.set(lx, ly, lz);
      leg.userData = { phase: phase + legPhase };
      deer.add(leg);
      deerLegs.push(leg);
    });

    if (isRudolph) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2a3c })
      );
      nose.position.set(0, 0.41, 0.6);
      const noseLight = new THREE.PointLight(0xff2a3c, 3.0, 5.5);
      noseLight.position.copy(nose.position);
      deer.add(nose, noseLight);
    }

    sleighSystem.add(deer);

    // Golden Rein connecting Santa to each Reindeer
    const reinCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rx > 0 ? 0.16 : -0.16, 1.15, 0.1),
      new THREE.Vector3(rx * 0.6, 0.72, rz * 0.5),
      new THREE.Vector3(rx, ry + 0.36, rz + 0.35)
    );
    const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 16, 0.015, 4, false), reinMat);
    sleighSystem.add(rein);
  });

  const sleighGlow = new THREE.PointLight(0xffdc80, 3.5, 11);
  sleighGlow.position.set(0, 0.5, 0);
  sleighSystem.add(sleighGlow);

  sleighSystem.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.interactiveType = 'sleigh';
      interactiveTargets.push(obj);
    }
  });

  function applyLightPalette(modeIdx) {
    const colors = lightModes[modeIdx].colors;
    treeOrnaments.forEach((orb, i) => {
      const col = colors[i % colors.length];
      orb.material.color.setHex(col);
      orb.material.emissive.setHex(col);
    });
    garlandBulbs.forEach((b, i) => {
      const col = colors[i % colors.length];
      b.material.color.setHex(col);
      b.material.emissive.setHex(col);
    });
    treePointLight.color.setHex(colors[0]);
  }

  applyLightPalette(0);

  return {
    interactiveTargets,
    smokeParticles,
    treeOrnaments,
    garlandBulbs,
    giftBoxes,
    deerLegs,
    starTopper,
    treePointLight,
    snowman,
    sleighSystem,
    applyLightPalette,
  };
}
