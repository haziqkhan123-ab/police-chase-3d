import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { CONTACT_EMAIL_PLACEHOLDER, SiteLayout } from '../components/SiteLayout';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setFeedback({ tone: 'err', text: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFeedback({ tone: 'err', text: 'Please enter a valid email address.' });
      return;
    }
    if (trimmedMessage.length < 10) {
      setFeedback({ tone: 'err', text: 'Please write a message of at least 10 characters.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { sent?: boolean; message?: string };
      if (!res.ok || !data.sent) {
        setFeedback({
          tone: 'err',
          text:
            data.message ||
            `Could not send message via the form endpoint. Please email ${CONTACT_EMAIL_PLACEHOLDER} directly.`,
        });
        return;
      }

      setName('');
      setEmail('');
      setMessage('');
      setFeedback({
        tone: 'ok',
        text: data.message || 'Thank you. Your message has been received.',
      });
    } catch {
      setFeedback({
        tone: 'err',
        text: `The contact endpoint is unreachable on this host. Please email ${CONTACT_EMAIL_PLACEHOLDER} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SiteLayout>
      <PageMeta
        title="Contact Us – Police Chase 3D"
        description="Contact the Police Chase 3D website team for bug reports, gameplay feedback, or general inquiries."
        canonicalPath="/contact"
      />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
          {/* Contact Information */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div>
              <div className="text-xs font-medium text-red-400 mb-2">Contact Us</div>
              <h1 className="font-display text-4xl font-bold text-white tracking-tight">
                Get in Touch
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
                Found a bug, have a suggestion for new missions or vehicles, or need help with the website? Send us a message using the form or reach out by email.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0c121e] p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-blue-400 text-sm font-medium">
                <Mail className="w-4 h-4" />
                <span>Support Email</span>
              </div>
              <a
                href={`mailto:${CONTACT_EMAIL_PLACEHOLDER}`}
                className="font-mono-num text-sm text-white hover:text-blue-300 transition-colors break-all"
              >
                {CONTACT_EMAIL_PLACEHOLDER}
              </a>
              <p className="text-xs text-slate-400 mt-1">
                Placeholder address — replace with your live support email before public launch.
              </p>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed">
              Messages submitted here are used solely to respond to your inquiry. Review our{' '}
              <Link to="/privacy" className="text-blue-400 hover:underline">
                Privacy Policy
              </Link>{' '}
              for details on how data is handled.
            </div>
          </div>

          {/* Contact Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-3 rounded-2xl border border-white/12 bg-[#0c121e] p-6 sm:p-8 flex flex-col gap-5"
          >
            <div>
              <label htmlFor="contact-name" className="block text-sm font-medium text-slate-200 mb-2">
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full px-4 py-3 rounded-lg bg-[#070a0f] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-sm font-medium text-slate-200 mb-2">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-lg bg-[#070a0f] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium text-slate-200 mb-2">
                Message
              </label>
              <textarea
                id="contact-message"
                required
                rows={6}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about the issue, device/browser, or idea you'd like to share..."
                className="w-full px-4 py-3 rounded-lg bg-[#070a0f] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-y"
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`px-4 py-3 rounded-lg border text-sm flex items-start gap-2.5 ${
                  feedback.tone === 'ok'
                    ? 'bg-emerald-950/50 border-emerald-400/40 text-emerald-100'
                    : 'bg-red-950/50 border-red-400/40 text-red-100'
                }`}
              >
                {feedback.tone === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </div>
    </SiteLayout>
  );
}
