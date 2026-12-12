/**
 * Realtime transport for the family circle.
 *  - Supabase Realtime (presence + broadcast) when configured: works across devices, no tables.
 *  - BroadcastChannel fallback otherwise: same browser only (tabs/windows), so the feature still
 *    demonstrates end-to-end without a backend.
 */
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase/client';
import { parseMember, type MemberState } from './model';

export type CircleEvent =
  | { type: 'sos'; from: MemberState }
  | { type: 'ping'; from: MemberState }
  | { type: 'leave'; id: string };

export interface CircleHandlers {
  onMembers: (members: MemberState[], onlineIds: string[]) => void;
  onEvent: (e: CircleEvent) => void;
  onStatus: (s: 'connecting' | 'live' | 'local' | 'error') => void;
}

export interface CircleConnection {
  track: (state: MemberState) => void;
  send: (e: CircleEvent) => void;
  close: () => void;
}

const topic = (code: string) => `siaga-family:${code}`;

function parseEvent(raw: unknown): CircleEvent | null {
  const e = raw as { type?: string; from?: unknown; id?: unknown };
  if (e?.type === 'leave' && typeof e.id === 'string') return { type: 'leave', id: e.id.slice(0, 64) };
  if (e?.type === 'sos' || e?.type === 'ping') {
    const from = parseMember(e.from);
    return from ? { type: e.type, from } : null;
  }
  return null;
}

export function connectCircle(code: string, deviceId: string, h: CircleHandlers): CircleConnection {
  return supabase ? connectSupabase(code, deviceId, h) : connectLocal(code, deviceId, h);
}

/* ── Supabase Realtime ────────────────────────────────────────────────── */

function connectSupabase(code: string, deviceId: string, h: CircleHandlers): CircleConnection {
  const client = supabase!;
  let latest: MemberState | null = null;
  let subscribed = false;
  let closed = false;
  h.onStatus('connecting');

  const channel: RealtimeChannel = client.channel(topic(code), {
    config: { presence: { key: deviceId }, broadcast: { self: false, ack: false } },
  });

  const sync = () => {
    const state = channel.presenceState<Record<string, unknown>>();
    const members: MemberState[] = [];
    const online: string[] = [];
    for (const [key, metas] of Object.entries(state)) {
      // One device may have several tabs open: keep its most recent state.
      const parsed = metas.map((m) => parseMember(m)).filter((m): m is MemberState => !!m && m.id === key);
      const best = parsed.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      if (!best) continue;
      online.push(key);
      members.push(best);
    }
    h.onMembers(members, online);
  };

  channel
    .on('presence', { event: 'sync' }, sync)
    .on('broadcast', { event: 'circle' }, ({ payload }) => {
      const e = parseEvent(payload);
      if (e) h.onEvent(e);
    })
    .subscribe((status) => {
      if (closed) return;
      if (status === 'SUBSCRIBED') {
        subscribed = true;
        h.onStatus('live');
        if (latest) void channel.track(latest);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        subscribed = false;
        h.onStatus('error');
      } else if (status === 'CLOSED') {
        subscribed = false;
      }
    });

  return {
    track: (state) => {
      latest = state;
      if (subscribed) void channel.track(state);
    },
    send: (e) => {
      if (subscribed) void channel.send({ type: 'broadcast', event: 'circle', payload: e });
    },
    close: () => {
      closed = true;
      void channel.untrack().finally(() => client.removeChannel(channel));
    },
  };
}

/* ── Same-device fallback ─────────────────────────────────────────────── */

function connectLocal(code: string, deviceId: string, h: CircleHandlers): CircleConnection {
  if (typeof BroadcastChannel === 'undefined') {
    h.onStatus('error');
    return { track: () => undefined, send: () => undefined, close: () => undefined };
  }
  const bc = new BroadcastChannel(topic(code));
  const seen = new Map<string, { state: MemberState; at: number }>();
  let latest: MemberState | null = null;
  h.onStatus('local');

  const emit = () => {
    const cutoff = Date.now() - 45_000;
    for (const [k, v] of seen) if (v.at < cutoff) seen.delete(k);
    h.onMembers(
      [...seen.values()].map((v) => v.state),
      [...seen.keys()],
    );
  };
  const announce = (type: 'hello' | 'state') => latest && bc.postMessage({ kind: type, state: latest });

  bc.onmessage = ({ data }) => {
    if (data?.kind === 'hello' || data?.kind === 'state') {
      const m = parseMember(data.state);
      if (!m || m.id === deviceId) return;
      seen.set(m.id, { state: m, at: Date.now() });
      if (data.kind === 'hello') announce('state');
      emit();
    } else if (data?.kind === 'bye' && typeof data.id === 'string') {
      seen.delete(data.id);
      emit();
    } else if (data?.kind === 'event') {
      const e = parseEvent(data.event);
      if (e) h.onEvent(e);
    }
  };
  const heartbeat = setInterval(() => {
    announce('state');
    emit();
  }, 15_000);
  const bye = () => bc.postMessage({ kind: 'bye', id: deviceId });
  window.addEventListener('pagehide', bye);

  return {
    track: (state) => {
      const first = !latest;
      latest = state;
      announce(first ? 'hello' : 'state');
    },
    send: (event) => bc.postMessage({ kind: 'event', event }),
    close: () => {
      clearInterval(heartbeat);
      window.removeEventListener('pagehide', bye);
      bye();
      bc.close();
    },
  };
}
