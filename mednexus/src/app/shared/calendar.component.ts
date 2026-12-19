import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { I18nService, TranslatePipe, isoDate, parseLocal } from '../core/i18n/i18n.service';
import { IconComponent } from './icon.component';

/** Monthly calendar; days with availability are highlighted. Keyboard: arrows move, Enter selects. */
@Component({
  selector: 'mn-calendar',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-2xl bg-ice-blue/60 p-4">
      <div class="mb-3 flex items-center justify-between">
        <button type="button" class="icon-btn text-navy-900" (click)="changeMonth(-1)" [disabled]="!canGoBack()" [attr.aria-label]="'calendar.prevMonth' | t">
          <mn-icon name="chevron-left" class="rtl:rotate-180" />
        </button>
        <h4 class="text-sm font-semibold text-navy-900 capitalize" aria-live="polite">{{ title() }}</h4>
        <button type="button" class="icon-btn text-navy-900" (click)="changeMonth(1)" [attr.aria-label]="'calendar.nextMonth' | t">
          <mn-icon name="chevron-right" class="rtl:rotate-180" />
        </button>
      </div>
      <table class="w-full table-fixed text-center text-sm" role="grid" [attr.aria-label]="title()">
        <thead>
          <tr>
            @for (w of weekdays(); track $index) {
              <th scope="col" class="pb-2 text-xs font-medium text-slate-muted capitalize"><abbr [title]="w.long">{{ w.short }}</abbr></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (week of weeks(); track $index) {
            <tr>
              @for (day of week; track $index) {
                <td class="p-0.5">
                  @if (day) {
                    <button type="button" (click)="select.emit(day.date)" (keydown)="onKey($event, day.date)"
                      [attr.data-date]="day.date" [disabled]="day.past"
                      [attr.aria-pressed]="day.date === selected()"
                      [attr.aria-label]="day.label + ', ' + (day.count ? ('calendar.available' | t: { n: day.count }) : ('calendar.none' | t))"
                      [attr.tabindex]="day.date === selected() ? 0 : -1"
                      class="relative mx-auto grid h-10 w-10 place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:text-slate-400"
                      [class]="day.date === selected() ? 'bg-blue-action text-white font-semibold' : day.count ? 'text-navy-900 font-medium hover:bg-white' : 'text-slate-muted'">
                      {{ day.num }}
                      @if (day.count && day.date !== selected()) {
                        <span class="absolute bottom-1 h-1 w-1 rounded-full bg-success" aria-hidden="true"></span>
                      }
                    </button>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class CalendarComponent {
  /** 'YYYY-MM' */
  readonly month = input.required<string>();
  readonly selected = input<string>('');
  readonly availability = input<Record<string, number>>({});
  readonly select = output<string>();
  readonly monthChange = output<string>();

  private i18n = inject(I18nService);
  private today = isoDate(new Date());

  readonly title = computed(() => this.i18n.formatDate(`${this.month()}-01`, { month: 'long', year: 'numeric' }));
  readonly canGoBack = computed(() => this.month() > this.today.slice(0, 7));

  /** Weeks start on Sunday, as in the design. */
  readonly weekdays = computed(() =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2026, 10, 1 + i); // 1 Nov 2026 is a Sunday
      return { short: this.i18n.formatDate(d, { weekday: 'short' }), long: this.i18n.formatDate(d, { weekday: 'long' }) };
    }),
  );

  readonly weeks = computed(() => {
    const first = parseLocal(`${this.month()}-01`);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const avail = this.availability();
    const cells: ({ date: string; num: number; count: number; past: boolean; label: string } | null)[] = Array(first.getDay()).fill(null);
    for (let n = 1; n <= daysInMonth; n++) {
      const d = new Date(first.getFullYear(), first.getMonth(), n);
      const date = isoDate(d);
      cells.push({ date, num: n, count: avail[date] ?? 0, past: date < this.today, label: this.i18n.formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' }) });
    }
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  });

  changeMonth(delta: number): void {
    const d = parseLocal(`${this.month()}-01`);
    const next = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    this.monthChange.emit(isoDate(next).slice(0, 7));
  }

  onKey(event: KeyboardEvent, date: string): void {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const rtl = this.i18n.dir() === 'rtl' && Math.abs(delta) === 1 ? -1 : 1;
    const d = parseLocal(date);
    const target = isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta * rtl));
    if (target.slice(0, 7) !== this.month()) this.monthChange.emit(target.slice(0, 7));
    this.select.emit(target);
    setTimeout(() => (document.querySelector(`[data-date="${target}"]`) as HTMLElement | null)?.focus(), 0);
  }
}
