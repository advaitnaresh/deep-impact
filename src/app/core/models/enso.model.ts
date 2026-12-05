export type EnsoPhase = 'nina' | 'neu' | 'nino' | 'super';
export type DisplayMode = 'sst' | 'anom';
export type ViewMode = 'globe' | 'walker' | 'impacts' | 'cycles';
export type ImpactKind = 'dry' | 'fire' | 'wet' | 'other';

export interface EnsoSource {
  title: string;
  url: string;
}

export interface HistoricalEventMeta {
  ph: EnsoPhase;
  yrs: string;
  kind: ImpactKind;
  srcKey: string;
}

export interface ImpactLocationMeta {
  id: string;
  lon: number;
  lat: number;
  ev: HistoricalEventMeta[];
}

export interface HistoricalEvent {
  ph: EnsoPhase;
  yrs: string;
  kind: ImpactKind;
  type: string;
  aff: string;
  area?: string;
  note?: string;
  src: [string, string];
}

export interface ImpactLocation {
  id: string;
  name: string;
  region: string;
  lon: number;
  lat: number;
  ev: HistoricalEvent[];
}

export interface PhaseInfo {
  k: EnsoPhase;
  name: string;
  col: string;
}

export interface Preset {
  ph: EnsoPhase;
  strength: number;
  now?: boolean;
  forecast?: boolean;
  hot?: boolean;
}

export interface MarineSpecies {
  id: string;
  name: string;
  latinName: string;
  icon: string;
  lon: number;
  lat: number;
  thermalMax: number;
  optimalRange: [number, number];
  category: 'fish' | 'invertebrate' | 'mammal' | 'reptile';
  iucnStatus: string;
  notes?: string;
}

export interface CoastalDataCenter {
  id: string;
  name: string;
  operator: string;
  lon: number;
  lat: number;
  capacityMW: number;
  PUE: number;
  coolingType: 'open_loop' | 'closed_loop' | 'air_cooled';
  waterBody: string;
  flowRateKgS: number;
}

export type SpeciesRisk = 'safe' | 'stressed' | 'critical' | 'lethal';

export type ThermalScenario = 'baseline' | 'warming_only' | 'warming_plus_discharge';

