'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  User,
  Inbox,
  Search,
  Send,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Paperclip,
  Loader2,
  MessageSquare,
  Eye,
  CheckCheck,
  X,
  ExternalLink,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { useLocale } from '@/components/providers/LocaleProvider';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

interface ThreadSummary {
  id: string;
  candidateId?: string | null;
  subject: string;
  createdAt: string;
  lastMessageAt: string;
  unreadCount: number;
  lastMessage: {
    id: string;
    fromName: string;
    fromEmail: string;
    toEmail?: string | null;
    body: string;
    direction: string;
    isRead: boolean;
    sentAt: string;
    channel?: string;
    status?: string;
  } | null;
}

interface MessageItem {
  id: string;
  fromName: string;
  fromEmail: string;
  fromUserId?: string;
  toEmail?: string;
  body: string;
  bodyHtml?: string;
  direction: string;
  status: string;
  isRead: boolean;
  readAt?: string;
  attachments?: { filename?: string; url?: string }[];
  sentAt: string;
  createdAt: string;
  channel?: string;
}

interface ThreadDetail {
  id: string;
  candidateId?: string | null;
  subject: string;
  createdAt: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: MessageItem[];
}

interface InboxStats {
  totalThreads: number;
  totalMessages: number;
  unreadCount: number;
  inboundCount: number;
  outboundCount: number;
  replyRate: number;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';
}

function resolveReplyTo(messages: MessageItem[]): string {
  const inbound = [...messages].reverse().find((m) => m.direction === 'INBOUND' && m.fromEmail);
  if (inbound?.fromEmail) return inbound.fromEmail;
  const outbound = [...messages].reverse().find((m) => m.direction === 'OUTBOUND' && m.toEmail);
  return outbound?.toEmail || '';
}

