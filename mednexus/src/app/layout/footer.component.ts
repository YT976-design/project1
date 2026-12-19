import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '../core/i18n/i18n.service';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'mn-footer',
  imports: [TranslatePipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="mt-auto border-t border-white/10 bg-navy-900">
      <div class="container-page flex flex-col gap-2 py-6 text-sm text-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-2"><mn-icon name="phone" [size]="16" class="text-urgent-light" /> {{ 'footer.emergency' | t }}</p>
        <p class="flex items-center gap-2 text-slate-300"><mn-icon name="info" [size]="16" /> {{ 'footer.illustrative' | t }}</p>
      </div>
    </footer>
  `,
})
export class FooterComponent {}
