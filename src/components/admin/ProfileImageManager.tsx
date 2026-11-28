import { useEffect, useRef, useState, type DragEvent } from 'react';
import {
  CheckCircle2,
  Crop,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  FALLBACK_CYBER_ILLUSTRATION,
  type ProfileData,
} from '../../data/portfolioData';
import {
  PROFILE_IMAGES_BUCKET,
  saveProfileToDb,
  uploadProfileImageToStorage,
} from '../../lib/cmsService';

interface ProfileImageManagerProps {
  profile: ProfileData;
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function parsePosition(pos: string): { x: number; y: number } {
  const parts = pos.trim().split(/\s+/);
  const x = Number.parseFloat((parts[0] ?? '50').replace('%', ''));
  const y = Number.parseFloat((parts[1] ?? '18').replace('%', ''));
  return {
    x: Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50,
    y: Number.isFinite(y) ? Math.min(100, Math.max(0, y)) : 18,
  };
}

export default function ProfileImageManager({
  profile,
  tableReady,
  onSaved,
  onNotify,
}: ProfileImageManagerProps) {
  const initialPos = parsePosition(profile.profileImagePosition || '50% 18%');

  const [imageUrl, setImageUrl] = useState<string | null>(profile.profileImageUrl);
  const [posX, setPosX] = useState<number>(initialPos.x);
  const [posY, setPosY] = useState<number>(initialPos.y);
  const [zoom, setZoom] = useState<number>(profile.profileImageZoom || 1);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgLoadError, setImgLoadError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const parsed = parsePosition(profile.profileImagePosition || '50% 18%');
    setImageUrl(profile.profileImageUrl);
    setPosX(parsed.x);
    setPosY(parsed.y);
    setZoom(profile.profileImageZoom || 1);
    setImgLoadError(false);
  }, [profile.profileImageUrl, profile.profileImagePosition, profile.profileImageZoom]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const activeDisplaySrc =
    localPreviewUrl ||
    (imageUrl && imageUrl.trim() ? imageUrl.trim() : FALLBACK_CYBER_ILLUSTRATION);
  const isUsingFallback = !localPreviewUrl && (!imageUrl || !imageUrl.trim());
  const positionString = `${Math.round(posX)}% ${Math.round(posY)}%`;

  const handleSelectFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setImgLoadError(false);

