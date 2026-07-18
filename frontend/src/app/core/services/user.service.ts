import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterRequestDTO, UserProfileDTO } from '../models/misc.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly base = `${environment.apiBaseUrl}/users`;
  private readonly authBase = `${environment.apiBaseUrl}/public/auth`;

  constructor(private http: HttpClient) {}

  register(dto: RegisterRequestDTO): Observable<string> {
    return this.http.post(`${this.authBase}/register`, dto, { responseType: 'text' });
  }

  /** Creates the local UserProfile row from the JWT the first time a user logs in. */
  init(): Observable<UserProfileDTO> {
    return this.http.post<UserProfileDTO>(`${this.base}/init`, {});
  }

  me(): Observable<UserProfileDTO> {
    return this.http.get<UserProfileDTO>(`${this.base}/me`);
  }

  updateProfile(dto: UserProfileDTO): Observable<UserProfileDTO> {
    return this.http.put<UserProfileDTO>(`${this.base}/me`, dto);
  }
}
