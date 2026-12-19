import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { apiErrorMessage } from '../core/auth.interceptor';
import { I18nService, TranslatePipe } from '../core/i18n/i18n.service';
import { TranslationKey } from '../core/i18n/en';
import { ChatMessage } from '../core/models';
import { IconComponent } from './icon.component';

/** MedNexus AI Assistant — chat panel wired to /api/ai/chat (FastAPI RAG service behind Laravel). */
@Component({
  selector: 'mn-ai-chat',
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card-light flex flex-col p-5" [class.h-full]="!compact()" [attr.aria-labelledby]="id + '-title'">
      <header class="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-start gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-xl bg-ice-blue text-blue-action"><mn-icon name="bot" [size]="24" /></span>
          <div>
            <h2 [id]="id + '-title'" class="text-lg font-semibold text-navy-900">{{ (compact() ? 'staff.aiTitle' : 'dash.ai.title') | t }}</h2>
            @if (!compact()) {
              <p class="text-sm text-slate-muted">{{ 'dash.ai.subtitle' | t }}</p>
            } @else {
              <p class="flex items-center gap-1.5 text-sm text-[#0F6B45]"><span class="h-2 w-2 rounded-full bg-success" aria-hidden="true"></span>{{ 'status.Online' | t }}</p>
            }
          </div>
        </div>
        @if (!compact()) {
          <button type="button" class="btn-chip" (click)="showPrompts.set(!showPrompts())" [attr.aria-expanded]="showPrompts()" [attr.aria-controls]="id + '-prompts'">
            <mn-icon name="sparkles" [size]="16" /> {{ 'dash.ai.quick' | t }}
            <mn-icon name="chevron-down" [size]="16" [class.rotate-180]="showPrompts()" />
          </button>
        }
      </header>

      <div #log class="flex-1 space-y-3 overflow-y-auto pe-1" [class]="compact() ? 'max-h-56' : 'max-h-80 min-h-40'" role="log" aria-live="polite" [attr.aria-busy]="busy()">
        <div class="flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-action text-white"><mn-icon name="bot" [size]="18" /></span>
          <p class="bubble-ai">{{ (compact() ? 'dash.ai.greetingStaff' : 'dash.ai.greeting') | t }}</p>
        </div>
        @for (m of messages(); track $index) {
          @if (m.role === 'user') {
            <div class="flex justify-end"><p class="bubble-user">{{ m.content }}</p></div>
          } @else {
            <div class="flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-action text-white"><mn-icon name="bot" [size]="18" /></span>
              <div class="bubble-ai" [class.border-urgent]="m.error">
                <p class="whitespace-pre-line">{{ m.content }}</p>
                @if (m.sources?.length) {
                  <details class="mt-2 text-xs">
                    <summary class="cursor-pointer font-semibold text-blue-action">{{ 'dash.ai.sources' | t }} ({{ m.sources!.length }})</summary>
                    <ol class="mt-1 list-decimal space-y-1 ps-5 text-slate-muted">
                      @for (s of m.sources; track $index) {
                        <li>
                          @if (s.url) { <a [href]="s.url" target="_blank" rel="noopener" class="link">{{ s.title }}</a> } @else { {{ s.title }} }
                          — {{ s.source }}
                        </li>
                      }
                    </ol>
                  </details>
                }
                @if (m.disclaimer) { <p class="mt-2 text-xs italic text-slate-muted">{{ m.disclaimer }}</p> }
              </div>
            </div>
          }
        }
        @if (busy()) {
          <p class="flex items-center gap-2 text-sm text-slate-muted" role="status">
            <span class="h-4 w-4 animate-spin rounded-full border-2 border-blue-action border-t-transparent" aria-hidden="true"></span>
            {{ 'dash.ai.thinking' | t }}
          </p>
        }
      </div>

      @if (showPrompts() && !compact()) {
        <ul [id]="id + '-prompts'" class="my-3 flex flex-wrap gap-2">
          @for (q of prompts; track q) {
            <li><button type="button" class="btn-prompt" (click)="send(i18n.t(q))" [disabled]="busy()"><mn-icon name="zap" [size]="16" /> {{ q | t }}</button></li>
          }
        </ul>
      }

      <form class="mt-3 flex items-center gap-2" (ngSubmit)="send()">
        <label class="sr-only" [for]="id + '-input'">{{ 'dash.ai.placeholder' | t }}</label>
        <div class="relative flex-1">
          <mn-icon name="message" [size]="18" class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-muted" />
          <input [id]="id + '-input'" [formControl]="question" class="input-light ps-10" [placeholder]="'dash.ai.placeholder' | t" autocomplete="off" maxlength="2000" />
        </div>
        <button type="submit" class="btn-action h-12 w-12 !px-0 shrink-0 !rounded-full" [disabled]="busy() || question.invalid" [attr.aria-label]="'dash.ai.send' | t">
          <mn-icon name="send" class="rtl:-scale-x-100" />
        </button>
      </form>
    </section>
  `,
})
export class AiChatComponent {
  readonly compact = input(false);
  readonly id = `ai-${Math.random().toString(36).slice(2, 8)}`;

  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  private logEl = viewChild<ElementRef<HTMLElement>>('log');

  readonly prompts: TranslationKey[] = ['dash.ai.q1', 'dash.ai.q2', 'dash.ai.q3', 'dash.ai.q4'];
  readonly messages = signal<ChatMessage[]>([]);
  readonly busy = signal(false);
  readonly showPrompts = signal(true);
  readonly question = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)] });
  readonly history = computed(() => this.messages().filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content })).slice(-10));

  send(text?: string): void {
    const content = (text ?? this.question.value).trim();
    if (!content || this.busy()) return;
    const history = this.history();
    this.messages.update((list) => [...list, { role: 'user', content }]);
    this.question.reset();
    this.busy.set(true);
    this.scroll();

    this.api.askAi(content, history, this.i18n.lang()).subscribe({
      next: (res) => {
        const note = res.mode === 'extractive' ? `\n\n(${this.i18n.t('dash.ai.offlineMode')})` : '';
        this.messages.update((list) => [...list, { role: 'assistant', content: res.answer + note, sources: res.sources, disclaimer: res.disclaimer }]);
        this.busy.set(false);
        this.scroll();
      },
      error: (err) => {
        this.messages.update((list) => [...list, { role: 'assistant', content: apiErrorMessage(err, this.i18n.t('dash.ai.unavailable')), error: true }]);
        this.busy.set(false);
        this.scroll();
      },
    });
  }

  private scroll(): void {
    setTimeout(() => this.logEl()?.nativeElement.scrollTo({ top: 1e6, behavior: 'smooth' }), 0);
  }
}
