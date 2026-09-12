/**
 * Team Comments — enterprise collaboration on candidates
 * Live thread, @mentions from org users, polling, guided tour.
 */
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Send, AtSign, Users, Trash2, Loader2, RefreshCw,
  Hash,
} from 'lucide-react';
import { CandidateSelector } from '@/components/ui/CandidateSelector';
import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import { formatDistanceToNow } from 'date-fns';

interface Comment {
  id: string;
  candidateId: string;
  authorName: string;
  body: string;
  createdAt: string;
  mentions: string[];
}

interface Candidate {
  id: string;
  name: string;
  email: string;
  position?: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  handle: string;
}

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Team Comments',
    body: 'Collaborate on a candidate in one shared thread. Mentions, live refresh, and clear audit of who said what.',
  },
  {
    id: 'candidate',
    title: 'Select a candidate',
    body: 'Pick whose file you are discussing. Comments load for that person only.',
    target: '[data-tour="comments-candidate"]',
  },
  {
    id: 'team',
    title: 'Mention teammates',
    body: 'Type @ to mention a teammate. Handles come from your organization roster when available.',
    target: '[data-tour="comments-team"]',
  },
  {
    id: 'compose',
    title: 'Write a comment',
    body: 'Add context, decisions, or follow-ups. Press Enter to post, or Shift+Enter for a new line in the box.',
    target: '[data-tour="comments-compose"]',
  },
  {
    id: 'thread',
    title: 'Conversation thread',
    body: 'Newest comments appear first. Delete yours when needed. The thread refreshes automatically every few seconds.',
    target: '[data-tour="comments-thread"]',
  },
];

function toHandle(name: string, email?: string) {
  const base = (name || email || 'user')
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 20);
  return base || 'user';
}

