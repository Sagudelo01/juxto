import { vi } from 'vitest';
import { Observable, Subject } from 'rxjs';
import { RateLimiter } from './rate-limiter';

describe('RateLimiter', () => {
  it('caps the number of concurrent tasks', () => {
    const limiter = new RateLimiter({ maxConcurrent: 2, minIntervalMs: 0 });
    const started: number[] = [];
    const controls: Subject<void>[] = [];

    const schedule = (id: number): void => {
      limiter
        .schedule(
          () =>
            new Observable<void>((sub) => {
              started.push(id);
              const control = new Subject<void>();
              controls[id] = control;
              const inner = control.subscribe({ complete: () => sub.complete() });
              return () => inner.unsubscribe();
            }),
        )
        .subscribe();
    };

    schedule(0);
    schedule(1);
    schedule(2);
    expect(started).toEqual([0, 1]);

    controls[0].complete();
    expect(started).toEqual([0, 1, 2]);
  });

  it('spaces task starts by the minimum interval', async () => {
    vi.useFakeTimers();
    try {
      const limiter = new RateLimiter({ maxConcurrent: 1, minIntervalMs: 100 });
      const startedAt: number[] = [];
      const controls: Subject<void>[] = [];

      const schedule = (id: number): void => {
        limiter
          .schedule(
            () =>
              new Observable<void>((sub) => {
                startedAt.push(Date.now());
                const control = new Subject<void>();
                controls[id] = control;
                const inner = control.subscribe({ complete: () => sub.complete() });
                return () => inner.unsubscribe();
              }),
          )
          .subscribe();
      };

      schedule(0);
      schedule(1);
      expect(startedAt.length).toBe(1);
      const firstStart = startedAt[0];

      controls[0].complete();
      await vi.advanceTimersByTimeAsync(99);
      expect(startedAt.length).toBe(1);

      await vi.advanceTimersByTimeAsync(1);
      expect(startedAt.length).toBe(2);
      expect(startedAt[1] - firstStart).toBeGreaterThanOrEqual(100);
    } finally {
      vi.useRealTimers();
    }
  });

  it('frees the slot when a queued task is unsubscribed before starting', () => {
    const limiter = new RateLimiter({ maxConcurrent: 1, minIntervalMs: 0 });
    const started: number[] = [];
    const controls: Subject<void>[] = [];

    const make = (id: number): Observable<void> =>
      limiter.schedule(
        () =>
          new Observable<void>((sub) => {
            started.push(id);
            const control = new Subject<void>();
            controls[id] = control;
            const inner = control.subscribe({ complete: () => sub.complete() });
            return () => inner.unsubscribe();
          }),
      );

    make(0).subscribe();
    const queued = make(1).subscribe();
    make(2).subscribe();
    expect(started).toEqual([0]);

    queued.unsubscribe();
    controls[0].complete();
    expect(started).toEqual([0, 2]);
  });
});
