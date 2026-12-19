import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  beforeEach(() => localStorage.setItem('mednexus.lang', 'en'));

  for (const [status, dot] of [['High', 'bg-urgent'], ['Pending', 'bg-warning'], ['Available', 'bg-success']] as const) {
    it(`renders a text label and a coloured dot for ${status}`, async () => {
      const fixture = TestBed.createComponent(StatusBadgeComponent);
      fixture.componentRef.setInput('status', status);
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent?.trim()).toBe(status);
      expect(el.querySelector(`.${dot}`)).not.toBeNull();
    });
  }
});
