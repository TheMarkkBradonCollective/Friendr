import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Settings,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { AppScreen, AvatarLoadout } from '../data/friendrTypes';
import { FriendrLogo } from './FriendrLogo';
import HERO_ARTWORK_URL from '../assets/images/friendr_five_hero_1796982826537.jpg';

const STARTER_GUEST_LOOKS: { id: string; label: string; loadout: Partial<AvatarLoadout> }[] = [
  {
    id: 'blossom',
    label: 'Blossom Atelier',
    loadout: {
      hairStyle: 'waves',
      hairColor: '#1E2028',
      outfitStyle: 'blazer',
      topColor: '#F9F8F5',
      bottomColor: '#232730',
      accentColor: '#F28FB1',
      shoeStyle: 'heels',
      accessory: 'tote',
    },
  },
  {
    id: 'iris',
    label: 'Iris Studio',
    loadout: {
      hairStyle: 'ponytail',
      hairColor: '#4B3227',
      outfitStyle: 'atelier',
      topColor: '#9D7CF4',
      bottomColor: '#9D7CF4',
      accentColor: '#7ED0F5',
      shoeStyle: 'boots',
      accessory: 'shades',
    },
  },
  {
    id: 'sky',
    label: 'Promenade Blue',
    loadout: {
      hairStyle: 'bob',
      hairColor: '#D7AE6E',
      outfitStyle: 'trench',
      topColor: '#7ED0F5',
      bottomColor: '#586274',
      accentColor: '#F9F8F5',
      shoeStyle: 'sneakers',
      accessory: 'beret',
    },
  },
];

interface AuthViewsProps {
  screen: Extract<AppScreen, 'welcome' | 'signin' | 'signup' | 'guest'>;
  isUpgradingGuest?: boolean;
  onCancelUpgrade?: () => void;
  onNavigate: (next: AppScreen) => void;
  onOpenSettings: () => void;
  checkUsernameAvailable: (username: string) => boolean;
  onSignIn: (identifier: string, password: string) => { ok: boolean; error?: string };
  onCreateAccount: (params: {
    username: string;
    email: string;
    password: string;
    dob: string;
  }) => { ok: boolean; error?: string };
  onEnterAsGuest: (displayName: string, starterLoadout?: Partial<AvatarLoadout>) => void;
}

