import type { PlaybackSourceType } from '../types/database';

/**
 * Safely validates and resolves playback URLs and source types.
 * Prevents javascript:/data: injection while supporting MP4, HLS (.m3u8),
 * and iframe embed players (YouTube, Vimeo, external streaming players).
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolvePlaybackType(url: string, explicitType?: PlaybackSourceType): PlaybackSourceType {
  if (!isSafeHttpUrl(url)) return 'embed';
  const lower = url.toLowerCase();

  if (lower.includes('.m3u8')) return 'hls';
  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(lower)) return 'mp4';

  if (
    lower.includes('youtube.com/') ||
    lower.includes('youtu.be/') ||
    lower.includes('vimeo.com/') ||
    lower.includes('dailymotion.com/')
  ) {
    return 'embed';
  }

  return explicitType ?? 'mp4';
}

export function toEmbedUrl(rawUrl: string): string | null {
  if (!isSafeHttpUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0` : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) return rawUrl;
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}?autoplay=1&rel=0`;
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}?autoplay=1`;
      }
    }

    return rawUrl;
  } catch {
    return null;
  }
}
