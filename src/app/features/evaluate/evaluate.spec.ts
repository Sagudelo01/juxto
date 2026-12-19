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
    expect(element.querySelectorAll('.scores tbody tr').length).toBe(4);
    expect(element.querySelectorAll('.response-card').length).toBe(2);
  });
});
