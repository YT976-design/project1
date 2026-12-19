import { DOCUMENT } from '@angular/common';
import { Injectable, Pipe, PipeTransform, computed, effect, inject, signal } from '@angular/core';
import { ar } from './ar';
import { Dictionary, TranslationKey, en } from './en';
import { fr } from './fr';

export type Lang = 'en' | 'fr' | 'ar';
export const LANGS: { code: Lang; label: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
];
const DICTS: Record<Lang, Dictionary> = { en, fr, ar };
const STORAGE_KEY = 'mednexus.lang';

/** Signal-based i18n with French, English and Arabic (RTL) support. */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private doc = inject(DOCUMENT);
  readonly lang = signal<Lang>(initialLang());
  readonly dir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  /** BCP-47 locale for Intl formatting (Latin digits for Arabic). */
  readonly locale = computed(() => ({ en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' })[this.lang()]);

  constructor() {
    effect(() => {
      const lang = this.lang();
      this.doc.documentElement.lang = lang;
      this.doc.documentElement.dir = this.dir();
      localStorage.setItem(STORAGE_KEY, lang);
    });
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  t(key: TranslationKey, params?: Record<string, string | number | null | undefined>): string {
    let text: string = DICTS[this.lang()][key] ?? en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v ?? ''));
    }
    return text;
  }

  /** Translates dynamic status values (Confirmed, High, Available, …). */
  status(value: string): string {
    const key = `status.${value}` as TranslationKey;
    return key in en ? this.t(key) : value;
  }

  formatDate(value: string | Date, options: Intl.DateTimeFormatOptions): string {
    const date = typeof value === 'string' ? parseLocal(value) : value;
    return new Intl.DateTimeFormat(this.locale(), options).format(date);
  }

  relative(iso: string): string {
    const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return this.t('common.justNow');
    if (minutes < 60) return this.t('common.minutesAgo', { n: minutes });
    if (minutes < 60 * 24) return this.t('common.hoursAgo', { n: Math.round(minutes / 60) });
    return this.t('common.daysAgo', { n: Math.round(minutes / 1440) });
  }
}

/** Parses 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm:ss' as a *local* date (API times are hospital-local). */
export function parseLocal(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value);
  if (!m) return new Date(value);
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
}

/** Formats a Date as YYYY-MM-DD in local time. */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function initialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
  if (stored && stored in DICTS) return stored;
  const nav = (navigator.language || 'en').slice(0, 2) as Lang;
  return nav in DICTS ? nav : 'en';
}

/** `{{ 'login.title' | t }}` or `{{ 'home.away' | t: { n: 2 } }}` — re-evaluates when the language changes. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private i18n = inject(I18nService);
  transform(key: TranslationKey, params?: Record<string, string | number | null | undefined>): string {
    return this.i18n.t(key, params);
  }
}
