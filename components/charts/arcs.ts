// Angles are in radians, clockwise from the top.
export const pointOnCircle = (angle: number, radius: number) => ({
  x: radius * Math.sin(angle),
  y: -radius * Math.cos(angle),
});

/** SVG path of an arc around the origin. */
export const arcPath = (start: number, end: number, radius: number) => {
  const from = pointOnCircle(start, radius);
  // A full circle has the same start and end point, which SVG does not draw.
  const to = pointOnCircle(Math.min(end, start + 2 * Math.PI - 0.001), radius);
  const largeArc = end - start > Math.PI ? 1 : 0;
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`;
};