export default function InboxPage() {
  const toast = useToast();
  const { t } = useLocale();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission('VIEW_CANDIDATES');

  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [threadDetail, setThreadDetail] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [stats, setStats] = useState<InboxStats | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [composeData, setComposeData] = useState({ to: '', subject: '', message: '', candidateId: '' });
  const [candidates, setCandidates] = useState<{ id: string; name: string; email: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [loadError, setLoadError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const tourSteps: PageTourStep[] = useMemo(
    () => [
      {
        id: 'header',
        title: t('inbox.tour.headerTitle'),
        body: t('inbox.tour.headerBody'),
        target: '[data-tour="inbox-header"]',
      },
      {
        id: 'stats',
        title: t('inbox.tour.statsTitle'),
        body: t('inbox.tour.statsBody'),
        target: '[data-tour="inbox-stats"]',
      },
      {
        id: 'workspace',
        title: t('inbox.tour.workspaceTitle'),
        body: t('inbox.tour.workspaceBody'),
        target: '[data-tour="inbox-workspace"]',
      },
    ],
    [t],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [threadsRes, statsRes] = await Promise.all([
        fetch('/api/messages/threads', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/messages/stats', { credentials: 'include', cache: 'no-store' }),
      ]);

      const threadsData = await threadsRes.json().catch(() => ({}));
      if (!threadsRes.ok) throw new Error(threadsData.error || t('inbox.loadFailed'));

      const list: ThreadSummary[] = Array.isArray(threadsData?.threads) ? threadsData.threads : [];
      setThreads(list);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t('inbox.loadFailed'));
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (canView) void loadData();
    else setLoading(false);
  }, [canView, loadData]);

  useEffect(() => {
    if (!showCompose) return;
    fetch('/api/candidates?limit=100', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.candidates) ? data.candidates : [];
        setCandidates(
          list.map((c: { id: string; name: string; email?: string }) => ({
            id: c.id,
            name: c.name,
            email: c.email || '',
          })),
        );
      })
      .catch(() => setCandidates([]));
  }, [showCompose]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((thread) => {
      if (filter === 'UNREAD' && thread.unreadCount <= 0) return false;
      if (filter === 'SENT' && thread.lastMessage?.direction !== 'OUTBOUND') return false;
      if (!q) return true;
      return (
        thread.subject.toLowerCase().includes(q) ||
        (thread.lastMessage?.fromName || '').toLowerCase().includes(q) ||
        (thread.lastMessage?.fromEmail || '').toLowerCase().includes(q) ||
        (thread.lastMessage?.body || '').toLowerCase().includes(q)
      );
    });
  }, [threads, searchQuery, filter]);

  useEffect(() => {
    if (!selectedId) {
      setThreadDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    fetch(`/api/messages/threads/${selectedId}`, { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.subject != null && Array.isArray(data.messages)) {
          setThreadDetail(data);
          setThreads((prev) =>
            prev.map((thread) => (thread.id === selectedId ? { ...thread, unreadCount: 0 } : thread)),
          );
          setStats((s) =>
            s
              ? {
                  ...s,
                  unreadCount: Math.max(
                    0,
                    s.unreadCount - (threads.find((thread) => thread.id === selectedId)?.unreadCount || 0),
                  ),
                }
              : s,
          );
        } else {
          setThreadDetail(null);
        }
      })
      .catch(() => {
        if (!cancelled) setThreadDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reload when selection changes
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadDetail?.messages.length]);

  const unreadTotal = useMemo(
    () => threads.reduce((acc, thread) => acc + (thread.unreadCount || 0), 0),
    [threads],
  );

  const filterOptions = useMemo(
    () => [
      { value: 'ALL', label: t('inbox.filter.all') },
      { value: 'UNREAD', label: t('inbox.filter.unreadCount', { count: String(unreadTotal) }) },
      { value: 'SENT', label: t('inbox.filter.sent') },
    ],
    [unreadTotal, t],
  );

  const candidateOptions = useMemo(
    () =>
      candidates.map((c) => ({
        value: c.id,
        label: c.name,
        description: c.email,
      })),
    [candidates],
  );

  const handleCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeData.to.trim() || !composeData.message.trim()) {
      toast.error(t('inbox.toast.missingFields'), t('inbox.toast.missingFieldsDesc'));
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/messages/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          toEmail: composeData.to.trim(),
          subject: composeData.subject.trim() || t('inbox.compose.noSubject'),
          message: composeData.message.trim(),
          candidateId: composeData.candidateId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('inbox.toast.couldNotSend'));
      toast.success(
        data.delivered ? t('inbox.toast.sent') : t('inbox.toast.saved'),
        data.delivered ? t('inbox.toast.deliveredDesc') : t('inbox.toast.savedDesc'),
      );
      setShowCompose(false);
      setComposeData({ to: '', subject: '', message: '', candidateId: '' });
      if (data.thread) {
        setThreads((prev) => [data.thread, ...prev.filter((thread) => thread.id !== data.thread.id)]);
        setSelectedId(data.thread.id);
        setMobileView('detail');
      }
      void loadData();
    } catch (err) {
      toast.error(
        t('inbox.toast.sendFailed'),
        err instanceof Error ? err.message : t('inbox.toast.couldNotSend'),
      );
    } finally {
      setSending(false);
    }
  };

  const handleReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!replyMessage.trim() || !selectedId || !threadDetail) return;
    const toEmail = resolveReplyTo(threadDetail.messages);
    if (!toEmail) {
      toast.error(t('inbox.toast.noRecipient'), t('inbox.toast.noRecipientDesc'));
      return;
    }
    setSendingReply(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          threadId: selectedId,
          toEmail,
          subject: threadDetail.subject.startsWith('Re:')
            ? threadDetail.subject
            : `Re: ${threadDetail.subject}`,
          body: replyMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('inbox.toast.couldNotReply'));
      toast.success(data.delivered ? t('inbox.toast.replySent') : t('inbox.toast.replySaved'));
      setReplyMessage('');
      const detailRes = await fetch(`/api/messages/threads/${selectedId}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (detailRes.ok) setThreadDetail(await detailRes.json());
      void loadData();
    } catch (err) {
      toast.error(
        t('inbox.toast.replyFailed'),
        err instanceof Error ? err.message : t('inbox.toast.couldNotReply'),
      );
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/messages/threads/${selectedId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('inbox.toast.couldNotDelete'));
      toast.success(t('inbox.toast.deleted'));
      setThreads((prev) => prev.filter((thread) => thread.id !== selectedId));
      setSelectedId(null);
      setThreadDetail(null);
      setShowDeleteConfirm(false);
      setMobileView('list');
      void loadData();
    } catch (err) {
      toast.error(
        t('inbox.toast.deleteFailed'),
        err instanceof Error ? err.message : t('inbox.toast.couldNotDelete'),
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/messages/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(t('inbox.toast.allCaughtUp'), t('inbox.toast.markedReadDesc'));
      setThreads((prev) => prev.map((thread) => ({ ...thread, unreadCount: 0 })));
      setStats((s) => (s ? { ...s, unreadCount: 0 } : s));
    } catch {
      toast.error(t('inbox.toast.markReadFailed'));
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">{t('common.loading')}</span>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">{t('inbox.accessRestricted')}</h2>
        <p className="text-stone-500 text-sm max-w-sm">{t('inbox.accessRestrictedDesc')}</p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour steps={tourSteps} storageKey="ats-inbox-tour-seen-v1" buttonLabel={t('inbox.tour.guide')} />

      <div data-tour="inbox-header">
        <PageHeader icon={Inbox} title={t('inbox.title')} subtitle={t('inbox.subtitle')}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 text-sm font-semibold hover:border-brand-300 hover:bg-brand-50/50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </button>
            <button
              type="button"
              onClick={() => setShowCompose(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
            >
              <Plus className="w-4 h-4" />
              {t('inbox.button.compose')}
            </button>
          </div>
        </PageHeader>
      </div>

      <div data-tour="inbox-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: t('inbox.stat.conversations'),
            value: stats?.totalThreads ?? threads.length,
            icon: MessageSquare,
            color: 'text-brand-600 bg-brand-50 border-brand-100',
          },
          {
            label: t('inbox.stat.unread'),
            value: stats?.unreadCount ?? unreadTotal,
            icon: Mail,
            color: 'text-amber-700 bg-amber-50 border-amber-100',
          },
          {
            label: t('inbox.stat.sent'),
            value: stats?.outboundCount ?? 0,
            icon: CheckCircle2,
            color: 'text-emerald-700 bg-emerald-50 border-emerald-100',
          },
          {
            label: t('inbox.stat.replyRate'),
            value: `${stats?.replyRate ?? 0}%`,
            icon: TrendingUp,
            color: 'text-violet-600 bg-violet-50 border-violet-100',
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3 shadow-[var(--shadow-card)]"
          >
            <div className={`p-2.5 rounded-xl border ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 tabular-nums">{s.value}</p>
              <p className="text-xs text-stone-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {loadError}
        </div>
      )}

      <div data-tour="inbox-workspace" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] flex flex-col lg:flex-row min-h-[460px] lg:min-h-[560px]">
        {/* Thread list */}
        <div
          className={`${
            mobileView === 'detail' ? 'hidden lg:flex' : 'flex'
          } flex-col w-full lg:w-[380px] xl:w-[400px] border-b lg:border-b-0 lg:border-r border-stone-200`}
        >
          <div className="p-4 border-b border-stone-100 space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('inbox.search.placeholder')}
                className="input-ats w-full !pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <PremiumSelect value={filter} onChange={setFilter} options={filterOptions} />
              </div>
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="w-10 h-10 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 flex items-center justify-center"
                title={t('inbox.markAllRead')}
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[420px] lg:max-h-none">
            {loading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-20 bg-stone-50 rounded-xl animate-pulse border border-stone-100" />
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <EmptyState
                icon={Mail}
                message={
                  searchQuery || filter !== 'ALL'
                    ? t('inbox.empty.noMatch')
                    : t('inbox.empty.noMessages')
                }
                subMessage={
                  searchQuery || filter !== 'ALL'
                    ? t('inbox.empty.noMatchHint')
                    : t('inbox.empty.startConversation')
                }
                action={
                  !searchQuery && filter === 'ALL' ? (
                    <button
                      type="button"
                      onClick={() => setShowCompose(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
                    >
                      <Plus className="w-4 h-4" />
                      {t('inbox.button.compose')}
                    </button>
                  ) : undefined
                }
              />
            ) : (
              filteredThreads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(thread.id);
                    setMobileView('detail');
                  }}
                  className={`w-full text-left px-4 py-3.5 border-b border-stone-100 transition-colors ${
                    selectedId === thread.id
                      ? 'bg-brand-50/80 border-l-4 border-l-brand-600'
                      : 'hover:bg-stone-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {thread.unreadCount > 0 && (
                        <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0" />
                      )}
                      <span
                        className={`text-sm truncate ${
                          thread.unreadCount > 0
                            ? 'font-semibold text-stone-900'
                            : 'font-medium text-stone-700'
                        }`}
                      >
                        {thread.lastMessage?.direction === 'OUTBOUND'
                          ? thread.lastMessage.toEmail || thread.lastMessage.fromName
                          : thread.lastMessage?.fromName || '—'}
                      </span>
                    </div>
                    <span className="text-[10px] text-stone-400 flex-shrink-0 tabular-nums">
                      {formatDistanceToNow(new Date(thread.lastMessageAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p
                    className={`text-sm truncate mt-1 ${
                      thread.unreadCount > 0 ? 'text-stone-900 font-medium' : 'text-stone-500'
                    }`}
                  >
                    {thread.subject}
                  </p>
                  <p className="text-xs text-stone-400 truncate mt-0.5">
                    {thread.lastMessage?.direction === 'OUTBOUND' && (
                      <span className="text-brand-600 mr-1">{t('inbox.youPrefix')}</span>
                    )}
                    {(thread.lastMessage?.body ?? '').slice(0, 72)}
                    {(thread.lastMessage?.body?.length ?? 0) > 72 ? '…' : ''}
                  </p>
                  {thread.unreadCount > 0 && (
                    <span className="inline-flex mt-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-brand-100 text-brand-700 border border-brand-100">
                      {t('inbox.unreadBadge', { count: String(thread.unreadCount) })}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Detail pane */}
        <div
          className={`${
            mobileView === 'list' ? 'hidden lg:flex' : 'flex'
          } flex-col flex-1 min-w-0 bg-stone-50/40`}
        >
          <AnimatePresence mode="wait">
            {selectedId && threadDetail ? (
              <motion.div
                key={threadDetail.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-full min-h-[460px]"
              >
                <div className="p-4 sm:p-5 border-b border-stone-200 bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileView('list');
                          setSelectedId(null);
                        }}
                        className="lg:hidden p-2 -ml-1 rounded-lg text-stone-500 hover:bg-stone-100"
                        aria-label={t('inbox.back')}
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-brand-600" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 truncate">
                          {threadDetail.subject}
                        </h2>
                        <p className="text-sm text-stone-500 truncate mt-0.5">
                          {resolveReplyTo(threadDetail.messages) ||
                            threadDetail.messages[0]?.fromEmail ||
                            '—'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-stone-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {format(new Date(threadDetail.lastMessageAt), 'MMM d, yyyy · h:mm a')}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5" />
                            {threadDetail.messages.length === 1
                              ? t('inbox.messageCountOne', {
                                  count: String(threadDetail.messages.length),
                                })
                              : t('inbox.messageCount', {
                                  count: String(threadDetail.messages.length),
                                })}
                          </span>
                          {threadDetail.candidateId && (
                            <Link
                              href={`/dashboard/candidates/${threadDetail.candidateId}`}
                              className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                            >
                              {t('inbox.candidateProfile')} <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0"
                      title={t('inbox.deleteConversation')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 max-h-[380px] lg:max-h-none">
                  {loadingDetail ? (
                    <div className="space-y-3 animate-pulse">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-24 bg-white rounded-xl border border-stone-100" />
                      ))}
                    </div>
                  ) : (
                    threadDetail.messages.map((m) => {
                      const outbound = m.direction === 'OUTBOUND';
                      return (
                        <div
                          key={m.id}
                          className={`flex gap-3 ${outbound ? 'flex-row-reverse' : ''}`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                              outbound
                                ? 'bg-brand-100 text-brand-700'
                                : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {initials(m.fromName)}
                          </div>
                          <div className={`max-w-[85%] ${outbound ? 'items-end' : ''}`}>
                            <div
                              className={`rounded-2xl px-4 py-3 border shadow-sm ${
                                outbound
                                  ? 'bg-brand-600 text-white border-brand-600 rounded-br-md'
                                  : 'bg-white text-stone-900 border-stone-200 rounded-bl-md'
                              }`}
                            >
                              <div
                                className={`flex items-center gap-2 mb-1.5 text-[11px] ${
                                  outbound ? 'text-white/70' : 'text-stone-400'
                                }`}
                              >
                                <span className="font-semibold">{m.fromName}</span>
                                <span>·</span>
                                <span>{format(new Date(m.sentAt), 'MMM d, h:mm a')}</span>
                                {outbound && m.isRead && <Eye className="w-3 h-3" />}
                              </div>
                              <p className="text-sm leading-relaxed whitespace-pre-wrap text-left">
                                {m.body}
                              </p>
                              {Array.isArray(m.attachments) && m.attachments.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {m.attachments.map((att, i) => (
                                    <a
                                      key={i}
                                      href={att.url || '#'}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${
                                        outbound
                                          ? 'bg-white/15 hover:bg-white/25'
                                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                                      }`}
                                    >
                                      <Paperclip className="w-3 h-3" />
                                      {att.filename || t('inbox.attachment')}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-4 border-t border-stone-200 bg-white">
                  <form onSubmit={(e) => void handleReply(e)} className="flex gap-3 items-end">
                    <textarea
                      rows={2}
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder={t('inbox.replyPlaceholder')}
                      className="input-ats flex-1 min-h-[72px] resize-none"
                      disabled={sendingReply}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleReply();
                        }
                      }}
                    />
                    <button
                      type="submit"
                      disabled={!replyMessage.trim() || sendingReply}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
                    >
                      {sendingReply ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {t('inbox.reply')}
                    </button>
                  </form>
                </div>
              </motion.div>
            ) : selectedId && loadingDetail ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
              </div>
            ) : (
              <motion.div
                key="empty-detail"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex items-center justify-center p-8"
              >
                <EmptyState
                  icon={Inbox}
                  message={t('inbox.empty.selectConversation')}
                  subMessage={t('inbox.empty.selectHint')}
                  action={
                    <button
                      type="button"
                      onClick={() => setShowCompose(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
                    >
                      <Plus className="w-4 h-4" />
                      {t('inbox.button.compose')}
                    </button>
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Compose modal */}
      <AnimatePresence>
        {showCompose && (
          <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 16 }}
              className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-100 flex flex-col max-h-[92vh]"
            >
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-brand-50 rounded-xl border border-brand-100">
                    <Send className="w-4 h-4 text-brand-600" />
                  </div>
                  <div>
                    <h2 className="font-bold text-stone-900">{t('inbox.compose.title')}</h2>
                    <p className="text-[11px] text-stone-500">{t('inbox.compose.subtitle')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="p-1.5 rounded-lg hover:bg-stone-100"
                  aria-label={t('inbox.close')}
                >
                  <X className="w-4 h-4 text-stone-500" />
                </button>
              </div>

              <form onSubmit={(e) => void handleCompose(e)} className="flex flex-col flex-1 min-h-0">
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('inbox.compose.linkCandidate')}
                    </label>
                    <PremiumSelect
                      value={composeData.candidateId}
                      onChange={(id) => {
                        const c = candidates.find((x) => x.id === id);
                        setComposeData((prev) => ({
                          ...prev,
                          candidateId: id,
                          to: c?.email || prev.to,
                          subject:
                            prev.subject ||
                            (c ? t('inbox.compose.defaultSubject') : prev.subject),
                        }));
                      }}
                      options={candidateOptions}
                      allowEmpty
                      emptyLabel={t('inbox.compose.noCandidate')}
                      placeholder={t('inbox.compose.selectCandidate')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('inbox.compose.to')}
                    </label>
                    <input
                      type="email"
                      required
                      value={composeData.to}
                      onChange={(e) => setComposeData({ ...composeData, to: e.target.value })}
                      placeholder={t('inbox.compose.toPlaceholder')}
                      className="input-ats w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('inbox.compose.subject')}
                    </label>
                    <input
                      type="text"
                      value={composeData.subject}
                      onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                      placeholder={t('inbox.compose.subjectPlaceholder')}
                      className="input-ats w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('inbox.compose.message')}
                    </label>
                    <textarea
                      required
                      rows={7}
                      value={composeData.message}
                      onChange={(e) => setComposeData({ ...composeData, message: e.target.value })}
                      placeholder={t('inbox.compose.messagePlaceholder')}
                      className="input-ats w-full resize-y min-h-[140px]"
                    />
                  </div>
                </div>
                <div className="flex-shrink-0 border-t border-stone-100 px-5 sm:px-6 py-4 flex gap-2 bg-stone-50/80">
                  <button
                    type="button"
                    onClick={() => setShowCompose(false)}
                    className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-white"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {t('inbox.compose.send')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={showDeleteConfirm}
        onClose={() => {
          if (!deleting) setShowDeleteConfirm(false);
        }}
        onConfirm={() => void handleDelete()}
        title={t('inbox.deleteConfirmTitle')}
        description={t('inbox.deleteConfirmDesc', {
          subject: threadDetail?.subject || t('inbox.deleteConfirmFallback'),
        })}
        confirmLabel={t('inbox.deleteForever')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleting}
      />
    </PageShell>
  );
}
