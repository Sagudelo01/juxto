import 'fake-indexeddb/auto';
import axe, { type RunOptions } from 'axe-core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { About } from './features/about/about';
import { Evaluate } from './features/evaluate/evaluate';
import { Home } from './features/home/home';
import { Prompts } from './features/prompts/prompts';
import { Rubrics } from './features/rubrics/rubrics';
import { Settings } from './features/settings/settings';
import { Stats } from './features/stats/stats';

// Colour contrast and landmark region rules need real layout, which jsdom lacks.
const options: RunOptions = {
  rules: {
    'color-contrast': { enabled: false },
    region: { enabled: false },
  },
};

async function expectNoViolations(element: HTMLElement): Promise<void> {
  document.body.appendChild(element);
  try {
    const results = await axe.run(element, options);
    const summary = results.violations.map((violation) => `${violation.id} (${violation.nodes.length})`);
    expect(summary).toEqual([]);
  } finally {
    element.remove();
  }
}

describe('accessibility (axe)', () => {
  it('app shell is accessible', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('home view is accessible', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    await fixture.whenStable();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('evaluate view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(Evaluate);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('rubrics view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(Rubrics);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('prompts view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(Prompts);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('stats view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(Stats);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('settings view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(Settings);
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });

  it('about view is accessible', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(About);
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement as HTMLElement);
  });
});
