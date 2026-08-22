import { CommonModule } from '@angular/common';
import {
  AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild, forwardRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import Quill from 'quill';

// Registered once at module load, not per component instance — Quill.register
// is global, so re-registering on every "Add product" navigation would be
// redundant work for no benefit.
//
// Quill defaults to CSS classes (ql-size-large, ql-color-red, ...) for these
// four formats. We swap in the *style* attributor variants so the saved
// description carries its formatting as inline style="..." instead —
// portable HTML that renders correctly anywhere it's reused (product pages,
// admin, exports, emails) without needing Quill's stylesheet loaded there
// too. This whitelist must stay in sync with ProductDescriptionSanitizer's
// allowStyling()/allowElements() policy on the backend.
const AlignStyle: any = Quill.import('attributors/style/align');
const BackgroundStyle: any = Quill.import('attributors/style/background');
const ColorStyle: any = Quill.import('attributors/style/color');
const SizeStyle: any = Quill.import('attributors/style/size');

const FONT_SIZES = ['12px', '14px', '16px', '18px', '24px', '32px'];

SizeStyle.whitelist = FONT_SIZES;
AlignStyle.whitelist = ['center', 'right', 'justify'];

// Register using the explicit path overload.
// This avoids TypeScript errors caused by Quill.import() typings.
Quill.register('attributors/style/align', AlignStyle, true);
Quill.register('attributors/style/background', BackgroundStyle, true);
Quill.register('attributors/style/color', ColorStyle, true);
Quill.register('attributors/style/size', SizeStyle, true);
/**
 * WYSIWYG rich-text editor for product descriptions. Plugs into reactive
 * forms exactly like any other control — `formControlName="description"` —
 * via ControlValueAccessor; the value it emits is an HTML string.
 *
 * The HTML this can produce is intentionally scoped to exactly what
 * ProductDescriptionSanitizer allows server-side: bold/italic/underline/
 * strike, headings, font size, color/background, bullet/numbered lists,
 * alignment, links, and images (inserted by URL — see the image handler
 * below, not file upload — to avoid bloating the description column with
 * base64 blobs).
 */
@Component({
  selector: 'app-rich-text-editor',
  standalone: true,
  imports: [CommonModule],
  template: `<div #editorEl></div>`,
  styles: [`
    :host { display: block; }
    :host ::ng-deep .ql-toolbar.ql-snow { border-color: var(--color-admin-border, #d7dae0); border-radius: var(--radius-md, 8px) var(--radius-md, 8px) 0 0; }
    :host ::ng-deep .ql-container.ql-snow { border-color: var(--color-admin-border, #d7dae0); border-radius: 0 0 var(--radius-md, 8px) var(--radius-md, 8px); font-family: inherit; font-size: 14px; }
    :host ::ng-deep .ql-editor { min-height: 180px; }
    :host-context(.ng-invalid.ng-touched) ::ng-deep .ql-toolbar.ql-snow,
    :host-context(.ng-invalid.ng-touched) ::ng-deep .ql-container.ql-snow { border-color: #d32f2f; }
  `],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => RichTextEditorComponent),
    multi: true,
  }],
})
export class RichTextEditorComponent implements AfterViewInit, OnDestroy, ControlValueAccessor {
  @ViewChild('editorEl', { static: true }) editorEl!: ElementRef<HTMLDivElement>;
  @Input() placeholder = 'Write a description…';

  private quill?: Quill;
  // writeValue() can run before ngAfterViewInit creates the Quill instance
  // (Angular sets the initial form value synchronously on init) — stash it
  // and apply once the editor exists.
  private pendingValue: string | null = null;
  private pendingDisabled = false;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngAfterViewInit(): void {
    this.quill = new Quill(this.editorEl.nativeElement, {
      theme: 'snow',
      placeholder: this.placeholder,
      modules: {
        toolbar: [
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ size: FONT_SIZES }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ align: [] }],
          ['blockquote', 'link', 'image'],
          ['clean'],
        ],
      },
    });

    // Quill's built-in image button base64-embeds the picked file by
    // default, which would blow up the description column with megabytes
    // of inline data for a single image. Prompt for a URL instead —
    // consistent with how product gallery images already work (URL-based,
    // via ProductImageController), not raw uploads embedded in text.
    const toolbar = this.quill.getModule('toolbar') as { addHandler: (name: string, fn: () => void) => void };
    toolbar.addHandler('image', () => {
      const url = window.prompt('Image URL:');
      if (!url) return;
      const range = this.quill!.getSelection(true);
      this.quill!.insertEmbed(range.index, 'image', url, 'user');
      this.quill!.setSelection(range.index + 1, 0);
    });

    if (this.pendingValue) {
      this.quill.root.innerHTML = this.pendingValue;
    }
    if (this.pendingDisabled) {
      this.quill.disable();
    }

    this.quill.on('text-change', () => this.onChange(this.currentHtml()));
    this.quill.on('selection-change', (range) => {
      if (!range) this.onTouched();
    });
  }

  ngOnDestroy(): void {
    // Quill has no formal destroy() — dropping the reference lets it (and
    // its DOM) get garbage-collected once Angular removes the host element.
    this.quill = undefined;
  }

  writeValue(value: string | null): void {
    if (this.quill) {
      this.quill.root.innerHTML = value || '';
    } else {
      this.pendingValue = value;
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (this.quill) {
      isDisabled ? this.quill.disable() : this.quill.enable();
    } else {
      this.pendingDisabled = isDisabled;
    }
  }

  // Quill's "empty" editor is "<p><br></p>", not "" — normalize that to a
  // real empty string so a required-field check on the form control (and
  // anyone reading the saved value later) doesn't see placeholder markup.
  private currentHtml(): string {
    const isEmpty = this.quill!.getText().trim().length === 0;
    return isEmpty ? '' : this.quill!.root.innerHTML;
  }
}
