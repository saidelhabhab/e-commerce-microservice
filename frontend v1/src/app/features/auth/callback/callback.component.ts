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
    // component loaded. Here we just provision the local profile row
    // (idempotent — a 409/500 on repeat logins is expected and ignored)
    // and move on into the app.
    this.userService.init().pipe(catchError(() => of(null))).subscribe(() => {
      this.router.navigateByUrl(this.auth.isAdmin() ? '/admin/dashboard' : '/products');
    });
  }
}
