import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../services/auth.service';

/** Gates the /admin area to accounts holding the Keycloak realm role 'ADMIN'. */
export const roleGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);

  if (auth.isLoggedIn() && auth.isAdmin()) {
    return true;
  }

  snackBar.open(
    
    auth.isLoggedIn()
      ? "Your account doesn't have admin access. Ask an admin to assign the ADMIN role in Keycloak, then sign in again."
      : 'Please sign in with an admin account to view this page.',
    'Dismiss',
    { duration: 6000 },
  );

  return router.createUrlTree(['/products']);
 // console.log('Logged', auth.isLoggedIn());
//console.log('Roles', auth.roles());
//console.log('Admin', auth.isAdmin());
};
