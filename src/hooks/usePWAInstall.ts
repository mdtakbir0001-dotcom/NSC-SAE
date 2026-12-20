import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
}

const listeners = new Set<() => void>();
let initialized = false;

let state: PWAInstallState = {
  deferredPrompt: null,
  isInstalled: false,
  isIOS: false,
};

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isClassicIOS = /iphone|ipad|ipod/.test(ua);
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

/**
 * Attaches global PWA install listeners once at app startup so
 * `beforeinstallprompt` is never missed before React components mount.
 */
export function initPWAInstallListeners(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  state = {
    deferredPrompt: state.deferredPrompt,
    isInstalled: detectStandalone(),
    isIOS: detectIOS(),
  };

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    state = {
      ...state,
      deferredPrompt: e as BeforeInstallPromptEvent,
      isInstalled: false,
    };
    notifyListeners();
  };

  const handleAppInstalled = () => {
    state = {
      ...state,
      deferredPrompt: null,
      isInstalled: true,
    };
    notifyListeners();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  const handleDisplayModeChange = (e: MediaQueryListEvent) => {
    state = {
      ...state,
      isInstalled: e.matches || detectStandalone(),
      deferredPrompt: e.matches ? null : state.deferredPrompt,
    };
    notifyListeners();
  };
  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleDisplayModeChange);
  }
}

async function triggerInstall(): Promise<boolean> {
  const promptEvent = state.deferredPrompt;
  if (!promptEvent) return false;

  // Clear immediately because BeforeInstallPromptEvent.prompt() can only be called once.
  state = { ...state, deferredPrompt: null };
  notifyListeners();

  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      state = { ...state, isInstalled: true, deferredPrompt: null };
      notifyListeners();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<PWAInstallState>(() => {
    initPWAInstallListeners();
    return state;
  });

  useEffect(() => {
    initPWAInstallListeners();
    const sync = () => setSnapshot(state);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return {
    isInstallable: Boolean(snapshot.deferredPrompt),
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    install: triggerInstall,
  };
}
