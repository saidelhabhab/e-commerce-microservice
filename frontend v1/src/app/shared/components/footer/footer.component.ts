import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="foot">
      <span>© {{ year }} Signal Store — built on a Spring Boot microservices backend.</span>
    </footer>
  `,
  styles: [`
    .foot {
      padding: 24px; text-align: center; color: var(--color-ink-faint);
      font-size: 13px; border-top: 1px solid var(--color-border); margin-top: 48px;
    }
  `],
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
