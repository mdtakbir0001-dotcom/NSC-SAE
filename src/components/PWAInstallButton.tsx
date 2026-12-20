import { Download, MoreVertical, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Narsingdi Science College App"
        className={`inline-flex items-center justify-center gap-1.5 font-medium text-[#0f2942] bg-amber-300/90 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
          compact
            ? 'px-2.5 py-1.5 min-h-[38px] text-xs'
            : 'px-3.5 py-2 min-h-[40px] text-xs sm:text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  // Keep the compact desktop header slot clean when Chrome has not queued a native prompt.
  if (compact && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        aria-label={
          isIOS
            ? 'Install Narsingdi Science College on iPhone Home Screen'
            : 'How to install Narsingdi Science College App'
        }
        className={`inline-flex items-center justify-center gap-1.5 font-medium text-[#0f2942] bg-amber-300/90 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
          compact
            ? 'px-2.5 py-1.5 min-h-[38px] text-xs'
            : 'px-3.5 py-2 min-h-[40px] text-xs sm:text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-sm p-5 sm:p-6 pb-safe shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="pwa-install-guide-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                {isIOS ? 'Install on iPhone or iPad' : 'Install Narsingdi Science College'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-2 -mr-2 -mt-1 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    Share <Share className="w-3.5 h-3.5 inline" />
                  </span>{' '}
                  button in Safari.
                </li>
                <li>
                  Scroll down and select{' '}
                  <strong className="text-slate-900">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-slate-900">Add</strong> to launch Narsingdi Science
                  College like a native app.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  Open this portal directly in <strong className="text-slate-900">Google Chrome</strong>.
                </li>
                <li>
                  Tap the browser menu{' '}
                  <span className="inline-flex items-center font-semibold text-slate-900">
                    <MoreVertical className="w-3.5 h-3.5 inline" />
                  </span>{' '}
                  in the top-right corner (or the install icon in the address bar on desktop).
                </li>
                <li>
                  Tap <strong className="text-slate-900">Install app</strong> or{' '}
                  <strong className="text-slate-900">Add to Home screen</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
