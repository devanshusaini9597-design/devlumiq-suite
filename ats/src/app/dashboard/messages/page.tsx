'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Send,
  Search,
  Plus,
  Loader2,
  ArrowLeft,
  Trash2,
  RefreshCw,
  Users,
  CheckCircle2,
  X,
  Mail,
  Phone,
  Shield,
  ExternalLink,
  Inbox,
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
import { ChannelMessageComposer } from '@/components/dashboard/ChannelMessageComposer';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type Channel = 'EMAIL' | 'SMS' | 'WHATSAPP';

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
    fromEmail?: string;
    toEmail?: string | null;
    body: string;
    direction: string;
    isRead: boolean;
    sentAt: string;
    channel?: Channel;
  } | null;
}

interface MessageItem {
  id: string;
  fromName: string;
  fromEmail: string;
  fromUserId?: string;
  body: string;
  direction: string;
  status: string;
  isRead: boolean;
  sentAt: string;
  createdAt: string;
  channel?: Channel;
  toPhone?: string | null;
  toEmail?: string | null;
}

function getInitials(s: string) {
  return (
    s
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?'
  );
}

function channelIcon(ch?: string) {
  if (ch === 'SMS') return Phone;
  if (ch === 'WHATSAPP') return MessageCircle;
  return Mail;
}

function channelBadge(ch?: string) {
  if (ch === 'SMS') return 'bg-sky-50 text-sky-700 border-sky-100';
  if (ch === 'WHATSAPP') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  return 'bg-brand-50 text-brand-700 border-brand-100';
}

