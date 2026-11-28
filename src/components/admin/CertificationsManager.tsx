import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CertificationTrack } from '../../data/portfolioData';
import {
  CERTIFICATES_BUCKET,
  deleteCertificationInDb,
  swapCertificationOrderInDb,
  toggleCertificationEnabledInDb,
  uploadCertificateFileToStorage,
  upsertCertificationInDb,
  type CertificationInput,
} from '../../lib/cmsService';
import { isUuid } from '../../lib/portfolioService';

interface CertificationsManagerProps {
  certifications: CertificationTrack[];
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const STATUS_BADGES = ['Certified', 'Completed', 'Learning Phase', 'In Progress', 'Active'];

const EMPTY_FORM: CertificationInput = {
  name: '',
  issuingOrganization: '',
  issueDate: '',
  expirationDate: '',
  credentialId: '',
  credentialUrl: '',
  certificateFileUrl: '',
  statusBadge: 'Certified',
  description: '',
  displayOrder: 1,
  isEnabled: true,
};

export default function CertificationsManager({
  certifications,
  tableReady,
  onSaved,
  onNotify,
}: CertificationsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CertificationTrack | null>(null);
  const [form, setForm] = useState<CertificationInput>(EMPTY_FORM);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CertificationTrack | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    const nextOrder =
      certifications.length === 0
        ? 1
        : Math.max(...certifications.map((c) => c.displayOrder || 0)) + 1;
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, displayOrder: nextOrder });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CertificationTrack) => {
    if (!isUuid(item.id)) {
      onNotify(
        'error',
        'Seed CMS defaults from the Dashboard first before editing fallback certifications.'
      );
      return;
    }
    setEditingItem(item);
    setForm({
      name: item.name,
      issuingOrganization: item.issuer,
      issueDate: item.issueDate ?? '',
      expirationDate: item.expirationDate ?? '',
      credentialId: item.credentialId ?? '',
      credentialUrl: item.credentialUrl ?? '',
      certificateFileUrl: item.certificateFileUrl ?? '',
      statusBadge: item.status || 'Certified',
      description: item.description,
      displayOrder: item.displayOrder || 1,
      isEnabled: item.isEnabled !== false,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleUploadCertificate = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setUploadingFile(true);
    try {
      const publicUrl = await uploadCertificateFileToStorage(file);
      setForm((prev) => ({ ...prev, certificateFileUrl: publicUrl }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Certificate upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim()) {
      setFormError('Certification name is required.');
      return;
    }
    if (!form.issuingOrganization.trim()) {
      setFormError('Issuing organization is required.');
      return;
    }

    setSaving(true);
    try {
      await upsertCertificationInDb(form, editingItem?.id);
      await onSaved();
      setModalOpen(false);
      onNotify(
        'success',
        editingItem ? `Updated "${form.name}".` : `Added certification "${form.name}".`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save certification.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, dir: 'up' | 'down') => {
    const targetIdx = dir === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= certifications.length) return;
    const a = certifications[index];
    const b = certifications[targetIdx];
    const orderA = a.displayOrder === b.displayOrder ? index + 1 : a.displayOrder;
    const orderB = a.displayOrder === b.displayOrder ? targetIdx + 1 : b.displayOrder;

    try {
      await swapCertificationOrderInDb(
        { id: a.id, displayOrder: orderA },
        { id: b.id, displayOrder: orderB }
      );
      await onSaved();
      onNotify('success', `Updated display order for "${a.name}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reorder certification.');
    }
  };

  const handleToggle = async (item: CertificationTrack) => {
    try {
      await toggleCertificationEnabledInDb(item.id, !item.isEnabled);
      await onSaved();
      onNotify(
        'success',
        item.isEnabled
          ? `Hidden "${item.name}" from public portfolio.`
          : `Enabled "${item.name}" on public portfolio.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update visibility.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCertificationInDb(deleteTarget.id);
      await onSaved();
      onNotify('success', `Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete certification.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          first to manage Certifications &amp; Credentials in Supabase.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#292929] bg-[#0C0C0C] px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
            Credentials &amp; Training Tracks
          </p>
          <p className="mt-1 text-xs text-[#999999]">
            {certifications.filter((c) => c.isEnabled).length} enabled of {certifications.length} total certifications.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] hover:bg-transparent"
        >
          <Plus className="h-4 w-4" />
          <span>Add Certification</span>
        </button>
      </div>

      {certifications.length === 0 ? (
        <div className="border border-[#292929] bg-[#0C0C0C] p-10 text-center">
          <Award className="mx-auto h-8 w-8 text-[#D7192D]" />
          <p className="mt-3 font-display text-xl font-bold uppercase text-[#F5F5F5]">
            No Certifications Listed
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {certifications.map((cert, idx) => (
            <div
              key={cert.id}
              className={`flex flex-col justify-between gap-4 border bg-[#0C0C0C] p-5 md:flex-row md:items-center ${
                cert.isEnabled ? 'border-[#292929]' : 'border-[#292929]/50 opacity-70'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center gap-1 pt-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, 'up')}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <span className="font-mono text-[10px] text-[#999999]">
                    #{cert.displayOrder}
                  </span>
                  <button
                    type="button"
                    disabled={idx === certifications.length - 1}
                    onClick={() => void handleMove(idx, 'down')}
                    className="border border-[#292929] p-1 text-[#999999] hover:border-[#D7192D] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D7192D]">
                      {cert.status}
                    </span>
                    {cert.issueDate && (
                      <span className="font-mono text-[11px] text-[#999999]">
                        Issued: {cert.issueDate}
                        {cert.expirationDate ? ` · Exp: ${cert.expirationDate}` : ''}
                      </span>
                    )}
                    {!cert.isEnabled && (
                      <span className="border border-[#292929] px-2 py-0.5 text-[10px] uppercase text-[#999999]">
                        Hidden
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-display text-xl font-bold uppercase text-[#F5F5F5]">
                    {cert.name}
                  </h3>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#999999]">
                    {cert.issuer}
                    {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                  </p>
                  {cert.description && (
                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#999999]">
                      {cert.description}
                    </p>
                  )}

                  {(cert.credentialUrl || cert.certificateFileUrl) && (
                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#D7192D] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Verify Credential</span>
                        </a>
                      )}
                      {cert.certificateFileUrl && (
                        <a
                          href={cert.certificateFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F5F5F5] hover:text-[#D7192D] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#D7192D]" />
                          <span>View Certificate</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(cert)}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]"
                >
                  {cert.isEnabled ? <Eye className="h-3.5 w-3.5 text-[#D7192D]" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{cert.isEnabled ? 'Visible' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(cert)}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#D7192D]" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cert)}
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

      {/* Modal */}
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
                  {editingItem ? 'Edit Certification' : 'New Certification'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                  {editingItem ? editingItem.name : 'Add Certification'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#F5F5F5]"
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Certification Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Issuing Organization *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.issuingOrganization}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, issuingOrganization: e.target.value }))
                    }
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Issue Date
                  </label>
                  <input
                    type="text"
                    value={form.issueDate}
                    onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
                    placeholder="e.g. 2025 or May 2025"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Expiration Date
                  </label>
                  <input
                    type="text"
                    value={form.expirationDate ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, expirationDate: e.target.value }))}
                    placeholder="Optional"
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Status Badge
                  </label>
                  <select
                    value={form.statusBadge}
                    onChange={(e) => setForm((p) => ({ ...p, statusBadge: e.target.value }))}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  >
                    {STATUS_BADGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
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
                    Credential ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.credentialId ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, credentialId: e.target.value }))}
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                    Verification URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={form.credentialUrl ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, credentialUrl: e.target.value }))}
                    placeholder="https://..."
                    className="mt-2 w-full border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
              </div>

              {/* Certificate Image / PDF Upload */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                  Certificate Image / PDF (Bucket: {CERTIFICATES_BUCKET})
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={form.certificateFileUrl ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, certificateFileUrl: e.target.value }))
                    }
                    placeholder="Upload PDF/image or paste public URL"
                    className="min-w-[200px] flex-1 border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]">
                    {uploadingFile ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D7192D]" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#D7192D]" />
                    )}
                    <span>{uploadingFile ? 'Uploading...' : 'Upload PDF / Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      disabled={uploadingFile}
                      onChange={(e) => {
                        void handleUploadCertificate(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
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

              <div className="flex justify-end gap-3 border-t border-[#292929] pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingFile}
                  className="border border-[#D7192D] bg-[#D7192D] px-6 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Certification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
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
                Delete Certification
              </h2>
            </div>
            <p className="mt-3 text-sm text-[#999999]">
              Delete <span className="font-semibold text-[#F5F5F5]">{deleteTarget.name}</span>?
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
