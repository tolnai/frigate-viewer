import {tileColumns} from './tileLayout';

describe('tileColumns', () => {
  it('stacks two cameras on a phone held upright', () => {
    expect(tileColumns(2, 400, 800)).toBe(1);
  });

  it('puts two cameras side by side on a phone held sideways', () => {
    expect(tileColumns(2, 800, 360)).toBe(2);
  });

  it('uses a grid of two columns for four cameras on a tablet', () => {
    expect(tileColumns(4, 1200, 800)).toBe(2);
  });

  it('uses two rows for three cameras on a phone held sideways', () => {
    expect(tileColumns(3, 800, 360)).toBe(2);
  });

  it('keeps fewer columns when the videos are as big', () => {
    expect(tileColumns(2, 320, 180)).toBe(1);
  });
});