export default function TeamCommentsPage() {
  const toast = useToast();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [authorName, setAuthorName] = useState('Recruiter');
  const [newComment, setNewComment] = useState('');
  const [mentionSearch, setMentionSearch] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; commentId: string } | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const fetchComments = useCallback(async (candidateId: string, silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch(`/api/candidates/${candidateId}/comments`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        // Never wipe the thread on a failed refresh
        if (!silent) toast.error('Could not load comments');
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data.comments) ? data.comments : [];
      setComments(
        list.map((c: Comment) => ({
          ...c,
          mentions: Array.isArray(c.mentions) ? c.mentions : [],
          createdAt: c.createdAt || new Date().toISOString(),
        })),
      );
      setLastRefreshed(new Date());
    } catch {
      if (!silent) toast.error('Could not load comments');
    } finally {
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [cRes, sRes, uRes] = await Promise.all([
          fetch('/api/candidates?limit=200', { credentials: 'include' }),
          fetch('/api/auth/session', { credentials: 'include' }),
          fetch('/api/users', { credentials: 'include' }),
        ]);
        const cData = await cRes.json();
        const list: Candidate[] = cData.candidates || [];
        setCandidates(list);
        if (list[0]) setSelectedCandidate(list[0]);

        if (sRes.ok) {
          const s = await sRes.json();
          const name = s?.user?.name || s?.name;
          if (name) setAuthorName(name);
        }

        if (uRes.ok) {
          const uData = await uRes.json();
          const users = (uData.users || [])
            .filter((u: { isActive?: boolean }) => u.isActive !== false)
            .map((u: { id: string; name: string; email: string }) => ({
              id: u.id,
              name: u.name,
              email: u.email,
              handle: toHandle(u.name, u.email),
            }));
          setTeam(users);
        }
      } catch {
        toast.error('Failed to load collaboration workspace');
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  useEffect(() => {
    if (!selectedCandidate) return;
    void fetchComments(selectedCandidate.id);
    const id = setInterval(() => fetchComments(selectedCandidate.id, true), 12000);
    return () => clearInterval(id);
  }, [selectedCandidate, fetchComments]);

  /** Mention pool: org users, else handles derived from prior comment authors */
  const mentionPool = useMemo(() => {
    if (team.length > 0) return team;
    const fromComments = Array.from(
      new Map(
        comments.map((c) => {
          const handle = toHandle(c.authorName);
          return [handle, { id: handle, name: c.authorName, email: '', handle }];
        }),
      ).values(),
    );
    if (fromComments.length > 0) return fromComments;
    return [
      { id: '1', name: authorName, email: '', handle: toHandle(authorName) },
    ];
  }, [team, comments, authorName]);

  const filteredMembers = mentionPool.filter(
    (m) =>
      m.handle.includes(mentionSearch.toLowerCase()) ||
      m.name.toLowerCase().includes(mentionSearch.toLowerCase()),
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const cursor = e.target.selectionStart || 0;
    setNewComment(value);
    setCursorPosition(cursor);

    const beforeCursor = value.slice(0, cursor);
    const atIndex = beforeCursor.lastIndexOf('@');
    if (atIndex !== -1 && atIndex === beforeCursor.length - 1) {
      setShowMentions(true);
      setMentionSearch('');
    } else if (atIndex !== -1 && !beforeCursor.slice(atIndex).includes(' ') && !beforeCursor.slice(atIndex).includes('\n')) {
      setShowMentions(true);
      setMentionSearch(beforeCursor.slice(atIndex + 1));
    } else {
      setShowMentions(false);
    }
  };

  const insertMention = (username: string) => {
    const beforeCursor = newComment.slice(0, cursorPosition);
    const atIndex = beforeCursor.lastIndexOf('@');
    const beforeMention = newComment.slice(0, atIndex);
    const afterCursor = newComment.slice(cursorPosition);
    const next = `${beforeMention}@${username} ${afterCursor}`;
    setNewComment(next);
    setShowMentions(false);
    setTimeout(() => {
      inputRef.current?.focus();
      const pos = atIndex + username.length + 2;
      inputRef.current?.setSelectionRange(pos, pos);
    }, 0);
  };

  const submitComment = async () => {
    if (!newComment.trim() || !selectedCandidate) return;
    setSubmitting(true);
    const body = newComment.trim();
    const mentions = body.match(/@(\w+)/g)?.map((m) => m.slice(1)) || [];
    const optimistic: Comment = {
      id: `temp-${Date.now()}`,
      candidateId: selectedCandidate.id,
      authorName,
      body,
      createdAt: new Date().toISOString(),
      mentions,
    };
    setComments((prev) => [optimistic, ...prev]);
    setNewComment('');
    setShowMentions(false);
    try {
      const res = await fetch(`/api/candidates/${selectedCandidate.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          authorName,
          body,
          mentions,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== optimistic.id));
        setNewComment(body);
        toast.error(data.error || 'Failed to post comment');
        return;
      }
      // Replace optimistic row with server record, then hard-refresh for consistency
      setComments((prev) => [data, ...prev.filter((c) => c.id !== optimistic.id && c.id !== data.id)]);
      toast.success('Comment posted');
      await fetchComments(selectedCandidate.id, true);
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== optimistic.id));
      setNewComment(body);
      toast.error('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!selectedCandidate) return;
    try {
      const res = await fetch(
        `/api/candidates/${selectedCandidate.id}/comments?commentId=${commentId}`,
        { method: 'DELETE', credentials: 'include' },
      );
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        toast.success('Comment removed');
      } else {
        toast.error('Could not delete comment');
      }
    } catch {
      toast.error('Could not delete comment');
    }
  };

  const renderCommentBody = (body: string) => {
    const parts = body.split(/(@\w+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return (
          <span
            key={i}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-brand-50 text-brand-700 border border-brand-100 rounded-md font-semibold text-sm"
          >
            <AtSign className="w-3 h-3" />
            {part.slice(1)}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 w-full min-w-0">
      <PageTour steps={TOUR_STEPS} storageKey="ats-comments-tour-seen-v1" />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
          <MessageSquare className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight break-words">Team Comments</h1>
          <p className="text-sm text-stone-500 break-words">
            Shared hiring notes with @mentions · live refresh
          </p>
        </div>
        {lastRefreshed && (
          <span className="text-[11px] text-stone-400 font-medium tabular-nums">
            Updated {lastRefreshed.toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0 items-start">
        <aside className="lg:col-span-4 space-y-3 min-w-0 lg:sticky lg:top-4">
          <div data-tour="comments-candidate" className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm space-y-2.5">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-600" /> Candidate
            </h3>
            <CandidateSelector
              candidates={candidates}
              selected={selectedCandidate}
              onSelect={(c) => setSelectedCandidate(c as Candidate)}
              subtitle="position"
            />
          </div>

          <div data-tour="comments-team" className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm">
            <h3 className="font-bold text-stone-900 text-sm mb-1">Teammates</h3>
            <p className="text-xs text-stone-500 mb-3 break-words">Type @ in the composer to mention</p>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {mentionPool.slice(0, 24).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setNewComment((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${m.handle} `);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-stone-50 border border-stone-200 text-stone-700 rounded-lg text-xs font-medium hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <AtSign className="w-3 h-3 text-brand-600" />
                  {m.handle}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-brand-100 bg-brand-50/40 text-xs text-stone-600 flex items-start gap-2">
            <Hash className="w-3.5 h-3.5 text-brand-600 flex-shrink-0 mt-0.5" />
            <p className="break-words">
              Posting as <span className="font-semibold text-stone-800">{authorName}</span>. Keep notes factual for audit and handoff.
            </p>
          </div>
        </aside>

        <section className="lg:col-span-8 min-w-0">
          <div className="rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2 bg-stone-50/70">
              <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2 min-w-0">
                <MessageSquare className="w-4 h-4 text-brand-600 flex-shrink-0" />
                <span className="break-words">
                  Thread{selectedCandidate ? ` · ${selectedCandidate.name}` : ''}
                </span>
                <span className="text-xs font-semibold text-stone-400 tabular-nums">({comments.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => selectedCandidate && fetchComments(selectedCandidate.id)}
                disabled={!selectedCandidate || refreshing}
                className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-brand-700 disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            <div data-tour="comments-compose" className="p-4 border-b border-stone-100 relative">
              <div className="flex gap-2 items-end">
                <div className="flex-1 relative min-w-0">
                  <textarea
                    ref={inputRef}
                    value={newComment}
                    onChange={handleInputChange}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !showMentions) {
                        e.preventDefault();
                        void submitComment();
                      }
                    }}
                    rows={3}
                    placeholder="Add a hiring note… Use @ to mention a teammate"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 caret-brand-600 placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none resize-y cursor-text"
                  />
                  <AtSign className="absolute right-3 top-3 w-4 h-4 text-stone-400 pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={() => void submitComment()}
                  disabled={submitting || !newComment.trim() || !selectedCandidate}
                  className="px-4 py-2.5 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-semibold text-sm hover:from-brand-700 hover:to-teal-700 transition-colors disabled:opacity-50 flex items-center justify-center min-w-[48px] shadow-md shadow-brand-500/20"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>

              {showMentions && filteredMembers.length > 0 && (
                <div className="absolute left-4 right-16 bottom-full mb-1 rounded-xl border border-stone-200 bg-white shadow-lg z-20 py-1 max-h-48 overflow-y-auto">
                  {filteredMembers.slice(0, 8).map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => insertMention(member.handle)}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-brand-50/60 flex items-center gap-2 min-w-0"
                    >
                      <div className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {(member.name || member.handle)[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-800 break-words">@{member.handle}</p>
                        <p className="text-[11px] text-stone-500 break-words">{member.name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div data-tour="comments-thread" className="p-4 space-y-3 min-h-[280px] max-h-[min(60vh,560px)] overflow-y-auto">
              <AnimatePresence mode="popLayout">
                {comments.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12 px-4">
                    <MessageSquare className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                    <p className="text-stone-700 font-semibold">No comments yet</p>
                    <p className="text-sm text-stone-500 mt-1 break-words">Start the thread with context for the hiring team.</p>
                  </motion.div>
                ) : (
                  comments.map((comment) => (
                    <motion.div
                      key={comment.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="p-3.5 rounded-xl bg-stone-50/80 border border-stone-100 min-w-0"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center font-bold text-brand-700 text-sm flex-shrink-0">
                          {comment.authorName?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-semibold text-stone-900 text-sm break-words">{comment.authorName}</span>
                            <span className="text-[11px] text-stone-400">
                              {(() => {
                                try {
                                  const d = new Date(comment.createdAt);
                                  if (Number.isNaN(d.getTime())) return '—';
                                  return formatDistanceToNow(d, { addSuffix: true });
                                } catch {
                                  return '—';
                                }
                              })()}
                            </span>
                          </div>
                          <p className="text-sm text-stone-700 leading-relaxed break-words whitespace-pre-wrap">
                            {renderCommentBody(comment.body)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm({ open: true, commentId: comment.id })}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={!!deleteConfirm?.open}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => {
          if (deleteConfirm?.commentId) void deleteComment(deleteConfirm.commentId);
          setDeleteConfirm(null);
        }}
        title="Delete comment"
        description="Remove this note from the candidate thread? This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
      />
    </motion.div>
  );
}
