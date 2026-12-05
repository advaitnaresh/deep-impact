import { computed, inject, Injectable } from '@angular/core';
import { COASTAL_DATACENTERS } from '../constants/datacenter-data';
import { MARINE_SPECIES } from '../constants/marine-life-data';
import { DeepImpactUiService } from '../deep-impact/deep-impact-ui.service';
import { EnsoMathService } from './enso-math.service';
import { EnsoStateService } from './enso-state.service';

/** Illustrative surface-temperature scenarios. These do not measure habitat or mortality. */
@Injectable({ providedIn: 'root' })
export class DeepImpactService {
  private readonly enso = inject(EnsoStateService);
  private readonly math = inject(EnsoMathService);
  private readonly ui = inject(DeepImpactUiService);
  readonly activeScenario = this.ui.activeScenario;

  readonly dataCenterImpacts = computed(() => COASTAL_DATACENTERS.map(dc => {
    // A scenario input for heat entering water, not an estimate derived from PUE.
    const assumedHeatToWaterMW = dc.coolingType === 'open_loop' ? 1 : 0;
    const plumeTemperatureC = assumedHeatToWaterMW * 1000 / (dc.flowRateKgS * 3.993);
    return { dc, assumedHeatToWaterMW, plumeTemperatureC };
  }));

  readonly speciesRisks = computed(() => {
    const scenario = this.activeScenario();
    const strength = this.enso.sceneS();
    const facilities = this.dataCenterImpacts();
    return MARINE_SPECIES.map(species => {
      const baseline = this.math.clim(species.lon, species.lat);
      const anomaly = scenario === 'baseline' ? 0 : this.math.anom(species.lon, species.lat, strength);
      const contribution = scenario === 'warming_plus_discharge'
        ? Math.max(0, ...facilities.map(({ dc, plumeTemperatureC }) => {
          const distance = this.distanceKm(species.lat, species.lon, dc.lat, dc.lon);
          const radius = dc.coolingType === 'open_loop' ? 50 : 5;
          return plumeTemperatureC * Math.max(0, 1 - distance / radius);
        })) : 0;
      const temperature = baseline + anomaly + contribution;
      return { species, baseline, temperature, contribution, overshoot: temperature - species.thermalMax };
    });
  });

  readonly speciesRanking = computed(() => [...this.speciesRisks()].sort((a, b) => b.overshoot - a.overshoot));

  private distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}
