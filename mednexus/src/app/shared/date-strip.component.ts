import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DayCount } from '../core/models';
import { I18nService, TranslatePipe, isoDate, parseLocal } from '../core/i18n/i18n.service';
import { IconComponent } from './icon.component';

/** Horizontal, scrollable strip of 7 days with optional availability counts ("14 times"). */
@Component({
  selector: 'mn-date-strip',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-2">
      <label class="relative hidden sm:flex items-center gap-2 rounded-xl px-3 h-11 text-sm font-medium text-white hover:bg-white/10 shrink-0">
        <mn-icon name="calendar" [size]="18" class="text-sky-brand" />
        <span class="capitalize">{{ monthLabel() }}</span>
        <mn-icon name="chevron-down" [size]="16" />
        <input type="month" class="absolute inset-0 opacity-0 cursor-pointer" [value]="selected().slice(0, 7)"
          (change)="pickMonth($any($event.target).value)" [attr.aria-label]="monthLabel()" />
      </label>
      <button type="button" class="icon-btn text-white" (click)="shift(-7)" [disabled]="!canGoBack()" [attr.aria-label]="'home.prevWeek' | t">
        <mn-icon name="chevron-left" class="rtl:rotate-180" />
      </button>
      <ul class="flex flex-1 gap-2 overflow-x-auto snap-x scrollbar-none py-1" role="listbox" [attr.aria-label]="'home.dateLabel' | t">
        @for (day of days(); track day.date) {
          <li class="min-w-[64px] flex-1 snap-start">
            <button type="button" role="option" [attr.aria-selected]="day.date === selected()"
              [disabled]="day.past" (click)="pick.emit(day.date)"
              class="w-full min-h-11 rounded-xl border px-2 py-1.5 text-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              [class]="day.date === selected() ? 'bg-sky-brand border-sky-brand text-navy-900' : 'bg-white/5 border-white/15 text-white hover:bg-white/10'">
              <span class="flex items-baseline justify-center gap-1 text-xs"><span class="capitalize">{{ day.weekday }}</span><strong class="text-base">{{ day.dayNum }}</strong></span>
              @if (counts()) {
                <span class="block text-[11px]" [class.opacity-80]="day.date !== selected()">
                  {{ day.count > 0 ? ('home.times' | t: { n: day.count }) : ('home.noTimes' | t) }}
                </span>
              }
            </button>
          </li>
        }
      </ul>
      <button type="button" class="icon-btn text-white" (click)="shift(7)" [attr.aria-label]="'home.nextWeek' | t">
        <mn-icon name="chevron-right" class="rtl:rotate-180" />
      </button>
    </div>
  `,
})
export class DateStripComponent {
  readonly selected = input.required<string>();
  /** First day shown (YYYY-MM-DD). */
  readonly start = input.required<string>();
  readonly counts = input<DayCount[] | null>(null);
  readonly pick = output<string>();
  readonly startChange = output<string>();

  private i18n = inject(I18nService);
  private today = isoDate(new Date());

  readonly monthLabel = computed(() => this.i18n.formatDate(this.selected(), { month: 'long', year: 'numeric' }));
  readonly canGoBack = computed(() => this.start() > this.today);

  readonly days = computed(() => {
    const start = parseLocal(this.start());
    const counts = new Map((this.counts() ?? []).map((c) => [c.date, c.count]));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const date = isoDate(d);
      return {
        date,
        weekday: this.i18n.formatDate(d, { weekday: 'short' }),
        dayNum: String(d.getDate()).padStart(2, '0'),
        count: counts.get(date) ?? 0,
        past: date < this.today,
      };
    });
  });

  shift(days: number): void {
    const s = parseLocal(this.start());
    const next = isoDate(new Date(s.getFullYear(), s.getMonth(), s.getDate() + days));
    const clamped = next < this.today ? this.today : next;
    this.startChange.emit(clamped);
    this.pick.emit(clamped);
  }

  pickMonth(value: string): void {
    if (!value) return;
    const first = `${value}-01`;
    const date = first < this.today ? this.today : first;
    this.startChange.emit(date);
    this.pick.emit(date);
  }
}
