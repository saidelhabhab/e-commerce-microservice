import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AddressDTO, AddressRequestDTO } from '../models/address.model';

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly base = `${environment.apiBaseUrl}/users/addresses`;

  constructor(private http: HttpClient) {}

  list(): Observable<AddressDTO[]> {
    return this.http.get<AddressDTO[]>(this.base);
  }

  create(dto: AddressRequestDTO): Observable<AddressDTO> {
    return this.http.post<AddressDTO>(this.base, dto);
  }

  update(id: string, dto: AddressRequestDTO): Observable<AddressDTO> {
    return this.http.put<AddressDTO>(`${this.base}/${id}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  setDefault(id: string): Observable<AddressDTO> {
    return this.http.put<AddressDTO>(`${this.base}/${id}/default`, {});
  }
}
