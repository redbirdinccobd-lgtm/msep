import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-brand-logo',
  standalone: true,
  template: `
    <div class="inline-flex items-center gap-3 select-none">
      <div class="relative shrink-0 overflow-hidden rounded-xl border border-slate-400/20 bg-[#070d18] flex items-center justify-center" [style.width.px]="size()" [style.height.px]="size()">
        <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE Logo" class="w-full h-full object-cover" [class.grayscale]="monochrome()" />
      </div>
      @if (showWordmark()) {
        <div class="flex flex-col leading-none">
          <span class="font-extrabold tracking-tight" [class]="darkText() ? 'text-slate-900' : 'text-slate-100'" [style.font-size.px]="Math.max(13, Math.round(size() * 0.36))">
            SOHEL <span [class]="darkText() ? 'text-sky-700' : 'text-sky-400'">ENTERPRISE</span>
          </span>
          @if (subtitle()) {
            <span class="font-semibold tracking-wider uppercase mt-1" [class]="darkText() ? 'text-slate-500' : 'text-slate-400'" [style.font-size.px]="Math.max(9, Math.round(size() * 0.21))">
              {{ subtitle() }}
            </span>
          }
        </div>
      }
    </div>
  `,
})
export class BrandLogoComponent {
  size = input<number>(40);
  showWordmark = input<boolean>(true);
  subtitle = input<string>('Plumbing & Contractor ERP');
  darkText = input<boolean>(false);
  monochrome = input<boolean>(false);
  protected readonly Math = Math;
}
