// Storm Slalom — cameras and light: a chase camera that trails the plane
// without fighting the pilot, and a cockpit camera that sits at the nose
// with the lit panel in frame. The camera never rolls with the plane, so
// the horizon stays readable in a storm.
import { CONFIG } from './config.js';

export function createCameras(renderer, plane) {
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 6000);
  const state = {
    mode: 'chase', // 'chase' | 'cockpit'
    pos: new THREE.Vector3(-60, 12, 0),
    look: new THREE.Vector3(0, 6, 0),
    toggle() {
      this.mode = this.mode === 'chase' ? 'cockpit' : 'chase';
      return this.mode;
    },
  };

  function update(dt, flight) {
    const p = flight.position;
    const forward = new THREE.Vector3(Math.cos(flight.heading), 0, -Math.sin(flight.heading));
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    if (state.mode === 'cockpit') {
      // Sit just behind the canopy, look straight down the nose.
      const eye = p.clone()
        .addScaledVector(forward, CONFIG.cockpitOffset.z)
        .addScaledVector(right, CONFIG.cockpitOffset.x);
      eye.y += CONFIG.cockpitOffset.y;
      camera.position.copy(eye);
      camera.up.set(0, 1, 0);
      const look = p.clone().addScaledVector(forward, 60);
      look.y += flight.pitch * 30;
      camera.lookAt(look);
    } else {
      // Chase: behind and above, eased so it never snaps.
      const target = p.clone()
        .addScaledVector(forward, -CONFIG.chaseDistance)
        .addScaledVector(right, flight.roll * 4);
      target.y = p.y + CONFIG.chaseHeight - flight.pitch * 6;
      const k = 1 - Math.exp(-dt * 5);
      state.pos.lerp(target, k);
      const lookTarget = p.clone().addScaledVector(forward, 26);
      lookTarget.y = p.y + 1;
      state.look.lerp(lookTarget, 1 - Math.exp(-dt * 8));
      camera.position.copy(state.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(state.look);
    }
    const aspect = window.innerWidth / window.innerHeight;
    if (Math.abs(camera.aspect - aspect) > 0.001) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
  }

  function snap(flight) {
    const p = flight.position;
    const forward = new THREE.Vector3(Math.cos(flight.heading), 0, -Math.sin(flight.heading));
    state.pos.copy(p).addScaledVector(forward, -CONFIG.chaseDistance);
    state.pos.y = p.y + CONFIG.chaseHeight;
    state.look.copy(p).addScaledVector(forward, 26);
    camera.position.copy(state.pos);
    camera.lookAt(state.look);
  }

  return { camera, state, update, snap };
}
