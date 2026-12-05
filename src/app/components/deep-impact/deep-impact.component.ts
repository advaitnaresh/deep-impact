import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DeepImpactUiService, ThermalScenario } from '../../core/deep-impact/deep-impact-ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { EnsoStateService } from '../../core/services/enso-state.service';

@Component({
  selector: 'app-deep-impact',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './deep-impact.component.html',
  styleUrl: './deep-impact.component.scss'
})
export class DeepImpactComponent {
  readonly impact = inject(DeepImpactUiService);
  readonly i18n = inject(I18nService);
  readonly state = inject(EnsoStateService);
  readonly ranking = computed(() => [...this.impact.speciesRanking()].sort((a, b) => b.totalPercent - a.totalPercent));
  readonly scenarios: ThermalScenario[] = ['baseline', 'warming_only', 'warming_plus_discharge'];

  label(scenario: ThermalScenario): string {
    const t = this.i18n.t().deepImpact;
    return scenario === 'baseline' ? t.baseline : scenario === 'warming_only' ? t.warming : t.discharge;
  }
}
