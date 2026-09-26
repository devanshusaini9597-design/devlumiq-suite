'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { type FieldOptionKind } from '@/lib/candidate-field-options';
import { CandidateFieldWorkspace, FIELD_TABS } from '@/components/dashboard/CandidateFieldWorkspace';
import type { CandidateFieldOptions } from '@/lib/candidate-field-options';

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
  const activeTab = FIELD_TABS.find((t) => t.id === initialTab) ?? FIELD_TABS[0];
  const title = lockTab ? activeTab.manageTitle : 'Manage candidate fields';
  const description = lockTab
    ? activeTab.manageDescription
    : 'Customise sources, status labels, experience bands, positions, and quick-add skills used on the Add Candidate form.';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      zClassName="z-[110]"
    >
      <div className="space-y-4">
        <Link
          href={`/dashboard/skills?section=lists&tab=${lockTab ? initialTab : 'sources'}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          onClick={onClose}
        >
          <ExternalLink className="w-4 h-4" />
          Open full field library
        </Link>
        {open && (
          <CandidateFieldWorkspace
            initialTab={initialTab}
            lockTab={lockTab}
            onChange={onChange}
            compact
          />
        )}
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default CandidateFieldManager;
