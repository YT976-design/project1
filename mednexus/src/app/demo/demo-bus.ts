/**
 * Demo replacement for Laravel Reverb: events are delivered to listeners in this tab
 * and, through BroadcastChannel, to every other tab of the same browser
 * (e.g. a patient tab and a staff tab update each other live).
 */
type Listener = (payload: unknown) => void;

interface BusMessage {
  channel: string;
  event: string;
  payload: unknown;
}

const listeners = new Map<string, Set<Listener>>();
const key = (channel: string, event: string) => `${channel}::${event}`;

const bc: BroadcastChannel | null = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mednexus-demo') : null;
bc?.addEventListener('message', (e: MessageEvent<BusMessage>) => deliver(e.data));

function deliver(msg: BusMessage): void {
  listeners.get(key(msg.channel, msg.event))?.forEach((fn) => fn(msg.payload));
}

export function demoEmit(channel: string, event: string, payload: unknown): void {
  const msg: BusMessage = { channel, event, payload: JSON.parse(JSON.stringify(payload)) };
  // Deliver asynchronously, like a real WebSocket.
  setTimeout(() => deliver(msg), 50);
  bc?.postMessage(msg);
}

export function demoListen(channel: string, event: string, fn: Listener): () => void {
  const k = key(channel, event);
  if (!listeners.has(k)) listeners.set(k, new Set());
  listeners.get(k)!.add(fn);
  return () => listeners.get(k)?.delete(fn);
}
