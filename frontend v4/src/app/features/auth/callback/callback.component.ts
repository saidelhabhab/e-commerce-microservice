import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-callback',
  standalone: true,
  imports: [LoadingComponent],
  template: `
    <div class="wrap">
      <app-loading label="Finishing sign-in…"></app-loading>
    </div>
  `,
  styles: [`.wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; }`],
})
export class CallbackComponent implements OnInit {
  constructor(
    private auth: AuthService,
    private userService: UserService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    // APP_INITIALIZER already exchanged the code for tokens before this
    // component loaded. Here we just provision the local profile row.
    //
    // init() is idempotent server-side now (returns the existing profile
    // on repeat logins instead of throwing — see UserService.createFromKeycloak),
    // so a failure here is no longer an expected, ignorable outcome the
    // way it used to be. It's logged rather than silently swallowed: a
    // repeat 500 body wouldn't be visible any other way, and this exact
    // failure mode (init() failing silently, leaving the account
    // permanently unprovisioned with cart/wishlist broken for the whole
    // session) is what caused this investigation in the first place.
    // Still navigating forward either way — getting stuck on this loading
    // spinner forever would be a worse failure mode than a broken cart.
    this.userService.init().pipe(
      catchError((err) => {
        console.error('Failed to provision user profile after login — cart/wishlist/orders may not work until this is resolved.', err);
        return of(null);
      }),
    ).subscribe(() => {
      this.router.navigateByUrl(this.auth.isAdmin() ? '/admin/dashboard' : '/products');
    });
  }
}