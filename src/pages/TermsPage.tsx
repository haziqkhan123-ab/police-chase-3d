import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { CONTACT_EMAIL_PLACEHOLDER, SiteLayout } from '../components/SiteLayout';

export function TermsPage() {
  return (
    <SiteLayout>
      <PageMeta
        title="Terms and Conditions – Police Chase 3D"
        description="Terms and Conditions governing use of the Police Chase 3D website, gameplay rules, user responsibilities, and intellectual property."
        canonicalPath="/terms"
      />

      <article className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-xs font-medium text-blue-400 mb-2">Legal</div>
        <h1 className="font-display text-4xl font-bold text-white tracking-tight">
          Terms and Conditions
        </h1>
        <p className="text-xs text-slate-400 mt-2">Last updated: December 20, 2026</p>

        <div className="mt-10 flex flex-col gap-8 text-sm sm:text-base text-slate-300 leading-relaxed">
          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">1. Acceptance of Terms</h2>
            <p>
              By accessing or playing Police Chase 3D on this website, you agree to these Terms and Conditions and our{' '}
              <Link to="/privacy" className="text-blue-400 hover:underline">
                Privacy Policy
              </Link>
              . If you do not agree with these terms, please discontinue use of the website.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">2. Gameplay Rules</h2>
            <p>
              Police Chase 3D is a fictional, entertainment-only 3D driving game. All pursuit driving, collisions, and stunts take place inside a virtual simulation—always obey real-world traffic laws and drive safely offline.
            </p>
            <p className="mt-2">
              You may not attempt to reverse-engineer, exploit, automate, disrupt server endpoints, manipulate payment or ad verification checks, or bypass access controls protecting the website or its admin console.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              3. User Responsibilities
            </h2>
            <p>
              You are responsible for ensuring your device and browser support WebGL rendering, for keeping your browser storage intact if you wish to preserve local game saves, and for providing accurate, respectful content when submitting messages through the contact form.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              4. Virtual Coins &amp; Optional Purchases
            </h2>
            <p>
              Patrol Coins earned in gameplay are virtual items with no cash value and cannot be exchanged for real money. Any optional real-money bundles or Premium Edition upgrades are disabled until verified server-side payment credentials are connected. Where enabled, items are granted only after payment confirmation from the payment processor.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              5. Intellectual Property
            </h2>
            <p>
              All original website design, text, layout, source code, procedural audio, textures, and artwork displayed on Police Chase 3D are protected by applicable copyright and intellectual property laws. You may play the game for personal, non-commercial enjoyment, but you may not copy, resell, redistribute, or re-host the website or game assets without permission.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              6. Third-Party Services &amp; Links
            </h2>
            <p>
              This website may link to or integrate third-party services such as font providers, hosting infrastructure, payment processors, or advertising networks (only when validly configured). We are not responsible for the content, availability, or privacy practices of external websites.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              7. Disclaimer &amp; Limitation of Liability
            </h2>
            <p>
              Police Chase 3D is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of uninterrupted access, error-free performance, or preservation of local browser saves. To the fullest extent permitted by law, the website operators shall not be liable for any indirect, incidental, or consequential damages resulting from use of the site or inability to access it.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              8. Changes &amp; Contact
            </h2>
            <p>
              We may revise these terms periodically; continued use of the website constitutes acceptance of the updated terms. Questions regarding these Terms and Conditions can be sent to{' '}
              <a href={`mailto:${CONTACT_EMAIL_PLACEHOLDER}`} className="text-blue-400 hover:underline">
                {CONTACT_EMAIL_PLACEHOLDER}
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteLayout>
  );
}
