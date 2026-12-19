import { TestBed } from '@angular/core/testing';
import { isoDate } from '../core/i18n/i18n.service';
import { DateStripComponent } from './date-strip.component';

describe('DateStripComponent', () => {
  it('shows 7 days with availability counts and emits the picked date', async () => {
    localStorage.setItem('mednexus.lang', 'en');
    const today = new Date();
    const start = isoDate(today);
    const tomorrow = isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
    const fixture = TestBed.createComponent(DateStripComponent);
    fixture.componentRef.setInput('start', start);
    fixture.componentRef.setInput('selected', start);
    fixture.componentRef.setInput('counts', [{ date: tomorrow, count: 14 }]);
    const picked: string[] = [];
    fixture.componentInstance.pick.subscribe((d) => picked.push(d));
    await fixture.whenStable();

    const options = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="option"]');
    expect(options.length).toBe(7);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(options[1].textContent).toContain('14 times');
    options[1].click();
    expect(picked).toEqual([tomorrow]);
  });
});
