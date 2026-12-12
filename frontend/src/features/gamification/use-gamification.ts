import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/services/supabase/client';
import {
  fetchLeaderboard,
  fetchLeaderboardHistory,
  fetchMyContribution,
  GamificationNotSetUp,
  type LeaderRow,
  type MonthSummary,
  type MyContribution,
} from '@/services/supabase/gamification';
import { useAuthStore } from '@/stores';
import { exampleHistory, exampleLeaderboard, monthKey } from './rules';

/** 'live' = real, server-computed data. 'example' = clearly-labelled sample (server not set up yet). */
export type DataMode = 'live' | 'example';

const MIN = 60_000;

export function useLeaderboard(month = monthKey(0)) {
  return useQuery({
    queryKey: ['leaderboard', month],
    queryFn: async (): Promise<{ mode: DataMode; rows: LeaderRow[] }> => {
      try {
        return { mode: 'live', rows: await fetchLeaderboard(month) };
      } catch (e) {
        if (e instanceof GamificationNotSetUp) {
          const offset = Math.max(0, monthsBetween(month, monthKey(0)));
          return { mode: 'example', rows: exampleLeaderboard(offset) };
        }
        throw e;
      }
    },
    staleTime: MIN,
    refetchInterval: 5 * MIN,
  });
}

export function useLeaderboardHistory(months = 12) {
  return useQuery({
    queryKey: ['leaderboard-history', months],
    queryFn: async (): Promise<{ mode: DataMode; rows: MonthSummary[] }> => {
      try {
        return { mode: 'live', rows: await fetchLeaderboardHistory(months) };
      } catch (e) {
        if (e instanceof GamificationNotSetUp) return { mode: 'example', rows: exampleHistory(Math.min(months, 6)) };
        throw e;
      }
    },
    staleTime: 5 * MIN,
  });
}

/** The signed-in (cloud) user's own points; null for guests / device-only accounts. */
export function useMyContribution() {
  const user = useAuthStore((s) => s.user);
  const cloud = user?.backend === 'supabase';
  return useQuery({
    queryKey: ['my-contribution', user?.id],
    enabled: cloud && !!supabase,
    queryFn: async (): Promise<{ mode: DataMode; data: MyContribution | null }> => {
      try {
        return { mode: 'live', data: await fetchMyContribution() };
      } catch (e) {
        if (e instanceof GamificationNotSetUp) return { mode: 'example', data: null };
        throw e;
      }
    },
    staleTime: MIN,
  });
}

/** Refresh points/boards as soon as any report's verification changes (Supabase Realtime). */
export function useGamificationLive() {
  const qc = useQueryClient();
  useEffect(() => {
    if (!supabase) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void qc.invalidateQueries({ queryKey: ['leaderboard'] });
        void qc.invalidateQueries({ queryKey: ['leaderboard-history'] });
        void qc.invalidateQueries({ queryKey: ['my-contribution'] });
      }, 1500);
    };
    const channel = supabase
      .channel(`gamification-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'community_reports' }, refresh)
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase?.removeChannel(channel);
    };
  }, [qc]);
}

function monthsBetween(a: string, b: string) {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
}
