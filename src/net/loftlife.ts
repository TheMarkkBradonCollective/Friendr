/**
 * LoftLife API client.
 *
 * The Friendr app runs on the LoftLife account, profile, wallet and suite
 * records. This module is the only place that speaks HTTP to that server, so
 * the app code never builds a URL or reads a token by hand.
 *
 * Set VITE_LOFTLIFE_API_URL when the API lives on another origin. The default
 * is the same site: the dev server proxies `/api` to the LoftLife server.
 */

const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
export const API_BASE = String(ENV.VITE_LOFTLIFE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'loftlife_session_token';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface SessionUser {
  id: string;
  handle: string;
  role?: string;
  createdAt?: number;
}

export interface ServerAvatar {
  name?: string;
  skinTone?: string;
  hairStyle?: string;
  hairColor?: string;
  topStyle?: string;
  topColor?: string;
  bottomStyle?: string;
  bottomColor?: string;
  shoeStyle?: string;
  shoeColor?: string;
  accessory?: string;
  [key: string]: unknown;
}

export interface ServerProfile {
  userId: string;
  handle: string;
  displayName: string;
  bio: string;
  avatar: ServerAvatar;
  updatedAt?: number;
}

export interface ServerWallet {
  yuanzi?: number;
  tongbao?: number;
  retained?: { marks?: number; cash?: number };
}

export interface ServerSuite {
  id: string;
  number: string;
  floor: number;
  name?: string;
}

export interface IdentitySummary {
  aura?: unknown;
  pulse?: unknown;
  streaks?: unknown;
}

export interface MeResponse {
  user: SessionUser;
  profile: ServerProfile;
  wallet: ServerWallet;
  identity?: IdentitySummary;
  suite?: ServerSuite | null;
}

/** Stored bearer token for the signed-in account. */
export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // A private-mode browser can refuse storage; the session then lasts one tab.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage error
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = options.token ?? readToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('Cannot reach the LoftLife server. Check the API address.', 0, 'network');
  }
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const record = (payload ?? {}) as { error?: string; message?: string; code?: string };
    const message = record.message ?? record.error ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status, record.code);
  }
  return payload as T;
}

export async function health(): Promise<{ ok?: boolean }> {
  return request('/api/health');
}

export async function register(input: {
  handle: string;
  email: string;
  password: string;
  displayName?: string;
}): Promise<{ token: string; expiresAt: number; user: SessionUser }> {
  return request('/api/auth/register', {
    method: 'POST',
    body: {
      handle: input.handle,
      email: input.email,
      password: input.password,
      displayName: input.displayName ?? input.handle,
    },
    token: null,
  });
}

export async function login(
  identifier: string,
  password: string,
): Promise<{ token: string; expiresAt: number; user: SessionUser }> {
  return request('/api/auth/login', {
    method: 'POST',
    body: { identifier, password },
    token: null,
  });
}

export async function me(): Promise<MeResponse> {
  return request('/api/auth/me');
}

export async function logout(): Promise<void> {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } catch {
    // A dead token is already signed out on the client.
  }
}

export async function guestSession(displayName: string): Promise<{
  token: string;
  expiresAt: number;
  guest: { id: string; displayName: string; roomNumber: number; floor: number };
}> {
  return request('/api/guest/session', {
    method: 'POST',
    body: { displayName },
    token: null,
  });
}

export async function saveProfile(input: {
  displayName?: string;
  bio?: string;
  avatar?: ServerAvatar;
}): Promise<ServerProfile> {
  return request('/api/profile', { method: 'PATCH', body: input });
}

/* ────────────────────────────── mapping ─────────────────────────────── */

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function count(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['total', 'points', 'current', 'best', 'days']) {
      const nested = record[key];
      if (typeof nested === 'number' && Number.isFinite(nested)) return nested;
    }
  }
  return null;
}

