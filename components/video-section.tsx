import fs from 'node:fs';
import path from 'node:path';
import { Reveal } from '@/components/motion/reveal';
import { VideoBackground } from '@/components/video-background';

/**
 * Archivo local del video. Copiarlo en `public/videos/` con este nombre.
 * Formato recomendado: MP4 (H.264), sin audio, idealmente < 15 MB.
 */
const VIDEO_PATH = '/videos/essere.mp4';
const POSTER_PATH = '/videos/essere-poster.jpg';

function publicFileExists(publicPath: string) {
  return fs.existsSync(path.join(process.cwd(), 'public', publicPath));
}

export function VideoSection() {
  const hasVideo = publicFileExists(VIDEO_PATH);
  const hasPoster = publicFileExists(POSTER_PATH);

  return (
    <section
      id="video"
      className="relative isolate flex min-h-[75vh] items-center overflow-hidden bg-essere-navy sm:min-h-[90vh]"
    >
      {/* Fondo: video (o degradado de marca si todavía no está el archivo) */}
      {hasVideo ? (
        <VideoBackground
          src={VIDEO_PATH}
          poster={hasPoster ? POSTER_PATH : undefined}
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,var(--essere-blue),transparent_55%),radial-gradient(circle_at_80%_70%,var(--essere-violet),transparent_55%)] opacity-60"
        />
      )}

      {/* Velo oscuro para que el texto se lea sobre cualquier imagen */}
      <div aria-hidden className="absolute inset-0 bg-essere-navy/45" />

      {/* Empalme con la sección oscura anterior (arriba) */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-essere-navy to-transparent"
      />

      {/* Texto sobre el video */}
     <div className="relative mx-auto w-full max-w-5xl px-5 pt-24 pb-48 text-center sm:px-6 sm:pt-32 sm:pb-56">
  <Reveal>
    <p className="text-sm font-bold tracking-[0.3em] text-essere-orange">
      GRACIAS POR ACOMPAÑARNOS
    </p>
    <h2 className="mt-6 font-serif text-5xl leading-[1.05] font-medium text-white drop-shadow-lg sm:text-6xl lg:text-7xl">
      Gracias por ser parte de{' '}
      <span className="italic text-essere-blue">este año.</span>
    </h2>
    <p className="mx-auto mt-6 max-w-2xl text-lg text-white/85 drop-shadow sm:text-xl">
      Entre consultas, movimiento y encuentros, este año construimos Essere
      JUNTOS. Gracias a cada paciente, profesional y familia que nos eligió,
      y por celebrar con nosotros nuestro primer aniversario.
    </p>
    <p className="mt-8 font-serif text-2xl text-white drop-shadow sm:text-3xl">
      <span className="text-essere-orange">✦</span> Felices fiestas{' '}
      <span className="text-essere-orange">✦</span>
    </p>
    <p className="mt-2 text-base text-white/75 sm:text-lg">
      Con cariño, el equipo de ESSERE
    </p>
  </Reveal>
</div>

      {/* Borde inferior irregular: tres capas de ola que terminan en el
          color de fondo de la sección siguiente (Disciplinas) */}
      <svg
        aria-hidden
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-24 w-full sm:h-36 lg:h-44"
      >
        <path
          d="M0,70 C160,15 310,120 490,88 C670,55 790,5 970,45 C1150,85 1300,125 1440,55 L1440,180 L0,180 Z"
          className="fill-essere-blue/40"
        />
        <path
          d="M0,105 C140,60 280,150 460,118 C640,86 760,40 950,82 C1130,120 1290,70 1440,110 L1440,180 L0,180 Z"
          className="fill-essere-orange/35"
        />
        <path
          d="M0,128 C120,160 260,95 420,122 C600,152 700,172 880,140 C1050,108 1180,70 1320,105 C1385,122 1420,134 1440,128 L1440,180 L0,180 Z"
          className="fill-background"
        />
      </svg>
    </section>
  );
}
