import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/cart.model';
import { NotificationDTO, PageResponse, UnreadCountDTO } from '../models/misc.model';

// No admin-only search here: an admin's account only ever sees its own
// inbox via /me, same as every other customer.
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly base = `${environment.apiBaseUrl}/notifications`;

  constructor(private http: HttpClient) {}

  getMine(page = 0, size = 20, read?: boolean): Observable<ApiResponse<PageResponse<NotificationDTO>>> {
    const params: Record<string, string | number> = {
      page,
      size
    };

    if (read !== undefined) {
      params['read'] = read.toString();
    }
    return this.http.get<ApiResponse<PageResponse<NotificationDTO>>>(`${this.base}/me`, { params });
  }

  getUnreadCount(): Observable<ApiResponse<UnreadCountDTO>> {
    return this.http.get<ApiResponse<UnreadCountDTO>>(`${this.base}/me/unread-count`);
  }

  markAsRead(id: string): Observable<ApiResponse<NotificationDTO>> {
    return this.http.patch<ApiResponse<NotificationDTO>>(`${this.base}/${id}/read`, {});
  }

  markAllAsRead(): Observable<ApiResponse<void>> {
    return this.http.patch<ApiResponse<void>>(`${this.base}/me/read-all`, {});
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`);
  }

  deleteAll(): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/me`);
  }
}
