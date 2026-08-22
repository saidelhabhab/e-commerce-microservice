import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { I18nService } from '../../../core/services/i18n.service';
import { ProductService } from '../../../core/services/product.service';
import {
  PRODUCT_CATEGORIES,
  ProductImageDTO,
  ProductRequestDTO,
  ProductResponseDTO,
  ProductStatus,
  ProductVisibility,
  TAX_CLASSES,
} from '../../../core/models/product.model';

const MAX_IMAGES = 10;
const PRODUCT_STATUSES: ProductStatus[] = ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK', 'COMING_SOON', 'DISCONTINUED'];
const PRODUCT_VISIBILITIES: ProductVisibility[] = ['PUBLIC', 'PRIVATE', 'HIDDEN'];

/** A file picked in create-mode, before the product (and therefore an
 * upload target) exists yet. Uploaded together with the product in one
 * multipart request on save. */
interface StagedImage {
  file: File;
  previewUrl: string;
}

/** Normalized view of one gallery tile, whichever source it came from —
 * lets the template and the drag-drop list treat "existing, already on
 * the server" and "staged, not uploaded yet" images identically. */
interface GalleryItem {
  key: string;
  url: string;
  primary: boolean;
  label: string;
  existingId?: number;
}

@Component({
  selector: 'app-product-management',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, DragDropModule,
    MatTableModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatCheckboxModule, MatSlideToggleModule, MatExpansionModule, MatTooltipModule,
    LoadingComponent, RichTextEditorComponent, TranslatePipe,
  ],
  template: `
    <div class="header">
      <h1>{{ 'admin.products.title' | translate }}</h1>
      <button mat-flat-button color="primary" (click)="startCreate()">
        <mat-icon>add</mat-icon> {{ 'admin.products.newProduct' | translate }}
      </button>
    </div>

    @if (formOpen()) {
      <form [formGroup]="form" (ngSubmit)="save()" class="editor">

        <div class="editor-main">

          <!-- ================= BASIC INFORMATION ================= -->
          <section class="panel">
            <h2>{{ 'admin.products.basicInfo' | translate }}</h2>
            <div class="grid-2">
              <mat-form-field appearance="outline"><mat-label>Name</mat-label><input matInput formControlName="name" required></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Brand</mat-label><input matInput formControlName="brand"></mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Category</mat-label>
                <mat-select formControlName="category" required>
                  @for (c of categories; track c) { <mat-option [value]="c">{{ c }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline"><mat-label>Barcode</mat-label><input matInput formControlName="barcode"></mat-form-field>
            </div>
            <div class="field-block full">
              <label class="field-label">{{ 'admin.products.description' | translate }}</label>
              <app-rich-text-editor formControlName="description"></app-rich-text-editor>
            </div>
          </section>

          <!-- ================= IMAGES ================= -->
          <section class="panel">
            <div class="panel-title-row">
              <h2>Images</h2>
              <span class="count-hint">{{ totalImageCount() }} / {{ maxImages }}</span>
            </div>

            <div
              class="dropzone"
              [class.dropzone--active]="dragActive()"
              [class.dropzone--disabled]="!canAddMoreImages()"
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onFileDrop($event)"
              (click)="canAddMoreImages() && fileInput.click()">
              <mat-icon>cloud_upload</mat-icon>
              <span>Drag &amp; drop images here, or click to browse</span>
              <span class="hint">JPG, PNG or WEBP — up to 10MB each, {{ maxImages }} images max.</span>
            </div>
            <input #fileInput type="file" accept="image/jpeg,image/png,image/webp" multiple hidden (change)="onFilesSelected($event)">
            <input #replaceInput id="replace-input" type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="onReplaceFileSelected($event)">

            @if (imagesMissing()) {
              <p class="field-error">At least one image is required.</p>
            }

            <div class="gallery-list" cdkDropList cdkDropListOrientation="horizontal" (cdkDropListDropped)="dropImage($event)">
              @for (img of galleryItems(); track img.key) {
                <div class="gallery-item" [class.gallery-item--primary]="img.primary" cdkDrag>
                  <img class="thumb" [src]="img.url" [alt]="img.label" (error)="onImageError($event)">
                  <span class="thumb-label">
                    {{ img.label }}
                    @if (img.primary) { <span class="badge">Primary</span> }
                  </span>
                  <div class="thumb-actions">
                    @if (!img.primary && img.existingId) {
                      <button mat-icon-button type="button" matTooltip="Set as primary" (click)="setPrimary(img)">
                        <mat-icon>star_outline</mat-icon>
                      </button>
                    }
                    @if (img.existingId) {
                      <button mat-icon-button type="button" matTooltip="Replace image" (click)="triggerReplace(img)">
                        <mat-icon>sync</mat-icon>
                      </button>
                    }
                    <button mat-icon-button type="button" matTooltip="Remove" (click)="removeImage(img)">
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
            @if (uploading()) { <p class="hint">Uploading…</p> }
          </section>

          <!-- ================= VARIANTS TOGGLE + PRICING/INVENTORY ================= -->
          <section class="panel">
            <div class="panel-title-row">
              <h2>Pricing &amp; inventory</h2>
              <mat-slide-toggle formControlName="hasVariants">{{ 'admin.products.hasVariants' | translate }}</mat-slide-toggle>
            </div>

            @if (!form.controls.hasVariants.value) {
              <div class="grid-2">
                <mat-form-field appearance="outline"><mat-label>Price</mat-label><input matInput type="number" formControlName="price" required></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Old price</mat-label><input matInput type="number" formControlName="oldPrice"></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Discount %</mat-label><input matInput type="number" formControlName="discount"></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>Quantity</mat-label><input matInput type="number" formControlName="quantity"></mat-form-field>
              </div>
            } @else {
              <div class="variants-section">
                @if (variantsMissing()) {
                  <p class="field-error">{{ 'admin.products.variantRequired' | translate }}</p>
                }

                <div class="variants-list" cdkDropList (cdkDropListDropped)="dropVariant($event)">
                  @for (group of variantsArray.controls; track group; let i = $index) {
                    <div class="variant-row" [formGroup]="asGroup(group)" cdkDrag>
                      <mat-icon class="drag-handle" cdkDragHandle>drag_indicator</mat-icon>

                      <mat-form-field appearance="outline" class="v-color"><mat-label>Color</mat-label><input matInput formControlName="color"></mat-form-field>
                      <mat-form-field appearance="outline" class="v-ram"><mat-label>RAM</mat-label><input matInput formControlName="ram"></mat-form-field>
                      <mat-form-field appearance="outline" class="v-storage"><mat-label>Storage</mat-label><input matInput formControlName="storage"></mat-form-field>
                      <mat-form-field appearance="outline" class="v-price"><mat-label>Price</mat-label><input matInput type="number" formControlName="price"></mat-form-field>
                      <mat-form-field appearance="outline" class="v-qty"><mat-label>Quantity</mat-label><input matInput type="number" formControlName="quantity"></mat-form-field>

                      <span class="v-sku" matTooltip="Assigned by the server — not shown here until you reload the product">
                        {{ asGroup(group).value.id ? 'SKU assigned' : 'SKU auto on save' }}
                      </span>

                      <mat-checkbox formControlName="enabled" class="v-enabled" matTooltip="Client-side only — not yet persisted by the backend">Active</mat-checkbox>

                      <div class="variant-actions">
                        <button mat-icon-button type="button" matTooltip="Duplicate" (click)="duplicateVariant(i)"><mat-icon>content_copy</mat-icon></button>
                        <button mat-icon-button type="button" matTooltip="Remove" (click)="removeVariant(i)"><mat-icon>delete_outline</mat-icon></button>
                      </div>
                    </div>
                  }
                </div>

                <button mat-stroked-button type="button" (click)="addVariant()">
                  <mat-icon>add</mat-icon> {{ 'admin.products.addVariant' | translate }}
                </button>
              </div>
            }

            <div class="stock-summary">
              <span>{{ 'admin.products.totalStock' | translate }}</span>
              <span class="mono">{{ totalStock() }}</span>
            </div>
          </section>

          <!-- ================= SEO ================= -->
          <mat-expansion-panel class="panel panel--seo">
            <mat-expansion-panel-header><mat-panel-title>{{ 'admin.products.seo' | translate }}</mat-panel-title></mat-expansion-panel-header>
            <div class="grid-1">
              <mat-form-field appearance="outline"><mat-label>{{ 'admin.products.metaTitle' | translate }}</mat-label><input matInput formControlName="metaTitle"></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>{{ 'admin.products.metaDescription' | translate }}</mat-label><textarea matInput rows="2" formControlName="metaDescription"></textarea></mat-form-field>
              <mat-form-field appearance="outline"><mat-label>{{ 'admin.products.slug' | translate }}</mat-label><input matInput formControlName="slug"></mat-form-field>
            </div>
          </mat-expansion-panel>

          <!-- ================= STATUS / VISIBILITY ================= -->
          <section class="panel">
            <h2>Status</h2>
            <div class="grid-2">
              <mat-form-field appearance="outline">
                <mat-label>Status</mat-label>
                <mat-select formControlName="status">
                  @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Visibility</mat-label>
                <mat-select formControlName="visibility">
                  @for (v of visibilities; track v) { <mat-option [value]="v">{{ v }}</mat-option> }
                </mat-select>
              </mat-form-field>
            </div>
          </section>

          <div class="panel-actions">
            <button mat-button type="button" (click)="cancelForm()">{{ 'common.cancel' | translate }}</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="!canSubmit() || saving()">
              @if (saving()) { {{ 'common.saving' | translate }} } @else { {{ 'common.save' | translate }} }
            </button>
          </div>
        </div>

        <!-- ================= LIVE PREVIEW ================= -->
        <aside class="preview-panel">
          <span class="count-hint">{{ 'admin.products.livePreview' | translate }}</span>
          <div class="preview-card">
            <div class="preview-image">
              @if (previewImageUrl()) {
                <img [src]="previewImageUrl()" alt="" (error)="onImageError($event)">
              } @else {
                <mat-icon>image</mat-icon>
              }
            </div>
            <p class="preview-brand">{{ formValue().brand || 'Brand' }}</p>
            <h3 class="preview-name">{{ formValue().name || 'Product name' }}</h3>
            <div class="preview-price-row">
              <span class="price-tag">{{ previewPrice() | number: '1.2-2' }} MAD</span>
              @if (previewOldPrice() > previewPrice()) {
                <span class="price-old">{{ previewOldPrice() | number: '1.2-2' }} MAD</span>
              }
              @if (formValue().discount > 0) {
                <span class="spec-chip spec-chip--danger">-{{ formValue().discount }}%</span>
              }
            </div>
            <div class="preview-meta">
              <span class="spec-chip">{{ formValue().category }}</span>
              <span class="spec-chip" [class.spec-chip--danger]="totalStock() === 0" [class.spec-chip--success]="totalStock() > 0">
                {{ totalStock() > 0 ? totalStock() + ' in stock' : 'Out of stock' }}
              </span>
            </div>

            @if (formValue().hasVariants && variantsArray.length > 0) {
              <div class="preview-variants">
                @for (v of formValue().variants; track $index) {
                  <div class="preview-variant-row">
                    <span>{{ variantSummary(v) }}</span>
                    <span class="mono">{{ v.price | number: '1.2-2' }} MAD · qty {{ v.quantity }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </aside>
      </form>
    }

    @if (loading()) {
      <app-loading label="Loading products…"></app-loading>
    } @else {
      <table mat-table [dataSource]="products()" class="table">
        <ng-container matColumnDef="photo">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let p">
            @if (p.mainImage || p.imageUrl) {
              <img class="row-thumb" [src]="p.mainImage || p.imageUrl" [alt]="p.name" (error)="onImageError($event)">
            } @else {
              <div class="row-thumb row-thumb-empty"><mat-icon>image</mat-icon></div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.products.colName' | translate }}</th>
          <td mat-cell *matCellDef="let p">{{ p.name }}</td>
        </ng-container>
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.products.colCategory' | translate }}</th>
          <td mat-cell *matCellDef="let p"><span class="spec-chip">{{ p.category }}</span></td>
        </ng-container>
        <ng-container matColumnDef="price">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.products.colPrice' | translate }}</th>
          <td mat-cell *matCellDef="let p" class="mono">{{ p.effectivePrice | number: '1.2-2' }} MAD</td>
        </ng-container>
        <ng-container matColumnDef="stock">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.products.colStock' | translate }}</th>
          <td mat-cell *matCellDef="let p" class="mono">{{ p.totalQuantity }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>{{ 'admin.products.colStatus' | translate }}</th>
          <td mat-cell *matCellDef="let p"><span class="spec-chip" [class]="statusClass(p.status)">{{ p.status }}</span></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let p" class="actions">
            <button mat-icon-button (click)="startEdit(p)"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button (click)="remove(p)"><mat-icon>delete_outline</mat-icon></button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns;"></tr>
      </table>
    }
  `,
  styles: [`
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    h1 { font-family: var(--font-display); font-size: 24px; color: var(--color-admin-ink); margin: 0; }
    h2 { font-family: var(--font-display); font-size: 16px; color: var(--color-admin-ink); margin: 0 0 16px; }

    .editor { display: grid; grid-template-columns: 1fr 320px; gap: 20px; align-items: start; margin-bottom: 24px; }
    .editor-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

    .panel { background: var(--color-admin-surface); border: 1px solid var(--color-admin-border); border-radius: var(--radius-lg); padding: 20px; }
    .panel--seo { padding: 0; }
    ::ng-deep .panel--seo .mat-expansion-panel-body { padding: 0 20px 20px; }
    ::ng-deep .panel--seo .mat-expansion-panel-header-title { color: var(--color-admin-ink); font-family: var(--font-display); font-size: 16px; }

    .panel-title-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .panel-title-row h2 { margin: 0; }
    .count-hint { font-size: 12px; color: var(--color-admin-ink-muted); }

    .grid-1 { display: grid; grid-template-columns: 1fr; gap: 12px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .full { width: 100%; margin-top: 4px; }
    .field-block { margin-top: 4px; }
    .field-label { display: block; font-size: 12px; color: var(--color-admin-ink-muted); margin-bottom: 6px; }
    .field-error { color: var(--color-danger); font-size: 12px; margin: 0 0 12px; }

    .panel-actions { display: flex; justify-content: flex-end; gap: 8px; }
    .table { width: 100%; background: var(--color-admin-surface); border-radius: var(--radius-lg); overflow: hidden; }
    ::ng-deep .table .mat-mdc-header-cell { color: var(--color-admin-ink-muted); border-color: var(--color-admin-border); }
    ::ng-deep .table .mat-mdc-cell { color: var(--color-admin-ink); border-color: var(--color-admin-border); }
    .actions { display: flex; gap: 4px; }
    ::ng-deep .mat-mdc-form-field { color: var(--color-admin-ink); }
    .mono { font-variant-numeric: tabular-nums; }

    /* ---- Images ---- */
    .dropzone {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
      padding: 28px; border: 1.5px dashed var(--color-admin-border); border-radius: var(--radius-md);
      color: var(--color-admin-ink-muted); font-size: 13px; cursor: pointer; margin-bottom: 14px; transition: border-color .15s, background .15s;
    }
    .dropzone mat-icon { font-size: 28px; width: 28px; height: 28px; color: var(--color-admin-ink-muted); }
    .dropzone--active { border-color: var(--color-primary); background: rgba(47,111,237,0.06); }
    .dropzone--disabled { opacity: 0.5; cursor: not-allowed; }
    .hint { display: block; font-size: 11px; color: var(--color-admin-ink-muted); }

    .gallery-list { display: flex; flex-wrap: wrap; gap: 12px; }
    .gallery-item {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      width: 96px; padding: 8px; border-radius: var(--radius-sm);
      border: 1px solid var(--color-admin-border); background: var(--color-admin-bg);
      cursor: grab;
    }
    .gallery-item.cdk-drag-preview { box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
    .gallery-item.cdk-drag-placeholder { opacity: 0.3; }
    .gallery-item--primary { border-color: var(--color-accent); }
    .thumb { width: 72px; height: 72px; border-radius: var(--radius-sm); object-fit: cover; background: var(--color-admin-surface); }
    .thumb-label { font-size: 10px; color: var(--color-admin-ink-muted); text-align: center; max-width: 88px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .badge { display: block; color: var(--color-accent); font-size: 9px; text-transform: uppercase; letter-spacing: 0.04em; }
    .thumb-actions { display: flex; gap: 0; }
    .thumb-actions .mat-mdc-icon-button { width: 28px; height: 28px; padding: 0; line-height: 28px; }
    .thumb-actions .mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .row-thumb { width: 40px; height: 40px; border-radius: var(--radius-sm); object-fit: cover; }
    .row-thumb-empty { display: flex; align-items: center; justify-content: center; background: var(--color-admin-bg); color: var(--color-admin-ink-muted); }

    /* ---- Variants ---- */
    .variants-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
    .variant-row {
      display: grid; grid-template-columns: 20px 1.1fr 0.9fr 0.9fr 0.9fr 0.9fr 1.2fr auto auto;
      align-items: center; gap: 8px; padding: 8px; border: 1px solid var(--color-admin-border);
      border-radius: var(--radius-sm); background: var(--color-admin-bg);
    }
    .variant-row.cdk-drag-preview { box-shadow: 0 8px 24px rgba(0,0,0,0.4); background: var(--color-admin-surface); }
    .variant-row.cdk-drag-placeholder { opacity: 0.3; }
    .drag-handle { color: var(--color-admin-ink-muted); cursor: grab; font-size: 18px; }
    .v-sku { font-size: 11px; color: var(--color-admin-ink-muted); white-space: nowrap; }
    .variant-actions { display: flex; gap: 0; }
    .stock-summary { display: flex; justify-content: space-between; font-size: 13px; color: var(--color-admin-ink-muted); margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--color-admin-border); }

    /* ---- Live preview ---- */
    .preview-panel { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 10px; }
    .preview-card { background: var(--color-admin-surface); border: 1px solid var(--color-admin-border); border-radius: var(--radius-lg); padding: 16px; }
    .preview-image { width: 100%; aspect-ratio: 1; border-radius: var(--radius-md); background: var(--color-admin-bg); display: flex; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 12px; }
    .preview-image img { width: 100%; height: 100%; object-fit: cover; }
    .preview-image mat-icon { color: var(--color-admin-ink-muted); font-size: 32px; width: 32px; height: 32px; }
    .preview-brand { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-admin-ink-muted); margin: 0 0 2px; }
    .preview-name { font-family: var(--font-display); font-size: 16px; color: var(--color-admin-ink); margin: 0 0 10px; }
    .preview-price-row { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
    .price-tag { font-family: var(--font-display); font-size: 15px; color: var(--color-admin-ink); }
    .price-old { font-size: 12px; color: var(--color-admin-ink-muted); text-decoration: line-through; }
    .preview-meta { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
    .preview-variants { display: flex; flex-direction: column; gap: 6px; border-top: 1px solid var(--color-admin-border); padding-top: 10px; }
    .preview-variant-row { display: flex; justify-content: space-between; font-size: 11px; color: var(--color-admin-ink-muted); }
  `],
})
export class ProductManagementComponent implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly i18n = inject(I18nService);
  

  readonly categories = PRODUCT_CATEGORIES;
  readonly taxClasses = TAX_CLASSES;
  readonly statuses = PRODUCT_STATUSES;
  readonly visibilities = PRODUCT_VISIBILITIES;
  readonly maxImages = MAX_IMAGES;

  readonly columns = ['photo', 'name', 'category', 'price', 'stock', 'status', 'actions'];

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly formOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly products = signal<ProductResponseDTO[]>([]);
  readonly dragActive = signal(false);

  // Edit mode: the real gallery, already on the server — every action
  // here calls the backend immediately.
  readonly existingImages = signal<ProductImageDTO[]>([]);
  // Create mode: files picked but not uploaded yet — sent together with
  // the product on save.
  readonly stagedImages = signal<StagedImage[]>([]);

  private replaceTargetImageId: number | null = null;

  readonly form: FormGroup = this.fb.group({
    name: ['', Validators.required],
    brand: [''],
    category: ['PHONE', Validators.required],
    barcode: [''],
    description: [''],
    taxClass: ['NONE'],
    status: ['ACTIVE'],
    visibility: ['PUBLIC'],
    hasVariants: [false],
    price: [0, [Validators.required, Validators.min(0)]],
    oldPrice: [0],
    discount: [0],
    quantity: [0],
    variants: this.fb.array([]),
    metaTitle: [''],
    metaDescription: [''],
    slug: [''],
  });

  readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  get variantsArray(): FormArray {
    return this.form.get('variants') as FormArray;
  }

  asGroup(control: any): FormGroup {
    return control as FormGroup;
  }

  // =========================
  // COMPUTED: gallery, stock, preview, validation gates
  // =========================

  readonly galleryItems = computed<GalleryItem[]>(() => {
    if (this.editingId()) {
      return this.existingImages()
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((img) => ({
          key: 'existing-' + img.id,
          url: img.imageUrl,
          primary: img.primary,
          existingId: img.id,
          label: img.altText || 'Image',
        }));
    }
    return this.stagedImages().map((s, i) => ({
      key: 'staged-' + s.previewUrl,
      url: s.previewUrl,
      primary: i === 0,
      label: s.file.name,
    }));
  });

  readonly totalImageCount = computed(() =>
    this.editingId() ? this.existingImages().length : this.stagedImages().length
  );
  readonly canAddMoreImages = computed(() => this.totalImageCount() < MAX_IMAGES);
  readonly imagesMissing = computed(() => this.formOpen() && this.totalImageCount() === 0);

  readonly variantsMissing = computed(() => {
    const v = this.formValue();
    return !!v.hasVariants && (!v.variants || v.variants.length === 0);
  });

  readonly totalStock = computed(() => {
    const v = this.formValue();
    if (!v.hasVariants) {
      return Number(v.quantity) || 0;
    }
    return (v.variants ?? [])
      .filter((x: any) => x.enabled !== false)
      .reduce((sum: number, x: any) => sum + (Number(x.quantity) || 0), 0);
  });

  readonly previewImageUrl = computed(() => this.galleryItems().find((i) => i.primary)?.url ?? this.galleryItems()[0]?.url);

  readonly previewPrice = computed(() => {
    const v = this.formValue();
    if (v.hasVariants && v.variants?.length) {
      return Math.min(...v.variants.map((x: any) => Number(x.price) || 0));
    }
    return Number(v.price) || 0;
  });

  readonly previewOldPrice = computed(() => Number(this.formValue().oldPrice) || 0);

  readonly canSubmit = computed(() => {

    const value = this.formValue();

    if (value.hasVariants) {

      const variantsValid =
        this.variantsArray.length > 0 &&
        this.variantsArray.controls.every(v => v.valid);

      return (
        variantsValid &&
        !this.imagesMissing() &&
        !this.variantsMissing()
      );
    }

    return (
      this.form.valid &&
      !this.imagesMissing()
    );
  });

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).style.visibility = 'hidden';
  }

  ngOnInit(): void {
    this.load();

    this.updateProductValidators();

    this.form.get('hasVariants')?.valueChanges.subscribe(() => {
      this.updateProductValidators();
    });
  }

  load(): void {
    this.loading.set(true);

    this.productService.getAll().subscribe({
      next: (list) => {
        this.products.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // =========================
  // FORM LIFECYCLE
  // =========================

  private createVariantGroup(v?: { id?: number; color?: string; ram?: string; storage?: string; price?: number; quantity?: number; enabled?: boolean }) {
    return this.fb.group({
      id: [v?.id ?? null],
      color: [v?.color ?? '', Validators.required],
      ram: [v?.ram ?? ''],
      storage: [v?.storage ?? ''],
      price: [v?.price ?? 0, [Validators.required, Validators.min(0)]],
      quantity: [v?.quantity ?? 0, [Validators.required, Validators.min(0)]],
      enabled: [v?.enabled ?? true],
    });
  }


  private updateProductValidators(): void {
    const hasVariants = this.form.get('hasVariants')?.value;

    const price = this.form.get('price');
    const quantity = this.form.get('quantity');

    if (hasVariants) {
      // Simple product fields are ignored
      price?.clearValidators();
      quantity?.clearValidators();

      this.variantsArray.controls.forEach(control => {
        control.get('price')?.setValidators([
          Validators.required,
          Validators.min(0)
        ]);

        control.get('quantity')?.setValidators([
          Validators.required,
          Validators.min(0)
        ]);
      });

    } else {

      price?.setValidators([
        Validators.required,
        Validators.min(0)
      ]);

      quantity?.setValidators([
        Validators.required,
        Validators.min(0)
      ]);
    }

    price?.updateValueAndValidity();
    quantity?.updateValueAndValidity();

    this.variantsArray.controls.forEach(control => {
      control.get('price')?.updateValueAndValidity();
      control.get('quantity')?.updateValueAndValidity();
    });
    console.log(this.form.errors);
    console.log(this.form.valid);
    console.log(this.form.get('price')?.errors);
    console.log(this.form.get('quantity')?.errors);

    this.form.updateValueAndValidity();
  }

  startCreate(): void {
    this.editingId.set(null);
    this.clearStagedImages();
    this.existingImages.set([]);
    this.variantsArray.clear();

    this.form.reset({
      name: '', brand: '', category: 'PHONE', barcode: '', description: '',
      taxClass: 'NONE', status: 'ACTIVE', visibility: 'PUBLIC', hasVariants: false,
      price: 0, oldPrice: 0, discount: 0, quantity: 0,
      metaTitle: '', metaDescription: '', slug: '',
    });

    this.updateProductValidators();
    this.formOpen.set(true);
  }

  startEdit(p: ProductResponseDTO): void {
    this.editingId.set(p.productId);
    this.clearStagedImages();
    this.existingImages.set(p.images ?? []);

    // form.reset(value) resets EVERY control on `form`, including nested
    // FormArrays — for any control whose name isn't a key in `value`
    // (like 'variants' here), Angular resets it to null recursively. That
    // previously ran AFTER the variants array was populated below, which
    // silently nulled every variant field back out while leaving the row
    // *count* untouched — exactly "rows appear, values are null". Reset
    // first, then populate variants after, so nothing clobbers them.
    this.form.reset({
      name: p.name, brand: p.brand ?? '', category: p.category, barcode: p.barcode ?? '', description: p.description ?? '',
      taxClass: p.taxClass ?? 'NONE', status: p.status ?? 'ACTIVE', visibility: p.visibility ?? 'PUBLIC',
      hasVariants: p.hasVariants, price: p.price ?? 0, oldPrice: p.oldPrice ?? 0, discount: p.discount ?? 0,
      quantity: p.quantity ?? 0, metaTitle: p.metaTitle ?? '', metaDescription: p.metaDescription ?? '', slug: p.slug ?? '',
    });

    this.variantsArray.clear();
    (p.variants ?? []).forEach((v) => this.variantsArray.push(this.createVariantGroup(v)));

    this.updateProductValidators();
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.clearStagedImages();
    this.formOpen.set(false);
  }

  // =========================
  // VARIANTS
  // =========================

  addVariant(): void {
    this.variantsArray.push(this.createVariantGroup());
    this.updateProductValidators();
  }

  removeVariant(index: number): void {
    this.variantsArray.removeAt(index);
    this.updateProductValidators();
  }
  duplicateVariant(index: number): void {
    const source = this.variantsArray.at(index).getRawValue();

    this.variantsArray.insert(
      index + 1,
      this.createVariantGroup({
        ...source,
        id: undefined,
      })
    );

    this.updateProductValidators();
  }

  dropVariant(event: CdkDragDrop<unknown>): void {
    moveItemInArray(
      this.variantsArray.controls,
      event.previousIndex,
      event.currentIndex
    );

    this.variantsArray.updateValueAndValidity();
    this.updateProductValidators();
  }

  // =========================
  // IMAGES
  // =========================

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (this.canAddMoreImages()) this.dragActive.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
  }

  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    if (!this.canAddMoreImages()) return;
    this.handleNewFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.handleNewFiles(files);
  }

  private handleNewFiles(files: File[]): void {
    const imageFiles = files.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (imageFiles.length === 0) return;

    const room = MAX_IMAGES - this.totalImageCount();
    if (room <= 0) {
      this.snackBar.open(`Maximum of ${MAX_IMAGES} images reached`, 'Dismiss', { duration: 3000 });
      return;
    }

    const accepted = imageFiles.slice(0, room);
    if (accepted.length < imageFiles.length) {
      this.snackBar.open(`Only ${room} more image(s) can be added (max ${MAX_IMAGES})`, 'Dismiss', { duration: 3500 });
    }

    const id = this.editingId();

    if (id) {
      this.uploading.set(true);
      let remaining = accepted.length;

      accepted.forEach((file) => {
        this.productService.uploadImage(id, file).subscribe({
          next: () => {
            remaining -= 1;
            if (remaining === 0) { this.uploading.set(false); this.refreshGallery(id); }
          },
          error: () => {
            remaining -= 1;
            this.snackBar.open(`Failed to upload ${file.name}`, 'Dismiss', { duration: 3000 });
            if (remaining === 0) { this.uploading.set(false); this.refreshGallery(id); }
          },
        });
      });
    } else {
      const staged = accepted.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
      this.stagedImages.update((list) => [...list, ...staged]);
    }
  }

  dropImage(event: CdkDragDrop<GalleryItem[]>): void {
    const id = this.editingId();

    if (id) {
      const items = [...this.galleryItems()];
      moveItemInArray(items, event.previousIndex, event.currentIndex);
      const orderedIds = items.map((i) => i.existingId).filter((x): x is number => x != null);

      this.productService.reorderImages(id, orderedIds).subscribe({
        next: (fresh) => this.existingImages.set(fresh),
        error: () => this.snackBar.open('Could not reorder images', 'Dismiss', { duration: 3000 }),
      });
    } else {
      this.stagedImages.update((list) => {
        const copy = [...list];
        moveItemInArray(copy, event.previousIndex, event.currentIndex);
        return copy;
      });
    }
  }

  removeImage(item: GalleryItem): void {
    if (item.existingId) {
      this.removeExistingImage(item.existingId);
    } else {
      const index = this.stagedImages().findIndex((s) => 'staged-' + s.previewUrl === item.key);
      if (index >= 0) this.removeStagedImage(index);
    }
  }

  private removeStagedImage(index: number): void {
    this.stagedImages.update((list) => {
      const target = list[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return list.filter((_, i) => i !== index);
    });
  }

  private clearStagedImages(): void {
    this.stagedImages().forEach((s) => URL.revokeObjectURL(s.previewUrl));
    this.stagedImages.set([]);
  }

  setPrimary(item: GalleryItem): void {
    const id = this.editingId();
    if (!id || !item.existingId) return;

    this.productService.setPrimaryImage(id, item.existingId).subscribe({
      next: () => this.refreshGallery(id),
      error: () => this.snackBar.open('Could not set primary image', 'Dismiss', { duration: 3000 }),
    });
  }

  private removeExistingImage(imageId: number): void {
    const id = this.editingId();
    if (!id) return;

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Remove image', message: 'Remove this image from the product gallery?', danger: true, confirmLabel: 'Remove' },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.productService.deleteImage(id, imageId).subscribe({
        next: () => this.refreshGallery(id),
        error: () => this.snackBar.open('Could not remove image', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  triggerReplace(item: GalleryItem): void {
    if (!item.existingId) return;
    this.replaceTargetImageId = item.existingId;
    document.querySelector<HTMLInputElement>('#replace-input')?.click();
  }

  onReplaceFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    const id = this.editingId();
    if (!file || !id || this.replaceTargetImageId == null) return;

    this.uploading.set(true);
    this.productService.replaceImage(id, this.replaceTargetImageId, file).subscribe({
      next: () => { this.uploading.set(false); this.refreshGallery(id); },
      error: () => { this.uploading.set(false); this.snackBar.open('Could not replace image', 'Dismiss', { duration: 3000 }); },
    });
  }

  private refreshGallery(productId: string): void {
    this.productService.getById(productId).subscribe({
      next: (fresh) => {
        this.existingImages.set(fresh.images ?? []);
        this.products.update((list) => list.map((p) => (p.productId === productId ? fresh : p)));
      },
    });
  }

  // =========================
  // SAVE / DELETE PRODUCT
  // =========================

  save(): void {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    const raw = this.form.getRawValue();
    const usesVariants = raw.hasVariants && raw.variants.length > 0;

    // hasVariants is derived server-side from whether `variants` is
    // present/non-empty — never sent explicitly. Simple-mode fields are
    // omitted entirely when variants are in play (the backend nulls the
    // top-level price for a variant product), matching how it already
    // treats this DTO.
    const dto: ProductRequestDTO = {
      name: raw.name,
      brand: raw.brand || undefined,
      category: raw.category,
      barcode: raw.barcode || undefined,
      description: raw.description || undefined,
      taxClass: raw.taxClass,
      status: raw.status,
      visibility: raw.visibility,
      metaTitle: raw.metaTitle || undefined,
      metaDescription: raw.metaDescription || undefined,
      inStock: usesVariants ? this.totalStock() > 0 : Number(raw.quantity) > 0,
      ...(usesVariants
        ? {
            variants: raw.variants.map((v: any) => ({
              id: v.id ?? undefined,
              color: v.color || undefined,
              ram: v.ram || undefined,
              storage: v.storage || undefined,
              price: v.price,
              quantity: v.quantity,
            })),
          }
        : {
            price: raw.price,
            oldPrice: raw.oldPrice || undefined,
            discount: raw.discount || undefined,
            quantity: raw.quantity,
          }),
    };

    const id = this.editingId();

    // Editing: image changes were already applied live above; the update
    // call carries no "images" field at all, which the backend treats as
    // "leave the gallery untouched" — never re-send it here.
    const request$ = id
      ? this.productService.update(id, dto)
      : this.stagedImages().length > 0
        ? this.productService.createWithFiles(dto, this.stagedImages().map((s) => s.file))
        : this.productService.create(dto);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.clearStagedImages();
        this.snackBar.open(id ? this.i18n.t('admin.products.updated') : this.i18n.t('admin.products.created'), this.i18n.t('common.dismiss'), { duration: 2500 });
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        const message = err?.error?.message || err?.error?.error || 'Could not save this product.';
        this.snackBar.open(message, 'Dismiss', { duration: 4000 });
      },
    });
  }

  remove(p: ProductResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: this.i18n.t('admin.products.deleteTitle'), message: `Delete "${p.name}"? ${this.i18n.t('admin.products.deleteMessage')}`, danger: true, confirmLabel: this.i18n.t('common.delete') },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.productService.delete(p.productId).subscribe(() => {
        this.snackBar.open(this.i18n.t('admin.products.deleted'), this.i18n.t('common.dismiss'), { duration: 2500 });
        this.load();
      });
    });
  }

  statusClass(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'spec-chip--success';
      case 'OUT_OF_STOCK':
      case 'DISCONTINUED': return 'spec-chip--danger';
      default: return 'spec-chip--accent';
    }
  }

  variantSummary(v: { color?: string; ram?: string; storage?: string }): string {
    return [v.color, v.ram, v.storage].filter((x) => !!x).join(' · ') || 'Variant';
  }
}
