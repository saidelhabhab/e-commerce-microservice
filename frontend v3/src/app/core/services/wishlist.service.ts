import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WishlistRequestDTO, WishlistResponseDTO } from '../models/misc.model';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly base = `${environment.apiBaseUrl}/wishlist`;

  /** Shared client-side cache so heart icons across the app can reflect
   *  membership and act as real toggles instead of add-only buttons. */
  readonly items = signal<WishlistResponseDTO[]>([]);
  private loaded = false;

  constructor(private http: HttpClient) {}

  getMine(): Observable<WishlistResponseDTO[]> {
    return this.http.get<WishlistResponseDTO[]>(`${this.base}/me`).pipe(
      tap((items) => { this.items.set(items); this.loaded = true; }),
    );
  }

  /** Populates the local cache once (e.g. on first product page visit). No-op if already loaded. */
  ensureLoaded(): void {
    if (this.loaded) return;
    this.getMine().subscribe({ error: () => { /* not logged in yet, fine */ } });
  }

  isSaved(productId: string, variantId?: number): boolean {
    return this.items().some((i) => i.productId === productId && (variantId == null || i.variantId === variantId));
  }

  findEntry(productId: string, variantId?: number): WishlistResponseDTO | undefined {
    return this.items().find((i) => i.productId === productId && (variantId == null || i.variantId === variantId));
  }

  add(dto: WishlistRequestDTO): Observable<WishlistResponseDTO> {
    return this.http.post<WishlistResponseDTO>(this.base, dto).pipe(
      tap((created) => this.items.update((list) => [...list, created])),
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      tap(() => this.items.update((list) => list.filter((i) => i.id !== id))),
    );
  }

  clear(): Observable<void> {
    return this.http.delete<void>(`${this.base}/clear`).pipe(
      tap(() => this.items.set([])),
    );
  }
}
