import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';
import { gsap } from 'gsap';
import { prefersReducedMotion } from './reduced-motion';

/** Reveals an element's direct children with a short staggered rise. */
@Directive({ selector: '[appStagger]' })
export class StaggerDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => {
      if (prefersReducedMotion()) {
        return;
      }
      const children = this.host.nativeElement.children;
      if (children.length === 0) {
        return;
      }
      gsap.from(children, {
        y: 14,
        opacity: 0,
        duration: 0.4,
        ease: 'power2.out',
        stagger: 0.07,
        clearProps: 'opacity,transform',
      });
    });
  }
}
