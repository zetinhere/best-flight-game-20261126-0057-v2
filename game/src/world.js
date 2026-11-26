// Storm Slalom — the night strait: sea, storm clouds, rain, lightning,
// the departure runway, the lighthouse, rocky islets and the slalom gates.
// Everything here is built from primitives and one seeded random stream.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

export function buildWorld(scene) {
  const rng = mulberry32(CONFIG.seed);
  const world = {
    gates: [],
    gateMeshes: [],
    rain: null,
    rainVelocities: null,
    lightning: null,
    lightningTimer: 4,
    lightningFlash: 0,
    clouds: [],
    sea: null,
    seaBase: null,
    lighthouseBeam: null,
    update,
  };

  // --- Sky and fog: a low, bruised-purple night -------------------------
  scene.background = new THREE.Color(0x070a18);
  scene.fog = new THREE.FogExp2(0x0a0e22, 0.0016);

  const ambient = new THREE.AmbientLight(0x2a3560, 0.85);
  scene.add(ambient);
  const moon = new THREE.DirectionalLight(0x8fa8ff, 0.5);
  moon.position.set(-300, 400, -250);
  scene.add(moon);
  const flash = new THREE.PointLight(0xcfe4ff, 0, 900, 1.4);
  flash.position.set(0, 220, 0);
  scene.add(flash);
  world.flashLight = flash;

  // --- Sea: a wide dark plane whose vertices heave slowly ---------------
  const seaGeo = new THREE.PlaneGeometry(5200, 1400, 96, 26);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0b1c2e, roughness: 0.55, metalness: 0.35, flatShading: true,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(1500, 0, 0);
  scene.add(sea);
  world.sea = sea;
  world.seaBase = seaGeo.attributes.position.array.slice();

  // --- Storm clouds: dark lumps drifting above the strait --------------
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x11142a, roughness: 1, metalness: 0, flatShading: true,
    transparent: true, opacity: 0.92,
  });
  for (let i = 0; i < 46; i++) {
    const lump = new THREE.Group();
    const puffs = 2 + Math.floor(rng() * 3);
    for (let j = 0; j < puffs; j++) {
      const r = range(rng, 28, 70);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 6), cloudMat);
      puff.position.set(range(rng, -60, 60), range(rng, -8, 10), range(rng, -40, 40));
      puff.scale.y = 0.45;
      lump.add(puff);
    }
    lump.position.set(range(rng, -200, 3200), range(rng, 190, 300), range(rng, -520, 520));
    lump.userData.speed = range(rng, 1.5, 4);
    scene.add(lump);
    world.clouds.push(lump);
  }

  // --- Rain: a curtain of streaks that follows the plane ----------------
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(CONFIG.rainCount * 3);
  const rainVel = new Float32Array(CONFIG.rainCount);
  for (let i = 0; i < CONFIG.rainCount; i++) {
    rainPos[i * 3] = range(rng, -90, 90);
    rainPos[i * 3 + 1] = range(rng, 0, 120);
    rainPos[i * 3 + 2] = range(rng, -90, 90);
    rainVel[i] = range(rng, 55, 85);
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({
    color: 0x9fb6dd, size: 0.38, transparent: true, opacity: 0.45,
    sizeAttenuation: true,
  }));
  scene.add(rain);
  world.rain = rain;
  world.rainVelocities = rainVel;

  // --- Lightning: a jagged bolt drawn fresh on every strike -------------
  const boltMat = new THREE.LineBasicMaterial({ color: 0xe8f2ff, transparent: true, opacity: 0 });
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
  const bolt = new THREE.Line(boltGeo, boltMat);
  scene.add(bolt);
  world.lightning = bolt;

  // --- Departure runway: a storm-lit strip on a concrete pier -----------
  buildRunway(scene, CONFIG.runwayStart.x, 0, CONFIG.runwayLength, 0x1a2b45);
  // --- Finish strip: the far runway the run ends on ---------------------
  buildRunway(scene, CONFIG.finishStrip.x, 0, CONFIG.runwayLength, 0x14263e);

  // --- Lighthouse on the northern rocks, beam sweeping the strait -------
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1c2233, roughness: 1, flatShading: true });
  const rock = new THREE.Mesh(new THREE.ConeGeometry(46, 60, 7), rockMat);
  rock.position.set(1500, 26, -330);
  scene.add(rock);
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(7, 9, 52, 10),
    new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.8 }),
  );
  tower.position.set(1500, 82, -330);
  scene.add(tower);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(6, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
  );
  lamp.position.set(1500, 112, -330);
  scene.add(lamp);
  const beam = new THREE.SpotLight(0xffe9a8, 900, 900, 0.22, 0.5, 1.2);
  beam.position.set(1500, 112, -330);
  beam.target.position.set(1500, 40, 200);
  scene.add(beam);
  scene.add(beam.target);
  world.lighthouseBeam = beam;

  // --- Rocky islets scattered off the racing line -----------------------
  for (let i = 0; i < 18; i++) {
    const x = range(rng, 100, 3100);
    const z = pickSide(rng) * range(rng, 150, 480);
    const h = range(rng, 14, 55);
    const islet = new THREE.Mesh(new THREE.ConeGeometry(range(rng, 18, 42), h, 6), rockMat);
    islet.position.set(x, h / 2 - 2, z);
    scene.add(islet);
  }

  // --- Slalom gates: glowing rings alternating left and right -----------
  let side = -1;
  for (let i = 0; i < CONFIG.gateCount; i++) {
    side = -side;
    const x = CONFIG.gateFirstX + i * CONFIG.gateSpacing;
    const z = side * range(rng, 55, 95);
    const y = range(rng, 45, 130);
    const gate = { index: i, x, y, z, radius: 26, passed: false, missed: false };
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(gate.radius, 1.6, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.9 }),
    );
    ring.position.set(x, y, z);
    // Rings face down the strait so the pilot flies through them.
    ring.rotation.y = Math.PI / 2;
    scene.add(ring);
    // A small beacon light under each gate so it reads at night.
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff4fd8 }),
    );
    beacon.position.set(x, y - gate.radius - 6, z);
    scene.add(beacon);
    gate.mesh = ring;
    gate.beacon = beacon;
    world.gates.push(gate);
    world.gateMeshes.push(ring);
  }

  // Next-gate arrow: a floating chevron above the plane's nose direction.
  return world;

  function pickSide(r) {
    return r() < 0.5 ? -1 : 1;
  }

  function buildRunway(sceneRef, centreX, centreZ, length, deckColor) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(length, 6, 42),
      new THREE.MeshStandardMaterial({ color: deckColor, roughness: 0.9 }),
    );
    deck.position.set(centreX, 1, centreZ);
    sceneRef.add(deck);
    // Centre-line dashes.
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffd76a });
    for (let d = -length / 2 + 12; d < length / 2; d += 24) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 2.4), dashMat);
      dash.position.set(centreX + d, 4.2, centreZ);
      sceneRef.add(dash);
    }
    // Edge lights, alternating blue-white.
    for (let d = -length / 2 + 6; d <= length / 2; d += 18) {
      for (const z of [-20, 20]) {
        const lampMesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.1, 6, 5),
          new THREE.MeshBasicMaterial({ color: z < 0 ? 0x66aaff : 0xffffff }),
        );
        lampMesh.position.set(centreX + d, 4.6, centreZ + z);
        sceneRef.add(lampMesh);
      }
    }
    // Threshold bar at the far end.
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.5, 38),
      new THREE.MeshBasicMaterial({ color: 0x37ff9e }),
    );
    bar.position.set(centreX + length / 2 - 4, 4.3, centreZ);
    sceneRef.add(bar);
  }

  function update(dt, time, planePos) {
    // Sea heave.
    const pos = world.sea.geometry.attributes.position;
    const base = world.seaBase;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const bz = base[i * 3 + 2];
      pos.array[i * 3 + 1] = Math.sin(bx * 0.02 + time * 0.9) * 1.6
        + Math.cos(bz * 0.03 + time * 0.6) * 1.2;
    }
    pos.needsUpdate = true;

    // Clouds drift downwind.
    for (const cloud of world.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 3400) cloud.position.x = -300;
    }

    // Rain falls and wraps around the plane.
    const rp = world.rain.geometry.attributes.position;
    for (let i = 0; i < CONFIG.rainCount; i++) {
      rp.array[i * 3 + 1] -= world.rainVelocities[i] * dt;
      rp.array[i * 3] -= 12 * dt; // slant with the wind
      if (rp.array[i * 3 + 1] < 0) {
        rp.array[i * 3 + 1] = 120;
        rp.array[i * 3] = planePos.x + range(Math.random, -90, 90);
        rp.array[i * 3 + 2] = planePos.z + range(Math.random, -90, 90);
      }
    }
    rp.needsUpdate = true;
    world.rain.position.set(0, 0, 0);

    // Lightning: schedule strikes, flash the sky, draw a bolt.
    world.lightningTimer -= dt;
    if (world.lightningTimer <= 0) {
      world.lightningTimer = range(Math.random, CONFIG.lightningEvery[0], CONFIG.lightningEvery[1]);
      world.lightningFlash = 1;
      strikeBolt(planePos);
    }
    if (world.lightningFlash > 0) {
      world.lightningFlash = Math.max(0, world.lightningFlash - dt * 2.2);
      const f = world.lightningFlash;
      world.flashLight.intensity = f * 2600;
      scene.background.setHex(0x070a18).lerp(new THREE.Color(0x3a4a7a), f * 0.55);
      world.lightning.material.opacity = f;
    } else {
      world.flashLight.intensity = 0;
      world.lightning.material.opacity = 0;
      scene.background.setHex(0x070a18);
    }

    // Lighthouse beam sweeps.
    const a = time * 0.35;
    world.lighthouseBeam.target.position.set(
      1500 + Math.sin(a) * 500, 30, -330 + Math.cos(a) * 500,
    );

    // Gate pulse: the next gate breathes, passed gates go green.
    for (const gate of world.gates) {
      if (gate.passed) {
        gate.mesh.material.color.setHex(0x37ff9e);
        gate.beacon.material.color.setHex(0x37ff9e);
      } else if (gate.missed) {
        gate.mesh.material.color.setHex(0x8899aa);
        gate.beacon.material.color.setHex(0x8899aa);
      }
    }
  }

  function strikeBolt(planePos) {
    const bx = planePos.x + range(Math.random, -260, 260);
    const bz = planePos.z + range(Math.random, -260, 260);
    const pts = world.lightning.geometry.attributes.position;
    let x = bx;
    let z = bz;
    for (let i = 0; i < 12; i++) {
      const y = 260 - (i * 260) / 11;
      pts.array[i * 3] = x;
      pts.array[i * 3 + 1] = y;
      pts.array[i * 3 + 2] = z;
      x += range(Math.random, -22, 22);
      z += range(Math.random, -22, 22);
    }
    pts.needsUpdate = true;
    world.flashLight.position.set(bx, 220, bz);
  }
}
