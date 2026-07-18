import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/cart.model';
import { DashboardSummary, OrderRequestDTO, OrderResponseDTO } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly base = `${environment.apiBaseUrl}/orders`;

  constructor(private http: HttpClient) {}

  create(dto: OrderRequestDTO): Observable<ApiResponse<OrderResponseDTO>> {
    return this.http.post<ApiResponse<OrderResponseDTO>>(this.base, dto);
  }

  getById(id: string): Observable<ApiResponse<OrderResponseDTO>> {
    return this.http.get<ApiResponse<OrderResponseDTO>>(`${this.base}/${id}`);
  }

  getMine(): Observable<ApiResponse<OrderResponseDTO[]>> {
    return this.http.get<ApiResponse<OrderResponseDTO[]>>(`${this.base}/me`);
  }

  getAll(): Observable<ApiResponse<OrderResponseDTO[]>> {
    return this.http.get<ApiResponse<OrderResponseDTO[]>>(this.base);
  }

  getAllPaged(page: number, size: number): Observable<ApiResponse<OrderResponseDTO[]>> {
    return this.http.get<ApiResponse<OrderResponseDTO[]>>(`${this.base}/page`, {
      params: { page, size },
    });
  }

  confirm(id: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.base}/${id}/confirm`, {});
  }

  cancel(id: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.base}/${id}/cancel`, {});
  }

  ship(id: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.base}/${id}/ship`, {});
  }

  deliver(id: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.base}/${id}/deliver`, {});
  }

  getAdminSummary(days = 14): Observable<ApiResponse<DashboardSummary>> {
    return this.http.get<ApiResponse<DashboardSummary>>(`${this.base}/admin/summary`, {
      params: { days },
    });
  }
}
