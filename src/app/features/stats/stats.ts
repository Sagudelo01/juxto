import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>Stats</h1>
      <p class="muted">Statistics and exports will live here. Scaffolded in phase 1.</p>
    </section>
  `,
})
export class Stats {}
