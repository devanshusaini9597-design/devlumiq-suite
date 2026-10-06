'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Eye, EyeOff, Loader2, Shield, ArrowRight, ArrowLeft,
  Mail, Lock, Users, BarChart3, Building2, Crown, AlertCircle, X, CheckCircle2,
} from 'lucide-react';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import LandingLocaleSwitcher from '@/components/LandingLocaleSwitcher';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

type AuthModal = {
  tone: 'error' | 'info' | 'success';
  title: string;
  body: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
} | null;

type TFn = (key: string, vars?: Record<string, string>) => string;

function AuthMessageModal({
  modal,
  onClose,
  t,
}: {
  modal: AuthModal;
  onClose: () => void;
  t: TFn;
}) {
  if (!modal) return null;
  const Icon = modal.tone === 'success' ? CheckCircle2 : AlertCircle;
  const accent =
    modal.tone === 'success' ? '#10b981' : modal.tone === 'info' ? '#14b8a6' : '#e11d48';
  const iconClass =
    modal.tone === 'success'
      ? 'text-emerald-600 bg-emerald-50 border-emerald-100'
      : modal.tone === 'info'
        ? 'text-teal-700 bg-teal-50 border-teal-100'
        : 'text-red-600 bg-red-50 border-red-100';
  const btnClass =
    modal.tone === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700'
      : modal.tone === 'info'
        ? 'bg-teal-700 hover:bg-teal-800'
        : 'bg-stone-900 hover:bg-stone-800';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 border-0 bg-stone-950/55 backdrop-blur-[2px]"
        aria-label={t('loginPage.closeDialog')}
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[5px] w-full" style={{ background: accent }} aria-hidden />
        <div className="flex items-start gap-3 p-5 sm:p-6">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconClass}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <h3 id="auth-modal-title" className="text-base font-bold text-stone-900 tracking-tight">
              {modal.title}
            </h3>
            <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{modal.body}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label={t('loginPage.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex flex-wrap items-center justify-end gap-2">
          {modal.secondaryHref && modal.secondaryLabel && (
            <Link
              href={modal.secondaryHref}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-700 border border-stone-200 hover:bg-stone-50"
            >
              {modal.secondaryLabel}
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold text-white ${btnClass}`}
          >
            {modal.primaryLabel || t('loginPage.continue')}
          </button>
        </div>
      </div>
    </div>
  );
}

function mapLoginError(
  status: number,
  t: TFn,
  raw?: string,
  code?: string,
): AuthModal {
  if (code === 'WORKSPACE_REQUIRED') {
    return {
      tone: 'info',
      title: t('loginPage.error.workspaceRequiredTitle'),
      body: t('loginPage.error.workspaceRequiredBody'),
      primaryLabel: t('loginPage.continue'),
      secondaryHref: '/register',
      secondaryLabel: t('loginPage.createWorkspace'),
    };
  }
  if (code === 'WORKSPACE_LOGIN_REQUIRED') {
    return {
      tone: 'info',
      title: t('loginPage.error.workspaceLoginTitle'),
      body: t('loginPage.error.workspaceLoginBody'),
      primaryLabel: t('loginPage.continue'),
      secondaryHref: '/login?redirect=/portal',
      secondaryLabel: t('loginPage.error.workspaceSignIn'),
    };
  }
  const msg = (raw || '').toLowerCase();
  if (status === 403 && msg.includes('suspended')) {
    return {
      tone: 'error',
      title: t('loginPage.error.suspendedTitle'),
      body: t('loginPage.error.suspendedBody'),
    };
  }
  if (status === 403) {
    return {
      tone: 'error',
      title: t('loginPage.error.unableContinue'),
      body: raw?.trim() || t('loginPage.error.cannotSignIn'),
    };
  }
  if (status === 401 || msg.includes('invalid')) {
    return {
      tone: 'error',
      title: t('loginPage.error.invalidTitle'),
      body: t('loginPage.error.invalidBody'),
    };
  }
  return {
    tone: 'error',
    title: t('loginPage.error.unableTitle'),
    body: raw?.trim() || t('loginPage.error.unableBody'),
  };
}

function LoginForm() {
  const { t } = useLandingLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/portal';
  const isOperatorLogin =
    searchParams.get('role') === 'operator' || redirect.includes('super-admin');
  const emailFromQuery = (searchParams.get('email') || '').trim().toLowerCase();
  const justActivated = searchParams.get('activated') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sessionChecking, setSessionChecking] = useState(true);
  const [operatorSession, setOperatorSession] = useState<{
    email: string;
    name: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [modal, setModal] = useState<AuthModal>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (emailFromQuery) {
      setEmail(emailFromQuery);
      return;
    }
    const saved = localStorage.getItem('suiteRememberEmail');
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, [emailFromQuery]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (justActivated && !isOperatorLogin) {
          await fetch('/api/platform/logout', { method: 'POST' }).catch(() => null);
          if (!cancelled) {
            setOperatorSession(null);
            setSessionChecking(false);
          }
          return;
        }

        const res = await fetch('/api/platform/session');
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!data.authenticated) {
          setOperatorSession(null);
          return;
        }
        const role = data.user?.role as string | undefined;
        if (isOperatorLogin) {
          if (role === 'SUPER_ADMIN') {
            router.replace('/super-admin');
            return;
          }
          setOperatorSession(null);
          return;
        }
        if (role === 'SUPER_ADMIN' && !data.user?.tenantId) {
          setOperatorSession({
            email: data.user.email,
            name: data.user.name || 'Administrator',
          });
          return;
        }
        router.replace('/portal');
      } catch {
        if (!cancelled) setOperatorSession(null);
      } finally {
        if (!cancelled) setSessionChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOperatorLogin, justActivated, router]);

  const signOutOperator = async () => {
    await fetch('/api/platform/logout', { method: 'POST' });
    setOperatorSession(null);
    router.replace('/login?redirect=/portal');
  };

  const validate = () => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmed = email.trim();
    if (!trimmed) {
      nextErrors.email = t('loginPage.emailRequired');
    } else if (!EMAIL_RE.test(trimmed)) {
      nextErrors.email = t('loginPage.emailInvalid');
    }
    if (!password) {
      nextErrors.password = t('loginPage.passwordRequired');
    } else if (password.length < 8) {
      nextErrors.password = t('loginPage.passwordMin');
    }
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      setModal({
        tone: 'error',
        title: t('loginPage.reviewDetails'),
        body: [nextErrors.email, nextErrors.password].filter(Boolean).join(' '),
      });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/platform/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          intent: isOperatorLogin ? 'operator' : 'workspace',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModal(mapLoginError(res.status, t, data.error, data.code));
        return;
      }

      if (rememberMe && typeof window !== 'undefined') {
        localStorage.setItem('suiteRememberEmail', email.trim().toLowerCase());
      } else if (typeof window !== 'undefined') {
        localStorage.removeItem('suiteRememberEmail');
      }

      const dest = data.redirect || (isOperatorLogin ? '/super-admin' : '/portal');
      setModal({
        tone: 'success',
        title: t('loginPage.successTitle'),
        body: isOperatorLogin
          ? 'Opening the Platform Operator Command Center.'
          : t('loginPage.successBodyWorkspace'),
        primaryLabel: t('loginPage.continue'),
      });
      window.setTimeout(() => {
        router.push(dest);
      }, 650);
    } catch {
      setModal({
        tone: 'error',
        title: t('loginPage.connectionTitle'),
        body: t('loginPage.connectionBody'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider: string) => {
    setModal({
      tone: 'info',
      title: t('loginPage.socialTitle', { provider }),
      body: t('loginPage.socialBody', { provider }),
    });
  };

  const handleSsoLogin = () => {
    setModal({
      tone: 'info',
      title: t('loginPage.ssoTitle'),
      body: t('loginPage.ssoBody'),
    });
  };

  if (sessionChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full bg-stone-50">
      <AuthMessageModal modal={modal} onClose={() => setModal(null)} t={t} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(13,148,136,0.15),transparent)]" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-brand-500/10 to-transparent" />
        <div className="absolute top-20 right-20 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-20 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl" />

        <div className="relative flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-xl text-white">{t('loginPage.brand')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LandingLocaleSwitcher />
            <Link
              href="/"
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/20 transition-all duration-300 backdrop-blur-sm"
            >
              <ArrowLeft className="w-4 h-4 text-stone-300 group-hover:-translate-x-1 transition-transform duration-300" />
              <span className="text-sm font-semibold text-stone-200 group-hover:text-white">{t('loginPage.backToWebsite')}</span>
            </Link>
          </div>
        </div>

        <div className="relative max-w-md">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight"
          >
            {isOperatorLogin
              ? t('loginPage.operatorHero')
              : t('loginPage.heroWorkspace')}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="text-stone-400 mt-4 text-lg leading-relaxed"
          >
            {isOperatorLogin
              ? t('loginPage.operatorSub')
              : t('loginPage.sub')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-10 grid grid-cols-3 gap-4"
          >
            {(isOperatorLogin
              ? [
                  { icon: Crown, label: t('loginPage.statOperator'), desc: t('loginPage.statOperatorDesc') },
                  { icon: Building2, label: t('loginPage.statTenants'), desc: t('loginPage.statTenantsDesc') },
                  { icon: Shield, label: t('loginPage.statSecurity'), desc: t('loginPage.statSecurityDesc') },
                ]
              : [
                  { icon: Users, label: t('loginPage.statAts'), desc: t('loginPage.statAtsDesc') },
                  { icon: Building2, label: t('loginPage.statHrms'), desc: t('loginPage.statHrmsDesc') },
                  { icon: BarChart3, label: t('loginPage.statSuite'), desc: t('loginPage.statSuiteDesc') },
                ]
            ).map((stat) => (
              <div key={stat.label} className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <stat.icon className="w-5 h-5 text-brand-400 mb-2" />
                <p className="text-lg font-bold text-white">{stat.label}</p>
                <p className="text-xs text-stone-500 mt-0.5">{stat.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>

        <div className="relative text-stone-600 text-sm">
          © {new Date().getFullYear()} {t('loginPage.brand')}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex items-start sm:items-center justify-center p-4 sm:p-8 lg:p-12 bg-stone-50 min-w-0 overflow-y-auto"
      >
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between mb-8 gap-2">
            <div className="inline-flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold text-xl text-stone-900">{t('loginPage.brand')}</span>
            </div>
            <div className="flex items-center gap-2">
              <LandingLocaleSwitcher />
              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-200 hover:border-stone-300 transition-all duration-300"
              >
                <ArrowLeft className="w-4 h-4 text-stone-500 group-hover:-translate-x-1 transition-transform duration-300" />
                <span className="text-sm font-semibold text-stone-600 group-hover:text-stone-800">{t('loginPage.back')}</span>
              </Link>
            </div>
          </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl p-5 sm:p-8 md:p-10 bg-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.08)] border border-stone-200/80"
          >
            <div className="mb-7">
              {isOperatorLogin && (
                <div className="inline-flex items-center gap-1.5 mb-3 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold uppercase tracking-wide">
                  <Crown className="w-3.5 h-3.5" />
                  {t('loginPage.operatorBadge')}
                </div>
              )}
              <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-stone-900">
                {isOperatorLogin ? t('loginPage.commandCenterTitle') : t('loginPage.workspaceTitle')}
              </h2>
              <p className="mt-1.5 text-stone-500 font-medium text-sm leading-relaxed">
                {isOperatorLogin
                  ? t('loginPage.operatorDesc')
                  : t('loginPage.workspaceDesc')}
              </p>
              {!isOperatorLogin && justActivated && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950">
                  <p className="font-semibold">{t('loginPage.activatedTitle')}</p>
                  <p className="mt-1 text-emerald-900/80 leading-relaxed">
                    {t('loginPage.activatedBody')}
                  </p>
                </div>
              )}
              {!isOperatorLogin && operatorSession && (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm text-stone-700">
                  <p className="font-semibold text-stone-900">{t('loginPage.almostThereTitle')}</p>
                  <p className="mt-1 text-stone-600 leading-relaxed">
                    {t('loginPage.almostThereBody', { email: operatorSession.email })}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/register"
                      className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                    >
                      {t('loginPage.createWorkspace')}
                    </Link>
                    <button
                      type="button"
                      onClick={signOutOperator}
                      className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-100"
                    >
                      {t('loginPage.signOut')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  {t('loginPage.email')}
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder={t('loginPage.emailPlaceholder')}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 ${
                      fieldErrors.email ? 'border-red-400 focus:border-red-500' : 'border-stone-200 focus:border-brand-500'
                    }`}
                    aria-invalid={!!fieldErrors.email}
                  />
                </div>
                {fieldErrors.email && <p className="text-sm text-red-600 mt-1.5">{fieldErrors.email}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-stone-700">{t('loginPage.password')}</label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                    {t('loginPage.forgotPassword')}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder={t('loginPage.passwordPlaceholder')}
                    className={`w-full pl-11 pr-12 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 ${
                      fieldErrors.password ? 'border-red-400 focus:border-red-500' : 'border-stone-200 focus:border-brand-500'
                    }`}
                    aria-invalid={!!fieldErrors.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
                    aria-label={showPassword ? t('loginPage.hidePassword') : t('loginPage.showPassword')}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && <p className="text-sm text-red-600 mt-1.5">{fieldErrors.password}</p>}
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                />
                <label htmlFor="remember" className="ml-2 text-sm font-medium text-stone-600">
                  {t('loginPage.rememberMe')}
                </label>
              </div>

              <motion.button
                type="submit"
                disabled={loading}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className="suite-btn-cta w-full py-4 rounded-xl font-bold text-base shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-70 text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t('loginPage.verifying')}
                  </>
                ) : (
                  <>
                    {isOperatorLogin ? t('loginPage.operatorSignIn') : t('loginPage.openPortal')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            {!isOperatorLogin && (
              <div className="mt-7">
                <div className="relative mb-5">
                  <div className="absolute inset-0 flex items-center" aria-hidden>
                    <div className="w-full border-t border-stone-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-[10px] sm:text-[11px] font-bold text-stone-400 uppercase tracking-[0.14em]">
                      {t('loginPage.otherOptions')}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    title={t('loginPage.continueGoogle')}
                    aria-label={t('loginPage.continueGoogle')}
                    onClick={() => handleSocialLogin('Google')}
                    disabled={loading}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.25rem] px-1 rounded-xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-stone-300 transition-all duration-200 disabled:opacity-50"
                  >
                    <GoogleIcon className="w-5 h-5" />
                    <span className="text-[10px] font-semibold text-stone-600">Google</span>
                  </button>
                  <button
                    type="button"
                    title={t('loginPage.continueLinkedIn')}
                    aria-label={t('loginPage.continueLinkedIn')}
                    onClick={() => handleSocialLogin('LinkedIn')}
                    disabled={loading}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.25rem] px-1 rounded-xl border border-stone-200/90 bg-stone-50/60 hover:bg-white transition-all duration-200 disabled:opacity-50"
                  >
                    <LinkedInIcon className="w-5 h-5 text-[#0A66C2]" />
                    <span className="text-[10px] font-semibold text-stone-600">LinkedIn</span>
                  </button>
                  <button
                    type="button"
                    title={t('loginPage.continueGitHub')}
                    aria-label={t('loginPage.continueGitHub')}
                    onClick={() => handleSocialLogin('GitHub')}
                    disabled={loading}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.25rem] px-1 rounded-xl border border-stone-200/90 bg-stone-50/60 hover:bg-white transition-all duration-200 disabled:opacity-50"
                  >
                    <GitHubIcon className="w-5 h-5 text-stone-900" />
                    <span className="text-[10px] font-semibold text-stone-600">GitHub</span>
                  </button>
                  <button
                    type="button"
                    title={t('loginPage.continueSso')}
                    aria-label={t('loginPage.continueSso')}
                    onClick={handleSsoLogin}
                    disabled={loading}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.25rem] px-1 rounded-xl border border-stone-200/90 bg-stone-50/60 hover:bg-white transition-all duration-200 disabled:opacity-50"
                  >
                    <Shield className="w-5 h-5 text-teal-600" />
                    <span className="text-[10px] font-semibold text-stone-600">SSO</span>
                  </button>
                </div>
              </div>
            )}

            {isOperatorLogin ? (
              <p className="text-center mt-6 text-sm text-stone-500 leading-relaxed">
                {t('loginPage.operatorCustomers')}{' '}
                <Link href="/login?redirect=/portal" className="font-bold text-brand-600 hover:text-brand-700">
                  {t('loginPage.workspaceTitle')}
                </Link>
                {' '}{t('loginPage.or')}{' '}
                <Link href="/register" className="font-bold text-brand-600 hover:text-brand-700">
                  {t('loginPage.createWorkspace')}
                </Link>
                .
              </p>
            ) : (
              <div className="mt-6 space-y-3 text-center text-sm text-stone-500">
                <p>
                  {t('loginPage.newCustomer')}{' '}
                  <Link href="/register" className="font-bold text-brand-600 hover:text-brand-700">
                    {t('loginPage.createWorkspace')}
                  </Link>
                </p>
                <p className="text-xs text-stone-400">
                  {t('loginPage.suiteAdmin')}{' '}
                  <Link
                    href="/login?redirect=/super-admin&role=operator"
                    className="font-semibold text-stone-600 underline hover:text-stone-800"
                  >
                    {t('loginPage.adminSignIn')}
                  </Link>
                </p>
              </div>
            )}
          </motion.div>

          <p className="text-center text-xs text-stone-400 mt-6">
            {t('loginPage.termsAgree')}{' '}
            <Link href="/terms" className="underline hover:text-stone-600">{t('loginPage.terms')}</Link>{' '}
            {t('loginPage.and')}{' '}
            <Link href="/privacy" className="underline hover:text-stone-600">{t('loginPage.privacy')}</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-stone-50">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
