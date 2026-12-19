import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App shell', () => {
  it('renders the header (logo, nav, Urgent) and the footer disclaimers', async () => {
    localStorage.clear();
    localStorage.setItem('mednexus.lang', 'en');
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    for (const s of ['MedNexus', 'Services', 'Location', 'Contact', 'Urgent']) expect(text).toContain(s);
    expect(text).toContain('Medical emergency? Call your local emergency number.');
    expect(text).toContain('Illustrative doctors & availability');
  });
});
