import { HttpInterceptorFn } from '@angular/common/http';
import { from, switchMap } from 'rxjs';
import { APP_CONFIG } from './config';

/**
 * In demo mode (static hosting such as GitHub Pages) API calls are answered by an in-browser
 * emulation of the Laravel API. The demo code is lazy-loaded, so the normal build never ships it.
 */
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!APP_CONFIG.demo || !req.url.startsWith(APP_CONFIG.apiUrl)) return next(req);
  return from(import('../demo/demo-backend')).pipe(switchMap((m) => m.handleDemoRequest(req, APP_CONFIG.apiUrl)));
};
