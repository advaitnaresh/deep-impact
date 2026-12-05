import { Region } from './ocean-model';
import { Injectable, signal } from '@angular/core';

export type ThermalScenario = 'baseline' | 'warming_only' | 'warming_plus_discharge';

/** A result supplied by the analysis layer. Percentages describe modeled habitat volume. */
export interface HabitatExposure {
  id: string;
  name: string;
  scientificName: string;
  warmingPercent: number;
  totalPercent: number;
}

export interface DischargeResult {
  id: string;
  name: string;
  temperatureChangeC: number | null;
}

/** Shared UI contract for connecting the visualization to the analysis layer. */
@Injectable({ providedIn: 'root' })
export class DeepImpactUiService {
  readonly open = signal(false);
  readonly diving = signal(false);
  readonly targetRegion = signal<Region | null>(null);
  readonly activeScenario = signal<ThermalScenario>('baseline');
  readonly speciesRanking = signal<HabitatExposure[]>([]);
  readonly dataCenterImpacts = signal<DischargeResult[]>([]);
}
