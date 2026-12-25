type Tilt = { x: number; y: number };

const FULL_SHIFT_DEGREES = 16;

const limit = (value: number) => Math.min(1, Math.max(-1, value));

export function tiltToShift(tilt: Tilt, rest: Tilt): Tilt {
  return {
    x: limit((tilt.x - rest.x) / FULL_SHIFT_DEGREES),
    y: limit((tilt.y - rest.y) / FULL_SHIFT_DEGREES),
  };
}
