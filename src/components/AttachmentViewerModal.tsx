import { Download, FileText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dataUrlToBlobUrl, formatBytes } from '../lib/attachments';
import type { CampusAttachment } from '../types/campus';

interface AttachmentViewerModalProps {
  title: string;
  attachment: CampusAttachment | null;
  loading: boolean;
  error: string;
  onClose: () => void;
}

export function AttachmentViewerModal({
  title,
  attachment,
  loading,
  error,
  onClose,
}: AttachmentViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string>('');

  useEffect(() => {
    if (!attachment) {
      setBlobUrl('');
      return;
    }
    const url = dataUrlToBlobUrl(attachment.dataUrl, attachment.mimeType);
    setBlobUrl(url);
    return () => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    };
  }, [attachment]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 p-0 sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attachment-viewer-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-4xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="attachment-viewer-title"
              className="font-display text-lg font-semibold text-slate-900 truncate"
            >
              {title}
            </h2>
            {attachment && (
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                <span className="truncate max-w-[240px] sm:max-w-md">{attachment.fileName}</span>
                <span aria-hidden="true">·</span>
                <span>{attachment.kind === 'pdf' ? 'PDF Document' : 'Image'}</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(attachment.sizeBytes)}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {attachment && blobUrl && (
              <a
                href={blobUrl}
                download={attachment.fileName}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="p-2.5 sm:p-2 text-slate-400 hover:text-slate-900 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 overflow-auto p-4 sm:p-6 flex items-center justify-center min-h-[320px]">
          {loading ? (
            <p className="text-sm text-slate-600">Loading attachment...</p>
          ) : error ? (
            <div className="text-center max-w-sm space-y-2">
              <p className="text-sm font-medium text-red-700">{error}</p>
              <p className="text-xs text-slate-500">
                Please try again or contact the college admin if this file was removed.
              </p>
            </div>
          ) : !attachment || !blobUrl ? (
            <p className="text-sm text-slate-500">Attachment not available.</p>
          ) : attachment.kind === 'image' ? (
            <img
              src={attachment.dataUrl}
              alt={attachment.fileName}
              className="max-w-full max-h-[72vh] object-contain rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <div className="w-full h-[68vh] flex flex-col gap-3">
              <iframe
                src={blobUrl}
                title={attachment.fileName}
                className="w-full flex-1 rounded-lg border border-slate-200 bg-white"
              />
              <p className="text-xs text-slate-500 text-center flex items-center justify-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>
                  On some mobile browsers, PDF preview may be blank — tap <strong>Download</strong> above to open it directly.
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
