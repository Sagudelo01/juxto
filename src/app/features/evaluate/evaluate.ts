import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-evaluate',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>Evaluate</h1>
      <p class="muted">
        Side-by-side comparison and rubric scoring will live here. Scaffolded in phase 1.
      </p>
    </section>
  `,
})
export class Evaluate {}
