// The citrus wheel: one segment per idea in the set. A read idea's segment is gone, and the current one is pulled out.
const point = (radius, degrees) => {
  const radians = (degrees * Math.PI) / 180;
  return `${(radius * Math.cos(radians)).toFixed(1)} ${(radius * Math.sin(radians)).toFixed(1)}`;
};

export function wheel(eaten, current = -1) {
  const step = 360 / eaten.length;
  const half = step / 2;
  // The thick rounded outline added in styles.css fills the wedge out and softens its corners.
  const wedge = `M${point(22, 0)}L${point(80, -half + 6.5)}A80 80 0 0 1 ${point(80, half - 6.5)}Z`;
  const segments = eaten.map((isEaten, i) => `<g transform="rotate(${i * step})"><path data-segment="${i}" class="segment${isEaten ? ' eaten' : ''}${i === current ? ' current' : ''}" d="${wedge}"/></g>`);
  return `<svg class="wheel" viewBox="-104 -104 208 208" aria-hidden="true"><circle class="peel" r="103"/><circle class="pith" r="95"/><g class="turn" style="--turned:${-Math.max(current, 0) * step}deg">${segments.join('')}</g></svg>`;
}
