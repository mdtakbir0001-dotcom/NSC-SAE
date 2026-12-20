import { MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const DISMISS_KEY = 'nsc_pwa_banner_dismissed';

function readDismissed(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissed());
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors in private mode.
    }
  }

  async function handleInstallClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <div
        role="region"
        aria-label="Install Narsingdi Science College app"
        className="bg-[#0f1e36] border-b border-white/10 text-white"
      >
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="NSC App Icon"
              className="w-8 h-8 rounded-lg bg-white p-0.5 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold leading-tight truncate">
                Narsingdi Science College App
              </p>
              <p className="text-[11px] text-slate-300 leading-tight truncate">
                {isInstallable
                  ? 'Ready to install for quick home-screen access'
                  : 'Add to your home screen for faster access'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[36px] text-xs font-semibold text-[#0f1e36] bg-amber-300 hover:bg-amber-200 active:scale-[0.98] rounded-lg transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Install App</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install banner"
              className="inline-flex items-center justify-center w-8 h-8 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-banner-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-sm p-5 sm:p-6 pb-safe shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="pwa-banner-guide-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                {isIOS ? 'Install on iPhone or iPad' : 'Install via Chrome'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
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
                  Scroll down and tap <strong className="text-slate-900">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-slate-900">Add</strong> to finish installing the NSC App.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  Make sure this portal is open in <strong className="text-slate-900">Google Chrome</strong> (not an in-app preview).
                </li>
                <li>
                  Tap the Chrome menu{' '}
                  <span className="inline-flex items-center font-semibold text-slate-900">
                    <MoreVertical className="w-3.5 h-3.5 inline" />
                  </span>{' '}
                  at the top right (or the install icon in the address bar on desktop).
                </li>
                <li>
                  Choose <strong className="text-slate-900">Install app</strong> or{' '}
                  <strong className="text-slate-900">Add to Home screen</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
