import { Image as ImageIcon, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { compressCoverImage, isValidCoverImageUrl } from '../lib/coverImage';

interface CoverImageFieldProps {
  value: string;
  onChange: (imageUrl: string) => void;
  label?: string;
}

export function CoverImageField({
  value,
  onChange,
  label = 'Cover Image (Optional)',
}: CoverImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(
    Boolean(value && (value.startsWith('https://') || value.startsWith('/assets/'))),
  );
  const [previewFailed, setPreviewFailed] = useState(false);
  const [error, setError] = useState('');

  const trimmed = value.trim();
  const isDataUrl = trimmed.startsWith('data:image/');
  const isValid = isValidCoverImageUrl(trimmed);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setProcessing(true);
    try {
      const compressed = await compressCoverImage(file);
      onChange(compressed);
      setPreviewFailed(false);
      setShowUrlInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process cover image.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-2 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
      <label className="block text-xs font-medium text-slate-600">{label}</label>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
        <div className="w-full sm:w-32 aspect-[16/9] rounded-lg overflow-hidden bg-slate-200 border border-slate-300 flex items-center justify-center shrink-0">
          {trimmed && isValid && !previewFailed ? (
            <img
              src={trimmed}
              alt="Magazine cover preview"
              referrerPolicy="no-referrer"
              onError={() => setPreviewFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500">
              <ImageIcon className="w-5 h-5" />
              <span className="mt-0.5 text-[10px] font-medium">No Cover</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            onChange={(e) => void handleFileSelect(e)}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0f2942] bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{processing ? 'Preparing...' : trimmed ? 'Change Cover' : 'Upload Cover'}</span>
            </button>
            {trimmed && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setPreviewFailed(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowUrlInput((prev) => !prev)}
            className="text-[11px] font-medium text-slate-600 hover:text-slate-900 underline"
          >
            {showUrlInput ? 'Hide image link input' : 'Use image URL instead'}
          </button>
        </div>
      </div>

      {showUrlInput && (
        <input
          type="text"
          maxLength={500}
          value={isDataUrl ? '' : value}
          onChange={(e) => {
            onChange(e.target.value);
            setPreviewFailed(false);
          }}
          placeholder="https://example.com/cover.jpg or /assets/images/..."
          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
        />
      )}

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {error}
        </p>
      )}
    </div>
  );
}
