import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Initials avatar (no stock photos of real people). */
@Component({
  selector: 'mn-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center justify-center rounded-full font-semibold text-white select-none"
      [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.38"
      [class]="square() ? 'rounded-2xl' : 'rounded-full'" [style.background]="bg()" aria-hidden="true">
      {{ initials() }}
    </span>
  `,
})
export class AvatarComponent {
  readonly name = input.required<string>();
  readonly size = input(48);
  readonly square = input(false);

  readonly initials = computed(() =>
    this.name().replace(/^(Dr\.?|Pr\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join(''),
  );
  readonly bg = computed(() => {
    const palettes = ['#0A5BD6', '#1B4F7A', '#0F3557', '#1565C0', '#0B6E99'];
    let h = 0;
    for (const c of this.name()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const base = palettes[h % palettes.length];
    return `linear-gradient(135deg, ${base}, #4DB8FF)`;
  });
}
