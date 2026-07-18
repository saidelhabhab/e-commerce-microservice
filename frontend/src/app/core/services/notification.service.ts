import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationDTO } from '../models/misc.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly base = `${environment.apiBaseUrl}/notifications`;

  constructor(private http: HttpClient) {}

  getMine(): Observable<NotificationDTO[]> {
    return this.http.get<NotificationDTO[]>(`${this.base}/me`);
  }
}
