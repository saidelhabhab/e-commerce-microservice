import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ProductImageDTO,
  ProductImageRequestDTO,
  ProductRequestDTO,
  ProductResponseDTO,
} from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly base = `${environment.apiBaseUrl}/products`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ProductResponseDTO[]> {
    return this.http.get<ProductResponseDTO[]>(this.base);
  }

  getById(id: string): Observable<ProductResponseDTO> {
    return this.http.get<ProductResponseDTO>(`${this.base}/${id}`);
  }

  /** JSON path — no new files, e.g. editing text fields with an
   * already-uploaded gallery left as-is. */
  create(dto: ProductRequestDTO): Observable<ProductResponseDTO> {
    return this.http.post<ProductResponseDTO>(this.base, dto);
  }

  update(id: string, dto: ProductRequestDTO): Observable<ProductResponseDTO> {
    return this.http.put<ProductResponseDTO>(`${this.base}/${id}`, dto);
  }

  /** Multipart path — creates the product and uploads its images in one
   * request, matching the backend's POST /api/products multipart
   * endpoint (a "product" JSON part + a "files" part per image). The
   * first file becomes the primary/main image. */
  createWithFiles(dto: ProductRequestDTO, files: File[]): Observable<ProductResponseDTO> {
    const form = new FormData();
    form.append('product', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
    files.forEach((file) => form.append('files', file, file.name));
    return this.http.post<ProductResponseDTO>(this.base, form);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // =========================
  // IMAGE GALLERY (existing product only — id is required)
  // =========================

  listImages(productId: string): Observable<ProductImageDTO[]> {
    return this.http.get<ProductImageDTO[]>(`${this.base}/${productId}/images`);
  }

  /** Real file upload for an already-created product. */
  uploadImage(
    productId: string,
    file: File,
    opts: { altText?: string; displayOrder?: number; isPrimary?: boolean } = {},
  ): Observable<ProductImageDTO> {
    const form = new FormData();
    form.append('file', file, file.name);
    if (opts.altText) form.append('altText', opts.altText);
    if (opts.displayOrder != null) form.append('displayOrder', String(opts.displayOrder));
    form.append('isPrimary', String(!!opts.isPrimary));
    return this.http.post<ProductImageDTO>(`${this.base}/${productId}/images`, form);
  }

  /** JSON variant — links an already-hosted URL instead of uploading a
   * file (external image URL). */
  addImageByUrl(productId: string, dto: ProductImageRequestDTO): Observable<ProductImageDTO> {
    return this.http.post<ProductImageDTO>(`${this.base}/${productId}/images`, dto);
  }

  replaceImage(productId: string, imageId: number, file: File): Observable<ProductImageDTO> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.put<ProductImageDTO>(`${this.base}/${productId}/images/${imageId}`, form);
  }

  setPrimaryImage(productId: string, imageId: number): Observable<ProductImageDTO> {
    return this.http.put<ProductImageDTO>(`${this.base}/${productId}/images/${imageId}/primary`, {});
  }

  reorderImages(productId: string, orderedImageIds: number[]): Observable<ProductImageDTO[]> {
    return this.http.put<ProductImageDTO[]>(`${this.base}/${productId}/images/reorder`, {
      imageIds: orderedImageIds,
    });
  }

  deleteImage(productId: string, imageId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${productId}/images/${imageId}`);
  }
}
