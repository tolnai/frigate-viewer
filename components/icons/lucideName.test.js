import lucide from './lucide.json';
import {lucideName} from './lucideName';

describe('lucideName', () => {
  it.each([
    ['LuWarehouse', 'warehouse'],
    ['LuTreePine', 'tree-pine'],
    ['LuALargeSmall', 'a-large-small'],
    ['LuGrid2X2', 'grid-2-x-2'],
  ])('converts %s', (icon, name) => {
    expect(lucideName(icon)).toBe(name);
    expect(lucide[name]).toBeDefined();
  });
});
