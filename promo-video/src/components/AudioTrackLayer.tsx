import React, { useEffect, useState } from 'react';
import {
  Audio,
  Easing,
  getStaticFiles,
  interpolate,
  staticFile,
  useRemotionEnvironment,
} from 'remotion';
import { AUDIO_FADE_START_FRAME, DURATION_IN_FRAMES } from '../lib/rhythm';

const TRACK_FILE = 'Calculus_of_Motion.mp3';
const STUDIO_AUDIO_CACHE_FILE = 'Calculus_of_Motion.studio.txt';
const FADE_OUT_EASE = Easing.bezier(0.32, 0, 0.67, 1);

const studioBlobUrlCache = new Map<string, string>();
const studioBlobPromiseCache = new Map<string, Promise<string>>();

function decodeBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Fetches the plain-text base64 audio cache in Remotion Studio and converts it
 * once into a persistent in-memory `blob:` URL so browser download managers
 * never intercept `localhost/*.mp3` range requests mid-playback.
 */
function loadStudioAudioBlobUrl(txtUrl: string): Promise<string> {
  const cachedUrl = studioBlobUrlCache.get(txtUrl);
  if (cachedUrl) {
    return Promise.resolve(cachedUrl);
  }

  const inflight = studioBlobPromiseCache.get(txtUrl);
  if (inflight) {
    return inflight;
  }

  const promise = fetch(txtUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          `Failed to load Studio audio cache (${response.status} ${response.statusText})`
        );
      }
      return response.text();
    })
    .then((base64Text) => {
      const bytes = decodeBase64ToBytes(base64Text.trim());
      const blob = new Blob([bytes], { type: 'audio/mpeg' });
      const blobUrl = URL.createObjectURL(blob);
      studioBlobUrlCache.set(txtUrl, blobUrl);
      return blobUrl;
    })
    .catch((err) => {
      studioBlobPromiseCache.delete(txtUrl);
      throw err;
    });

  studioBlobPromiseCache.set(txtUrl, promise);
  return promise;
}

/**
 * Loads `public/Calculus_of_Motion.mp3` starting at 0s and executes a smooth
 * 1-bar (96-frame) fade-out over frames 2592 -> 2688.
 */
export const AudioTrackLayer: React.FC = () => {
  const { isStudio } = useRemotionEnvironment();
  const files = getStaticFiles();
  const hasTrack = files.some((f) => f.name === TRACK_FILE);
  const hasStudioCache = files.some((f) => f.name === STUDIO_AUDIO_CACHE_FILE);

  const directMp3Src = hasTrack ? staticFile(TRACK_FILE) : null;
  const studioCacheUrl =
    isStudio && hasStudioCache ? staticFile(STUDIO_AUDIO_CACHE_FILE) : null;

  const [studioSrc, setStudioSrc] = useState<string | null>(() => {
    if (!studioCacheUrl) {
      return null;
    }
    return studioBlobUrlCache.get(studioCacheUrl) ?? null;
  });

  useEffect(() => {
    if (!studioCacheUrl) {
      return;
    }

    const cached = studioBlobUrlCache.get(studioCacheUrl);
    if (cached) {
      setStudioSrc(cached);
      return;
    }

    let cancelled = false;
    loadStudioAudioBlobUrl(studioCacheUrl)
      .then((blobUrl) => {
        if (!cancelled) {
          setStudioSrc(blobUrl);
        }
      })
      .catch(() => {
        if (!cancelled && directMp3Src) {
          setStudioSrc(directMp3Src);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [studioCacheUrl, directMp3Src]);

  if (!hasTrack) {
    return null;
  }

  const resolvedSrc = studioCacheUrl ? studioSrc : directMp3Src;
  if (!resolvedSrc) {
    return null;
  }

  return (
    <Audio
      src={resolvedSrc}
      name={TRACK_FILE}
      volume={(frame) => {
        if (frame < AUDIO_FADE_START_FRAME) {
          return 0.94;
        }
        return interpolate(
          frame,
          [AUDIO_FADE_START_FRAME, DURATION_IN_FRAMES],
          [0.94, 0],
          {
            easing: FADE_OUT_EASE,
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }
        );
      }}
    />
  );
};
