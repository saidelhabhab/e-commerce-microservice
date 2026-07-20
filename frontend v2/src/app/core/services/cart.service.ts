import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddToCartRequest, ApiResponse, CartDTO, CheckoutResponse,
  RemoveCartItemRequest, UpdateCartItemRequest,
} from '../models/cart.model';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly base = `${environment.apiBaseUrl}/carts`;

  /** Lightweight client-side cache so the navbar badge updates instantly. */
  readonly cart = signal<CartDTO | null>(null);

  constructor(private http: HttpClient) {}

  getCart(): Observable<ApiResponse<CartDTO>> {
    return this.http.get<ApiResponse<CartDTO>>(`${this.base}/me`).pipe(
      tap((res) => this.cart.set(res.data)),
    );
  }

  add(request: AddToCartRequest): Observable<ApiResponse<CartDTO>> {
    return this.http.post<ApiResponse<CartDTO>>(`${this.base}/add`, request).pipe(
      tap((res) => this.cart.set(res.data)),
    );
  }

  updateQuantity(request: UpdateCartItemRequest): Observable<ApiResponse<CartDTO>> {
    return this.http.put<ApiResponse<CartDTO>>(`${this.base}/update-quantity`, request).pipe(
      tap((res) => this.cart.set(res.data)),
    );
  }

  remove(request: RemoveCartItemRequest): Observable<ApiResponse<CartDTO>> {
    return this.http.delete<ApiResponse<CartDTO>>(`${this.base}/remove`, { body: request }).pipe(
      tap((res) => this.cart.set(res.data)),
    );
  }

  checkout(): Observable<ApiResponse<CheckoutResponse>> {
    return this.http.post<ApiResponse<CheckoutResponse>>(`${this.base}/checkout`, {}).pipe(
      tap(() => this.cart.set(null)),
    );
  }
}
