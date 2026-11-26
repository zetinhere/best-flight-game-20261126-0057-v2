// Storm Slalom — keyboard and mouse input. Arrows fly the plane, Shift/Ctrl
// work the throttle, the mouse drags like a yoke, C swaps the camera,
// P pauses, R restarts, M mutes. One object owns every key so main.js
// reads a clean state each frame.
export function createInput(canvas) {
  const input = {
    pitch: 0, // -1..1, positive pulls the nose up
    roll: 0, // -1..1, positive banks right
    throttle: 0, // -1..1, positive opens the throttle
    keys: new Set(),
    mouseDown: false,
    mouseDX: 0,
    mouseDY: 0,
    cameraToggle: false,
    pauseToggle: false,
    restartToggle: false,
    muteToggle: false,
    anyKey: false,
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    input.keys.add(e.code);
    input.anyKey = true;
    if (e.code === 'KeyC') input.cameraToggle = true;
    if (e.code === 'KeyP') input.pauseToggle = true;
    if (e.code === 'KeyR') input.restartToggle = true;
    if (e.code === 'KeyM') input.muteToggle = true;
    if (e.code === 'Enter' || e.code === 'Space') input.anyKey = true;
  }
  function onKeyUp(e) {
    input.keys.delete(e.code);
  }

  function poll() {
    const k = input.keys;
    input.pitch = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    input.roll = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
    input.throttle = (k.has('ShiftLeft') || k.has('ShiftRight') ? 1 : 0)
      - (k.has('ControlLeft') || k.has('ControlRight') ? 1 : 0);
    // Mouse drag steers like a yoke while held.
    if (input.mouseDown) {
      input.roll = THREE.MathUtils.clamp(input.mouseDX / 120, -1, 1);
      input.pitch = THREE.MathUtils.clamp(-input.mouseDY / 120, -1, 1);
    }
  }

  function onMouseDown(e) {
    input.mouseDown = true;
    input.mouseDX = 0;
    input.mouseDY = 0;
    input._lastX = e.clientX;
    input._lastY = e.clientY;
  }
  function onMouseMove(e) {
    if (!input.mouseDown) return;
    input.mouseDX += e.clientX - (input._lastX ?? e.clientX);
    input.mouseDY += e.clientY - (input._lastY ?? e.clientY);
    input._lastX = e.clientX;
    input._lastY = e.clientY;
  }
  function onMouseUp() {
    input.mouseDown = false;
    input.mouseDX = 0;
    input.mouseDY = 0;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  input.poll = poll;
  input.consume = function (flag) {
    const v = input[flag];
    input[flag] = false;
    return v;
  };
  return input;
}
