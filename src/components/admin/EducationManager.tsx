import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { EducationItem } from '../../data/portfolioData';
import {
  deleteEducationInDb,
  swapEducationOrderInDb,
  toggleEducationEnabledInDb,
  uploadProfileImageToStorage,
  upsertEducationInDb,
  type EducationInput,
} from '../../lib/cmsService';
import { isUuid } from '../../lib/portfolioService';

interface EducationManagerProps {
  education: EducationItem[];
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_FORM: EducationInput = {
  level: 'Postgraduate',
  institutionName: '',
  degree: '',
  courseSpecialization: '',
  startYear: '',
  endYear: '',
  isCurrent: false,
  gradeCgpa: '',
  description: '',
  location: '',
  institutionLogoUrl: '',
  displayOrder: 1,
  isEnabled: true,
};

export default function EducationManager({
  education,
  tableReady,
  onSaved,
  onNotify,
}: EducationManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EducationItem | null>(null);
  const [form, setForm] = useState<EducationInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EducationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    const nextOrder =
      education.length === 0 ? 1 : Math.max(...education.map((e) => e.displayOrder || 0)) + 1;
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, displayOrder: nextOrder });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: EducationItem) => {
    if (!isUuid(item.id)) {
      onNotify('error', 'Seed CMS defaults from the Dashboard first before editing fallback entries.');
      return;
    }
    setEditingItem(item);
    setForm({
      level: item.level || 'Degree',
      institutionName: item.institution,
      degree: item.degree,
      courseSpecialization: item.courseSpecialization ?? '',
      startYear: item.startYear,
      endYear: item.endYear ?? '',
      isCurrent: Boolean(item.isCurrent),
      gradeCgpa: item.gradeCgpa ?? '',
      description: item.details,
      location: item.location ?? '',
      institutionLogoUrl: item.institutionLogoUrl ?? '',
      displayOrder: item.displayOrder || 1,
      isEnabled: item.isEnabled !== false,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setUploadingLogo(true);
    try {
      const url = await uploadProfileImageToStorage(file);
      setForm((prev) => ({ ...prev, institutionLogoUrl: url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.institutionName.trim()) {
      setFormError('Institution name is required.');
      return;
    }
    if (!form.degree.trim()) {
      setFormError('Degree / qualification is required.');
      return;
    }
    if (!form.startYear.trim()) {
      setFormError('Start year is required.');
      return;
    }

    setSaving(true);
    try {
      await upsertEducationInDb(form, editingItem?.id);
      await onSaved();
      setModalOpen(false);
      onNotify(
        'success',
        editingItem
          ? `Updated "${form.degree}".`
          : `Added "${form.degree}" to Academic Foundation.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save education entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= education.length) return;
    const current = education[index];
    const neighbor = education[targetIdx];
    const orderA = current.displayOrder === neighbor.displayOrder ? index + 1 : current.displayOrder;
    const orderB =
      current.displayOrder === neighbor.displayOrder ? targetIdx + 1 : neighbor.displayOrder;

    try {
      await swapEducationOrderInDb(
        { id: current.id, displayOrder: orderA },
        { id: neighbor.id, displayOrder: orderB }
      );
      await onSaved();
      onNotify('success', `Reordered "${current.degree}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reorder education.');
    }
  };

  const handleToggle = async (item: EducationItem) => {
    try {
      await toggleEducationEnabledInDb(item.id, !item.isEnabled);
      await onSaved();
      onNotify(
        'success',
        item.isEnabled ? `Hidden "${item.degree}" from public portfolio.` : `Enabled "${item.degree}" on public portfolio.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to toggle visibility.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEducationInDb(deleteTarget.id);
      await onSaved();
      onNotify('success', `Deleted "${deleteTarget.degree}".`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete education entry.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          first to manage Education entries in Supabase.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#292929] bg-[#0C0C0C] px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
            Academic Foundation / EDUCATION
          </p>
          <p className="mt-1 text-xs text-[#999999]">
            {education.filter((e) => e.isEnabled).length} enabled of {education.length} total entries.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent"
        >
          <Plus className="h-4 w-4" />
          <span>Add Education</span>
        </button>
      </div>

      {education.length === 0 ? (
        <div className="border border-[#292929] bg-[#0C0C0C] p-10 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-[#D7192D]" />
          <p className="mt-3 font-display text-xl font-bold uppercase text-[#F5F5F5]">
            No Education Entries
          </p>
          <p className="mt-1 text-xs text-[#999999]">
            Add your degrees, diplomas, or ongoing academic tracks.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {education.map((item, idx) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-4 border bg-[#0C0C0C] p-5 md:flex-row md:items-center ${
                item.isEnabled ? 'border-[#292929]' : 'border-[#292929]/50 opacity-70'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center gap-1 pt-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, 'up')}
                    aria-label={`Move ${item.degree} up`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <span className="font-mono text-[10px] tabular-nums text-[#999999]">
                    #{item.displayOrder}
                  </span>
                  <button
                    type="button"
                    disabled={idx === education.length - 1}
                    onClick={() => void handleMove(idx, 'down')}
                    aria-label={`Move ${item.degree} down`}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                {item.institutionLogoUrl && (
                  <img
                    src={item.institutionLogoUrl}
                    alt={item.institution}
                    className="h-12 w-12 shrink-0 border border-[#292929] bg-[#080808] object-contain p-1"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-[#292929] bg-[#080808] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F5F5]">
                      {item.level}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#D7192D]">
                      {item.year}
                    </span>
                    {!item.isEnabled && (
                      <span className="border border-[#292929] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#999999]">
                        Hidden
                      </span>
                    )}
                    {item.gradeCgpa && (
                      <span className="font-mono text-[11px] text-[#999999]">
                        Grade: {item.gradeCgpa}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-display text-xl font-bold uppercase text-[#F5F5F5]">
                    {item.degree}
                  </h3>
                  <p className="text-xs font-medium text-[#F5F5F5]/80">
                    {item.institution}
                    {item.location ? ` · ${item.location}` : ''}
                    {item.courseSpecialization ? ` · ${item.courseSpecialization}` : ''}
                  </p>
                  {item.details && (
                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#999999]">
                      {item.details}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(item)}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]"
                >
                  {item.isEnabled ? <Eye className="h-3.5 w-3.5 text-[#D7192D]" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{item.isEnabled ? 'Visible' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#D7192D]" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#999999] hover:border-[#D7192D] hover:bg-[#D7192D] hover:text-[#F5F5F5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-[#292929] bg-[#0C0C0C] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#292929] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                  {editingItem ? 'Edit Education' : 'New Education'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                  {editingItem ? editingItem.degree : 'Add Education Entry'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#F5F5F5] hover:border-[#D7192D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {formError && (
                <div role="alert" className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Level / Type
                  </label>
                  <input
                    type="text"
                    value={form.level}
                    onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                    placeholder="Postgraduate, Undergraduate..."
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Degree / Qualification *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.degree}
                    onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
                    placeholder="e.g. Master of Computer Applications (MCA)"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.institutionName}
                    onChange={(e) => setForm((p) => ({ ...p, institutionName: e.target.value }))}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Course / Specialization
                  </label>
                  <input
                    type="text"
                    value={form.courseSpecialization ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, courseSpecialization: e.target.value }))
                    }
                    placeholder="e.g. Cybersecurity & Applied AI"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Start Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.startYear}
                    onChange={(e) => setForm((p) => ({ ...p, startYear: e.target.value }))}
                    placeholder="2026"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    End Year
                  </label>
                  <input
                    type="text"
                    disabled={form.isCurrent}
                    value={form.isCurrent ? 'Present' : (form.endYear ?? '')}
                    onChange={(e) => setForm((p) => ({ ...p, endYear: e.target.value }))}
                    placeholder="2028"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Grade / CGPA
                  </label>
                  <input
                    type="text"
                    value={form.gradeCgpa ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, gradeCgpa: e.target.value }))}
                    placeholder="Optional"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Institution Location (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.location ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Palakkad, Kerala"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Institution Logo URL (Optional)
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={form.institutionLogoUrl ?? ''}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, institutionLogoUrl: e.target.value }))
                      }
                      placeholder="https://... or upload"
                      className="flex-1 border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#292929] bg-[#080808] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]">
                      {uploadingLogo ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D7192D]" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#D7192D]" />
                      )}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingLogo}
                        onChange={(e) => {
                          void handleUploadLogo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 border border-[#292929] bg-[#080808] px-4 py-3">
                  <input
                    type="checkbox"
                    checked={form.isCurrent}
                    onChange={(e) => setForm((p) => ({ ...p, isCurrent: e.target.checked }))}
                    className="h-4 w-4 accent-[#D7192D]"
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    Currently Studying
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 border border-[#292929] bg-[#080808] px-4 py-3">
                  <input
                    type="checkbox"
                    checked={form.isEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                    className="h-4 w-4 accent-[#D7192D]"
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    Visible on Public Portfolio
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#292929] pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingLogo}
                  className="border border-[#D7192D] bg-[#D7192D] px-6 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Education'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md border border-[#D7192D] bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#D7192D]">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                Delete Education Entry
              </h2>
            </div>
            <p className="mt-3 text-sm text-[#999999]">
              Delete <span className="font-semibold text-[#F5F5F5]">{deleteTarget.degree}</span> at{' '}
              {deleteTarget.institution}?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
