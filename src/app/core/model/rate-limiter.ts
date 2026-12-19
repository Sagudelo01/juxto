import { Observable, Subscription } from 'rxjs';

export interface RateLimiterOptions {
  /** Maximum number of tasks allowed to run at the same time. */
  maxConcurrent: number;
  /** Minimum delay between the start of one task and the next. */
  minIntervalMs: number;
}

interface Waiter {
  start: () => void;
}

/**
 * Spaces out and caps concurrent model requests so a user's own API quota is
 * not exhausted by a burst of comparisons. It does not retry or drop work; it
 * only delays when a task may start.
 */
export class RateLimiter {
  private active = 0;
  private lastStartAt = Number.NEGATIVE_INFINITY;
  private readonly waiters: Waiter[] = [];

  constructor(private readonly options: RateLimiterOptions) {}

  private pump(): void {
    if (this.waiters.length === 0 || this.active >= this.options.maxConcurrent) {
      return;
    }
    const wait = this.lastStartAt + this.options.minIntervalMs - Date.now();
    if (wait > 0) {
      setTimeout(() => this.pump(), wait);
      return;
    }
    const waiter = this.waiters.shift();
    if (!waiter) {
      return;
    }
    this.active += 1;
    this.lastStartAt = Date.now();
    waiter.start();
    this.pump();
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    this.pump();
  }

  /**
   * Subscribes to `factory` once a slot is free and the interval has elapsed,
   * then holds the slot until that inner observable finishes, errors, or is
   * unsubscribed. Unsubscribing while still queued simply drops the task.
   */
  schedule<T>(factory: () => Observable<T>): Observable<T> {
    return new Observable<T>((subscriber) => {
      let inner: Subscription | null = null;
      let released = false;
      let started = false;

      const release = (): void => {
        if (!released) {
          released = true;
          this.release();
        }
      };

      const waiter: Waiter = {
        start: () => {
          started = true;
          inner = factory().subscribe({
            next: (value) => subscriber.next(value),
            error: (error: unknown) => {
              release();
              subscriber.error(error);
            },
            complete: () => {
              release();
              subscriber.complete();
            },
          });
        },
      };

      this.waiters.push(waiter);
      this.pump();

      return () => {
        inner?.unsubscribe();
        const queuedIndex = this.waiters.indexOf(waiter);
        if (queuedIndex >= 0) {
          this.waiters.splice(queuedIndex, 1);
        } else if (started) {
          release();
        }
      };
    });
  }
}