    const allowed = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!allowed.has(file.type.toLowerCase()) && !['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      setError('Unsupported image format. Please choose a JPG, JPEG, PNG, or WebP file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });
    setPendingFile(file);

    // Immediately upload to Supabase Storage with progress feedback so preview persists
    setUploading(true);
    setUploadProgress(18);
    const ticker = window.setInterval(() => {
      setUploadProgress((prev) => (prev < 86 ? prev + 14 : prev));
    }, 180);

    try {
      const publicUrl = await uploadProfileImageToStorage(file);
      window.clearInterval(ticker);
      setUploadProgress(100);
      setImageUrl(publicUrl);
      setPendingFile(null);
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      onNotify(
        'success',
        'Image uploaded to Supabase Storage. Adjust framing if needed, then click Save Profile Image.'
      );
    } catch (err) {
      window.clearInterval(ticker);
      setUploadProgress(0);
      const msg = err instanceof Error ? err.message : 'Failed to upload profile image.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setUploading(false);
    }
  };

  const handleBakeCropAndUpload = async () => {
    if (!activeDisplaySrc || isUsingFallback) return;
    setError(null);
    setUploading(true);
    setUploadProgress(20);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Unable to load image into canvas for cropping.'));
        img.src = activeDisplaySrc;
      });

      const size = 800;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context is unavailable.');

      const minDim = Math.min(img.naturalWidth, img.naturalHeight);
      const cropDim = minDim / Math.max(1, zoom);
      const maxOffsetX = Math.max(0, img.naturalWidth - cropDim);
      const maxOffsetY = Math.max(0, img.naturalHeight - cropDim);
      const sx = maxOffsetX * (posX / 100);
      const sy = maxOffsetY * (posY / 100);

      ctx.drawImage(img, sx, sy, cropDim, cropDim, 0, 0, size, size);
      setUploadProgress(60);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error('Crop export failed.'))),
          'image/webp',
          0.92
        );
      });

      const croppedFile = new File([blob], `profile-cropped-${Date.now()}.webp`, {
        type: 'image/webp',
      });
      const publicUrl = await uploadProfileImageToStorage(croppedFile);
      setUploadProgress(100);
      setImageUrl(publicUrl);
      setPosX(50);
      setPosY(50);
      setZoom(1);
      setPendingFile(null);
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      onNotify('success', 'Cropped square portrait uploaded. Click Save Profile Image to publish.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to export cropped image. Focal framing sliders will still save directly.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setError(null);
    setPendingFile(null);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setImageUrl(null);
    setPosX(50);
    setPosY(50);
    setZoom(1);
    setUploadProgress(0);
    setImgLoadError(false);
  };

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      let nextUrl = imageUrl;
      if (pendingFile) {
        nextUrl = await uploadProfileImageToStorage(pendingFile);
        setImageUrl(nextUrl);
        setPendingFile(null);
      }
      await saveProfileToDb({
        ...profile,
        profileImageUrl: nextUrl && nextUrl.trim() ? nextUrl.trim() : null,
        profileImagePosition: positionString,
        profileImageZoom: zoom,
      });
      await onSaved();
      onNotify(
        'success',
        nextUrl
          ? 'Profile image saved and live on the public portfolio.'
          : 'Profile image removed. Abstract cybersecurity illustration fallback is now active.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile image.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!uploading) {
      void handleSelectFile(e.dataTransfer.files?.[0]);
    }
  };

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          in Supabase SQL Editor first so profile image changes can be persisted.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Circular Hero Preview */}
        <div className="border border-[#292929] bg-[#0C0C0C] p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#292929] pb-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                Hero Centerpiece Preview
              </p>
              <h2 className="mt-1 font-display text-xl font-bold uppercase text-[#F5F5F5]">
                {isUsingFallback ? 'Fallback Illustration' : 'Active Portrait'}
              </h2>
            </div>
            <span className="border border-[#292929] bg-[#080808] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#999999]">
              {isUsingFallback ? 'Cyber Fallback' : 'Custom Photo'}
            </span>
          </div>

          <div className="my-6 flex flex-col items-center">
            <div className="relative flex aspect-square w-60 items-center justify-center sm:w-64">
              <div className="relative h-full w-full overflow-hidden rounded-full border border-[#D7192D]/60 bg-[#080808] shadow-[0_0_50px_rgba(215,25,45,0.2)]">
                {!imgLoadError ? (
                  <img
                    src={activeDisplaySrc}
                    alt="Profile preview"
                    referrerPolicy="no-referrer"
                    onError={() => setImgLoadError(true)}
                    style={{
                      objectPosition: positionString,
                      transform: `scale(${zoom})`,
                    }}
                    className="h-full w-full object-cover transition-transform duration-150"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-[#999999]">
                    <Shield className="h-8 w-8 text-[#D7192D]" />
                    <span className="mt-2 text-xs">Preview unavailable</span>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-[#999999]">
              {isUsingFallback
                ? 'No custom photo set. Showing the abstract cybersecurity illustration fallback.'
                : 'Circular mask & crimson vignette match the live Hero section.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#292929] pt-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || saving}
              className="inline-flex items-center gap-2 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:border-[#D7192D] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5 text-[#D7192D]" />
              <span>{imageUrl ? 'Replace Image' : 'Upload Image'}</span>
            </button>

            {imageUrl && (
              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={uploading || saving}
                className="inline-flex items-center gap-2 border border-[#292929] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#D7192D] disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove Image</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Upload Dropzone, Framing/Crop Controls & Save */}
        <div className="space-y-6 border border-[#292929] bg-[#0C0C0C] p-6 lg:col-span-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
              Supabase Storage Bucket: {PROFILE_IMAGES_BUCKET}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold uppercase text-[#F5F5F5]">
              Upload &amp; Adjust Photograph
            </h2>
          </div>

          {/* Drag and Drop Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-6 py-8 text-center transition-colors ${
              isDragging
                ? 'border-[#D7192D] bg-[#D7192D]/10'
                : 'border-[#292929] bg-[#080808] hover:border-[#D7192D]'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-7 w-7 animate-spin text-[#D7192D]" />
            ) : (
              <ImageIcon className="h-7 w-7 text-[#D7192D]" />
            )}
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5]">
              {uploading
                ? 'Uploading photograph to Supabase Storage...'
                : isDragging
                  ? 'Drop image here'
                  : 'Click or drag & drop profile photo'}
            </p>
            <p className="mt-1 text-xs text-[#999999]">
              Supports JPG, JPEG, PNG, and WebP &middot; Max 5 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                void handleSelectFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="sr-only"
            />
          </div>

          {/* Upload Progress Bar */}
          {(uploading || uploadProgress > 0) && (
            <div className="space-y-1.5 border border-[#292929] bg-[#080808] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#F5F5F5]">
                  {uploadProgress === 100 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D7192D]" />
                  )}
                  <span>
                    {uploadProgress === 100
                      ? 'Uploaded to Supabase Storage'
                      : 'Uploading image...'}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[#999999]">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full bg-[#292929]">
                <div
                  className="h-full bg-[#D7192D] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Crop / Focal Framing Controls */}
          <div className="space-y-4 border border-[#292929] bg-[#080808] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5]">
                Crop &amp; Focal Adjustments
              </p>
              <div className="flex items-center gap-2">
                {!isUsingFallback && (
                  <button
                    type="button"
                    disabled={uploading || saving}
                    onClick={() => void handleBakeCropAndUpload()}
                    className="inline-flex items-center gap-1.5 border border-[#292929] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:border-[#D7192D] disabled:opacity-50"
                  >
                    <Crop className="h-3 w-3 text-[#D7192D]" />
                    <span>Apply Square Crop</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPosX(50);
                    setPosY(18);
                    setZoom(1);
                  }}
                  className="inline-flex items-center gap-1 border border-[#292929] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#999999] transition-colors hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block">
                <div className="flex justify-between text-[11px] text-[#999999]">
                  <span>Horizontal Focus</span>
                  <span className="font-mono tabular-nums text-[#F5F5F5]">{Math.round(posX)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posX}
                  onChange={(e) => setPosX(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D7192D]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-[11px] text-[#999999]">
                  <span>Vertical Focus</span>
                  <span className="font-mono tabular-nums text-[#F5F5F5]">{Math.round(posY)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posY}
                  onChange={(e) => setPosY(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D7192D]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-[11px] text-[#999999]">
                  <span>Zoom</span>
                  <span className="font-mono tabular-nums text-[#F5F5F5]">{zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.2}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D7192D]"
                />
              </label>
            </div>
          </div>

          {/* Optional Direct URL Field */}
          <div>
            <label
              htmlFor="cms-profile-img-url"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]"
            >
              Image URL (Auto-filled after upload, or paste URL)
            </label>
            <input
              id="cms-profile-img-url"
              type="text"
              value={imageUrl ?? ''}
              onChange={(e) => {
                setImageUrl(e.target.value || null);
                setImgLoadError(false);
              }}
              placeholder="Leave empty to use the abstract cybersecurity fallback illustration"
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#292929] pt-5">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Profile Image'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
