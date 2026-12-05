import { AfterViewInit, Component, ElementRef, effect, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DeepImpactUiService, ThermalScenario } from '../../core/deep-impact/deep-impact-ui.service';
import { CurrentWeatherService } from '../../core/services/current-weather.service';
import { EnsoStateService } from '../../core/services/enso-state.service';
import { OCEAN_REGIONS, OCEAN_SPECIES, Region, oceanGrid, exposure, cellTemperature } from '../../core/deep-impact/ocean-model';
import { OceanScene } from './ocean-scene';

@Component({ selector: 'app-deep-impact', standalone: true, imports: [DecimalPipe], templateUrl: './deep-impact.component.html', styleUrl: './deep-impact.component.scss' })
export class DeepImpactComponent implements AfterViewInit, OnDestroy {
  @ViewChild('oceanCanvas') canvas!: ElementRef<HTMLCanvasElement>;
  readonly impact = inject(DeepImpactUiService);
  readonly state = inject(EnsoStateService);
  readonly weather = inject(CurrentWeatherService);
  readonly regions = OCEAN_REGIONS;
  readonly species = OCEAN_SPECIES;
  readonly scenarioOptions: { id: ThermalScenario; label: string }[] = [
    { id: 'baseline', label: 'Baseline' }, { id: 'warming_only', label: 'Warmer ocean' },
    { id: 'warming_plus_discharge', label: 'Warming + discharge' }
  ];
  readonly region = signal<Region>('maine');
  readonly selected = signal('cod');
  readonly depth = signal(190);
  readonly dive = this.impact.diving;
  readonly discharge = signal(true);
  readonly sceneAvailable = signal(true);
  private scene?: OceanScene;
  private wasDiving = false;

  constructor() {
    effect(() => {
      const selectedRegion = this.impact.targetRegion();
      if (selectedRegion) this.region.set(selectedRegion);
    });
    effect(() => {
      const region = this.region(); const selected = this.selected(); const scenario = this.impact.activeScenario();
      const depth = this.depth(); const discharge = this.discharge(); const dive = this.dive();
      if (dive && !this.wasDiving) this.scene?.startDive();
      this.wasDiving = dive;
      if (dive && this.scene) {
        const species = this.species.find(item => item.id === selected)!;
        this.scene.update(oceanGrid(region, species), species, scenario, discharge, depth);
      }
    });
  }
  ngAfterViewInit() {
    try { this.scene = new OceanScene(this.canvas.nativeElement, () => this.refresh()); this.refresh(); }
    catch { this.sceneAvailable.set(false); }
  }
  ngOnDestroy() { this.scene?.destroy(); }
  refresh() {
    const selected = this.species.find(item => item.id === this.selected())!;
    this.scene?.update(oceanGrid(this.region(), selected), selected, this.impact.activeScenario(), this.discharge(), this.depth());
  }
  enterDive() { this.scene?.startDive(); this.dive.set(true); this.refresh(); }
  setRegion(region: Region) { this.region.set(region); this.impact.targetRegion.set(region); }
  selectSpecies(id: string) {
    this.selected.set(id);
    const species = this.species.find(item => item.id === id)!;
    const cells = oceanGrid(this.region(), species);
    const counts = Array.from({ length: 10 }, (_, i) => ({ depth: 10 + i * 20, count: cells.filter(cell => cell.habitat && cell.depth === 10 + i * 20 && cellTemperature(cell, this.impact.activeScenario(), this.discharge()) > species.threshold).length }));
    counts.sort((a, b) => b.count - a.count);
    this.depth.set(counts[0].count ? counts[0].depth : Math.max(...cells.filter(cell => cell.habitat).map(cell => cell.depth), 10));
  }
  ranking() {
    return this.species.map(species => {
      const cells = oceanGrid(this.region(), species);
      const warming = exposure(cells, species.threshold, 'warming_only');
      const total = exposure(cells, species.threshold, this.impact.activeScenario(), this.discharge());
      const withDischarge = exposure(cells, species.threshold, 'warming_plus_discharge', this.discharge());
      return { species, warming, total, added: warming === null || withDischarge === null ? null : withDischarge - warming };
    }).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  }
  currentSpecies() { return this.species.find(item => item.id === this.selected())!; }
  currentRegion() { return this.regions.find(item => item.id === this.region())!; }
  reset() { this.region.set('maine'); this.impact.targetRegion.set('maine'); this.selected.set('cod'); this.depth.set(190); this.discharge.set(true); this.impact.activeScenario.set('baseline'); this.dive.set(false); }
}
