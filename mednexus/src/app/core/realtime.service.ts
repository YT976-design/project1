import { Injectable, inject } from '@angular/core';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { AuthService } from './auth.service';
import { APP_CONFIG } from './config';

type Handler<T> = (payload: T) => void;

/**
 * Laravel Reverb (WebSockets) via laravel-echo. A single connection is shared;
 * private channels authenticate with the Sanctum token at /api/broadcasting/auth.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private auth = inject(AuthService);
  private echo: Echo<'reverb'> | null = null;
  private echoToken: string | null = null;

  private client(): Echo<'reverb'> {
    const token = this.auth.token();
    if (this.echo && this.echoToken === token) return this.echo;
    this.echo?.disconnect();

    const { key, host, port, scheme } = APP_CONFIG.reverb;
    this.echoToken = token;
    this.echo = new Echo({
      broadcaster: 'reverb',
      key,
      wsHost: host,
      wsPort: port,
      wssPort: port,
      forceTLS: scheme === 'https',
      enabledTransports: ['ws', 'wss'],
      Pusher,
      authEndpoint: `${APP_CONFIG.apiUrl}/broadcasting/auth`,
      auth: { headers: token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : {} },
    });
    return this.echo;
  }

  /** Public channel (e.g. a patient following "urgent.{uuid}"). Returns an unsubscribe function. */
  listenPublic<T>(channel: string, event: string, handler: Handler<T>): () => void {
    try {
      this.client().channel(channel).listen(`.${event}`, handler);
    } catch (e) {
      console.warn('Realtime unavailable', e);
    }
    return () => this.echo?.leaveChannel(channel);
  }

  /** Private channel (staff.urgent, doctor.{id}). */
  listenPrivate<T>(channel: string, events: Record<string, Handler<T>>): () => void {
    try {
      const ch = this.client().private(channel);
      for (const [event, handler] of Object.entries(events)) ch.listen(`.${event}`, handler);
    } catch (e) {
      console.warn('Realtime unavailable', e);
    }
    return () => this.echo?.leave(channel);
  }

  /** 'connected' | 'connecting' | 'unavailable' | ... */
  state(): string {
    const connector = this.echo?.connector as unknown as { pusher?: { connection?: { state?: string } } } | undefined;
    return connector?.pusher?.connection?.state ?? 'initialized';
  }

  onStateChange(handler: (state: string) => void): void {
    const connector = this.client().connector as unknown as {
      pusher?: { connection?: { bind: (e: string, cb: (s: { current: string }) => void) => void } };
    };
    connector.pusher?.connection?.bind('state_change', (s) => handler(s.current));
  }
}
