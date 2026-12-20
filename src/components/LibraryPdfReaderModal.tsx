import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getBookDownloadUrl,
  getBookReaderUrl,
  hasAvailablePdf,
  isGoogleDrivePdfUrl,
} from '../lib/library';
import type { LibraryBook } from '../types/campus';

interface LibraryPdfReaderModalProps {
  book: LibraryBook;
  onClose: () => void;
}

export function LibraryPdfReaderModal({ book, onClose }: LibraryPdfReaderModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  const validPdf = hasAvailablePdf(book.pdfUrl);
  const isDrive = validPdf && isGoogleDrivePdfUrl(book.pdfUrl);
  const readerUrl = validPdf ? getBookReaderUrl(book.pdfUrl, page, zoom) : '';
  const downloadUrl = validPdf ? getBookDownloadUrl(book.pdfUrl) : '';

  useEffect(() => {
    setPage(1);
    setPageInput('1');
    setZoom(100);
    setIframeFailed(false);
  }, [book.id, book.pdfUrl]);

  useEffect(() => {
    const el = containerRef.current;
    setCanFullscreen(Boolean(el && typeof el.requestFullscreen === 'function'));

    function handleFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      }
    }
    document.addEventListener('fullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  async function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by mobile browsers or embedded frames
      setCanFullscreen(false);
    }
  }

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.floor(nextPage) || 1);
    setPage(clamped);
    setPageInput(String(clamped));
  }

  function handlePageInputSubmit() {
    const parsed = parseInt(pageInput, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      goToPage(parsed);
    } else {
      setPageInput(String(page));
    }
  }

  function adjustZoom(delta: number) {
    setZoom((prev) => Math.min(250, Math.max(50, prev + delta)));
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-reader-title"
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col"
    >
      {/* Header Bar */}
      <div className="bg-[#0f1e36] text-white border-b border-white/10 px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Library"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 text-xs sm:text-sm font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0">
            <h2
              id="library-reader-title"
              className="font-display text-sm sm:text-base font-semibold text-white truncate"
            >
              {book.title}
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              {book.author} · {book.category}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {validPdf && (
            <>
              <a
                href={downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 text-xs font-semibold text-[#0f1e36] bg-white hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </a>
              <a
                href={book.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open PDF in a new tab"
                aria-label="Open PDF in a new tab"
                className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </>
          )}
          {validPdf && canFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? 'Exit full screen' : 'Full screen'}
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Page Navigation & Zoom Toolbar */}
      {validPdf && !iframeFailed && (
        <div className="bg-slate-900 border-b border-white/10 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200 shrink-0">
          {isDrive ? (
            <p className="text-[11px] sm:text-xs text-slate-300">
              Use the built-in viewer controls below to navigate pages and zoom.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {/* Page Controls */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  aria-label="Previous page"
                  className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] text-slate-300 px-1">Page</span>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  aria-label="Page number"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  onBlur={handlePageInputSubmit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handlePageInputSubmit();
                    }
                  }}
                  className="w-12 px-1.5 py-1 text-center text-xs font-mono text-white bg-white/10 border border-white/15 rounded-md focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => goToPage(page + 1)}
                  aria-label="Next page"
                  className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 border-l border-white/15 pl-3">
                <button
                  type="button"
                  onClick={() => adjustZoom(-25)}
                  disabled={zoom <= 50}
                  aria-label="Zoom out"
                  className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] text-slate-200">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustZoom(25)}
                  disabled={zoom >= 250}
                  aria-label="Zoom in"
                  className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {zoom !== 100 && (
                  <button
                    type="button"
                    onClick={() => setZoom(100)}
                    aria-label="Reset zoom"
                    className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <a
            href={book.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-sky-300 hover:text-sky-200 hover:underline whitespace-nowrap"
          >
            Not showing on your phone? Open externally
          </a>
        </div>
      )}

      {/* Viewer Surface */}
      <div className="flex-1 min-h-0 bg-slate-900 flex items-center justify-center overflow-hidden">
        {!validPdf || iframeFailed ? (
          <div className="max-w-md mx-4 w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 text-center shadow-xl">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
              PDF is currently unavailable.
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {iframeFailed && validPdf
                ? 'This document could not be displayed inside the embedded viewer. You can still download or open it directly.'
                : book.isDemo
                  ? 'This is a sample book entry. An authorized college admin can add a valid PDF link from the Admin Panel.'
                  : 'The PDF link for this book has not been added or is currently invalid.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {validPdf && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Library</span>
              </button>
            </div>
          </div>
        ) : (
          <iframe
            key={readerUrl}
            src={readerUrl}
            title={`${book.title} PDF Reader`}
            allow="fullscreen"
            onError={() => setIframeFailed(true)}
            className="w-full h-full border-0 bg-slate-800"
          />
        )}
      </div>
    </div>
  );
}
