import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <h1>About</h1>
      <p class="muted">
        Juxto is a browser-only bench for comparing and grading AI answers. No backend, your data
        stays in your browser.
      </p>
    </section>
  `,
})
export class About {}
