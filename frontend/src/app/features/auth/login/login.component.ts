import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="flex min-h-[calc(100vh-64px)] items-center justify-center bg-bg px-4">
      <div class="w-full max-w-sm rounded-2xl border border-border bg-surface p-10 text-center shadow-lg">
        <span class="mx-auto mb-5 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent" aria-hidden="true"></span>
        <h1 class="font-display text-xl font-bold text-ink">{{ 'auth.signInSubtitle' | translate }}</h1>
        <p class="mt-2 text-sm text-ink-muted">{{ 'auth.redirectNotice' | translate }}</p>

        <button type="button" (click)="auth.login()"
                class="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
          <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current stroke-2"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>
          {{ 'auth.continueWithKeycloak' | translate }}
        </button>

        <div class="my-5 flex items-center gap-3">
          <span class="h-px flex-1 bg-border"></span>
          <span class="text-xs font-medium uppercase text-ink-faint">{{ 'auth.orDivider' | translate }}</span>
          <span class="h-px flex-1 bg-border"></span>
        </div>

        <button type="button" (click)="auth.login('google')"
                class="flex w-full items-center justify-center gap-2 rounded-full border border-border py-2.5 text-sm font-semibold text-ink hover:border-primary">
          <svg viewBox="0 0 24 24" class="h-4 w-4">
            <path fill="#4285F4" d="M23.5 12.27c0-.82-.07-1.42-.22-2.05H12v3.9h6.5c-.13 1.05-.85 2.63-2.45 3.7l-.02.15 3.56 2.76.25.02c2.27-2.1 3.66-5.19 3.66-8.48"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.78-2.93c-1.02.7-2.4 1.2-4.15 1.2-3.18 0-5.87-2.1-6.83-5H1.27v3.02C3.25 21.3 7.28 24 12 24"/>
            <path fill="#FBBC05" d="M5.17 14.37A7.4 7.4 0 014.75 12c0-.82.14-1.62.4-2.37V6.6H1.27A11.9 11.9 0 000 12c0 1.93.46 3.76 1.27 5.4z"/>
            <path fill="#EA4335" d="M12 4.75c2.28 0 3.82.98 4.7 1.8l3.44-3.36C17.94 1.2 15.24 0 12 0 7.28 0 3.25 2.7 1.27 6.6l3.88 3.03c.96-2.9 3.65-4.88 6.85-4.88"/>
          </svg>
          {{ 'auth.continueWithGoogle' | translate }}
        </button>

        <p class="mt-6 text-sm text-ink-muted">
          {{ 'auth.newHere' | translate }} <a routerLink="/register" class="font-semibold text-primary hover:text-primary-dark">{{ 'auth.createAccount' | translate }}</a>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  constructor(public auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn() && this.auth.hasValidToken()) {
      this.router.navigateByUrl('/');
    }
  }
}
