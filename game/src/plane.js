// Storm Slalom — the aircraft: an original low-poly stunt plane built from
// primitives, orange and white with lit navigation lights and a glowing
// instrument panel for the cockpit view. No borrowed model, no texture files.
export function buildPlane(scene) {
  const plane = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.45, metalness: 0.25 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.5, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2233, roughness: 0.6, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9fd8ff, roughness: 0.1, metalness: 0.6, emissive: 0x1a3a55, emissiveIntensity: 0.6,
  });

  // Fuselage: a tapered body, nose forward on -Z.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 6.4, 10), paint);
  body.rotation.x = Math.PI / 2;
  plane.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 10), white);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -4.1;
  plane.add(nose);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), dark);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -5.3;
  plane.add(spinner);

  // Propeller: a translucent spinning disc reads as a running prop and
  // never blocks the pilot's view of the next gate.
  const prop = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 24),
    new THREE.MeshBasicMaterial({
      color: 0x9aa8bb, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
    }),
  );
  prop.add(disc);
  const discRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 1.9, 24),
    new THREE.MeshBasicMaterial({
      color: 0x666666, transparent: true, opacity: 0.35, side: THREE.DoubleSide,
    }),
  );
  prop.add(discRing);
  prop.position.z = -5.6;
  plane.add(prop);

  // Wings: a low wing with a slight dihedral, plus tailplane.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.22, 2.1), white);
  wing.position.set(0, -0.25, -0.4);
  plane.add(wing);
  const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 2.1), paint);
  wingTipL.position.set(-5.6, -0.25, -0.4);
  plane.add(wingTipL);
  const wingTipR = wingTipL.clone();
  wingTipR.position.x = 5.6;
  plane.add(wingTipR);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.4), white);
  tail.position.set(0, 0.35, 2.9);
  plane.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 1.6), paint);
  fin.position.set(0, 1.15, 2.9);
  plane.add(fin);

  // Canopy.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), glass);
  canopy.scale.set(0.9, 0.5, 1.7);
  canopy.position.set(0, 0.55, -0.9);
  plane.add(canopy);

  // Navigation lights: red left, green right, white tail strobe.
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  navL.position.set(-5.8, -0.25, -0.4);
  plane.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0x22ff66 }));
  navR.position.set(5.8, -0.25, -0.4);
  plane.add(navR);
  const strobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  strobe.position.set(0, 0.4, 3.4);
  plane.add(strobe);

  // Cockpit panel: a small glowing instrument strip seen in cockpit view.
  const panelCanvas = document.createElement('canvas');  panelCanvas.width = 512;
  panelCanvas.height = 128;
  const ctx = panelCanvas.getContext('2d');
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 6; i++) {
    const cx = 44 + i * 84;
    ctx.beginPath();
    ctx.arc(cx, 64, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#05070d';
    ctx.fill();
    ctx.strokeStyle = '#37ff9e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, 64);
    const a = -Math.PI * 0.75 + (i * 0.5);
    ctx.lineTo(cx + Math.cos(a) * 26, 64 + Math.sin(a) * 26);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.5, 0.12),
    new THREE.MeshBasicMaterial({ map: panelTex }),
  );
  panel.position.set(0, 0.72, -1.6);
  panel.rotation.x = -0.7;
  plane.add(panel);

  // Landing gear: fixed, simple.
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), dark);
    leg.position.set(s * 1.1, -0.9, -0.6);
    plane.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 1.1, -1.45, -0.6);
    plane.add(wheel);
  }

  plane.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = false;
  });
  // A small warm light riding with the plane so the aircraft reads at night.
  const heroLight = new THREE.PointLight(0xffd9a0, 32, 30, 1.7);
  heroLight.position.set(0, 7, 3);
  plane.add(heroLight);
  scene.add(plane);
  return { group: plane, prop, strobe };
}
