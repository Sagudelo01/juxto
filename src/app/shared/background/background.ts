import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
} from '@angular/core';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../../core/animation/reduced-motion';

/**
 * Decorative animated backdrop: soft blobs that drift continuously and react
 * gently to the pointer. Motion is GSAP-driven and disabled entirely when the
 * user prefers reduced motion; the static blobs still render.
 */
@Component({
  selector: 'app-background',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg" aria-hidden="true">
      <span class="bg-blob"></span>
      <span class="bg-blob"></span>
      <span class="bg-blob"></span>
      <span class="bg-blob"></span>
      <span class="bg-blob"></span>
      <span class="bg-blob"></span>
    </div>
  `,
  styleUrl: './background.css',
})
export class Background {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (prefersReducedMotion()) {
        return;
      }
      const blobs = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.bg-blob'));

      const ctx = gsap.context(() => {
        blobs.forEach((blob, index) => {
          gsap.to(blob, {
            xPercent: 'random(-22, 22)',
            yPercent: 'random(-22, 22)',
            scale: 'random(0.85, 1.3)',
            duration: 'random(6, 10)',
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            repeatRefresh: true,
            delay: index * 0.25,
          });
        });
      }, this.host.nativeElement);

      const onPointerMove = (event: PointerEvent): void => {
        const offsetX = event.clientX / window.innerWidth - 0.5;
        const offsetY = event.clientY / window.innerHeight - 0.5;
        blobs.forEach((blob, index) => {
          const depth = (index + 1) * 10;
          gsap.to(blob, {
            x: offsetX * depth,
            y: offsetY * depth,
            duration: 1.1,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        });
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      destroyRef.onDestroy(() => {
        window.removeEventListener('pointermove', onPointerMove);
        ctx.revert();
      });
    });
  }
}
