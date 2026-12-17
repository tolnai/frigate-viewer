import {resolveViews} from './camerasViews';

const cameras = ['door', 'garden', 'hall'];
const groups = [{name: 'Out_side', cameras: ['garden', 'door', 'birdseye']}];
const visible = views => views.map(view => [view.name, view.visible]);

describe('resolveViews', () => {
  it('shows all cameras and the Frigate groups by default', () => {
    expect(visible(resolveViews(cameras, groups, [], 2))).toEqual([
      [undefined, ['door', 'garden', 'hall']],
      ['Out side', ['garden', 'door']],
    ]);
  });

  it('applies order, hidden cameras and columns', () => {
    const [all, group] = resolveViews(
      cameras,
      groups,
      [
        {id: 'all', order: ['hall', 'removed', 'door'], hidden: ['door']},
        {id: 'group:Out_side', numColumns: 3},
      ],
      1,
    );
    // New cameras go to the end.
    expect(all.cameras).toEqual(['hall', 'door', 'garden']);
    expect(all.visible).toEqual(['hall', 'garden']);
    expect([all.numColumns, group.numColumns]).toEqual([1, 3]);
  });

  it('does not show new cameras in views created in the app', () => {
    const views = resolveViews(
      cameras,
      [],
      [
        {
          id: 'custom:1',
          name: 'Mine',
          order: ['hall', 'door'],
          hidden: ['door'],
        },
      ],
      1,
    );
    expect(visible(views)[1]).toEqual(['Mine', ['hall']]);
  });
});
