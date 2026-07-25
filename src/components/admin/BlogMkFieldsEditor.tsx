'use client';

export type BlogMkFormFields = {
  titleMk: string;
  excerptMk: string;
  contentMk: string;
  categoryMk: string;
  readTimeMk: string;
};

export const EMPTY_BLOG_MK: BlogMkFormFields = {
  titleMk: '',
  excerptMk: '',
  contentMk: '',
  categoryMk: '',
  readTimeMk: '',
};

type Props = {
  values: BlogMkFormFields;
  onChange: (field: keyof BlogMkFormFields, value: string) => void;
};

export function BlogMkFieldsEditor({ values, onChange }: Props) {
  return (
    <div className="bg-white rounded-2xl border border-violet-100 shadow-sm p-6 space-y-5">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-violet-600">Macedonian (MK)</span>
        <span className="text-xs text-slate-400">— optional; shown when visitors switch to MK</span>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
          Title (MK)
        </label>
        <input
          value={values.titleMk}
          onChange={(e) => onChange('titleMk', e.target.value)}
          placeholder="Наслов на македонски…"
          className="w-full text-xl font-bold text-slate-900 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
          Excerpt (MK)
        </label>
        <textarea
          value={values.excerptMk}
          onChange={(e) => onChange('excerptMk', e.target.value)}
          placeholder="Краток опис…"
          rows={2}
          className="w-full text-slate-700 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-500 resize-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
          Content (MK) <span className="normal-case font-normal text-slate-300">(HTML supported)</span>
        </label>
        <textarea
          value={values.contentMk}
          onChange={(e) => onChange('contentMk', e.target.value)}
          placeholder="Содржина на македонски…"
          rows={16}
          className="w-full text-sm text-slate-700 font-mono border border-slate-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-violet-500 resize-y bg-slate-50"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Category (MK)
          </label>
          <input
            value={values.categoryMk}
            onChange={(e) => onChange('categoryMk', e.target.value)}
            placeholder="Водичи"
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Read Time (MK)
          </label>
          <input
            value={values.readTimeMk}
            onChange={(e) => onChange('readTimeMk', e.target.value)}
            placeholder="5 мин читање"
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
      </div>
    </div>
  );
}
