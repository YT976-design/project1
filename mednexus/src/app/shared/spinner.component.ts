import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '../core/i18n/i18n.service';

@Component({
  selector: 'mn-spinner',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-center gap-2 py-6 text-sm" [class]="tone()" role="status" aria-live="polite">
      <span class="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>
      <span>{{ 'common.loading' | t }}</span>
    </div>
  `,
})
export class SpinnerComponent {
  readonly tone = input('text-slate-muted');
}
