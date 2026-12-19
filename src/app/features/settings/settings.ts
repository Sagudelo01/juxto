import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>Settings</h1>
      <p class="muted">
        API endpoint, API key, theme and language will live here. Scaffolded in phase 1.
      </p>
    </section>
  `,
})
export class Settings {}