export const AuthViews: React.FC<AuthViewsProps> = ({
  screen,
  isUpgradingGuest = false,
  onCancelUpgrade,
  onNavigate,
  onOpenSettings,
  checkUsernameAvailable,
  onSignIn,
  onCreateAccount,
  onEnterAsGuest,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);

  // Sign In (VIEW 02)
  const [siIdentifier, setSiIdentifier] = useState('');
  const [siPassword, setSiPassword] = useState('');
  const [siShowPw, setSiShowPw] = useState(false);
  const [siState, setSiState] = useState<'idle' | 'loading' | 'error' | 'success'>('idle');
  const [siMessage, setSiMessage] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Create Account (VIEW 03)
  const [suUsername, setSuUsername] = useState('');
  const [suEmail, setSuEmail] = useState('');
  const [suPassword, setSuPassword] = useState('');
  const [suConfirm, setSuConfirm] = useState('');
  const [suDob, setSuDob] = useState('2002-05-15');
  const [suTerms, setSuTerms] = useState(true);
  const [suShowPw, setSuShowPw] = useState(false);
  const [suState, setSuState] = useState<'idle' | 'verifying' | 'verified' | 'error'>('idle');
  const [suError, setSuError] = useState('');

  // Guest Access (VIEW 04)
  const [guestName, setGuestName] = useState('');
  const [guestOver13, setGuestOver13] = useState(true);
  const [guestLookId, setGuestLookId] = useState<string>('blossom');
  const [guestError, setGuestError] = useState('');

  const usernameValid = suUsername.trim().length >= 3;
  const usernameFree = usernameValid ? checkUsernameAvailable(suUsername) : false;

  const isUnder13 = (dobStr: string): boolean => {
    if (!dobStr) return true;
    const birth = new Date(dobStr);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
    return age < 13;
  };

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siIdentifier.trim() || !siPassword) {
      setSiState('error');
      setSiMessage('Enter your email or username and password.');
      return;
    }
    setSiState('loading');
    setSiMessage('');
    window.setTimeout(() => {
      const res = onSignIn(siIdentifier, siPassword);
      if (!res.ok) {
        setSiState('error');
        setSiMessage(res.error || 'Authentication failed.');
      } else {
        setSiState('success');
        setSiMessage('Account verified. Opening Friendr Dashboard...');
        window.setTimeout(() => onNavigate('dashboard'), 450);
      }
    }, 320);
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuError('');
    if (!usernameValid || !usernameFree) {
      setSuError('Choose an available username with at least 3 characters.');
      setSuState('error');
      return;
    }
    if (!suEmail.includes('@')) {
      setSuError('Enter a valid email address for account verification.');
      setSuState('error');
      return;
    }
    if (suPassword.length < 6) {
      setSuError('Password must be at least 6 characters.');
      setSuState('error');
      return;
    }
    if (suPassword !== suConfirm) {
      setSuError('Passwords do not match.');
      setSuState('error');
      return;
    }
    if (isUnder13(suDob)) {
      setSuError('Friendr requires residents to be at least 13 years old.');
      setSuState('error');
      return;
    }
    if (!suTerms) {
      setSuError('Accept the Friendr Terms and Community Guidelines to continue.');
      setSuState('error');
      return;
    }

    setSuState('verifying');
    window.setTimeout(() => {
      const res = onCreateAccount({
        username: suUsername,
        email: suEmail,
        password: suPassword,
        dob: suDob,
      });
      if (!res.ok) {
        setSuState('error');
        setSuError(res.error || 'Could not create account.');
        return;
      }
      setSuState('verified');
      window.setTimeout(
        () => onNavigate(isUpgradingGuest ? 'dashboard' : 'character-create'),
        650,
      );
    }, 450);
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestOver13) {
      setGuestError('Guest access requires confirming you meet the minimum age (13+).');
      return;
    }
    setGuestError('');
    const look = STARTER_GUEST_LOOKS.find((l) => l.id === guestLookId);
    onEnterAsGuest(guestName || 'Guest Resident', look?.loadout);
    onNavigate('character-create');
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#181A1F] flex flex-col">
      {/* Top Bar — 3-Zone Contract */}
      <header className="h-14 px-5 sm:px-8 border-b border-[#181A1F]/10 bg-[#FFFFFF] flex items-center justify-between gap-8 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="cursor-pointer focus:outline-none"
        >
          <FriendrLogo size="md" />
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525864]">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="hover:text-[#181A1F] whitespace-nowrap cursor-pointer"
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => onNavigate('signin')}
            className="hover:text-[#181A1F] whitespace-nowrap cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="hover:text-[#181A1F] whitespace-nowrap cursor-pointer"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="hover:text-[#181A1F] whitespace-nowrap cursor-pointer"
          >
            Settings
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="md:hidden p-2.5 rounded-lg text-[#525864] hover:bg-[#F4F4EF] cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guest')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Guest Access
          </button>
        </div>
      </header>

      {/* Main Content */}
      {screen === 'welcome' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Entry Actions */}
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-[#6242BA]">
                  The Promenade · Social Virtual World
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#181A1F] leading-[1.12] text-balance">
                  Style your character. Step into The Promenade.
                </h1>
                <p className="text-sm sm:text-base text-[#525864] leading-relaxed max-w-md">
                  Customize your 3D fashion-doll identity, meet friends across shared lounges and brick-clad venues, and furnish your private Level 3+ residential loft.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 max-w-sm">
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Create Account
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('signin')}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#181A1F] bg-[#FFFFFF] border border-[#181A1F]/16 hover:border-[#F28FB1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('guest')}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#181A1F] bg-[#F7F7F4] hover:bg-[#EAEAE3] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Enter as Guest
                  </button>
                </div>
              </div>

              {/* Clean unboxed links row */}
              <div className="pt-3 border-t border-[#181A1F]/10 flex flex-wrap items-center gap-4 text-xs text-[#68707D]">
                <button
                  type="button"
                  onClick={() => setLegalDoc('terms')}
                  className="hover:text-[#181A1F] underline-offset-4 hover:underline cursor-pointer"
                >
                  Terms of Service
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setLegalDoc('privacy')}
                  className="hover:text-[#181A1F] underline-offset-4 hover:underline cursor-pointer"
                >
                  Privacy &amp; Safety
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="hover:text-[#181A1F] underline-offset-4 hover:underline cursor-pointer"
                >
                  Preferences
                </button>
              </div>
            </div>

            {/* Right Official Five-Character Artwork Centerpiece */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="relative flex-1 min-h-[280px] sm:min-h-[380px] lg:h-full rounded-2xl overflow-hidden border border-[#181A1F]/10 bg-[#F7F7F4]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_ARTWORK_URL}
                    alt="Five stylized Friendr characters standing together inside The Promenade atrium"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#FDF1F5] via-[#FFFFFF] to-[#E5F4FC] text-center">
                    <FriendrLogo size="lg" />
                    <p className="mt-3 text-sm text-[#525864]">
                      Five-character Friendr Promenade Ensemble
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                  <p className="text-xs font-medium text-[#FCE8EF]">
                    Live Local Multi-Client Promenade
                  </p>
                  <p className="text-sm font-display font-semibold">
                    Open a second browser tab to test real-time multiplayer rooms, elevators, voice, and DMs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* VIEW 02: Sign In */}
      {screen === 'signin' && (
        <main className="flex-1 flex items-center justify-center p-5 sm:p-8 bg-[#FAFAF7]">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  onNavigate('welcome');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525864] hover:text-[#181A1F] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <FriendrLogo size="sm" showWordmark={false} />
            </div>

            {!forgotMode ? (
              <>
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#181A1F]">Sign In</h1>
                  <p className="mt-1 text-xs text-[#68707D]">
                    Access your Friendr profile, assigned L3+ loft, and currency balances.
                  </p>
                </div>

                <form onSubmit={handleSignInSubmit} className="space-y-4">
                  <label className="block">
                    <span className="text-xs font-medium text-[#393E47]">Email or Username</span>
                    <input
                      type="text"
                      value={siIdentifier}
                      onChange={(e) => setSiIdentifier(e.target.value)}
                      placeholder="name@example.com or handle"
                      className="mt-1 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-[#393E47]">Password</span>
                    <div className="mt-1 relative">
                      <input
                        type={siShowPw ? 'text' : 'password'}
                        value={siPassword}
                        onChange={(e) => setSiPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                      />
                      <button
                        type="button"
                        onClick={() => setSiShowPw((v) => !v)}
                        aria-label={siShowPw ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#68707D] hover:text-[#181A1F] cursor-pointer"
                      >
                        {siShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>

                  {siMessage && (
                    <div
                      className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                        siState === 'success'
                          ? 'bg-[#E8F8EE] text-[#1F7D4B]'
                          : 'bg-[#FCE8EF] text-[#B63D69]'
                      }`}
                    >
                      {siState === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{siMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={siState === 'loading'}
                    className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] disabled:opacity-60 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {siState === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{siState === 'loading' ? 'Signing In...' : 'Sign In'}</span>
                  </button>
                </form>

                <div className="pt-3 border-t border-[#181A1F]/10 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setForgotSent(false);
                    }}
                    className="text-[#6242BA] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="font-semibold text-[#181A1F] hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#181A1F]">Reset Password</h1>
                  <p className="mt-1 text-xs text-[#68707D]">
                    Enter your registered email to receive password recovery instructions.
                  </p>
                </div>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                />
                {forgotSent && (
                  <p className="p-3 rounded-lg bg-[#E8F8EE] text-[#1F7D4B] text-xs">
                    Recovery link queued for {forgotEmail || 'your email'}.
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotSent(true)}
                    className="flex-1 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
                  >
                    Send Reset Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotMode(false)}
                    className="min-h-[44px] px-4 py-2 text-xs font-medium bg-[#F4F4EF] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* VIEW 03: Create Account */}
      {screen === 'signup' && (
        <main className="flex-1 flex items-center justify-center p-5 sm:p-8 bg-[#FAFAF7]">
          <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (isUpgradingGuest && onCancelUpgrade) {
                    onCancelUpgrade();
                  } else {
                    onNavigate('welcome');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525864] hover:text-[#181A1F] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isUpgradingGuest ? 'Back to Dashboard' : 'Back'}</span>
              </button>
              <FriendrLogo size="sm" showWordmark={false} />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#181A1F]">
                {isUpgradingGuest ? 'Upgrade Guest Account' : 'Create Account'}
              </h1>
              <p className="mt-1 text-xs text-[#68707D]">
                {isUpgradingGuest
                  ? 'Convert your guest session into a permanent account. Your current loft, placed furniture, character, and balances will be saved.'
                  : 'Claim your unique handle, verify your email, and style your 3D avatar.'}
              </p>
            </div>

            <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#393E47]">Username</span>
                  <input
                    type="text"
                    maxLength={22}
                    value={suUsername}
                    onChange={(e) => setSuUsername(e.target.value)}
                    placeholder="Minimum 3 chars"
                    className="mt-1 w-full min-h-[44px] px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#F28FB1]"
                  />
                  {suUsername.trim().length > 0 && (
                    <span
                      className={`mt-1 block text-[11px] font-medium ${
                        !usernameValid
                          ? 'text-[#68707D]'
                          : usernameFree
                            ? 'text-[#2BA866]'
                            : 'text-[#B63D69]'
                      }`}
                    >
                      {!usernameValid
                        ? 'Enter at least 3 characters'
                        : usernameFree
                          ? 'Username available'
                          : 'Username already taken'}
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#393E47]">Date of Birth</span>
                  <input
                    type="date"
                    value={suDob}
                    onChange={(e) => setSuDob(e.target.value)}
                    className="mt-1 w-full min-h-[44px] px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Email Address</span>
                <input
                  type="email"
                  value={suEmail}
                  onChange={(e) => setSuEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full min-h-[44px] px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#393E47]">Password</span>
                  <div className="mt-1 relative">
                    <input
                      type={suShowPw ? 'text' : 'password'}
                      value={suPassword}
                      onChange={(e) => setSuPassword(e.target.value)}
                      placeholder="6+ characters"
                      className="w-full min-h-[44px] pl-3 pr-10 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                    />
                    <button
                      type="button"
                      onClick={() => setSuShowPw((s) => !s)}
                      aria-label={suShowPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#68707D] cursor-pointer"
                    >
                      {suShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#393E47]">Confirm Password</span>
                  <input
                    type={suShowPw ? 'text' : 'password'}
                    value={suConfirm}
                    onChange={(e) => setSuConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="mt-1 w-full min-h-[44px] px-3 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#9D7CF4]"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={suTerms}
                  onChange={(e) => setSuTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#181A1F]"
                />
                <span className="text-xs text-[#525864]">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setLegalDoc('terms')}
                    className="underline text-[#181A1F] cursor-pointer"
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => setLegalDoc('privacy')}
                    className="underline text-[#181A1F] cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                  .
                </span>
              </label>

              {suError && (
                <p className="p-3 rounded-lg bg-[#FCE8EF] text-[#B63D69] text-xs">{suError}</p>
              )}

              {suState === 'verified' && (
                <div className="p-3 rounded-lg bg-[#E8F8EE] text-[#1F7D4B] text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Account &amp; email verified! Opening Character Creation...</span>
                </div>
              )}

              <button
                type="submit"
                disabled={suState === 'verifying'}
                className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] disabled:opacity-60 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {suState === 'verifying' && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {suState === 'verifying' ? 'Verifying Email & Creating...' : 'Create Account'}
                </span>
              </button>
            </form>
          </div>
        </main>
      )}

      {/* VIEW 04: Guest Access */}
      {screen === 'guest' && (
        <main className="flex-1 flex items-center justify-center p-5 sm:p-8 bg-[#FAFAF7]">
          <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('welcome')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525864] hover:text-[#181A1F] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <FriendrLogo size="sm" showWordmark={false} />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#181A1F]">Guest Access</h1>
              <p className="mt-1 text-xs text-[#68707D]">
                Tour The Promenade with a temporary identity. You can upgrade to a permanent account anytime.
              </p>
            </div>

            <form onSubmit={handleGuestSubmit} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[#393E47]">Temporary Guest Name</span>
                <input
                  type="text"
                  maxLength={20}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Guest Resident"
                  className="mt-1 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FAFAF7] border border-[#181A1F]/14 rounded-lg focus:outline-none focus:border-[#7ED0F5]"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-[#393E47]">Starter Character Look</span>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {STARTER_GUEST_LOOKS.map((look) => {
                    const selected = guestLookId === look.id;
                    return (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() => setGuestLookId(look.id)}
                        className={`p-3 text-left rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FDF1F5] border-[#F28FB1] text-[#181A1F]'
                            : 'bg-[#FAFAF7] border-[#181A1F]/10 text-[#525864] hover:bg-[#F3F3EE]'
                        }`}
                      >
                        <span
                          className="block w-5 h-5 rounded-full mb-2 border border-[#181A1F]/15"
                          style={{ backgroundColor: look.loadout.accentColor }}
                        />
                        <span className="block text-xs font-semibold text-[#181A1F]">
                          {look.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#181A1F]/10 space-y-1.5 text-xs text-[#525864]">
                <p className="font-semibold text-[#181A1F] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2BA866]" />
                  Guest Rules &amp; Safety Restrictions
                </p>
                <p>
                  Guests cannot lock residential doors or enable Verified badge status until upgrading to a permanent account. All community moderation and age rules still apply.
                </p>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guestOver13}
                  onChange={(e) => setGuestOver13(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#181A1F]"
                />
                <span className="text-xs text-[#393E47]">
                  I confirm I am 13 years of age or older and accept Friendr safety guidelines.
                </span>
              </label>

              {guestError && (
                <p className="p-3 rounded-lg bg-[#FCE8EF] text-[#B63D69] text-xs">{guestError}</p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#2B303A] rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Continue as Guest</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="min-h-[44px] px-4 py-2.5 text-xs font-semibold text-[#6242BA] bg-[#F6F3FE] hover:bg-[#ECE5FD] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Create Full Account Instead
                </button>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* Terms / Privacy Modal */}
      {legalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#181A1F]">
                {legalDoc === 'terms' ? 'Friendr Terms of Service' : 'Privacy & Community Safety'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                aria-label="Close Legal Modal"
                className="p-1.5 rounded-lg hover:bg-[#F3F3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#525864] space-y-2 leading-relaxed">
              {legalDoc === 'terms' ? (
                <>
                  <p>
                    Friendr is a social virtual world centered around The Promenade. Accounts must comply with community conduct, age requirements (13+), and fair room permissions.
                  </p>
                  <p>
                    Residential rooms on Level 3+ are assigned automatically by server availability and belong to their verified or signed-in resident during active stewardship.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Your privacy controls let you restrict direct messages, room joining, and public profile visibility at any time under Settings &rarr; Privacy.
                  </p>
                  <p>
                    Push-to-Talk voice and room chat respect local room boundaries, user mutes, and blocks immediately.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="w-full min-h-[44px] py-2 text-xs font-semibold text-white bg-[#181A1F] rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
