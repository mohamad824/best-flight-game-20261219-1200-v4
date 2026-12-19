// Keyboard + mouse input. Keys are tracked as a set; one-shot presses are
// queued so menus and toggles never double-fire.
export function createInput(canvas) {
  const input = {
    keys: new Set(), pressed: new Set(),
    mouseX: 640, mouseY: 360, mouseDown: false, clicks: [], wheel: 0,
    usingMouse: false,
  };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  addEventListener('keyup', e => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (1280 / r.width);
    input.mouseY = (e.clientY - r.top) * (720 / r.height);
    input.usingMouse = true;
  });
  canvas.addEventListener('mousedown', e => {
    const r = canvas.getBoundingClientRect();
    input.clicks.push({
      x: (e.clientX - r.left) * (1280 / r.width),
      y: (e.clientY - r.top) * (720 / r.height),
    });
    input.mouseDown = true;
  });
  addEventListener('mouseup', () => input.mouseDown = false);
  canvas.addEventListener('wheel', e => { input.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  return input;
}

export function takePressed(input, code) {
  if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
  return false;
}
export function endFrame(input) { input.pressed.clear(); input.clicks.length = 0; input.wheel = 0; }

// Flight controls from keys, with mouse-steer fallback when no keys held.
export function flightControls(input) {
  const k = input.keys;
  let pitch = 0, roll = 0;
  if (k.has('ArrowUp') || k.has('KeyW')) pitch += 1;
  if (k.has('ArrowDown') || k.has('KeyS')) pitch -= 1;
  if (k.has('ArrowLeft') || k.has('KeyA')) roll -= 1;
  if (k.has('ArrowRight') || k.has('KeyD')) roll += 1;
  if (pitch === 0 && roll === 0 && input.usingMouse && input.mouseDown === false && input.mouseSteer) {
    roll = Math.max(-1, Math.min(1, (input.mouseX - 640) / 320));
    pitch = Math.max(-1, Math.min(1, (360 - input.mouseY) / 240));
    if (Math.abs(roll) < 0.08) roll = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  return {
    pitch, roll,
    throttleDelta: (k.has('Equal') || k.has('NumpadAdd') ? 0.55 : 0) + (k.has('Minus') || k.has('NumpadSubtract') ? -0.55 : 0),
    burner: k.has('ShiftLeft') || k.has('ShiftRight'),
    gun: k.has('Space') || input.mouseDown,
  };
}
