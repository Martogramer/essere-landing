'use client';

import { useEffect, useRef } from 'react';

/**
 * Video decorativo de fondo: sin sonido, en loop, sin controles.
 * - `muted` + `playsInline` son obligatorios para que los navegadores
 *   (sobre todo iOS/Safari) permitan el autoplay.
 * - Si la persona tiene activada la preferencia "reducir movimiento"
 *   del sistema, el video se pausa y queda en su primer cuadro.
 */
export function VideoBackground({
  src,
  poster
}: {
  src: string;
  poster?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduceMotion) {
      video.pause();
      return;
    }

    video.play().catch(() => {
      // Autoplay bloqueado (ahorro de batería, etc.): queda la portada/primer cuadro.
    });
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      tabIndex={-1}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    />
  );
}
