import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * The backend has two error response shapes in the wild:
 *  - cart-service / order-service: { success, message, error }
 *  - product-service / inventory-service / user-service (default Spring Boot): { timestamp, status, error, message, path }
 * This interceptor normalizes both into a single readable string for toasts.
 */
function extractMessage(err: HttpErrorResponse): string {
  const body = err.error;

  if (body && typeof body === 'object') {
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.error === 'string' && body.error) return body.error;
  }

  if (err.status === 0) return 'Cannot reach the server. Is the API gateway running?';
  if (err.status === 404) return 'The requested resource was not found.';
  if (err.status === 403) return 'You do not have permission to do that.';

  return `Something went wrong (HTTP ${err.status}).`;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        snackBar.open('Your session expired. Please sign in again.', 'Dismiss', { duration: 4000 });
        auth.logout();
        router.navigate(['/login']);
      } else {
        snackBar.open(extractMessage(err), 'Dismiss', { duration: 4500 });
      }
      return throwError(() => err);
    }),
  );
};
