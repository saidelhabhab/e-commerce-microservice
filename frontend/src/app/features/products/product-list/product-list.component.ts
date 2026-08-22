import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { PRODUCT_CATEGORIES, ProductCategory, ProductResponseDTO } from '../../../core/models/product.model';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name' | 'rating';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatChipsModule, MatButtonModule, MatIconModule,
    LoadingComponent, EmptyStateComponent, StarRatingComponent, TranslatePipe,
  ],
  template: `
    <div class="toolbar">
      <mat-form-field appearance="outline" class="search">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [placeholder]="'product.searchPlaceholder' | translate" [(ngModel)]="query" (ngModelChange)="onFilterChange()">
      </mat-form-field>

      <mat-form-field appearance="outline" class="sort">
        <mat-label>Sort by</mat-label>
        <mat-select [(ngModel)]="sort" (ngModelChange)="onFilterChange()">
          <mat-option value="newest">Newest</mat-option>
          <mat-option value="price_asc">Price: low to high</mat-option>
          <mat-option value="price_desc">Price: high to low</mat-option>
          <mat-option value="name">Name</mat-option>
          <mat-option value="rating">Highest Rated</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    <mat-chip-listbox class="categories" [(ngModel)]="category" (ngModelChange)="onFilterChange()">
      <mat-chip-option [value]="null">All</mat-chip-option>
      @for (cat of categories; track cat) {
        <mat-chip-option [value]="cat">{{ cat }}</mat-chip-option>
      }
    </mat-chip-listbox>

    @if (loading()) {
      <app-loading [label]="'common.loading' | translate"></app-loading>
    } @else if (filtered().length === 0) {
      <app-empty-state icon="inventory_2" [title]="'product.noneFound' | translate" [description]="'product.noneFoundDesc' | translate">
      </app-empty-state>
    } @else {
      <div class="grid">
        @for (product of filtered(); track product.productId) {
          <div class="card">
            <a [routerLink]="['/products', product.productId]" class="thumb">
              @if (product.imageUrl) {
                <img [src]="product.imageUrl" [alt]="product.name">
              } @else {
                <mat-icon>image</mat-icon>
              }
              @if (product.isNew) { <span class="badge badge-new">New</span> }
              @if (product.discount) { <span class="badge badge-discount">-{{ product.discount }}%</span> }
            </a>
            <div class="body">
              <span class="spec-chip">{{ product.category }}</span>
              <a [routerLink]="['/products', product.productId]" class="name">{{ product.name }}</a>
              <app-star-rating [average]="product.averageRating" [count]="product.ratingCount" [size]="3.5"></app-star-rating>
              <div class="price-row">
                <span class="mono price">{{ product.effectivePrice | number: '1.2-2' }} MAD</span>
                @if (product.oldPrice) {
                  <span class="mono old-price">{{ product.oldPrice | number: '1.2-2' }}</span>
                }
              </div>
              <div class="actions">
                <button mat-icon-button (click)="toggleWishlist(product)" aria-label="Toggle wishlist">
                  <mat-icon>{{ wishlistService.isSaved(product.productId) ? 'favorite' : 'favorite_border' }}</mat-icon>
                </button>
                @if (product.hasVariants) {
                  <a mat-stroked-button color="primary" [routerLink]="['/products', product.productId]">Choose options</a>
                } @else {
                  <button mat-flat-button color="primary" [disabled]="!product.inStock" (click)="quickAdd(product)">
                    {{ product.inStock ? 'Add to cart' : 'Out of stock' }}
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .toolbar { display: flex; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
    .search { flex: 1; min-width: 220px; }
    .sort { width: 220px; }
    .categories { margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
    .card {
      background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg);
      overflow: hidden; display: flex; flex-direction: column; transition: box-shadow .15s, transform .15s;
    }
    .card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    .thumb {
      position: relative; aspect-ratio: 1/1; background: var(--color-bg); display: flex; align-items: center;
      justify-content: center; color: var(--color-ink-faint);
    }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .thumb mat-icon { font-size: 40px; width: 40px; height: 40px; }
    .badge {
      position: absolute; top: 10px; left: 10px; font-size: 11px; font-weight: 700; padding: 3px 8px;
      border-radius: 999px; color: #fff;
    }
    .badge-new { background: var(--color-primary); }
    .badge-discount { background: var(--color-danger); left: auto; right: 10px; }
    .body { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
    .name { font-weight: 600; color: var(--color-ink); text-decoration: none; font-size: 14px; }
    .price-row { display: flex; align-items: baseline; gap: 8px; }
    .price { font-size: 16px; font-weight: 600; }
    .old-price { font-size: 12px; color: var(--color-ink-faint); text-decoration: line-through; }
    .actions { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }
  `],
})
export class ProductListComponent implements OnInit {
  readonly categories = PRODUCT_CATEGORIES;
  readonly loading = signal(true);
  readonly products = signal<ProductResponseDTO[]>([]);

  query = '';
  sort: SortOption = 'newest';
  category: ProductCategory | null = null;

  private readonly filterTick = signal(0);

  readonly filtered = computed(() => {
    this.filterTick();
    let list = [...this.products()];

    if (this.category) {
      list = list.filter((p) => p.category === this.category);
    }
    if (this.query.trim()) {
      const q = this.query.trim().toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q) ||
          p.keywords?.some((k) => k.toLowerCase().includes(q)),
      );
    }

    switch (this.sort) {
      case 'price_asc': list.sort((a, b) => a.effectivePrice - b.effectivePrice); break;
      case 'price_desc': list.sort((a, b) => b.effectivePrice - a.effectivePrice); break;
      case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'rating':
        list.sort((a, b) =>
          (b.averageRating ?? 0) - (a.averageRating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
        break;
      default: list.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
    }

    return list;
  });

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    public wishlistService: WishlistService,
    private auth: AuthService,
    private snackBar: MatSnackBar,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const categoryParam = this.route.snapshot.queryParamMap.get('category') as ProductCategory | null;
    if (categoryParam) this.category = categoryParam;

    if (this.auth.isLoggedIn()) {
      this.wishlistService.ensureLoaded();
    }

    this.productService.getAll().subscribe({
      next: (products) => { 
       // console.log('Fetched products:', products);
        this.products.set(products); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  onFilterChange(): void {
    this.filterTick.update((v) => v + 1);
  }

  quickAdd(product: ProductResponseDTO): void {
    if (!this.requireLogin()) return;
    this.cartService.add({
      productId: product.productId,
      quantity: 1,
    }).subscribe(() => this.snackBar.open(`${product.name} added to cart`, 'View cart', { duration: 3000 }));
  }

  toggleWishlist(product: ProductResponseDTO): void {
    if (!this.requireLogin()) return;

    const existing = this.wishlistService.findEntry(product.productId);
    if (existing) {
      this.wishlistService.remove(existing.id).subscribe(() =>
        this.snackBar.open(`${product.name} removed from wishlist`, 'Dismiss', { duration: 2500 }));
      return;
    }

    this.wishlistService.add({
      productId: product.productId,
    }).subscribe(() => this.snackBar.open(`${product.name} added to wishlist`, 'Dismiss', { duration: 2500 }));
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.auth.login();
    return false;
  }
}
