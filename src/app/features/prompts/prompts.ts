import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-prompts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>Prompts</h1>
      <p class="muted">Prompt library and JSON/CSV import will live here. Scaffolded in phase 1.</p>
    </section>
  `,
})
export class Prompts {}
