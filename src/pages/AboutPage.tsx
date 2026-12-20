import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { SiteLayout } from '../components/SiteLayout';

const GARAGE_BANNER = '/src/assets/images/shot_police_garage_1797782101611.jpg';

const MODES = [
  {
    name: 'Takedown',
    detail: 'Stay within pursuit range and wear down the suspect vehicle until the apprehension bar fills completely.',
  },
  {
    name: 'Ram Blitz',
    detail: 'Deliver controlled high-speed side or rear impacts to hit the required ram target before the timer expires.',
  },
  {
    name: 'Close Tail',
    detail: 'Shadow the fleeing vehicle closely through dense city intersections to gather lock-on progress.',
  },
  {
    name: 'Clean Run',
    detail: 'Intercept the target while keeping patrol cruiser damage minimal across crowded traffic lanes.',
  },
  {
    name: 'Boss Hunt',
    detail: 'Chapter finale pursuits featuring faster syndicate vehicles, heavier armor, and dynamic mid-chase twists.',
  },
];

export function AboutPage() {
  return (
    <SiteLayout>
      <PageMeta
        title="About Us – Police Chase 3D"
        description="Learn about Police Chase 3D, its 500 city pursuit missions, unlockable patrol vehicles, controls, and browser-based 3D driving technology."
        canonicalPath="/about"
      />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-12">
        <header className="max-w-3xl">
          <div className="text-xs font-medium text-blue-400 mb-2">About Police Chase 3D</div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight text-balance">
            Built for Instant 3D Police Pursuits on Any Device
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mt-4 leading-relaxed">
            Police Chase 3D is a browser-based driving and pursuit game focused on responsive arcade-simulation handling, wide city streets, and exciting mission progression without requiring app store downloads or heavy installs.
          </p>
        </header>

        <div className="aspect-video w-full rounded-2xl overflow-hidden border border-white/10 bg-[#0b1019]">
          <img
            src={GARAGE_BANNER}
            alt="Police Chase 3D vehicle fleet lined up inside an underground garage"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-white/10 pt-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">About the Game</h2>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              Every pursuit drops you into a bustling 3D metropolitan road grid featuring multi-lane avenues, skyscrapers, streetlights, traffic signals, and intelligent civilian traffic. Suspect vehicles actively react to your patrol car, weave between lanes, and trigger mid-chase twists that keep each case tense until the final second.
            </p>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              Successful arrests reward Patrol Coins that can be used inside the Garage and Shop to unlock faster vehicles, custom paint liveries, and 5-stage engine performance upgrades.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">About This Website</h2>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              This website serves as the official home for playing Police Chase 3D online, reading driving controls and mission instructions, checking updates, and reaching out with bug reports or feedback.
            </p>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              The game runs entirely inside modern browsers using React, TypeScript, Vite, Three.js WebGL graphics, and synthesized Web Audio sound effects—optimized for smooth performance across desktop PCs, Android smartphones, and tablets.
            </p>
          </div>
        </section>

        <section className="border-t border-white/10 pt-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-6">
            Five Pursuit Mission Modes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODES.map((mode) => (
              <div
                key={mode.name}
                className="rounded-xl border border-white/10 bg-[#0c121e] p-5"
              >
                <h3 className="font-display text-lg font-bold text-white">{mode.name}</h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">{mode.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-2xl border border-white/12 bg-[#0c121e] p-7 sm:p-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Hit the Streets</h2>
            <p className="text-sm text-slate-300 mt-1">
              Jump straight into the 3D city with your Patrol Cruiser and chase down your first suspect.
            </p>
          </div>
          <Link
            to="/play"
            className="flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Now</span>
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
