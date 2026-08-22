import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * The backend has two error response shapes in the wild:
 *  - cart-service / order-service: { success, message, error }
 *  - inventory-service (via order-service) on stock failures:
 *    { success, message: "Insufficient stock", errors: [{ productId, productName,
 *      variantId, requested, available, message }] }
 *  - product-service / user-service (default Spring Boot): { timestamp, status, error, message, path }
 * This interceptor normalizes all three into a single readable string for toasts.
 */
function extractMessage(err: HttpErrorResponse): string {
  const body = err.error;

  if (body && typeof body === 'object') {
    // Structured per-line stock errors (Bug 6 contract) — prefer these over
    // the generic "Insufficient stock" message so the shopper sees exactly
    // which product and how many are actually available.
    if (Array.isArray(body.errors) && body.errors.length > 0) {
      const perLine = body.errors
        .map((e: any) => e?.message)
        .filter((m: unknown): m is string => typeof m === 'string' && m.length > 0);
      if (perLine.length > 0) return perLine.join(' ');
    }
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.error === 'string' && body.error) return body.error;
  }

  if (err.status === 0) return 'Cannot reach the server. Is the API gateway running?';
  if (err.status === 404) return 'The requested resource was not found.';
  if (err.status === 403) return 'You do not have permission to do that.';

  return `Something went wrong (HTTP ${err.status}).`;
}

/** Extracts the raw structured stock errors, if present, for callers that
 * want to react per-line (e.g. checkout disabling a specific item) instead
 * of just showing a toast. */
export function extractStockErrors(err: HttpErrorResponse): Array<{
  productId: string; productName?: string; variantId?: number | null; requested: number; available: number; message: string;
}> {
  const body = err.error;
  if (body && typeof body === 'object' && Array.isArray(body.errors)) {
    return body.errors;
  }
  return [];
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
