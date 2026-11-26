// Storm Slalom — the game loop: title, takeoff, the 14-gate slalom, the
// landing on the far strip, crash and finish. One file owns the race state;
// the flight model, the world, the cameras and the HUD each own their job.
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { buildPlane } from './plane.js';
import { createFlight } from './physics.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { createCameras } from './render.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot'); // title | chase | cockpit | gates | finish

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const world = buildWorld(scene);
const planeParts = buildPlane(scene);
const flight = createFlight();
const input = createInput(renderer.domElement);
const hud = createHud();
const audio = createAudio();
const cameras = createCameras(renderer, planeParts.group);

// --- Race state -----------------------------------------------------------
const race = {
  state: 'title', // title | flying | crashed | finished
  timeLeft: CONFIG.startTime,
  fuel: CONFIG.maxFuel,
  gatesCleared: 0,
  gatesMissed: 0,
  nextGate: 0,
  score: 0,
  elapsed: 0,
  paused: false,
  flashSinceStrike: 0,
  warning: '',
};

function resetRace() {
  flight.reset();
  race.timeLeft = CONFIG.startTime;
  race.fuel = CONFIG.maxFuel;
  race.gatesCleared = 0;
  race.gatesMissed = 0;
  race.nextGate = 0;
  race.score = 0;
  race.elapsed = 0;
  race.state = 'title';
  race.warning = '';
  for (const gate of world.gates) {
    gate.passed = false;
    gate.missed = false;
    gate.mesh.material.color.setHex(0xff4fd8);
    gate.beacon.material.color.setHex(0xff4fd8);
  }
  hud.hideEnd();
  hud.showTitle(true);
  cameras.state.mode = 'chase';
  cameras.snap(flight);
}

function startRace() {
  race.state = 'flying';
  hud.showTitle(false);
  audio.ensure();
  hud.message('TAKE OFF — full throttle, pull up at 60 kt!');
}

function endRace(crashed, reason) {
  race.state = crashed ? 'crashed' : 'finished';
  const timeBonus = crashed ? 0 : Math.round(race.timeLeft * 10);
  const finalScore = race.score + timeBonus;
  const gates = `${race.gatesCleared}/${CONFIG.gateCount}`;
  if (crashed) {
    audio.buzz();
    hud.showEnd(`
      <h1>DOWN IN THE STORM</h1>
      <p>${reason}</p>
      <p>Gates cleared: <b>${gates}</b> &nbsp;·&nbsp; Score: <b>${race.score}</b></p>
      <p class="start">Press R to fly again</p>`);
  } else {
    hud.showEnd(`
      <h1>RUN COMPLETE!</h1>
      <p>You threaded the Tempest Strait and landed on the far strip.</p>
      <p>Gates: <b>${gates}</b> &nbsp;·&nbsp; Time bonus: <b>+${timeBonus}</b><br>
      Final score: <b>${finalScore}</b></p>
      <p class="start">Press R to fly it faster</p>`);
  }
  race.score = finalScore;
}

// --- Runway test: is the plane over a strip? ------------------------------
function overRunway(f) {
  const strips = [
    { x: CONFIG.runwayStart.x, z: 0, len: CONFIG.runwayLength },
    { x: CONFIG.finishStrip.x, z: 0, len: CONFIG.runwayLength },
  ];
  for (const s of strips) {
    if (Math.abs(f.position.x - s.x) < s.len / 2 && Math.abs(f.position.z) < 21) return s;
  }
  return null;
}

function onGroundCheck(f) {
  const strip = overRunway(f);
  if (!strip) return false;
  // Landing on the far strip after the last gate finishes the run.
  if (strip.x === CONFIG.finishStrip.x && f.airborne && race.nextGate >= CONFIG.gateCount
    && f.speed < 95 && Math.abs(f.roll) < 0.5) {
    f.landed = true;
    endRace(false, '');
  }
  return true;
}