export default function MessagesPage() {
  const toast = useToast();
  const { t } = useLocale();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission('VIEW_CANDIDATES');

  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [threadMeta, setThreadMeta] = useState<{ candidateId?: string | null; subject?: string } | null>(
    null,
  );
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatData, setNewChatData] = useState({
    to: '',
    subject: '',
    message: '',
    candidateId: '',
  });
  const [candidates, setCandidates] = useState<{ id: string; name: string; email: string }[]>([]);
  const [creating, setCreating] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingThread, setDeletingThread] = useState(false);
  const [replyChannel, setReplyChannel] = useState<Channel>('EMAIL');
  const [loadError, setLoadError] = useState('');
  const [composerOpen, setComposerOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const tourSteps: PageTourStep[] = useMemo(
    () => [
      {
        id: 'header',
        title: t('messages.tour.headerTitle'),
        body: t('messages.tour.headerBody'),
        target: '[data-tour="msg-header"]',
      },
      {
        id: 'stats',
        title: t('messages.tour.statsTitle'),
        body: t('messages.tour.statsBody'),
        target: '[data-tour="msg-stats"]',
      },
      {
        id: 'quick',
        title: t('messages.tour.quickTitle'),
        body: t('messages.tour.quickBody'),
        target: '[data-tour="msg-quick"]',
      },
      {
        id: 'workspace',
        title: t('messages.tour.workspaceTitle'),
        body: t('messages.tour.workspaceBody'),
        target: '[data-tour="msg-workspace"]',
      },
    ],
    [t],
  );

  const channelLabel = useCallback(
    (ch?: string) => {
      if (ch === 'SMS') return t('messages.channel.sms');
      if (ch === 'WHATSAPP') return t('messages.channel.whatsapp');
      return t('messages.channel.email');
    },
    [t],
  );

  const loadThreads = useCallback(async () => {
    setLoadingThreads(true);
    setLoadError('');
    try {
      const res = await fetch('/api/messages/threads', { credentials: 'include', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.loadFailed'));
      const list: ThreadSummary[] = Array.isArray(data?.threads) ? data.threads : [];
      setThreads(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t('messages.loadFailed'));
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  }, [t]);

  useEffect(() => {
    if (canView) void loadThreads();
    else setLoadingThreads(false);
  }, [canView, loadThreads]);

  useEffect(() => {
    if (!showNewChat) return;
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
  }, [showNewChat]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((thread) => {
      const ch = thread.lastMessage?.channel || 'EMAIL';
      if (channelFilter !== 'ALL' && ch !== channelFilter) return false;
      if (!q) return true;
      return (
        thread.subject.toLowerCase().includes(q) ||
        (thread.lastMessage?.fromName || '').toLowerCase().includes(q) ||
        (thread.lastMessage?.body || '').toLowerCase().includes(q)
      );
    });
  }, [threads, searchQuery, channelFilter]);

  useEffect(() => {
    if (!activeThreadId) {
      setMessages([]);
      setThreadMeta(null);
      return;
    }
    let cancelled = false;
    setLoadingMessages(true);
    fetch(`/api/messages/threads/${activeThreadId}`, { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.messages && Array.isArray(data.messages)) {
          setMessages(data.messages);
          setThreadMeta({ candidateId: data.candidateId, subject: data.subject });
          setThreads((prev) =>
            prev.map((thread) =>
              thread.id === activeThreadId ? { ...thread, unreadCount: 0 } : thread,
            ),
          );
          const last = data.messages[data.messages.length - 1];
          if (last?.channel === 'SMS' || last?.channel === 'WHATSAPP' || last?.channel === 'EMAIL') {
            setReplyChannel(last.channel);
          }
        } else {
          setMessages([]);
          setThreadMeta(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessages([]);
          setThreadMeta(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeThreadId]);

  const activeThread = threads.find((th) => th.id === activeThreadId);
  const linkedCandidateId = threadMeta?.candidateId || activeThread?.candidateId || null;

  const stats = useMemo(() => {
    const unread = threads.reduce((n, thread) => n + (thread.unreadCount || 0), 0);
    const sms = threads.filter((thread) => thread.lastMessage?.channel === 'SMS').length;
    const wa = threads.filter((thread) => thread.lastMessage?.channel === 'WHATSAPP').length;
    return { total: threads.length, unread, sms, wa };
  }, [threads]);

  const channelFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: t('messages.channel.all') },
      { value: 'EMAIL', label: t('messages.channel.email'), icon: <Mail className="w-3.5 h-3.5" /> },
      { value: 'SMS', label: t('messages.channel.sms'), icon: <Phone className="w-3.5 h-3.5" /> },
      {
        value: 'WHATSAPP',
        label: t('messages.channel.whatsapp'),
        icon: <MessageCircle className="w-3.5 h-3.5" />,
      },
    ],
    [t],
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

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !activeThreadId) return;

    const text = input.trim();
    if ((replyChannel === 'SMS' || replyChannel === 'WHATSAPP') && !linkedCandidateId) {
      toast.error(t('messages.toast.candidateRequired'), t('messages.toast.candidateRequiredDesc'));
      return;
    }

    setSending(true);
    try {
      let res: Response;
      if (replyChannel === 'SMS') {
        res = await fetch('/api/messages/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ candidateId: linkedCandidateId, message: text }),
        });
      } else if (replyChannel === 'WHATSAPP') {
        res = await fetch('/api/messages/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ candidateId: linkedCandidateId, message: text }),
        });
      } else {
        res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            threadId: activeThreadId,
            subject: activeThread?.subject,
            body: text,
          }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.toast.couldNotSend'));

      setInput('');
      toast.success(
        replyChannel === 'SMS'
          ? t('messages.toast.smsSent')
          : replyChannel === 'WHATSAPP'
            ? t('messages.toast.whatsappSent')
            : t('messages.toast.messageSent'),
        data.delivered === false ? t('messages.toast.deliveryPending') : undefined,
      );

      const newMessage: MessageItem = {
        id: data.message?.id || `tmp-${Date.now()}`,
        fromName: data.message?.fromName || t('messages.you'),
        fromEmail: data.message?.fromEmail || '',
        body: text,
        direction: 'OUTBOUND',
        status: data.message?.status || 'sent',
        isRead: true,
        sentAt: data.message?.sentAt || new Date().toISOString(),
        createdAt: data.message?.createdAt || new Date().toISOString(),
        channel: replyChannel,
        toPhone: data.message?.toPhone ?? null,
      };
      setMessages((prev) => [...prev, newMessage]);

      if (data.thread?.id && data.thread.id !== activeThreadId) {
        setActiveThreadId(data.thread.id);
      }
      void loadThreads();
    } catch (err) {
      toast.error(
        t('messages.toast.sendFailed'),
        err instanceof Error ? err.message : t('messages.toast.couldNotSend'),
      );
    } finally {
      setSending(false);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatData.to.trim() || !newChatData.message.trim()) {
      toast.error(t('messages.toast.missingFields'), t('messages.toast.missingFieldsDesc'));
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/messages/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          toEmail: newChatData.to.trim(),
          subject: newChatData.subject.trim() || t('messages.defaultSubject'),
          message: newChatData.message.trim(),
          candidateId: newChatData.candidateId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.toast.couldNotStart'));
      toast.success(t('messages.toast.started'));
      setShowNewChat(false);
      setNewChatData({ to: '', subject: '', message: '', candidateId: '' });
      if (data.thread) {
        setThreads((prev) => [data.thread, ...prev.filter((thread) => thread.id !== data.thread.id)]);
        setActiveThreadId(data.thread.id);
        setMobileView('chat');
      }
      void loadThreads();
    } catch (err) {
      toast.error(
        t('messages.toast.startFailed'),
        err instanceof Error ? err.message : t('messages.toast.couldNotStart'),
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteThread = async () => {
    if (!activeThreadId) return;
    setDeletingThread(true);
    try {
      const res = await fetch(`/api/messages/threads/${activeThreadId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.toast.couldNotDelete'));
      toast.success(t('messages.toast.deleted'));
      setThreads((prev) => prev.filter((thread) => thread.id !== activeThreadId));
      setActiveThreadId(null);
      setMessages([]);
      setShowDeleteConfirm(false);
      setMobileView('list');
    } catch (err) {
      toast.error(
        t('messages.toast.deleteFailed'),
        err instanceof Error ? err.message : t('messages.toast.couldNotDelete'),
      );
    } finally {
      setDeletingThread(false);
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
        <h2 className="text-lg font-bold text-stone-900">{t('messages.accessRestricted')}</h2>
        <p className="text-stone-500 text-sm max-w-sm">{t('messages.accessRestrictedDesc')}</p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour
        steps={tourSteps}
        storageKey="ats-messages-tour-seen-v1"
        buttonLabel={t('messages.tour.guide')}
      />

      <div data-tour="msg-header">
        <PageHeader icon={MessageCircle} title={t('messages.title')} subtitle={t('messages.subtitle')}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadThreads()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 text-sm font-semibold hover:border-brand-300 hover:bg-brand-50/50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingThreads ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </button>
            <button
              type="button"
              onClick={() => setShowNewChat(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
            >
              <Plus className="w-4 h-4" />
              {t('messages.newChat')}
            </button>
          </div>
        </PageHeader>
      </div>

      <div data-tour="msg-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: t('messages.stat.conversations'),
            value: stats.total,
            icon: Inbox,
            color: 'text-brand-600 bg-brand-50 border-brand-100',
          },
          {
            label: t('messages.stat.unread'),
            value: stats.unread,
            icon: Mail,
            color: 'text-amber-700 bg-amber-50 border-amber-100',
          },
          {
            label: t('messages.stat.sms'),
            value: stats.sms,
            icon: Phone,
            color: 'text-sky-700 bg-sky-50 border-sky-100',
          },
          {
            label: t('messages.stat.whatsapp'),
            value: stats.wa,
            icon: MessageCircle,
            color: 'text-emerald-700 bg-emerald-50 border-emerald-100',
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

      <div data-tour="msg-quick">
        <div className="flex items-center justify-between mb-2 px-1">
          <p className="text-sm font-semibold text-stone-700">{t('messages.quickSend')}</p>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            {composerOpen ? t('messages.hide') : t('messages.show')}
          </button>
        </div>
        {composerOpen && (
          <ChannelMessageComposer
            onSent={() => {
              void loadThreads();
            }}
          />
        )}
      </div>

      <div data-tour="msg-workspace" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] flex flex-col lg:flex-row min-h-[460px] lg:min-h-[560px]">
        <div
          className={`${
            mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
          } flex-col w-full lg:w-[340px] xl:w-[360px] border-b lg:border-b-0 lg:border-r border-stone-200`}
        >
          <div className="p-4 border-b border-stone-100 space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('messages.searchPlaceholder')}
                className="input-ats w-full !pl-10"
              />
            </div>
            <PremiumSelect
              value={channelFilter}
              onChange={setChannelFilter}
              options={channelFilterOptions}
            />
          </div>

          <div className="flex-1 overflow-y-auto max-h-[420px] lg:max-h-none">
            {loadingThreads ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-16 bg-stone-50 rounded-xl animate-pulse border border-stone-100" />
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <EmptyState
                icon={MessageCircle}
                message={
                  searchQuery || channelFilter !== 'ALL'
                    ? t('messages.empty.noMatch')
                    : t('messages.noConversations')
                }
                subMessage={
                  searchQuery || channelFilter !== 'ALL'
                    ? t('messages.empty.noMatchHint')
                    : t('messages.empty.hint')
                }
                action={
                  !searchQuery && channelFilter === 'ALL' ? (
                    <button
                      type="button"
                      onClick={() => setShowNewChat(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      {t('messages.newChat')}
                    </button>
                  ) : undefined
                }
              />
            ) : (
              filteredThreads.map((th) => {
                const ChIcon = channelIcon(th.lastMessage?.channel);
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(th.id);
                      setMobileView('chat');
                    }}
                    className={`w-full text-left px-4 py-3.5 border-b border-stone-100 transition-colors flex items-center gap-3 ${
                      activeThreadId === th.id
                        ? 'bg-brand-50/80 border-l-4 border-l-brand-600'
                        : 'hover:bg-stone-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                        activeThreadId === th.id
                          ? 'bg-brand-100 text-brand-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {getInitials(th.subject)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold text-sm truncate ${
                            th.unreadCount > 0 ? 'text-stone-900' : 'text-stone-700'
                          }`}
                        >
                          {th.subject}
                        </span>
                        {th.unreadCount > 0 && (
                          <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-stone-500 truncate mt-0.5">
                        {th.lastMessage?.direction === 'OUTBOUND' && (
                          <span className="text-brand-600">{t('messages.youPrefix')} </span>
                        )}
                        {th.lastMessage?.body ?? t('messages.noMessagesYet')}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${channelBadge(
                            th.lastMessage?.channel,
                          )}`}
                        >
                          <ChIcon className="w-2.5 h-2.5" />
                          {channelLabel(th.lastMessage?.channel)}
                        </span>
                        <span className="text-[10px] text-stone-400">
                          {th.lastMessageAt
                            ? formatDistanceToNow(new Date(th.lastMessageAt), { addSuffix: true })
                            : ''}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div
          className={`${
            mobileView === 'list' ? 'hidden lg:flex' : 'flex'
          } flex-col flex-1 min-w-0 bg-stone-50/40`}
        >
          <AnimatePresence mode="wait">
            {activeThread ? (
              <motion.div
                key={activeThread.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-full min-h-[460px]"
              >
                <div className="p-4 border-b border-stone-200 flex items-center gap-3 bg-white">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveThreadId(null);
                      setMobileView('list');
                    }}
                    className="lg:hidden p-2 rounded-lg text-stone-500 hover:bg-stone-100"
                    aria-label={t('inbox.back')}
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center font-bold text-sm text-brand-700 flex-shrink-0">
                    {getInitials(activeThread.subject)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-stone-900 truncate">{activeThread.subject}</h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mt-0.5">
                      <Users className="w-3 h-3" />
                      <span>
                        {activeThread.lastMessage?.fromName || t('messages.conversation')}
                      </span>
                      <span>·</span>
                      <span>
                        {t('messages.messageCount', { count: String(messages.length) })}
                      </span>
                      {linkedCandidateId && (
                        <Link
                          href={`/dashboard/candidates/${linkedCandidateId}`}
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                        >
                          {t('messages.profile')} <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center"
                    title={t('messages.deleteConversation')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[360px] lg:max-h-none">
                  {loadingMessages ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className="h-16 bg-white border border-stone-100 rounded-2xl w-2/3 animate-pulse" />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <EmptyState
                      icon={MessageCircle}
                      message={t('messages.empty.noMessages')}
                      subMessage={t('messages.empty.sendFirst')}
                    />
                  ) : (
                    <>
                      {messages.map((m, idx) => {
                        const isYou = m.direction === 'OUTBOUND';
                        const showDate =
                          idx === 0 ||
                          new Date(m.sentAt).toDateString() !==
                            new Date(messages[idx - 1].sentAt).toDateString();
                        return (
                          <div key={m.id}>
                            {showDate && (
                              <div className="flex justify-center my-3">
                                <span className="px-3 py-1 rounded-full bg-stone-200/80 text-stone-600 text-xs font-medium">
                                  {format(new Date(m.sentAt), 'EEEE, MMMM d')}
                                </span>
                              </div>
                            )}
                            <div className={`flex ${isYou ? 'justify-end' : 'justify-start'}`}>
                              <div
                                className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm border ${
                                  isYou
                                    ? 'bg-brand-600 text-white border-brand-600 rounded-br-md'
                                    : 'bg-white text-stone-900 border-stone-200 rounded-bl-md'
                                }`}
                              >
                                <div
                                  className={`flex items-center gap-2 mb-1 flex-wrap text-[11px] ${
                                    isYou ? 'text-white/75' : 'text-stone-400'
                                  }`}
                                >
                                  <span className="font-semibold">
                                    {isYou ? t('messages.you') : m.fromName}
                                  </span>
                                  {m.channel && (
                                    <span
                                      className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                                        isYou ? 'bg-white/20' : 'bg-stone-100 text-stone-600'
                                      }`}
                                    >
                                      {channelLabel(m.channel)}
                                    </span>
                                  )}
                                  <span>·</span>
                                  <span>{format(new Date(m.sentAt), 'h:mm a')}</span>
                                  {isYou && m.status === 'sent' && (
                                    <CheckCircle2 className="w-3 h-3 opacity-80" />
                                  )}
                                </div>
                                <p className="text-sm leading-relaxed whitespace-pre-wrap text-left">
                                  {m.body}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>

                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="p-4 border-t border-stone-200 bg-white space-y-2"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        { value: 'EMAIL' as const, label: t('messages.channel.email') },
                        { value: 'SMS' as const, label: t('messages.channel.sms') },
                        { value: 'WHATSAPP' as const, label: t('messages.channel.whatsapp') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setReplyChannel(opt.value)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          replyChannel === opt.value
                            ? 'bg-brand-600 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {(replyChannel === 'SMS' || replyChannel === 'WHATSAPP') && !linkedCandidateId && (
                      <span className="text-[11px] text-amber-700 font-medium">
                        {t('messages.noCandidateLinked')}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        replyChannel === 'SMS'
                          ? t('messages.placeholder.sms')
                          : replyChannel === 'WHATSAPP'
                            ? t('messages.placeholder.whatsapp')
                            : t('messages.placeholder.email')
                      }
                      disabled={sending}
                      className="input-ats flex-1"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || sending}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">{t('messages.button.send')}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex items-center justify-center p-8"
              >
                <EmptyState
                  icon={MessageCircle}
                  message={t('messages.selectConversation')}
                  subMessage={t('messages.empty.selectHint')}
                  action={
                    <button
                      type="button"
                      onClick={() => setShowNewChat(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      {t('messages.newChat')}
                    </button>
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showNewChat && (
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
                    <Plus className="w-4 h-4 text-brand-600" />
                  </div>
                  <div>
                    <h2 className="font-bold text-stone-900">{t('messages.startTitle')}</h2>
                    <p className="text-[11px] text-stone-500">{t('messages.startSubtitle')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewChat(false)}
                  className="p-1.5 rounded-lg hover:bg-stone-100"
                  aria-label={t('messages.close')}
                >
                  <X className="w-4 h-4 text-stone-500" />
                </button>
              </div>
              <form onSubmit={(e) => void handleCreateThread(e)} className="flex flex-col flex-1 min-h-0">
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('messages.candidateOptional')}
                    </label>
                    <PremiumSelect
                      value={newChatData.candidateId}
                      onChange={(id) => {
                        const c = candidates.find((x) => x.id === id);
                        setNewChatData((prev) => ({
                          ...prev,
                          candidateId: id,
                          to: c?.email || prev.to,
                          subject:
                            prev.subject ||
                            (c ? t('messages.conversationWith', { name: c.name }) : prev.subject),
                        }));
                      }}
                      options={candidateOptions}
                      allowEmpty
                      emptyLabel={t('messages.noCandidate')}
                      placeholder={t('messages.selectCandidate')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('messages.to')}
                    </label>
                    <input
                      type="email"
                      required
                      value={newChatData.to}
                      onChange={(e) => setNewChatData({ ...newChatData, to: e.target.value })}
                      placeholder={t('messages.toPlaceholder')}
                      className="input-ats w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('messages.subject')}
                    </label>
                    <input
                      type="text"
                      value={newChatData.subject}
                      onChange={(e) => setNewChatData({ ...newChatData, subject: e.target.value })}
                      placeholder={t('messages.subjectPlaceholder')}
                      className="input-ats w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      {t('messages.openingMessage')}
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={newChatData.message}
                      onChange={(e) => setNewChatData({ ...newChatData, message: e.target.value })}
                      placeholder={t('messages.openingPlaceholder')}
                      className="input-ats w-full resize-y min-h-[120px]"
                    />
                  </div>
                </div>
                <div className="flex-shrink-0 border-t border-stone-100 px-5 sm:px-6 py-4 flex gap-2 bg-stone-50/80">
                  <button
                    type="button"
                    onClick={() => setShowNewChat(false)}
                    className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {t('messages.startChat')}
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
          if (!deletingThread) setShowDeleteConfirm(false);
        }}
        onConfirm={() => void handleDeleteThread()}
        title={t('messages.deleteConfirmTitle')}
        description={t('messages.deleteConfirmDesc')}
        confirmLabel={t('messages.deleteForever')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deletingThread}
      />
    </PageShell>
  );
}
