'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Sparkles, RotateCcw, Pencil, Check, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import {
  type CandidateFieldOptions,
  type FieldOptionKind,
  STARTER_SETS,
  loadFieldOptions,
  saveFieldOptions,
  mergeFieldOptions,
  replaceWithStarters,
  formatExperienceBandLabel,
} from '@/lib/candidate-field-options';

type TabId = FieldOptionKind;

const TABS: { id: TabId; label: string; hint: string; manageTitle: string; manageDescription: string }[] = [
  {
    id: 'sources',
    label: 'Sources',
    hint: 'Where candidates come from',
    manageTitle: 'Manage sources',
    manageDescription: 'Add, edit, or remove sources used when adding candidates.',
  },
  {
    id: 'statuses',
    label: 'Status labels',
    hint: 'Pipeline stage display names (map to Applied, Screening, Interview, etc.)',
    manageTitle: 'Manage status labels',
    manageDescription: 'Customize pipeline stage labels shown across candidate views and forms.',
  },
  {
    id: 'experienceBands',
    label: 'Experience bands',
    hint: 'Filter ranges (e.g. 0-2, 10+)',
    manageTitle: 'Manage experience bands',
    manageDescription: 'Define experience ranges used in candidate filters (for example 0-2 or 10+).',
  },
  {
    id: 'positions',
    label: 'Positions',
    hint: 'Suggested titles when adding candidates',
    manageTitle: 'Manage positions',
    manageDescription: 'Maintain suggested job titles for the Add Candidate form.',
  },
  {
    id: 'skills',
    label: 'Skills',
    hint: 'Common skills you can quick-add on candidates',
    manageTitle: 'Manage skills',
    manageDescription: 'Maintain a reusable skill list for adding candidates quickly.',
  },
];

type Props = {
  open: boolean;
  onClose: () => void;
  onChange?: (options: CandidateFieldOptions) => void;
  initialTab?: FieldOptionKind;
  lockTab?: boolean;
};

