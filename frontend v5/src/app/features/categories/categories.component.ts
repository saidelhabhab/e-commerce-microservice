import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { PRODUCT_CATEGORIES } from '../../core/models/product.model';

const ICONS: Record<string, string> = {
  WATCH: 'watch', PHONE: 'smartphone', TABLET: 'tablet_mac', PC: 'computer', ACCESSORIES: 'cable',
};

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  template: `
    <h1 class="title">Shop by category</h1>
    <div class="grid">
      @for (cat of categories; track cat) {
        <a class="tile" [routerLink]="['/products']" [queryParams]="{ category: cat }">
          <mat-icon>{{ icons[cat] }}</mat-icon>
          <span>{{ cat }}</span>
        </a>
      }
    </div>
  `,
  styles: [`
    .title { font-family: var(--font-display); font-size: 26px; margin: 0 0 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; }
    .tile {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      aspect-ratio: 1/0.8; background: var(--color-surface); border: 1px solid var(--color-border);
      border-radius: var(--radius-lg); text-decoration: none; color: var(--color-ink); font-weight: 600;
      letter-spacing: 0.02em; transition: box-shadow .15s, transform .15s;
    }
    .tile:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); border-color: var(--color-primary); }
    .tile mat-icon { font-size: 32px; width: 32px; height: 32px; color: var(--color-primary); }
  `],
})
export class CategoriesComponent {
  readonly categories = PRODUCT_CATEGORIES;
  readonly icons = ICONS;
}
