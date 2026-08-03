import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { InventoryRequestDTO, InventoryResponseDTO } from '../models/misc.model';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly base = `${environment.apiBaseUrl}/inventory`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<InventoryResponseDTO[]> {
    return this.http.get<InventoryResponseDTO[]>(`${this.base}/all`);
  }

  getByProduct(productId: string): Observable<InventoryResponseDTO[]> {
    return this.http.get<InventoryResponseDTO[]>(`${this.base}/product/${productId}`);
  }

  createRow(productId: string, variantId?: number): Observable<InventoryResponseDTO> {
    let params: any = { productId };
    if (variantId != null) params.variantId = variantId;
    return this.http.post<InventoryResponseDTO>(`${this.base}/create`, null, { params });
  }

  addStock(dto: InventoryRequestDTO): Observable<InventoryResponseDTO> {
    return this.http.post<InventoryResponseDTO>(`${this.base}/add`, dto);
  }

  release(productId: string, quantity: number, variantId?: number): Observable<void> {
    let params: any = { productId, quantity };
    if (variantId != null) params.variantId = variantId;
    return this.http.post<void>(`${this.base}/release`, null, { params });
  }
}
