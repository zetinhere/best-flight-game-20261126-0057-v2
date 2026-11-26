// Storm Slalom — the arcade flight model: throttle, pitch, bank and the
// storm's gusts. Speed buys lift; slow down and the plane sinks; bank to
// turn; gusts shove the plane sideways and the pilot corrects.
import { CONFIG } from './config.js';

export function createFlight() {
  return {
    // State
    position: new THREE.Vector3(CONFIG.runwayStart.x, 6, 0),
    heading: 0, // radians, 0 = +X down the strait
    pitch: 0,
    roll: 0,
    speed: 0,
    throttle: 0,
    airborne: false,
    crashed: false,
    landed: false,
    // Per-frame inputs, set by input.js
    pitchInput: 0,
    rollInput: 0,
    throttleInput: 0,
    gust: 0,
    gustTarget: 0,
    gustTimer: 0,
    verticalSpeed: 0,

    reset() {
      this.position.set(CONFIG.runwayStart.x, 6, 0);
      this.heading = 0;
      this.pitch = 0;
      this.roll = 0;
      this.speed = 0;
      this.throttle = 0;
      this.airborne = false;
      this.crashed = false;
      this.landed = false;
      this.verticalSpeed = 0;
    },

    update(dt, onGround) {
      // Throttle eases toward the lever.
      this.throttle = THREE.MathUtils.clamp(
        this.throttle + this.throttleInput * dt * 0.9, 0, 1,
      );
      // Accelerate, drag grows with speed squared.
      const thrust = this.throttle * CONFIG.accel;
      const drag = CONFIG.drag * this.speed * this.speed * 0.02 + 1.2;
      this.speed = Math.max(0, this.speed + (thrust - drag) * dt);

      // Pitch and roll answer the stick at once, damped.
      this.pitch = THREE.MathUtils.clamp(
        this.pitch + this.pitchInput * CONFIG.pitchRate * dt, -0.55, 0.55,
      );
      this.roll = THREE.MathUtils.clamp(
        this.roll + this.rollInput * CONFIG.rollRate * dt, -1.1, 1.1,
      );
      // Stick released: the plane levels itself gently.
      if (this.pitchInput === 0) this.pitch = THREE.MathUtils.damp(this.pitch, 0, 1.2, dt);
      if (this.rollInput === 0) this.roll = THREE.MathUtils.damp(this.roll, 0, 1.6, dt);

      // Bank turns the nose; pitch trades speed for climb.
      this.heading -= this.roll * CONFIG.turnAuthority * (this.speed / CONFIG.cruiseSpeed) * dt;
      const forward = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));

      // Lift: enough speed and the plane climbs with pitch; too slow and it sinks.
      const lift = THREE.MathUtils.clamp(this.speed / CONFIG.cruiseSpeed, 0, 1.6);
      const climb = Math.sin(this.pitch) * this.speed * lift;
      const sink = this.speed < CONFIG.minSpeed
        ? (CONFIG.minSpeed - this.speed) * CONFIG.gravitySink * 0.12
        : 0;
      this.verticalSpeed = THREE.MathUtils.damp(
        this.verticalSpeed, climb - sink, 2.5, dt,
      );

      // Storm gusts: a sideways shove that changes every few seconds.
      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        this.gustTimer = CONFIG.gustPeriod * (0.6 + Math.random() * 0.8);
        this.gustTarget = (Math.random() * 2 - 1) * CONFIG.gustStrength;
      }
      this.gust = THREE.MathUtils.damp(this.gust, this.gustTarget, 0.8, dt);

      // Integrate.
      this.position.addScaledVector(forward, this.speed * dt);
      this.position.y += this.verticalSpeed * dt;
      this.position.z += this.gust * dt * (this.airborne ? 1 : 0.2);
      this.position.y = Math.min(this.position.y, CONFIG.maxAltitude);

      // Ground contact.
      const groundY = 6;
      if (this.position.y <= groundY) {
        this.position.y = groundY;
        if (!onGround(this)) {
          // Down away from a runway means ditching in the storm sea.
          this.crashed = true;
          this.verticalSpeed = 0;
        } else {
          // Touchdown on a strip: hard or banked landings still crash.
          if (this.airborne && (this.speed > 95 || Math.abs(this.roll) > 0.5)) {
            this.crashed = true;
          }
          this.verticalSpeed = 0;
        }
      }
      // Liftoff.
      if (!this.airborne && this.speed > CONFIG.minSpeed + 6 && this.pitch > 0.04) {
        this.airborne = true;
      }
      // Sea or rock is a crash; the sea plane sits at y = 0.
      if (this.position.y <= 1.5 && this.airborne) this.crashed = true;
    },

    // Compass heading in degrees: 0 = east down the strait, 90 = south.
    headingDegrees() {
      let d = (-this.heading * 180) / Math.PI;
      d = ((d % 360) + 360) % 360;
      return d;
    },

    knots() {
      return Math.round(this.speed * 1.94384);
    },
  };
}
