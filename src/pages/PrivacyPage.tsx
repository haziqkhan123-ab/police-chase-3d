import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { CONTACT_EMAIL_PLACEHOLDER, SiteLayout } from '../components/SiteLayout';

export function PrivacyPage() {
  return (
    <SiteLayout>
      <PageMeta
        title="Privacy Policy – Police Chase 3D"
        description="Privacy Policy for Police Chase 3D detailing browser storage, cookies, analytics, optional payments, and Google advertising disclosures."
        canonicalPath="/privacy"
      />

      <article className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-xs font-medium text-blue-400 mb-2">Legal</div>
        <h1 className="font-display text-4xl font-bold text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs text-slate-400 mt-2">Last updated: December 20, 2026</p>

        <div className="mt-10 flex flex-col gap-8 text-sm sm:text-base text-slate-300 leading-relaxed">
          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">1. Overview</h2>
            <p>
              This Privacy Policy explains how Police Chase 3D collects, uses, and protects information when you visit this website or play the browser game. We aim to keep data collection minimal and transparent.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              2. Game Progress &amp; Local Browser Storage
            </h2>
            <p>
              Police Chase 3D stores your game progress directly on your device using browser <code className="font-mono-num text-xs bg-white/10 px-1.5 py-0.5 rounded">localStorage</code>. This includes earned coins, unlocked vehicles and liveries, engine upgrade level, mission completion records, best times, graphics and audio settings, and a randomly generated anonymous session identifier used only to count unique daily visits. Clearing your browser data will remove this locally stored progress.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              3. Cookies &amp; Analytics
            </h2>
            <p>
              When the website backend is active, we record basic anonymous visit counts and daily active player totals using the randomly generated session identifier stored in your browser—no names, home addresses, or personal profiles are required to play. Essential storage entries may be used to remember your preferences and gameplay state. You can control or delete cookies and local storage at any time through your browser settings.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              4. Advertising &amp; Google Advertising Disclosures
            </h2>
            <p>
              <strong className="text-white font-semibold">Current status:</strong> Third-party advertising services are <strong className="text-white font-semibold">not currently active</strong> on this website unless valid publisher credentials are explicitly configured by the site operator. We do not display fake ads or simulate advertising impressions.
            </p>
            <p className="mt-3">
              If and when Google advertising services (such as Google AdSense or Google AdMob for H5 games) are enabled in the future:
            </p>
            <ul className="list-disc pl-6 mt-2 flex flex-col gap-1.5 text-slate-300">
              <li>
                Third-party vendors, including Google, may use cookies or device identifiers to serve ads based on a user&apos;s prior visits to this website or other websites.
              </li>
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to this site and/or other sites on the Internet.
              </li>
              <li>
                Users may opt out of personalized advertising by visiting Google Ads Settings (<a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">adssettings.google.com</a>) or third-party opt-out portals such as <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">aboutads.info/choices</a>.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              5. Optional Purchases &amp; Payment Processing
            </h2>
            <p>
              Optional real-money packages and the Premium Edition remain disabled unless a live payment provider (such as Stripe) is configured on the server. When enabled, payments are processed directly by the external payment provider over HTTPS. This website does not collect, process, or store your credit card number or banking details.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              6. Contact Form Submissions
            </h2>
            <p>
              If you submit a message through our{' '}
              <Link to="/contact" className="text-blue-400 hover:underline">
                Contact Us
              </Link>{' '}
              form, the name, email address, and message you voluntarily provide are used solely to review and respond to your inquiry.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              7. Children&apos;s Privacy
            </h2>
            <p>
              This website does not knowingly collect personally identifiable information from children under the age of 13. If you believe a child has submitted personal information via the contact form, please contact us so it can be removed.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              8. Contact &amp; Updates
            </h2>
            <p>
              We may update this Privacy Policy as features or integrated services change. Any updates will be posted on this page with an updated date. For privacy questions, email{' '}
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
