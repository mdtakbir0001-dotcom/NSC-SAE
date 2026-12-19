import { FileText, Image as ImageIcon, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { formatBytes, prepareAttachmentFromFile } from '../lib/attachments';
import type { DraftAttachment } from '../types/campus';

interface AttachmentFieldProps {
  value: DraftAttachment | null;
  onChange: (attachment: DraftAttachment | null) => void;
  label?: string;
  helperText?: string;
}

export function AttachmentField({
  value,
  onChange,
  label = 'Attach PDF or Image (Optional)',
  helperText = 'Upload a PDF (up to 680 KB) or any JPG/PNG/WebP photo directly from your device.',
}: AttachmentFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setProcessing(true);
    try {
      const prepared = await prepareAttachmentFromFile(file);
      onChange(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach file.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-600">{label}</label>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {!value ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-lg bg-slate-50 border border-dashed border-slate-300">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={processing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#0f2942] bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>{processing ? 'Preparing File...' : 'Choose PDF or Image'}</span>
          </button>
          <p className="text-xs text-slate-500 leading-snug">{helperText}</p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            {value.kind === 'image' ? (
              <div className="w-12 h-12 rounded-md overflow-hidden border border-slate-200 bg-white shrink-0">
                <img
                  src={value.dataUrl}
                  alt={value.fileName}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-md border border-slate-200 bg-white flex items-center justify-center text-[#0f2942] shrink-0">
                <FileText className="w-6 h-6" />
              </div>
            )}

            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{value.fileName}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
                {value.kind === 'image' ? (
                  <ImageIcon className="w-3.5 h-3.5" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span>{value.kind === 'pdf' ? 'PDF Document' : 'Image'}</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(value.sizeBytes)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={processing}
              className="text-xs font-medium text-[#0f2942] hover:underline whitespace-nowrap"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                onChange(null);
              }}
              aria-label="Remove attachment"
              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}
