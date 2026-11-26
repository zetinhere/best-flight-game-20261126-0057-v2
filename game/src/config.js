// Storm Slalom — tuning constants. One place for every number the flight
// model, the storm and the race read, so a balance pass touches this file only.
export const CONFIG = {
  seed: 20261126,
  // Race
  gateCount: 14,
  startTime: 90, // seconds on the clock at takeoff
  gateTimeBonus: 8, // seconds added per gate cleared
  missPenalty: 5, // seconds lost per missed gate
  maxFuel: 100,
  fuelBurnPerSecond: 0.55, // at full throttle; gates refuel +12
  gateFuelBonus: 12,
  // Flight model (arcade)
  minSpeed: 28, // m/s — below this the plane sinks
  cruiseSpeed: 62,
  maxSpeed: 118,
  accel: 26, // m/s^2 at full throttle
  drag: 0.22,
  pitchRate: 0.9, // rad/s
  rollRate: 1.9,
  turnAuthority: 0.55, // how much bank turns the nose
  gravitySink: 9.5, // m/s^2 of sink when stalled
  liftFactor: 0.16,
  maxAltitude: 320,
  seaLevel: 0,
  // Storm
  gustStrength: 7, // m/s sideways push at peak gust
  gustPeriod: 6, // seconds between gust changes
  lightningEvery: [5, 11], // seconds between strikes, random in range
  rainCount: 2600,
  // World layout (metres, +X is down the strait)
  runwayStart: { x: -40, z: 0 },
  runwayLength: 260,
  finishStrip: { x: 2900, z: 0 },
  gateSpacing: 190,
  gateFirstX: 320,
  // Cameras
  chaseDistance: 13,
  chaseHeight: 3.8,
  cockpitOffset: { x: 0, y: 1.6, z: 1.6 },
};
