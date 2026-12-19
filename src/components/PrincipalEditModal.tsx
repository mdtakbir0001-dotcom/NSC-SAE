import { Upload, UserRound, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { FIELD_LIMITS, type PrincipalProfile } from '../types/campus';

interface PrincipalEditModalProps {
  principal: PrincipalProfile;
  onSave: (
    updated: Pick<PrincipalProfile, 'name' | 'designation' | 'qualification' | 'photoUrl' | 'message'>,
  ) => Promise<void>;
  onClose: () => void;
}

const MAX_DATA_URL_LENGTH = 90000;
const ALLOWED_DATA_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];

function isValidPhotoValue(value: string): boolean {
  if (value === '') return true;
  if (value.length <= 500 && (value.startsWith('https://') || value.startsWith('/assets/'))) {
    return true;
  }
  if (
    value.length >= 30 &&
    value.length <= FIELD_LIMITS.principalPhotoUrl.max &&
    ALLOWED_DATA_PREFIXES.some((prefix) => value.startsWith(prefix))
  ) {
    return true;
  }
  return false;
}

function estimateDataUrlKb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.max(1, Math.round((base64Len * 0.75) / 1024));
}

function drawPortraitCrop(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  quality: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  // White background in case uploaded PNG has transparency
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const srcAspect = img.naturalWidth / img.naturalHeight;
  const dstAspect = targetWidth / targetHeight;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcAspect > dstAspect) {
    // Source is wider than portrait target: crop sides centered
    sw = img.naturalHeight * dstAspect;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    // Source is taller: keep top-weighted so faces stay framed cleanly
    sh = img.naturalWidth / dstAspect;
    sy = Math.max(0, (img.naturalHeight - sh) * 0.15);
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressPortraitImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error('Please select a JPG, PNG, or WebP photo from your device.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const attempts: Array<{ w: number; h: number; q: number }> = [
      { w: 440, h: 528, q: 0.78 },
      { w: 400, h: 480, q: 0.74 },
      { w: 360, h: 432, q: 0.68 },
      { w: 320, h: 384, q: 0.62 },
      { w: 280, h: 336, q: 0.56 },
      { w: 240, h: 288, q: 0.50 },
    ];

    for (const { w, h, q } of attempts) {
      const result = drawPortraitCrop(img, w, h, q);
      if (result.length <= MAX_DATA_URL_LENGTH) {
        return result;
      }
    }

    throw new Error('This photo is still too large after compression. Please try another photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function PrincipalEditModal({ principal, onSave, onClose }: PrincipalEditModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(principal.isStarter ? '' : principal.name);
  const [designation, setDesignation] = useState(principal.designation || 'Principal');
  const [qualification, setQualification] = useState(
    principal.isStarter ? '' : principal.qualification,
  );
  const [photoUrl, setPhotoUrl] = useState(principal.photoUrl || '');
  const [message, setMessage] = useState(principal.isStarter ? '' : principal.message);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [showUrlOption, setShowUrlOption] = useState(
    Boolean(principal.photoUrl && principal.photoUrl.startsWith('https://')),
  );
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const trimmedPhoto = photoUrl.trim();
  const isDataPhoto = trimmedPhoto.startsWith('data:image/');
  const isPhotoFormatValid = isValidPhotoValue(trimmedPhoto);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    setFormError('');
    setProcessingPhoto(true);
    try {
      const compressedDataUrl = await compressPortraitImage(file);
      setPhotoUrl(compressedDataUrl);
      setPreviewFailed(false);
      setShowUrlOption(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process selected photo.');
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const cleanName = name.trim();
    const cleanDesignation = designation.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < FIELD_LIMITS.principalName.min) {
      setFormError('Please enter the Principal’s full name.');
      return;
    }
    if (cleanDesignation.length < FIELD_LIMITS.principalDesignation.min) {
      setFormError('Please enter a designation (for example: Principal).');
      return;
    }
    if (cleanMessage.length < FIELD_LIMITS.principalMessage.min) {
      setFormError('Please add a short introduction or welcome message.');
      return;
    }
    if (!isPhotoFormatValid) {
      setFormError('Please upload a photo from your device or paste a valid https:// link.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: cleanName.slice(0, FIELD_LIMITS.principalName.max),
        designation: cleanDesignation.slice(0, FIELD_LIMITS.principalDesignation.max),
        qualification: qualification.trim().slice(0, FIELD_LIMITS.principalQualification.max),
        photoUrl: isDataPhoto
          ? trimmedPhoto
          : trimmedPhoto.slice(0, FIELD_LIMITS.principalPhotoUrl.max),
        message: cleanMessage.slice(0, FIELD_LIMITS.principalMessage.max),
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save Principal details.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 p-0 sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="principal-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[92vh] sm:max-h-[90vh] overflow-y-auto p-5 sm:p-6 pb-safe">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="principal-modal-title" className="font-display text-2xl font-semibold text-slate-900">
              Principal Photo & Profile
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Upload a photo directly from your phone or computer. It updates live for all students.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          {/* Direct Device Photo Upload & Preview */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-24 h-28 sm:w-20 sm:h-24 rounded-lg overflow-hidden bg-slate-200 border border-slate-300 flex items-center justify-center shrink-0">
                {trimmedPhoto && isPhotoFormatValid && !previewFailed ? (
                  <img
                    src={trimmedPhoto}
                    alt="Principal preview"
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <UserRound className="w-7 h-7" />
                    <span className="mt-1 text-[10px] font-medium">No Photo</span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={(e) => void handleFileSelect(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={processingPhoto}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {processingPhoto
                      ? 'Preparing Photo...'
                      : trimmedPhoto
                        ? 'Change Photo'
                        : 'Upload from Device'}
                  </span>
                </button>

                <p className="text-[11px] leading-snug text-slate-500">
                  {isDataPhoto ? (
                    <span className="text-slate-700 font-medium tabular-nums">
                      Photo ready · {estimateDataUrlKb(trimmedPhoto)} KB (cropped & compressed automatically)
                    </span>
                  ) : (
                    'Choose JPG, PNG, or WebP from gallery or files. Auto-resized for fast loading.'
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setShowUrlOption((prev) => !prev)}
                    className="font-medium text-slate-600 hover:text-slate-900 underline"
                  >
                    {showUrlOption ? 'Hide photo link input' : 'Use photo link instead'}
                  </button>
                  {trimmedPhoto && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl('');
                        setPreviewFailed(false);
                      }}
                      className="font-medium text-red-700 hover:underline"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showUrlOption && (
              <div className="pt-2 border-t border-slate-200">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Image Link (Optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={isDataPhoto ? '' : photoUrl}
                  onChange={(e) => {
                    setPhotoUrl(e.target.value);
                    setPreviewFailed(false);
                  }}
                  placeholder="https://example.com/principal.jpg"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Principal Name
              </label>
              <input
                type="text"
                required
                minLength={FIELD_LIMITS.principalName.min}
                maxLength={FIELD_LIMITS.principalName.max}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Prof. Md. Abdul Karim"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Designation
              </label>
              <input
                type="text"
                required
                minLength={FIELD_LIMITS.principalDesignation.min}
                maxLength={FIELD_LIMITS.principalDesignation.max}
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Principal"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Qualification (Optional)
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.principalQualification.max}
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder="M.Sc. in Physics, University of Dhaka"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Introduction / Short Message
            </label>
            <textarea
              required
              rows={4}
              minLength={FIELD_LIMITS.principalMessage.min}
              maxLength={FIELD_LIMITS.principalMessage.max}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Brief introduction about the Principal and a short welcome note for students..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white resize-none"
            />
            <p className="mt-1 text-right text-[11px] text-slate-400 tabular-nums">
              {message.length}/{FIELD_LIMITS.principalMessage.max}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || processingPhoto}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
            >
              {saving ? 'Saving...' : 'Save Principal Info'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
