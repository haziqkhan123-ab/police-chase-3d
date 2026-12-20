import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Car,
  CloudRain,
  Gamepad2,
  Map,
  Play,
  Shield,
  X,
} from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { SiteLayout } from '../components/SiteLayout';

const HERO_IMAGE = '/src/assets/images/hero_police_chase_1797782100081.jpg';

const SCREENSHOTS = [
  {
    src: '/src/assets/images/shot_downtown_pursuit_1797782099411.jpg',
    title: 'Downtown Sunset Pursuit',
    caption: 'Weave through multi-lane city traffic while closing in on fleeing sports cars.',
  },
  {
    src: '/src/assets/images/shot_night_rain_chase_1797782101001.jpg',
    title: 'Night Rain Operations',
    caption: 'Dynamic rainfall, wet asphalt reflections, and flashing lightbars across urban highways.',
  },
  {
    src: '/src/assets/images/shot_police_garage_1797782101611.jpg',
    title: 'Interceptor Fleet Garage',
    caption: 'Unlock patrol sedans, wide-body coupes, tactical SUVs, liveries, and engine upgrades.',
  },
];

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#0b1220] via-[#131d30] to-[#260d12] flex flex-col items-center justify-center text-slate-300 p-6 text-center`}
      >
        <Shield className="w-8 h-8 text-blue-400 mb-2" />
        <span className="font-display text-sm font-semibold">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomePage() {
  const [lightbox, setLightbox] = useState<typeof SCREENSHOTS[number] | null>(null);

  return (
    <SiteLayout>
      <PageMeta
        title="Police Chase 3D – Browser Police Pursuit Driving Game"
        description="Play Police Chase 3D free in your browser. Drive patrol interceptors across 500 city pursuit missions, dynamic weather, traffic AI, and unlockable cars on PC and mobile."
        canonicalPath="/"
      />

      {/* Full-bleed Hero Banner */}
      <section className="relative w-full min-h-[520px] lg:min-h-[620px] flex items-end overflow-hidden bg-[#070a0f]">
        <ResilientImage
          src={HERO_IMAGE}
          alt="Police Chase 3D patrol interceptors racing through a rain-lit city avenue"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070a0f] via-[#070a0f]/55 to-[#070a0f]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070a0f]/90 via-[#070a0f]/45 to-transparent"
        />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 pb-12 sm:pb-16 pt-24">
          <div className="max-w-2xl">
            <div className="text-xs sm:text-sm font-medium text-blue-300 tracking-wide mb-3">
              3D Browser Driving Game · Desktop, Android &amp; Tablet
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.05] text-balance">
              High-Speed City Pursuits in Your Browser
            </h1>
            <p className="text-slate-200 text-base sm:text-lg mt-4 leading-relaxed max-w-xl">
              Take the wheel of American-style police interceptors, outdrive fleeing suspects through busy city intersections, and progress through 500 playable pursuit missions with zero downloads.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-7">
              <Link
                to="/play"
                className="flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-base font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Now</span>
              </Link>
              <Link
                to="/play#controls"
                className="px-5 py-3.5 rounded-lg bg-[#0d1421]/90 hover:bg-[#172338] border border-white/15 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Controls &amp; Guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Numbers Strip */}
      <section className="border-y border-white/10 bg-[#090d16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="font-mono-num text-3xl sm:text-4xl font-bold text-white">500</div>
            <div className="text-xs sm:text-sm text-slate-400 mt-1">Standard pursuit missions</div>
          </div>
          <div>
            <div className="font-mono-num text-3xl sm:text-4xl font-bold text-blue-400">10</div>
            <div className="text-xs sm:text-sm text-slate-400 mt-1">Escalating city chapters</div>
          </div>
          <div>
            <div className="font-mono-num text-3xl sm:text-4xl font-bold text-red-400">6</div>
            <div className="text-xs sm:text-sm text-slate-400 mt-1">Patrol &amp; pursuit vehicles</div>
          </div>
          <div>
            <div className="font-mono-num text-3xl sm:text-4xl font-bold text-white">3</div>
            <div className="text-xs sm:text-sm text-slate-400 mt-1">Smooth driving cameras</div>
          </div>
        </div>
      </section>

      {/* Game Screenshots Showcase */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs font-medium text-red-400 mb-2">Gallery</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Inside the Pursuit
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Wide multi-lane boulevards, changing lighting from day to night, rainfall reflections, and a full vehicle fleet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SCREENSHOTS.map((shot) => (
            <button
              key={shot.src}
              type="button"
              onClick={() => setLightbox(shot)}
              className="group text-left flex flex-col bg-[#0c111b] border border-white/10 rounded-xl overflow-hidden hover:border-blue-500/60 transition-colors cursor-pointer"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#0a0f18]">
                <ResilientImage
                  src={shot.src}
                  alt={shot.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-bold text-white group-hover:text-blue-300 transition-colors">
                  {shot.title}
                </h3>
                <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{shot.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Features Asymmetric Bento Grid */}
      <section className="bg-[#090d16] border-y border-white/10 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-10">
            <div className="text-xs font-medium text-blue-400 mb-2">Features</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for Fast Browser Action
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 rounded-xl bg-[#0c121e] border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 text-red-400 mb-3">
                  <Map className="w-5 h-5" />
                  <span className="text-xs font-medium text-slate-300">01. Dynamic City Grid</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  500 Missions Across Five Distinct Pursuit Modes
                </h3>
                <p className="text-sm sm:text-base text-slate-300 mt-2.5 leading-relaxed max-w-2xl">
                  Switch between Takedown, Ram Blitz, Close Tail, Clean Run, and Boss Hunt encounters. Each mission includes a briefing, time limit, intelligent suspect lane weaving, and unannounced mid-pursuit twists.
                </p>
              </div>
              <div className="text-xs text-slate-400 pt-4 border-t border-white/8">
                Optional Premium Edition unlocks 50 extra Black Ops missions (#501–#550) when payments are enabled.
              </div>
            </div>

            <div className="rounded-xl bg-[#0c121e] border border-white/10 p-6 sm:p-7 flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-blue-400">
                <CloudRain className="w-5 h-5" />
                <span className="text-xs font-medium text-slate-300">02. Atmosphere</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Day, Sunset, Night &amp; Rain
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Real-time lighting presets, wet road surface reflections, glowing headlights, streetlamps, and dynamic shadows adjustable from Settings.
              </p>
            </div>

            <div className="rounded-xl bg-[#0c121e] border border-white/10 p-6 sm:p-7 flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-blue-400">
                <Car className="w-5 h-5" />
                <span className="text-xs font-medium text-slate-300">03. Garage &amp; Shop</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Unlock Interceptors &amp; Upgrades
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Spend earned pursuit coins on the Pursuit Coupe, Tactical SUV, Apex Interceptor, custom paint liveries, and 5-stage engine tunes.
              </p>
            </div>

            <div className="rounded-xl bg-[#0c121e] border border-white/10 p-6 sm:p-7 flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-red-400">
                <Camera className="w-5 h-5" />
                <span className="text-xs font-medium text-slate-300">04. Camera System</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Three Smooth Pursuit Views
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Toggle instantly between Third-Person Chase, Close Follow, and First-Person Hood Driving views using C or the HUD button.
              </p>
            </div>

            <div className="rounded-xl bg-[#0c121e] border border-white/10 p-6 sm:p-7 flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-blue-400">
                <Gamepad2 className="w-5 h-5" />
                <span className="text-xs font-medium text-slate-300">05. Controls</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Desktop &amp; Android Ready
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Drive with WASD or Arrow keys, Space handbrake, and H siren on PC, or responsive on-screen touch pedals and steering buttons on phones and tablets.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="rounded-2xl border border-white/12 bg-gradient-to-r from-[#0f172a] via-[#0c111b] to-[#1f0d12] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Ready to Start Your First Pursuit?
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2 leading-relaxed">
              Launch Police Chase 3D instantly in your browser. Your unlocked cars, coins, and mission records save automatically on your device.
            </p>
          </div>
          <Link
            to="/play"
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-base font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Now</span>
          </Link>
        </div>
      </section>

      {/* Screenshot Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/90 p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full bg-[#0b1019] border border-white/15 rounded-xl overflow-hidden"
          >
            <div className="relative aspect-video bg-black">
              <ResilientImage
                src={lightbox.src}
                alt={lightbox.title}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setLightbox(null)}
                className="absolute top-3 right-3 p-2 rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">{lightbox.title}</h3>
                <p className="text-sm text-slate-400">{lightbox.caption}</p>
              </div>
              <Link
                to="/play"
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Now</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
