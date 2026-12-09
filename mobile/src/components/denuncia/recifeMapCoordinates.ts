type Coordinates = {
  latitude: number;
  longitude: number;
};

const RECIFE_MAP_BOUNDS = {
  north: -7.95,
  south: -8.15,
  east: -34.86,
  west: -34.99,
};

function clampPercentage(value: number) {
  return Math.min(95, Math.max(5, value));
}

export function coordinatesToMapPosition({ latitude, longitude }: Coordinates) {
  const top =
    ((RECIFE_MAP_BOUNDS.north - latitude) /
      (RECIFE_MAP_BOUNDS.north - RECIFE_MAP_BOUNDS.south)) *
    100;
  const left =
    ((longitude - RECIFE_MAP_BOUNDS.west) /
      (RECIFE_MAP_BOUNDS.east - RECIFE_MAP_BOUNDS.west)) *
    100;

  return {
    top: clampPercentage(top),
    left: clampPercentage(left),
  };
}
