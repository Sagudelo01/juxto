import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { RubricStore } from '../../core/storage/rubric-store';
import { Evaluate } from './evaluate';

describe('Evaluate', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(RubricStore).clear();
  });

  it('renders the default rubric criteria after seeding', async () => {
    const fixture = TestBed.createComponent(Evaluate);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent?.trim().length).toBeGreaterThan(0);
    expect(element.querySelectorAll('.criteria-scores .criterion-score').length).toBe(4);
    expect(element.querySelectorAll('.response-card').length).toBe(2);
    // Each criterion offers a 1-5 button group per side (2 sides x 5 values).
    expect(element.querySelectorAll('.criterion-score .seg').length).toBe(4 * 2 * 5);
  });
});