const HAIR_STYLES = ['waves', 'bob', 'ponytail', 'puff', 'cropped'] as const;
const OUTFIT_STYLES = ['atelier', 'blazer', 'lounge', 'trench', 'street'] as const;
const ACCESSORIES = ['beret', 'shades', 'tote', 'headband'] as const;
const SHOES = ['heels', 'boots', 'sneakers'] as const;

function pick<T extends readonly string[]>(
  list: T,
  value: unknown,
  fallback: T[number],
): T[number] {
  const clean = text(value)?.toLowerCase();
  return clean && (list as readonly string[]).includes(clean) ? (clean as T[number]) : fallback;
}

/**
 * The Friendr doll on the left, the LoftLife avatar on the right: they share
 * hair and clothing colours, so those cross over. The rest keeps the doll's
 * chosen look.
 */
export function loadoutFromProfile<T extends object>(
  profile: ServerProfile | null | undefined,
  current: T,
): T {
  const avatar = profile?.avatar ?? {};
  const next: Record<string, unknown> = { ...(current as Record<string, unknown>) };
  if (text(profile?.displayName)) next.displayName = profile?.displayName;
  if (text(profile?.handle)) next.handle = profile?.handle;
  if (text(avatar.skinTone)) next.skinTone = avatar.skinTone;
  if (text(avatar.hairColor)) next.hairColor = avatar.hairColor;
  if (text(avatar.topColor)) next.topColor = avatar.topColor;
  if (text(avatar.bottomColor)) next.bottomColor = avatar.bottomColor;
  if (text(avatar.shoeColor)) next.shoeColor = avatar.shoeColor;
  if (text(avatar.hairStyle)) next.hairStyle = pick(HAIR_STYLES, avatar.hairStyle, 'bob');
  if (text(avatar.shoeStyle)) next.shoeStyle = pick(SHOES, avatar.shoeStyle, 'sneakers');
  if (avatar.accessory === 'none') next.accessory = 'none';
  else if (text(avatar.accessory)) next.accessory = pick(ACCESSORIES, avatar.accessory, 'tote');
  else next.accessory = next.accessory ?? 'none';
  next.outfitStyle = pick(OUTFIT_STYLES, avatar.topStyle, 'atelier');
  return next as T;
}

/** The avatar the server already stores, with the doll's colours applied. */
export function avatarFromLoadout(
  loadout: Record<string, unknown>,
  serverAvatar: ServerAvatar | null | undefined,
): ServerAvatar {
  const avatar: ServerAvatar = { ...(serverAvatar ?? {}) };
  const name = text(loadout.displayName);
  if (name) avatar.name = name;
  // Skin, body and face are foundational on the server: a change to them is a
  // paid Character Makeover. Only free hair and clothing colours cross over.
  for (const key of ['hairColor', 'topColor', 'bottomColor', 'shoeColor']) {
    const value = text(loadout[key]);
    if (value) avatar[key] = value;
  }
  return avatar;
}

export function progressionFromSession(
  session: MeResponse,
  current: { aura: number; pulse: number; streaks: number; yuanzi: number; tongbao: number },
): typeof current {
  const identity = session.identity;
  return {
    ...current,
    aura: count(identity?.aura) ?? current.aura,
    pulse: count(identity?.pulse) ?? current.pulse,
    streaks: count(identity?.streaks) ?? current.streaks,
    yuanzi: count(session.wallet?.yuanzi) ?? current.yuanzi,
    tongbao: count(session.wallet?.tongbao) ?? current.tongbao,
  };
}

/**
 * Loft id for the app's room model (`L3-R1` … `L9-R20`) from the account's
 * suite. Suite 301 is L3-R1, 920 is L9-R20.
 */
export function loftIdFromSuite(suite: ServerSuite | null | undefined): string | null {
  if (!suite) return null;
  const floor = Number(suite.floor);
  const number = Number(suite.number);
  if (!Number.isFinite(floor) || !Number.isFinite(number) || floor < 3 || floor > 9) return null;
  const index = number - floor * 100;
  if (!Number.isFinite(index) || index < 1 || index > 20) return null;
  return `L${floor}-R${index}`;
}
