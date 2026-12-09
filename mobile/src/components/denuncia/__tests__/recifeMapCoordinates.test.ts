import { coordinatesToMapPosition } from '../recifeMapCoordinates';

describe('coordinatesToMapPosition', () => {
  it('maps the approximate Recife geographic bounds to the map frame', () => {
    expect(coordinatesToMapPosition({ latitude: -7.95, longitude: -34.99 })).toEqual({
      top: 5,
      left: 5,
    });
    expect(coordinatesToMapPosition({ latitude: -8.15, longitude: -34.86 })).toEqual({
      top: 95,
      left: 95,
    });
  });

  it('clamps coordinates outside the illustrated map bounds', () => {
    expect(coordinatesToMapPosition({ latitude: -7.8, longitude: -35.1 })).toEqual({
      top: 5,
      left: 5,
    });
  });
});
