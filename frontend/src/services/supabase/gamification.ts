/**
 * Gamification data access. Every number here is computed in Postgres
 * (backend/supabase/migrations/20261212000000_gamification.sql) from VERIFIED reports only —
 * the browser can read points but never write them.
 */
import { supabase } from './client';

export interface LeaderRow {
  rank: number;
  name: string;
  points: number;
  verified: number;
  validations: number;
  isMe: boolean;
  /** Seeded sample resident (labelled "contoh", never exported to partners). */
  sample?: boolean;
}

export interface MonthSummary {
  /** First day of the month, YYYY-MM-DD. */
  month: string;
  participants: number;
  totalPoints: number;
  verifiedReports: number;
  topPoints: number;
  champion: string | null;
  runnerUp: string | null;
  third: string | null;
  myRank: number | null;
  myPoints: number | null;
  /** The month's podium includes seeded sample residents. */
  sample?: boolean;
}

export interface MyContribution {
  pointsTotal: number;
  pointsMonth: number;
  rankMonth: number | null;
  verified: number;
  pending: number;
  rejected: number;
  validations: number;
  photoVerified: number;
  firstReports: number;
  monthsTop3: number;
  bestRank: number | null;
}

export type VoteResult = { status: 'unverified' | 'confirmed' | 'rejected'; confirmations: number; disputes: number };

/** The server has not been migrated yet (functions missing) — the UI shows a clearly-labelled example. */
export class GamificationNotSetUp extends Error {}

type RpcError = { code?: string; message?: string } | null;

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new GamificationNotSetUp('no_backend');
  const { data, error } = (await supabase.rpc(fn, args)) as { data: T; error: RpcError };
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message ?? ''))
      throw new GamificationNotSetUp(fn);
    throw new Error(error.message ?? 'rpc_failed');
  }
  return data;
}

const num = (v: unknown) => (v == null ? 0 : Number(v));
const opt = (v: unknown) => (v == null ? null : Number(v));

export async function fetchLeaderboard(month?: string, limit = 50): Promise<LeaderRow[]> {
  const rows = await rpc<Record<string, unknown>[]>('leaderboard', { p_month: month ?? null, p_limit: limit });
  return (rows ?? []).map((r) => ({
    rank: num(r.rank),
    name: String(r.name ?? 'Warga'),
    points: num(r.points),
    verified: num(r.verified),
    validations: num(r.validations),
    isMe: !!r.is_me,
    sample: !!r.sample,
  }));
}

export async function fetchLeaderboardHistory(months = 12): Promise<MonthSummary[]> {
  const rows = await rpc<Record<string, unknown>[]>('leaderboard_history', { p_months: months });
  return (rows ?? []).map((r) => ({
    month: String(r.month).slice(0, 10),
    participants: num(r.participants),
    totalPoints: num(r.total_points),
    verifiedReports: num(r.verified_reports),
    topPoints: num(r.top_points),
    champion: (r.champion as string) ?? null,
    runnerUp: (r.runner_up as string) ?? null,
    third: (r.third as string) ?? null,
    myRank: opt(r.my_rank),
    myPoints: opt(r.my_points),
    sample: !!r.sample,
  }));
}

export async function fetchMyContribution(): Promise<MyContribution | null> {
  const rows = await rpc<Record<string, unknown>[]>('my_contribution');
  const r = rows?.[0];
  if (!r) return null;
  return {
    pointsTotal: num(r.points_total),
    pointsMonth: num(r.points_month),
    rankMonth: opt(r.rank_month),
    verified: num(r.verified),
    pending: num(r.pending),
    rejected: num(r.rejected),
    validations: num(r.validations),
    photoVerified: num(r.photo_verified),
    firstReports: num(r.first_reports),
    monthsTop3: num(r.months_top3),
    bestRank: opt(r.best_rank),
  };
}

/** One vote per user per report (server-enforced). Throws a readable code on refusal. */
export async function voteReport(reportId: string, vote: 'confirm' | 'dispute'): Promise<VoteResult> {
  const rows = await rpc<Record<string, unknown>[]>('vote_report', { p_report: reportId, p_vote: vote });
  const r = rows?.[0] ?? {};
  return {
    status: (r.status as VoteResult['status']) ?? 'unverified',
    confirmations: num(r.confirmations),
    disputes: num(r.disputes),
  };
}

/** The signed-in user's own votes for the given reports (RLS: own rows only). */
export async function fetchMyVotes(reportIds: string[]): Promise<Record<string, 'confirm' | 'dispute'>> {
  if (!supabase || !reportIds.length) return {};
  const { data, error } = await supabase.from('report_votes').select('report_id, vote').in('report_id', reportIds);
  if (error || !data) return {};
  return Object.fromEntries(data.map((v) => [String(v.report_id), v.vote as 'confirm' | 'dispute']));
}