export function CandidateFieldManager({
  open,
  onClose,
  onChange,
  initialTab = 'sources',
  lockTab = false,
}: Props) {
  const toast = useToast();
  const [tab, setTab] = useState<TabId>(initialTab);
  const [options, setOptions] = useState<CandidateFieldOptions>(() => loadFieldOptions());
  const [draft, setDraft] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setOptions(loadFieldOptions());
      setDraft('');
      setTab(initialTab);
      setEditingIndex(null);
      setEditValue('');
      setDeleteIndex(null);
      setReplaceConfirmOpen(false);
    }
  }, [open, initialTab]);

  const persist = (next: CandidateFieldOptions, successMessage?: string) => {
    setOptions(next);
    saveFieldOptions(next);
    onChange?.(next);
    if (successMessage) toast.success(successMessage);
  };

  const list = options[tab];
  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0];
  const title = lockTab ? activeTab.manageTitle : 'Manage candidate fields';
  const description = lockTab
    ? activeTab.manageDescription
    : 'Customize sources, status labels, experience bands, and positions used across forms and filters.';

  const displayItem = (item: string) =>
    tab === 'experienceBands' ? formatExperienceBandLabel(item) : item;

  const addItem = () => {
    const value = draft.trim();
    if (!value) {
      toast.error('Enter a value', 'Please type a label before adding.');
      return;
    }
    if (list.some((x) => x.toLowerCase() === value.toLowerCase())) {
      toast.error('Already exists', `"${value}" is already in this list.`);
      setDraft('');
      return;
    }
    persist({ ...options, [tab]: [...list, value] }, `"${value}" added.`);
    setDraft('');
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditValue(list[index]);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditValue('');
  };

  const saveEdit = () => {
    if (editingIndex === null) return;
    const value = editValue.trim();
    if (!value) {
      toast.error('Value required', 'Edited value cannot be empty.');
      return;
    }
    const duplicate = list.some(
      (x, i) => i !== editingIndex && x.toLowerCase() === value.toLowerCase(),
    );
    if (duplicate) {
      toast.error('Already exists', `"${value}" is already in this list.`);
      return;
    }
    const nextList = list.map((item, i) => (i === editingIndex ? value : item));
    persist({ ...options, [tab]: nextList }, `"${value}" updated.`);
    cancelEdit();
  };

  const confirmDelete = () => {
    if (deleteIndex === null) return;
    const removed = list[deleteIndex];
    persist(
      { ...options, [tab]: list.filter((_, i) => i !== deleteIndex) },
      `"${removed}" removed.`,
    );
    setDeleteIndex(null);
    if (editingIndex === deleteIndex) cancelEdit();
  };

  const loadStartersMerge = () => {
    persist(mergeFieldOptions(options, STARTER_SETS), 'Starter set merged into your list.');
  };

  const confirmReplace = () => {
    persist(replaceWithStarters(STARTER_SETS), 'Options replaced with the starter set.');
    setReplaceConfirmOpen(false);
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={title}
        description={description}
        size="lg"
        zClassName="z-[110]"
      >
        <div className="space-y-5">
          {!lockTab && (
            <div className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setDraft('');
                    cancelEdit();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold border-2 transition-all ${
                    tab === t.id
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <p className="text-sm text-stone-500">{activeTab.hint}</p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadStartersMerge}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border-2 border-brand-200 bg-brand-50/60 text-brand-700 hover:bg-brand-50 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Load starter set
            </button>
            <button
              type="button"
              onClick={() => setReplaceConfirmOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border-2 border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors"
              title="Replace current options with starters"
            >
              <RotateCcw className="w-4 h-4" />
              Replace with starters
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder={
                tab === 'experienceBands'
                  ? 'e.g. 0-2 or 10+'
                  : tab === 'statuses'
                    ? 'e.g. Screening'
                    : tab === 'positions'
                      ? 'e.g. Product Manager'
                      : tab === 'skills'
                        ? 'e.g. TypeScript'
                        : 'e.g. LinkedIn'
              }
              className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none"
            />
            <button
              type="button"
              onClick={addItem}
              disabled={!draft.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          <ul className="max-h-64 overflow-y-auto divide-y divide-stone-100 rounded-xl border border-stone-200 bg-stone-50/40">
            {list.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-stone-500">
                No options yet. Add one or load the starter set.
              </li>
            ) : (
              list.map((item, index) => (
                <li
                  key={`${item}-${index}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/80"
                >
                  {editingIndex === index ? (
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEdit();
                          }
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-brand-300 bg-white text-sm focus:ring-2 focus:ring-brand-500/20 outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                        title="Save"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="p-2 rounded-lg text-stone-400 hover:bg-stone-100"
                        title="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-stone-800 truncate">
                        {displayItem(item)}
                        {tab === 'experienceBands' && item !== displayItem(item) ? (
                          <span className="ml-2 text-xs text-stone-400 font-mono">{item}</span>
                        ) : null}
                      </span>
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(index)}
                          className="p-2 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteIndex(index)}
                          className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))
            )}
          </ul>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-all text-sm"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteIndex !== null}
        onClose={() => setDeleteIndex(null)}
        onConfirm={confirmDelete}
        title="Delete this option?"
        description={
          deleteIndex !== null
            ? `"${displayItem(list[deleteIndex])}" will be removed from ${activeTab.label.toLowerCase()}. This does not change existing candidate records.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        zClassName="z-[120]"
      />

      <ConfirmModal
        open={replaceConfirmOpen}
        onClose={() => setReplaceConfirmOpen(false)}
        onConfirm={confirmReplace}
        title="Replace with starter set?"
        description="All current options in this list will be replaced with the starter set. Custom entries will be removed."
        confirmLabel="Replace"
        cancelLabel="Cancel"
        variant="primary"
        zClassName="z-[120]"
      />
    </>
  );
}

export default CandidateFieldManager;
