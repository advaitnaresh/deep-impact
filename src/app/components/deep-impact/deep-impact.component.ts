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
  readonly facilityMW = signal(100);
  readonly utilization = signal(80);
  readonly gridFactor = signal(0.394);
  readonly plumePeak = signal(4.8);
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
      const depth = this.depth(); const discharge = this.discharge(); const dive = this.dive(); const peak = this.plumePeak();
      if (dive && !this.wasDiving) this.scene?.startDive();
      this.wasDiving = dive;
      if (dive && this.scene) {
        const species = this.species.find(item => item.id === selected)!;
        this.scene.update(oceanGrid(region, species, peak), species, scenario, discharge, depth);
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
    this.scene?.update(oceanGrid(this.region(), selected, this.plumePeak()), selected, this.impact.activeScenario(), this.discharge(), this.depth());
  }
  enterDive() { this.scene?.startDive(); this.dive.set(true); this.refresh(); }
  setRegion(region: Region) { this.region.set(region); this.impact.targetRegion.set(region); }
  selectSpecies(id: string) {
    this.selected.set(id);
    const species = this.species.find(item => item.id === id)!;
    const cells = oceanGrid(this.region(), species, this.plumePeak());
    const counts = Array.from({ length: 10 }, (_, i) => ({ depth: 10 + i * 20, count: cells.filter(cell => cell.habitat && cell.depth === 10 + i * 20 && cellTemperature(cell, this.impact.activeScenario(), this.discharge()) > species.threshold).length }));
    counts.sort((a, b) => b.count - a.count);
    this.depth.set(counts[0].count ? counts[0].depth : Math.max(...cells.filter(cell => cell.habitat).map(cell => cell.depth), 10));
  }
  ranking() {
    return this.species.map(species => {
      const cells = oceanGrid(this.region(), species, this.plumePeak());
      const warming = exposure(cells, species.threshold, 'warming_only');
      const total = exposure(cells, species.threshold, this.impact.activeScenario(), this.discharge());
      const withDischarge = exposure(cells, species.threshold, 'warming_plus_discharge', this.discharge());
      return { species, warming, total, added: warming === null || withDischarge === null ? null : withDischarge - warming };
    }).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  }
  annualMWh(): number { return this.facilityMW() * (this.utilization() / 100) * 8760; }
  annualCO2(): number { return this.annualMWh() * this.gridFactor(); }
  setInput(field: 'facilityMW' | 'utilization' | 'gridFactor' | 'plumePeak', value: string) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || value.trim() === '') return;
    const limits = { facilityMW: 10000, utilization: 100, gridFactor: 3, plumePeak: 20 };
    this[field].set(Math.max(0, Math.min(limits[field], parsed)));
  }
  downloadReport() {
    const scenario = this.scenarioOptions.find(item => item.id === this.impact.activeScenario())!.label;
    const entries = this.ranking().map(item => `<tr><td>${item.species.name}<br><em>${item.species.scientific}</em></td><td>${item.species.threshold} °C</td><td>${item.total === null ? 'Unavailable' : item.total.toFixed(1) + '%'}</td><td>${item.warming === null ? 'Unavailable' : item.warming.toFixed(1) + '%'}</td><td>${item.added === null ? 'Unavailable' : '+' + item.added.toFixed(1) + ' pp'}</td></tr>`).join('');
    const generated = new Date().toLocaleString();
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Deep Impact scenario report</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 24px;color:#18323b;line-height:1.5}h1{color:#075a63}h2{margin-top:30px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bdd0d3;padding:10px;text-align:left}th{background:#e4f3f2}.box{background:#f1f7f6;padding:16px;border-left:4px solid #129186}small{color:#51656b}@media print{body{margin:0}}</style></head><body><h1>Deep Impact</h1><p>Illustrative East Coast marine habitat scenario</p><p><strong>Region:</strong> ${this.currentRegion().name}<br><strong>Scenario:</strong> ${scenario}<br><strong>Generated:</strong> ${generated}<br><strong>NOAA timeline date:</strong> ${this.weather.dateIsoAt(this.state.sCur()) ?? 'Unavailable'}</p><div class="box"><strong>Interpretation</strong><p>All facility inputs, habitats, temperatures and thresholds are hypothetical. Results are teaching scenarios, not observations or verified impacts on any facility or species population.</p></div><h2>Hypothetical data center</h2><p>Average facility power capacity: ${this.facilityMW()} MW<br>Utilization: ${this.utilization()}%<br>Grid factor: ${this.gridFactor()} kg CO₂/kWh<br>Annual electricity: ${this.annualMWh().toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh<br><strong>Estimated electricity-related emissions: ${this.annualCO2().toLocaleString(undefined, { maximumFractionDigits: 0 })} metric tons CO₂ per year</strong></p><p>Calculation: MW × utilization × 8,760 hours × kg CO₂/kWh = metric tons CO₂/year. The factor is an editable assumption. The default 0.394 kg CO₂/kWh is rounded from EPA's U.S. average example with 2022 data and line losses. It is CO₂, not total CO₂-equivalent, and excludes other emissions.</p><h2>Water and habitat scenario</h2><p>Regional warming: ${this.impact.activeScenario() === 'baseline' ? '0' : '+2'} °C, assumed independently of facility emissions.<br>Hypothetical outfall: ${this.impact.activeScenario() === 'warming_plus_discharge' && this.discharge() ? 'on' : 'off'}. Peak added water temperature if enabled: +${this.plumePeak()} °C, tapering with distance and depth.</p><p>Greenhouse gas emissions contribute to global climate change. This prototype does not convert a single facility's annual emissions into a local ocean-temperature change. The illustrative discharge is a separate local mechanism and is not evidence of an actual outfall.</p><table><thead><tr><th>Species</th><th>Demo threshold</th><th>Current scenario</th><th>Warming only</th><th>Additional discharge</th></tr></thead><tbody>${entries}</tbody></table><p>Percentages are the share of synthetic equal-volume habitat cells over each demo threshold. The additional-discharge column compares the +2°C warming scenario with and without the hypothetical outfall under the current cooling setting. Animal markers represent example cells, not counts or animal health.</p><h2>Sources and method</h2><p><a href="https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator-calculations-and-references">EPA electricity emissions calculation</a><br><a href="https://www.ipcc.ch/report/ar6/syr/longer-report/">IPCC climate assessment</a><br><a href="https://www.energy.gov/cmei/femp/cooling-water-efficiency-opportunities-federal-data-centers">U.S. Department of Energy on data center cooling</a><br><a href="https://github.com/Marine-Biodiversity-Conservation-Lab/ocean3d">ocean3d, inspiration for 3D habitat analysis</a></p><p><small>Open this file in a browser and use Print → Save as PDF for a PDF copy.</small></p></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'deep-impact-scenario-report.html';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  currentSpecies() { return this.species.find(item => item.id === this.selected())!; }
  currentRegion() { return this.regions.find(item => item.id === this.region())!; }
  reset() { this.region.set('maine'); this.impact.targetRegion.set('maine'); this.selected.set('cod'); this.depth.set(190); this.discharge.set(true); this.facilityMW.set(100); this.utilization.set(80); this.gridFactor.set(0.394); this.plumePeak.set(4.8); this.impact.activeScenario.set('baseline'); this.dive.set(false); }
}
