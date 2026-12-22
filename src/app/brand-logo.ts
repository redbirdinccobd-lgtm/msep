import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-brand-logo',
  standalone: true,
  template: `
    <div class="inline-flex items-center gap-3 select-none">
      <div
        class="relative shrink-0 overflow-hidden rounded-xl border bg-[#0c1220] flex items-center justify-center"
        [class]="darkText() ? 'border-slate-300' : 'border-[#d4af37]/35'"
        [style.width.px]="size()"
        [style.height.px]="size()">
        <img
          src="/sohel-logo.jpg"
          alt="SOHEL ENTERPRISE emblem"
          referrerPolicy="no-referrer"
          class="w-full h-full object-contain p-0.5"
          [class.grayscale]="monochrome()" />
      </div>
      @if (showWordmark()) {
        <div class="flex flex-col leading-none">
          <span
            class="font-extrabold tracking-tight whitespace-nowrap"
            [class]="darkText() ? 'text-slate-900' : 'text-slate-100'"
            [style.font-size.px]="Math.max(13, Math.round(size() * 0.38))">
            SOHEL <span [class]="darkText() ? 'text-[#9e7d19]' : 'text-[#f4dc82]'">ENTERPRISE</span>
          </span>
          @if (subtitle()) {
            <span
              class="font-semibold tracking-wider uppercase mt-1 whitespace-nowrap"
              [class]="darkText() ? 'text-slate-500' : 'text-slate-400'"
              [style.font-size.px]="Math.max(9, Math.round(size() * 0.21))">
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
  subtitle = input<string>('Plumbing & Sanitary Contractors');
  darkText = input<boolean>(false);
  monochrome = input<boolean>(false);
  protected readonly Math = Math;
}
