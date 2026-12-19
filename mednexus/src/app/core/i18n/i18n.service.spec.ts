import { TestBed } from '@angular/core/testing';
import { ar } from './ar';
import { en } from './en';
import { fr } from './fr';
import { I18nService, isoDate, parseLocal } from './i18n.service';

describe('I18nService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('interpolates parameters', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLang('en');
    expect(i18n.t('home.away', { n: 2.3 })).toBe('2.3 km away');
  });

  it('switches to Arabic and sets RTL on <html>', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLang('ar');
    TestBed.tick();
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(i18n.t('nav.urgent')).toBe('طوارئ');
    i18n.setLang('fr');
    TestBed.tick();
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('mednexus.lang')).toBe('fr');
  });

  it('translates status values and keeps unknown ones', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLang('fr');
    expect(i18n.status('Pending')).toBe('En attente');
    expect(i18n.status('Whatever')).toBe('Whatever');
  });

  it('every dictionary has a non-empty value for every key and the same placeholders', () => {
    for (const dict of [fr, ar]) {
      for (const key of Object.keys(en) as (keyof typeof en)[]) {
        expect(dict[key], key).toBeTruthy();
        const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
        expect(placeholders(dict[key]), key).toBe(placeholders(en[key]));
      }
    }
  });

  it('parses API dates as local dates', () => {
    const d = parseLocal('2026-11-10T09:20:00');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 10, 10, 9, 20]);
    expect(isoDate(parseLocal('2026-02-28'))).toBe('2026-02-28');
  });
});
