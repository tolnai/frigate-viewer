import {arcPath, pointOnCircle} from './arcs';

describe('arcs', () => {
  it('starts at the top and goes clockwise', () => {
    expect(pointOnCircle(0, 10).y).toBeCloseTo(-10);
    expect(pointOnCircle(Math.PI / 2, 10).x).toBeCloseTo(10);
  });

  it('uses the large arc only over a half circle', () => {
    expect(arcPath(0, 1, 10)).toContain('A 10 10 0 0 1');
    expect(arcPath(0, 4, 10)).toContain('A 10 10 0 1 1');
  });
});