// --- Gate checks ------------------------------------------------------------
function checkGates() {
  if (race.nextGate >= CONFIG.gateCount) return;
  const gate = world.gates[race.nextGate];
  const p = flight.position;
  const dx = p.x - gate.x;
  // Passed the gate's plane: score it by how close to the ring centre.
  if (dx > 0) {
    const dy = p.y - gate.y;
    const dz = p.z - gate.z;
    const dist = Math.sqrt(dy * dy + dz * dz);
    if (dist <= gate.radius) {
      gate.passed = true;
      race.gatesCleared += 1;
      race.timeLeft += CONFIG.gateTimeBonus;
      race.fuel = Math.min(CONFIG.maxFuel, race.fuel + CONFIG.gateFuelBonus);
      const bonus = Math.max(100, Math.round(500 - dist * 8));
      race.score += bonus;
      audio.chime();
      hud.message(`GATE ${race.gatesCleared} — +${bonus} pts, +${CONFIG.gateTimeBonus}s`);
    } else {
      gate.missed = true;
      race.gatesMissed += 1;
      race.timeLeft -= CONFIG.missPenalty;
      audio.buzz();
      hud.message(`GATE MISSED — −${CONFIG.missPenalty}s`, 1800);
    }
    race.nextGate += 1;
    if (race.nextGate < CONFIG.gateCount) {
      const next = world.gates[race.nextGate];
      next.mesh.material.color.setHex(0x37e6ff);
      next.beacon.material.color.setHex(0x37e6ff);
    } else {
      hud.message('ALL GATES CLEAR — land on the far strip!', 3000);
    }
  }
}

// --- Screenshot staging (?shot=…) -------------------------------------------
function stageShot() {
  if (!SHOT) return;
  resetRace();
  if (SHOT === 'title') {
    // On the runway at night, storm overhead, title visible.
    hud.showTitle(true);
    race.state = 'title';
    flight.position.set(CONFIG.runwayStart.x, 6, 0);
    flight.throttle = 0.4;
    cameras.snap(flight);
  } else if (SHOT === 'chase') {
    // Mid-race: through gate 4's neighbourhood, chase camera.
    hud.showTitle(false);
    const g = world.gates[3];
    flight.position.set(g.x - 60, g.y + 6, g.z - 18);
    flight.heading = 0;
    flight.speed = 85;
    flight.throttle = 0.8;
    flight.airborne = true;
    race.state = 'flying';
    race.gatesCleared = 3;
    race.nextGate = 3;
    for (let i = 0; i < 3; i++) world.gates[i].passed = true;
    world.gates[3].mesh.material.color.setHex(0x37e6ff);
    cameras.snap(flight);
  } else if (SHOT === 'cockpit') {
    // Cockpit view: low over the sea, next gate ahead, instruments lit.
    hud.showTitle(false);
    const g = world.gates[6];
    flight.position.set(g.x - 90, g.y - 4, g.z + 10);
    flight.heading = 0.05;
    flight.speed = 78;
    flight.throttle = 0.75;
    flight.airborne = true;
    race.state = 'flying';
    race.gatesCleared = 6;
    race.nextGate = 6;
    for (let i = 0; i < 6; i++) world.gates[i].passed = true;
    world.gates[6].mesh.material.color.setHex(0x37e6ff);
    cameras.state.mode = 'cockpit';
    cameras.snap(flight);
  } else if (SHOT === 'gates') {
    // A wide view of the gate line under lightning.
    hud.showTitle(false);
    const g = world.gates[9];
    flight.position.set(g.x - 150, g.y + 45, g.z + 120);
    flight.heading = 0.35;
    flight.speed = 70;
    flight.throttle = 0.7;
    flight.airborne = true;
    race.state = 'flying';
    race.gatesCleared = 9;
    race.nextGate = 9;
    for (let i = 0; i < 9; i++) world.gates[i].passed = true;
    world.gates[9].mesh.material.color.setHex(0x37e6ff);
    world.lightningFlash = 0.9;
    cameras.snap(flight);
  } else if (SHOT === 'finish') {
    // Final approach to the far strip, all gates green.
    hud.showTitle(false);
    flight.position.set(CONFIG.finishStrip.x - 260, 55, 30);
    flight.heading = 0;
    flight.speed = 66;
    flight.throttle = 0.5;
    flight.airborne = true;
    race.state = 'flying';
    race.gatesCleared = CONFIG.gateCount;
    race.nextGate = CONFIG.gateCount;
    for (const gate of world.gates) gate.passed = true;
    cameras.snap(flight);
  }
}

