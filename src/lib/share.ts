export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export async function shareContent(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<ShareOutcome> {
  const shareUrl = payload.url ?? (typeof window !== 'undefined' ? window.location.href : '');
  const fullText = shareUrl ? `${payload.title}\n\n${payload.text}\n\n${shareUrl}` : `${payload.title}\n\n${payload.text}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: shareUrl || undefined,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if Web Share is rejected by browser/iframe
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(fullText);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}
