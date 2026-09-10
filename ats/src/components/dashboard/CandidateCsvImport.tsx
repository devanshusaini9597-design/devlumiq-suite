'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle,
  Loader2, ArrowRight, SkipForward, X, RotateCcw, Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import {
  CANDIDATE_IMPORT_FIELDS,
  parseCsvText,
  autoMapHeaders,
  fileToCsvText,
  isSpreadsheetFileName,
  loadCandidateImportDraft,
  saveCandidateImportDraft,
  clearCandidateImportDraft,
  type ColumnMapping,
  type CandidateImportFieldKey,
  type CandidateImportDraft,
} from '@/lib/csv-import';

type Step = 'upload' | 'map' | 'preview' | 'done';

interface JobOption {
  id: string;
  title: string;
}

interface PreviewResult {
  headers: string[];
  suggestedMapping: ColumnMapping;
  mapping: ColumnMapping;
  totalRows: number;
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  createCount: number;
  errors: Array<{ rowNumber: number; email?: string; field?: string; message: string }>;
  duplicates: Array<{ rowNumber: number; email: string; existingId: string; existingName: string }>;
  sample: Array<{ name: string; email: string; phone?: string; currentTitle?: string }>;
}

interface ImportResult {
  created: number;
  skippedDuplicates: number;
  failed: number;
  errors: Array<{ rowNumber: number; email?: string; message: string }>;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

const ACCEPT =
  '.xlsx,.xls,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain';

export function CandidateCsvImport({ open, onClose, onImported }: Props) {
  const toast = useToast();
  const [step, setStep] = useState<Step>('upload');
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [jobId, setJobId] = useState<string>('');
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [draftOffer, setDraftOffer] = useState<CandidateImportDraft | null>(null);
  const [replaceDraftOpen, setReplaceDraftOpen] = useState(false);
  const pendingFileRef = useRef<File | null>(null);
  const persistEnabled = useRef(false);

  const reset = useCallback((opts?: { keepDraftOffer?: boolean }) => {
    setStep('upload');
    setCsvText('');
    setFileName('');
    setHeaders([]);
    setMapping({});
    setJobId('');
    setSkipDuplicates(true);
    setBusy(false);
    setPreview(null);
    setResult(null);
    persistEnabled.current = false;
    if (!opts?.keepDraftOffer) {
      setDraftOffer(loadCandidateImportDraft());
    }
  }, []);

  useEffect(() => {
    if (!open) {
      reset({ keepDraftOffer: true });
      setDraftOffer(null);
      setReplaceDraftOpen(false);
      pendingFileRef.current = null;
      return;
    }
    setDraftOffer(loadCandidateImportDraft());
    fetch('/api/jobs', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = data?.jobs ?? data ?? [];
        setJobs(
          (Array.isArray(list) ? list : [])
            .filter((j: { status?: string }) => j.status !== 'Closed')
            .map((j: { id: string; title: string }) => ({
              id: j.id,
              title: j.title,
            })),
        );
      })
      .catch(() => setJobs([]));
  }, [open, reset]);

  // Persist draft while mapping / previewing
  useEffect(() => {
    if (!open || !persistEnabled.current || !csvText || !fileName) return;
    if (step === 'done' || step === 'upload') return;
    saveCandidateImportDraft({
      fileName,
      csvText,
      mapping,
      jobId,
      skipDuplicates,
    });
  }, [open, csvText, fileName, mapping, jobId, skipDuplicates, step]);

