import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-rubrics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>Rubrics</h1>
      <p class="muted">Customizable scoring rubrics will live here. Scaffolded in phase 1.</p>
    </section>
  `,
})
export class Rubrics {}
