import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';

type Tone = 'danger' | 'warning' | 'success' | 'info' | 'neutral';

const TONES: Record<string, Tone> = {
  High: 'danger', Full: 'danger', Unavailable: 'neutral', Cancelled: 'neutral', closed: 'neutral',
  Medium: 'warning', Pending: 'warning', Limited: 'warning', in_review: 'warning', pending: 'info',
  Low: 'success', Confirmed: 'success', Available: 'success', Completed: 'success', responded: 'success', Online: 'success',
};

/**
 * Status pill: a coloured dot *and* a text label — colour is never the only signal.
 * Text colours are darkened variants of the brand status colours to meet WCAG AA on the tinted background.
 */
@Component({
  selector: 'mn-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap" [class]="classes()">
      <span class="h-2 w-2 rounded-full" [class]="dot()" aria-hidden="true"></span>
      {{ text() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  /** Optional override of the visible text (e.g. "IRM Available"). */
  readonly label = input<string>('');
  private i18n = inject(I18nService);

  readonly tone = computed<Tone>(() => TONES[this.status()] ?? 'neutral');
  readonly text = computed(() => this.label() || this.i18n.status(this.status()));
  readonly classes = computed(() => ({
    danger: 'bg-[#FDECEC] text-[#A5212A]',
    warning: 'bg-[#FEF3C7] text-[#8A4B08]',
    success: 'bg-[#E3F5EC] text-[#0F6B45]',
    info: 'bg-ice-blue text-blue-action',
    neutral: 'bg-slate-100 text-slate-muted',
  })[this.tone()]);
  readonly dot = computed(() => ({
    danger: 'bg-urgent', warning: 'bg-warning', success: 'bg-success', info: 'bg-blue-action', neutral: 'bg-slate-muted',
  })[this.tone()]);
}
