import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ReviewAggregate, ReviewDTO, ReviewEligibility, ReviewRequest } from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly base = `${environment.apiBaseUrl}/reviews`;

  constructor(private http: HttpClient) {}

  getForProduct(productId: string, page = 0, size = 10): Observable<ReviewAggregate> {
    return this.http.get<ReviewAggregate>(`${this.base}/product/${productId}`, {
      params: { page, size },
    });
  }

  getEligibility(productId: string): Observable<ReviewEligibility> {
    return this.http.get<ReviewEligibility>(`${this.base}/eligibility/${productId}`);
  }

  create(req: ReviewRequest): Observable<ReviewDTO> {
    return this.http.post<ReviewDTO>(this.base, req);
  }

  update(id: string, req: ReviewRequest): Observable<ReviewDTO> {
    return this.http.put<ReviewDTO>(`${this.base}/${id}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
