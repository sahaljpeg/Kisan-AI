export type Coordinate = {
  lat: number;
  lng: number;
};

export type FarmPolygon = Coordinate[];

export type FarmSelection = {
  center: Coordinate;
  polygon: FarmPolygon;
  placeName?: string;
  state?: string;
};

export type NominatimPlace = {
  displayName: string;
  lat: number;
  lng: number;
  state?: string;
  district?: string;
};