// --- Main loop ---------------------------------------------------------------
const clock = new THREE.Clock();
let flashWas = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  input.poll();
  if (input.consume('pauseToggle') && race.state === 'flying') {
    race.paused = !race.paused;
    hud.message(race.paused ? 'PAUSED — P to resume' : 'FLYING', 1200);
  }
  if (input.consume('restartToggle')) resetRace();
  if (input.consume('muteToggle')) {
    const muted = audio.toggleMute();
    hud.message(muted ? 'Sound off' : 'Sound on', 1000);
  }
  if (input.consume('cameraToggle')) {
    const mode = cameras.state.toggle();
    hud.message(mode === 'cockpit' ? 'Cockpit view' : 'Chase view', 1000);
  }
  if (race.state === 'title' && input.anyKey) {
    input.anyKey = false;
    startRace();
  }
  if (race.state === 'title' && input.mouseDown) startRace();

  if (race.state === 'flying' && !race.paused) {
    flight.pitchInput = input.pitch;
    flight.rollInput = input.roll;
    flight.throttleInput = input.throttle;
    flight.update(dt, onGroundCheck);
    race.elapsed += dt;
    race.timeLeft -= dt;
    race.fuel -= flight.throttle * CONFIG.fuelBurnPerSecond * dt;
    if (race.fuel <= 0) {
      race.fuel = 0;
      flight.throttleInput = -1; // out of fuel: the engine dies
      race.warning = 'FUEL EMPTY — glide to a strip!';
    } else if (race.fuel < 25) {
      race.warning = 'LOW FUEL — next gate refuels';
    } else if (Math.abs(flight.gust) > 5) {
      race.warning = 'GUST — hold your line!';
    } else {
      race.warning = '';
    }
    checkGates();
    if (flight.crashed) {
      const reason = flight.position.y <= 2
        ? 'You ditched in the storm sea.'
        : 'You came down outside a runway.';
      endRace(true, reason);
    } else if (race.timeLeft <= 0) {
      race.timeLeft = 0;
      endRace(true, 'The clock ran out over the strait.');
    }
    audio.update(flight.throttle, flight.speed, dt);
  }

  // Lightning thunder follows the flash by a beat.
  if (world.lightningFlash > 0.5 && flashWas <= 0.5) audio.thunder();
  flashWas = world.lightningFlash;

  // Plane mesh follows the flight state.
  const p = flight.position;
  planeParts.group.position.copy(p);
  planeParts.group.rotation.set(0, 0, 0);
  planeParts.group.rotateY(flight.heading - Math.PI / 2);
  planeParts.group.rotateX(flight.pitch);
  planeParts.group.rotateZ(-flight.roll);
  // Propeller spins with throttle; strobe blinks.
  planeParts.prop.rotation.z += dt * (4 + flight.throttle * 60);
  planeParts.strobe.visible = Math.floor(time * 1.4) % 2 === 0;

  world.update(dt, time, p);
  cameras.update(dt, flight);

  // HUD.
  const next = race.nextGate < CONFIG.gateCount ? world.gates[race.nextGate] : null;
  hud.update({
    knots: flight.knots(),
    altitude: Math.max(0, p.y - 4),
    // Compass bearing: 0 = north, 90 = east down the strait.
    headingDeg: (flight.headingDegrees() + 90) % 360,
    timeLeft: Math.max(0, race.timeLeft),
    gatesCleared: race.gatesCleared,
    gateCount: CONFIG.gateCount,
    fuel: race.fuel,
    pitch: flight.pitch,
    roll: flight.roll,
    gust: flight.gust,
    warning: race.warning,
    nextGate: next,
    nextGateDist: next ? Math.hypot(next.x - p.x, next.z - p.z) : 0,
    nextGateAlt: next ? Math.round(next.y) : 0,
  });

  renderer.render(scene, cameras.camera);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
});

resetRace();
if (SHOT) stageShot();
animate();
