import { Directive, ElementRef, HostListener, inject } from '@angular/core';
import { gsap } from 'gsap';
import { prefersReducedMotion } from './reduced-motion';

/** A quick tactile scale pop on click, for buttons and score chips. */
@Directive({ selector: '[appPop]' })
export class PopDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @HostListener('click')
  onClick(): void {
    if (prefersReducedMotion()) {
      return;
    }
    gsap.fromTo(
      this.host.nativeElement,
      { scale: 0.86 },
      { scale: 1, duration: 0.35, ease: 'back.out(3)', clearProps: 'transform' },
    );
  }
}