  const applyParsedFile = useCallback((name: string, text: string) => {
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      toast.error('Empty file', 'No headers or data rows found');
      return;
    }
    const nextMapping = autoMapHeaders(parsed.headers);
    setCsvText(text);
    setFileName(name);
    setHeaders(parsed.headers);
    setMapping(nextMapping);
    setPreview(null);
    setResult(null);
    persistEnabled.current = true;
    setDraftOffer(null);
    saveCandidateImportDraft({
      fileName: name,
      csvText: text,
      mapping: nextMapping,
      jobId,
      skipDuplicates,
    });
    setStep('map');
  }, [toast, jobId, skipDuplicates]);

  const processFile = useCallback(async (file: File) => {
    if (!isSpreadsheetFileName(file.name) && file.type !== 'text/csv' && file.type !== 'text/plain') {
      toast.error('Invalid file', 'Please upload an Excel (.xlsx, .xls) or CSV (.csv, .txt) file');
      return;
    }
    setBusy(true);
    try {
      const text = await fileToCsvText(file);
      applyParsedFile(file.name, text);
    } catch (err) {
      toast.error(
        'Could not read file',
        err instanceof Error ? err.message : 'Please try a different file',
      );
    } finally {
      setBusy(false);
    }
  }, [applyParsedFile, toast]);

  const handleFile = async (file: File) => {
    const existing = loadCandidateImportDraft();
    if (existing && existing.csvText) {
      pendingFileRef.current = file;
      setReplaceDraftOpen(true);
      return;
    }
    await processFile(file);
  };

  const confirmReplaceDraft = () => {
    const file = pendingFileRef.current;
    pendingFileRef.current = null;
    setReplaceDraftOpen(false);
    clearCandidateImportDraft();
    setDraftOffer(null);
    if (file) void processFile(file);
  };

  const resumeDraft = () => {
    const draft = draftOffer ?? loadCandidateImportDraft();
    if (!draft) return;
    const parsed = parseCsvText(draft.csvText);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      toast.error('Draft invalid', 'The saved draft has no usable rows. Please upload a new file.');
      clearCandidateImportDraft();
      setDraftOffer(null);
      return;
    }
    setCsvText(draft.csvText);
    setFileName(draft.fileName);
    setHeaders(parsed.headers);
    setMapping(draft.mapping ?? autoMapHeaders(parsed.headers));
    setJobId(draft.jobId ?? '');
    setSkipDuplicates(draft.skipDuplicates !== false);
    setPreview(null);
    setResult(null);
    persistEnabled.current = true;
    setDraftOffer(null);
    setStep('map');
    toast.success('Draft restored', `Resumed "${draft.fileName}"`);
  };

  const discardDraft = () => {
    clearCandidateImportDraft();
    setDraftOffer(null);
    toast.success('Draft discarded', 'You can upload a new file');
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const mappingComplete = Boolean(mapping.name && mapping.email);

  const runPreview = async (overrideMapping?: ColumnMapping) => {
    const activeMapping = overrideMapping ?? mapping;
    if (!activeMapping.name || !activeMapping.email) {
      const missing: string[] = [];
      if (!activeMapping.name) missing.push('Full name');
      if (!activeMapping.email) missing.push('Email');
      toast.error(
        'Mapping required',
        `Map at least ${missing.join(' and ')} before continuing`,
      );
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/candidates/bulk-import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'preview',
          csvText,
          mapping: activeMapping,
          jobId: jobId || null,
          skipDuplicates,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Preview failed', data.error ?? 'Could not validate the file');
        return;
      }
      setPreview(data as PreviewResult);
      setStep('preview');
    } finally {
      setBusy(false);
    }
  };

  const skipMapping = () => {
    const auto = autoMapHeaders(headers);
    setMapping(auto);
    void runPreview(auto);
  };

  const runImport = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/candidates/bulk-import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'import',
          csvText,
          mapping,
          jobId: jobId || null,
          skipDuplicates,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Import failed', data.error ?? 'Could not import candidates');
        return;
      }
      clearCandidateImportDraft();
      persistEnabled.current = false;
      setDraftOffer(null);
      setResult({
        created: data.created ?? 0,
        skippedDuplicates: data.skippedDuplicates ?? 0,
        failed: data.failed ?? 0,
        errors: data.errors ?? [],
      });
      setStep('done');
      if ((data.created ?? 0) > 0) {
        toast.success('Import complete', `Created ${data.created} candidate(s)`);
        onImported();
      } else {
        toast.error('Nothing imported', 'No new candidates were created');
      }
    } finally {
      setBusy(false);
    }
  };

  const unmappedHeaders = useMemo(
    () => headers.filter((h) => !Object.values(mapping).includes(h)),
    [headers, mapping],
  );

  const downloadErrors = () => {
    const rows = result?.errors ?? preview?.errors ?? [];
    if (!rows.length) return;
    const csv = [
      'rowNumber,email,message',
      ...rows.map((e) => `${e.rowNumber},"${(e.email ?? '').replace(/"/g, '""')}","${e.message.replace(/"/g, '""')}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'import-errors.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const draftSavedLabel = draftOffer?.savedAt
    ? new Date(draftOffer.savedAt).toLocaleString()
    : null;

  return (
    <>
      <Modal
        open={open}
        onClose={() => { if (!busy) onClose(); }}
        title="Import candidates"
        description="Follow three simple steps: upload your file, confirm column matching, then review and import."
        size="xl"
      >
        <div className="space-y-5">
          {/* Steps */}
          <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            {(['upload', 'map', 'preview', 'done'] as Step[]).map((s, i) => (
              <li
                key={s}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                  step === s ? 'bg-brand-50 text-brand-700' : 'bg-stone-50'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white border border-stone-200 flex items-center justify-center text-[10px]">
                  {i + 1}
                </span>
                {s === 'upload'
                  ? '1. Upload file'
                  : s === 'map'
                    ? '2. Match columns'
                    : s === 'preview'
                      ? '3. Review'
                      : '4. Complete'}
              </li>
            ))}
          </ol>

          {step === 'upload' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                <p className="text-sm font-semibold text-stone-900">New to imports?</p>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Download the sample template, fill in your candidates (at least Name and Email), then upload the file here.
                  We will help you match columns before anything is saved.
                </p>
              </div>
              {draftOffer && (
                <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50/80 to-teal-50/40 p-4">
                  <p className="text-sm font-semibold text-stone-900">Unfinished import found</p>
                  <p className="text-xs text-stone-600 mt-1">
                    {draftOffer.fileName}
                    {draftSavedLabel ? ` · saved ${draftSavedLabel}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      onClick={resumeDraft}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Continue where I left off
                    </button>
                    <button
                      type="button"
                      onClick={discardDraft}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Start fresh
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-stone-200 bg-white p-4">
                <p className="text-sm font-semibold text-stone-900">Columns you can import</p>
                <p className="text-xs text-stone-500 mt-0.5 mb-3">
                  Your spreadsheet can include any of these. Name and Email are required.
                </p>
                <ul className="flex flex-wrap gap-2">
                  {CANDIDATE_IMPORT_FIELDS.map((field) => (
                    <li
                      key={field.key}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        field.required
                          ? 'bg-brand-50 border-brand-200 text-brand-800'
                          : 'bg-stone-50 border-stone-200 text-stone-600'
                      }`}
                    >
                      {field.label}
                      {field.required && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-brand-600">
                          Required
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                className="border-2 border-dashed border-stone-200 rounded-2xl p-10 text-center bg-stone-50/60 hover:border-brand-300 hover:bg-brand-50/30 transition-colors"
              >
                <Upload className="w-10 h-10 text-stone-400 mx-auto mb-3" />
                <p className="text-sm font-semibold text-stone-800">Drop your spreadsheet here</p>
                <p className="text-xs text-stone-500 mt-1">
                  Accepted formats: Excel (.xlsx) or CSV (.csv, .txt). For Excel, the first sheet is used.
                  <span className="block text-stone-400 mt-0.5">
                    Tip: if you have a classic .xls file, save it as .xlsx or CSV first.
                  </span>
                </p>
                <label className="inline-flex mt-4 cursor-pointer">
                  <span className={`px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
                    {busy ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Reading file…
                      </span>
                    ) : (
                      'Browse files'
                    )}
                  </span>
                  <input
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void handleFile(f);
                    }}
                  />
                </label>
              </div>
              <a
                href="/api/candidates/bulk-import"
                className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-800"
              >
                <Download className="w-4 h-4" />
                Download sample template (CSV)
              </a>
            </div>
          )}

          {step === 'map' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs text-stone-600 leading-relaxed">
                Match each system field to a column from your file. Required: Full name and Email.
                If your headers already look right, use <span className="font-semibold text-stone-800">Use automatic matching</span>.
              </div>
              <div className="flex items-center gap-2 text-sm text-stone-600">
                <FileSpreadsheet className="w-4 h-4 text-brand-600" />
                <span className="font-medium text-stone-900">{fileName}</span>
                <button
                  type="button"
                  className="text-xs text-stone-500 underline ml-auto"
                  onClick={() => {
                    persistEnabled.current = false;
                    setStep('upload');
                    setCsvText('');
                    setFileName('');
                    setHeaders([]);
                    setMapping({});
                    setPreview(null);
                    setDraftOffer(loadCandidateImportDraft());
                  }}
                >
                  Choose a different file
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                {CANDIDATE_IMPORT_FIELDS.map((field) => (
                  <label key={field.key} className="block text-sm">
                    <span className="text-stone-600 font-medium inline-flex items-center gap-1.5">
                      {field.label}
                      {field.required && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-brand-600 bg-brand-50 border border-brand-100 px-1.5 py-0.5 rounded">
                          Required
                        </span>
                      )}
                    </span>
                    <select
                      value={mapping[field.key as CandidateImportFieldKey] ?? ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        setMapping((prev) => {
                          const next = { ...prev };
                          if (!value) {
                            delete next[field.key as CandidateImportFieldKey];
                          } else {
                            (Object.keys(next) as CandidateImportFieldKey[]).forEach((k) => {
                              if (next[k] === value) delete next[k];
                            });
                            next[field.key as CandidateImportFieldKey] = value;
                          }
                          return next;
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                    >
                      <option value="">— skip —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>

              {unmappedHeaders.length > 0 && (
                <p className="text-xs text-stone-500">
                  Unmapped columns (ignored): {unmappedHeaders.join(', ')}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className="text-stone-600 font-medium">Apply all to job (optional)</span>
                  <select
                    value={jobId}
                    onChange={(e) => setJobId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">No application / use row job title</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>{j.title}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-start gap-2 mt-6 text-sm text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="mt-0.5 rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    Skip duplicates (match by email in your org)
                    <span className="block text-xs text-stone-500 mt-0.5">Recommended — existing candidates are not modified</span>
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={skipMapping}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-200 bg-brand-50 text-brand-800 text-sm font-semibold hover:bg-brand-100 disabled:opacity-50"
                >
                  <SkipForward className="w-4 h-4" />
                  Use automatic matching
                </button>
                <button
                  type="button"
                  disabled={!mappingComplete || busy}
                  onClick={() => void runPreview()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Continue to review
                </button>
              </div>
            </div>
          )}

          {step === 'preview' && preview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Rows" value={preview.totalRows} />
                <Stat label="Ready to create" value={preview.createCount} tone="good" />
                <Stat label="Duplicates" value={preview.duplicateCount} tone="warn" />
                <Stat label="Validation errors" value={preview.errorCount} tone="bad" />
              </div>

              {preview.sample.length > 0 && (
                <div className="rounded-xl border border-stone-200 overflow-hidden">
                  <div className="px-3 py-2 bg-stone-50 text-xs font-semibold text-stone-600">Sample (first 5)</div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-stone-500 border-b border-stone-100">
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Email</th>
                        <th className="px-3 py-2">Title</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.sample.map((r) => (
                        <tr key={r.email} className="border-b border-stone-50">
                          <td className="px-3 py-2 font-medium text-stone-800">{r.name}</td>
                          <td className="px-3 py-2 text-stone-600">{r.email}</td>
                          <td className="px-3 py-2 text-stone-500">{r.currentTitle || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(preview.errors.length > 0 || preview.duplicates.length > 0) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 max-h-40 overflow-y-auto text-xs space-y-1">
                  {preview.errors.slice(0, 20).map((e, i) => (
                    <p key={`e-${i}`} className="text-amber-900">
                      Row {e.rowNumber}: {e.message}{e.email ? ` (${e.email})` : ''}
                    </p>
                  ))}
                  {preview.duplicates.slice(0, 10).map((d, i) => (
                    <p key={`d-${i}`} className="text-stone-700">
                      Row {d.rowNumber}: duplicate of {d.existingName} ({d.email})
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStep('map')}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={busy || preview.createCount === 0}
                  onClick={() => void runImport()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Import {preview.createCount} candidate{preview.createCount === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          )}

          {step === 'done' && result && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-stone-900">
                  {result.created} candidate{result.created === 1 ? '' : 's'} imported
                </p>
                <p className="text-sm text-stone-500 mt-1">
                  {result.skippedDuplicates > 0 && (
                    <span className="inline-flex items-center gap-1 mr-3">
                      <SkipForward className="w-3.5 h-3.5" />
                      {result.skippedDuplicates} skipped (duplicates)
                    </span>
                  )}
                  {result.failed > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {result.failed} failed
                    </span>
                  )}
                </p>
              </div>
              {result.errors.length > 0 && (
                <button
                  type="button"
                  onClick={downloadErrors}
                  className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline"
                >
                  <Download className="w-4 h-4" />
                  Download error report
                </button>
              )}
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => reset()}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700"
                >
                  Import another file
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                >
                  <X className="w-4 h-4" />
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={replaceDraftOpen}
        onClose={() => {
          pendingFileRef.current = null;
          setReplaceDraftOpen(false);
        }}
        onConfirm={confirmReplaceDraft}
        title="Replace unfinished import?"
        description="You already have an unfinished import draft. Continue with this new file? The previous draft will be replaced."
        confirmLabel="Continue with new file"
        cancelLabel="Keep previous draft"
        variant="primary"
      />
    </>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: 'good' | 'warn' | 'bad';
}) {
  const toneClass =
    tone === 'good'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-100'
      : tone === 'warn'
        ? 'text-amber-700 bg-amber-50 border-amber-100'
        : tone === 'bad'
          ? 'text-red-700 bg-red-50 border-red-100'
          : 'text-stone-700 bg-stone-50 border-stone-100';
  return (
    <div className={`rounded-xl border px-3 py-2.5 ${toneClass}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-xl font-bold mt-0.5">{value}</p>
    </div>
  );
}
