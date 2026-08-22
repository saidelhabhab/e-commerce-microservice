import { AfterViewInit, Directive, ElementRef, Input, OnDestroy } from '@angular/core';

/**
 * Fades + slides an element up once it scrolls into view, using the same
 * IntersectionObserver + `animate-fade-up` pairing already built into
 * ProductCardComponent — extracted here so any other element can opt in
 * with a single attribute instead of duplicating the observer logic:
 *
 *   <div appScrollReveal [revealDelay]="i * 60">...</div>
 *
 * Purely presentational and self-contained: no inputs/outputs affect data
 * or behavior, so it's safe to sprinkle onto existing markup.
 */
@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
  host: {
    '[class.opacity-0]': '!visible',
    '[class.animate-fade-up]': 'visible',
    '[style.animation-delay.ms]': 'delay',
  },
})
export class ScrollRevealDirective implements AfterViewInit, OnDestroy {
  @Input('revealDelay') delay = 0;

  visible = false;
  private observer?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.visible = true;
      return;
    }
    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          this.visible = true;
          this.observer?.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );
    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}