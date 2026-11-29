// clock.js – App clock with demo offset support

let demoOffset = 0;

export function now() {
  return Date.now() + demoOffset;
}

export function setDemoOffset(ms) {
  demoOffset = ms;
}

export function getDemoOffset() {
  return demoOffset;
}
