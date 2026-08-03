import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, MatButtonModule],
  template: `
    <div class="wrap">
      <span class="code mono">404</span>
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist or has moved.</p>
      <a mat-flat-button color="primary" routerLink="/products">Back to shop</a>
    </div>
  `,
  styles: [`
    .wrap { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 80px 24px; }
    .code { font-size: 64px; font-weight: 700; color: var(--color-primary); }
    h1 { font-family: var(--font-display); margin: 8px 0; }
    p { color: var(--color-ink-muted); margin-bottom: 24px; }
  `],
})
export class NotFoundComponent {}
