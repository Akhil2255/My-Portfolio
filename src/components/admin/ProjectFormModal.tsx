import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { CheckCircle2, Image as ImageIcon, Loader2, Plus, Shield, Upload, X } from 'lucide-react';
import type { CategoryItem, ProjectItem } from '../../data/portfolioData';
import {
  createCategoryInDb,
  isValidHttpUrl,
  THUMBNAIL_STORAGE_BUCKET,
  uploadThumbnailToStorage,
  type ProjectInput,
} from '../../lib/portfolioService';

interface ProjectFormModalProps {
  isOpen: boolean;
  editingProject: ProjectItem | null;
  categories: CategoryItem[];
  nextDisplayOrder: number;
  onSave: (input: ProjectInput, existingId?: string) => Promise<void>;
  onCategoryAdded: () => Promise<void>;
  onClose: () => void;
}

export default function ProjectFormModal({
  isOpen,
  editingProject,
  categories,
  nextDisplayOrder,
  onSave,
  onCategoryAdded,
  onClose,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('AI / Machine Learning');
  const [techTags, setTechTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(1);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadSuccessName, setUploadSuccessName] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPreviewFailed(false);
    setUploadSuccessName(null);
    setIsDraggingFile(false);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setTagInput('');
    setShowNewCategoryInput(false);
    setNewCategoryName('');

    if (editingProject) {
      setTitle(editingProject.title);
      setDescription(editingProject.description);
      setCategory(editingProject.category || categories[0]?.name || 'Other');
      setTechTags(editingProject.techTags || []);
      setThumbnailUrl(editingProject.thumbnailUrl || '');
      setGithubUrl(editingProject.githubUrl || '');
      setLiveUrl(editingProject.liveUrl || '');
      setIsFeatured(Boolean(editingProject.isFeatured));
      setDisplayOrder(editingProject.displayOrder || 1);
    } else {
      setTitle('');
      setDescription('');
      setCategory(categories[0]?.name || 'AI / Machine Learning');
      setTechTags([]);
      setThumbnailUrl('');
      setGithubUrl('');
      setLiveUrl('');
      setIsFeatured(false);
      setDisplayOrder(nextDisplayOrder);
    }
  }, [isOpen, editingProject, categories, nextDisplayOrder]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const addTagsFromInput = () => {
    const candidates = tagInput
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (candidates.length === 0) return;

    setTechTags((prev) => {
      const existingLower = new Set(prev.map((t) => t.toLowerCase()));
      const additions = candidates.filter((c) => !existingLower.has(c.toLowerCase()));
      return [...prev, ...additions];
    });
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    setTechTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploadSuccessName(null);
    setPreviewFailed(false);

    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });

    setUploadingImage(true);
    try {
      const publicUrl = await uploadThumbnailToStorage(file);
      setThumbnailUrl(publicUrl);
      setUploadSuccessName(file.name);
      setPreviewFailed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  };

  const handleDropFile = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    if (uploadingImage) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      void handleFileUpload(droppedFile);
    }
  };

  const handleCreateInlineCategory = async () => {
    const clean = newCategoryName.trim();
    if (!clean) {
      setError('Enter a category name first.');
      return;
    }
    setError(null);
    setCreatingCategory(true);
    try {
      await createCategoryInDb(clean, categories.length + 1);
      await onCategoryAdded();
      setCategory(clean);
      setNewCategoryName('');
      setShowNewCategoryInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add category.');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Project title is required.');
      return;
    }
    if (title.trim().length > 100) {
      setError('Project title must be 100 characters or fewer.');
      return;
    }
    if (!description.trim()) {
      setError('Short project description is required.');
      return;
    }
    if (description.trim().length > 320) {
      setError('Keep the short description under 320 characters (2–3 lines).');
      return;
    }
    const cleanThumb = thumbnailUrl.trim();
    if (
      cleanThumb &&
      !cleanThumb.startsWith('/src/assets/') &&
      !cleanThumb.startsWith('/assets/') &&
      !isValidHttpUrl(cleanThumb)
    ) {
      setError('Thumbnail URL must be a valid http(s) URL or an uploaded Supabase image.');
      return;
    }
    if (githubUrl.trim() && !isValidHttpUrl(githubUrl)) {
      setError('GitHub URL must start with http:// or https://.');
      return;
    }
    if (liveUrl.trim() && !isValidHttpUrl(liveUrl)) {
      setError('Live Demo URL must start with http:// or https://.');
      return;
    }

    // Include any unsubmitted tag text in input
    const pendingTags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const mergedTags = [...techTags];
    pendingTags.forEach((pt) => {
      if (!mergedTags.some((t) => t.toLowerCase() === pt.toLowerCase())) {
        mergedTags.push(pt);
      }
    });

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          techTags: mergedTags,
          thumbnailUrl: thumbnailUrl.trim(),
          githubUrl: githubUrl.trim() || undefined,
          liveUrl: liveUrl.trim() || undefined,
          isFeatured,
          displayOrder: Math.max(0, Number(displayOrder) || 0),
        },
        editingProject?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-[#292929] bg-[#0C0C0C] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#292929] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
              {editingProject ? 'Edit Project' : 'New Project'}
            </p>
            <h2
              id="project-form-heading"
              className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]"
            >
              {editingProject ? editingProject.title : 'Add Portfolio Project'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close project form"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#F5F5F5] transition-colors hover:border-[#D7192D] hover:text-[#D7192D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {error && (
            <div
              role="alert"
              className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]"
            >
              {error}
            </div>
          )}

          {/* Title & Display Order */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label
                htmlFor="proj-title"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Project Title *
              </label>
              <input
                id="proj-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Liver Disease Prediction"
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="proj-order"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Display Order
              </label>
              <input
                id="proj-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm tabular-nums text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
          </div>

          {/* Category + Quick Add Category */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="proj-category"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Category / Domain *
              </label>
              <button
                type="button"
                onClick={() => setShowNewCategoryInput((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#D7192D] hover:underline"
              >
                <Plus className="h-3 w-3" />
                <span>{showNewCategoryInput ? 'Cancel New Category' : 'Add Category'}</span>
              </button>
            </div>

            <select
              id="proj-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            {showNewCategoryInput && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name (e.g. Cloud Security)"
                  className="flex-1 border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={creatingCategory}
                  onClick={handleCreateInlineCategory}
                  className="border border-[#D7192D] bg-[#D7192D] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
                >
                  {creatingCategory ? 'Adding...' : 'Create'}
                </button>
              </div>
            )}
          </div>

          {/* Short Description */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="proj-desc"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Short Description (2–3 lines) *
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  description.length > 260 ? 'text-[#D7192D]' : 'text-[#999999]'
                }`}
              >
                {description.length}/320
              </span>
            </div>
            <textarea
              id="proj-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary explaining what the project does and the key outcome."
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          {/* Thumbnail Upload + URL */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="proj-thumb"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Project Thumbnail
              </label>
              {uploadSuccessName && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span className="max-w-[200px] truncate">Uploaded: {uploadSuccessName}</span>
                </span>
              )}
            </div>

            <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-12">
              {/* Preview Box */}
              <div className="relative aspect-[4/3] overflow-hidden border border-[#292929] bg-[#080808] sm:col-span-4">
                {(localPreviewUrl || (thumbnailUrl && !previewFailed)) ? (
                  <img
                    src={localPreviewUrl || thumbnailUrl}
                    alt="Thumbnail preview"
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center text-[#999999]">
                    {thumbnailUrl ? (
                      <Shield className="h-6 w-6 text-[#D7192D]" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-[#999999]/60" />
                    )}
                    <span className="mt-1.5 text-[10px] uppercase tracking-wider">
                      {thumbnailUrl ? 'Preview unavailable' : 'No image'}
                    </span>
                  </div>
                )}
                {uploadingImage && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/75 text-[#F5F5F5]">
                    <Loader2 className="h-5 w-5 animate-spin text-[#D7192D]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider">
                      Uploading...
                    </span>
                  </div>
                )}
              </div>

              {/* Dropzone + URL Input */}
              <div className="flex flex-col justify-between gap-3 sm:col-span-8">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!uploadingImage) setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDropFile}
                  onClick={() => !uploadingImage && fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !uploadingImage) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  aria-label="Upload project thumbnail image"
                  className={`flex cursor-pointer items-center justify-between gap-3 border border-dashed px-4 py-3 transition-colors ${
                    isDraggingFile
                      ? 'border-[#D7192D] bg-[#D7192D]/10'
                      : 'border-[#292929] bg-[#080808] hover:border-[#D7192D]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#292929] bg-[#0C0C0C] text-[#D7192D]">
                      {uploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                        {uploadingImage
                          ? 'Uploading to Supabase Storage...'
                          : isDraggingFile
                            ? 'Drop image to upload'
                            : 'Click or drag image to upload'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#999999]">
                        JPG, PNG, WebP, or GIF &middot; Max 5 MB &middot; Bucket:{' '}
                        <code className="text-[#F5F5F5]">{THUMBNAIL_STORAGE_BUCKET}</code>
                      </p>
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    id="proj-thumb-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="proj-thumb"
                    type="text"
                    value={thumbnailUrl}
                    onChange={(e) => {
                      setThumbnailUrl(e.target.value);
                      setUploadSuccessName(null);
                      setPreviewFailed(false);
                    }}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
                  />

                  {thumbnailUrl && (
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => {
                        setThumbnailUrl('');
                        setUploadSuccessName(null);
                        setPreviewFailed(false);
                      }}
                      className="border border-[#292929] px-3 py-2 text-xs uppercase tracking-wider text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Technology Tags */}
          <div>
            <label
              htmlFor="proj-tag-input"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
            >
              Technology Tags
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="proj-tag-input"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTagsFromInput();
                  }
                }}
                placeholder="Type tag (e.g. Python, React, Burp Suite) and press Enter"
                className="flex-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
              />
              <button
                type="button"
                onClick={addTagsFromInput}
                className="border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:border-[#D7192D]"
              >
                Add
              </button>
            </div>

            {techTags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {techTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 border border-[#292929] bg-[#080808] px-2.5 py-1 text-xs text-[#F5F5F5]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="text-[#999999] transition-colors hover:text-[#D7192D]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Repository & Live Demo Links */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-github"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                GitHub URL (Optional)
              </label>
              <input
                id="proj-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/Akhil2255/repo"
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="proj-live"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
              >
                Live Demo URL (Optional)
              </label>
              <input
                id="proj-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://your-demo.vercel.app"
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
              />
            </div>
          </div>

          {/* Featured Toggle */}
          <label className="flex cursor-pointer items-center gap-3 border border-[#292929] bg-[#080808] px-4 py-3">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#D7192D]"
            />
            <div>
              <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]">
                Mark as Featured Project
              </span>
              <span className="block text-[11px] text-[#999999]">
                Displays a Featured badge on the public portfolio card.
              </span>
            </div>
          </label>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#292929] pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="border border-[#292929] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#999999] transition-colors hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="border border-[#D7192D] bg-[#D7192D] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
