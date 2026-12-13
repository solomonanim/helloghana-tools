import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Use — Toolx - Hello Ghana",
  description: "Terms of Use for Toolx - Hello Ghana (https://toolx.helloghana.app).",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-transparent text-gray-900 dark:text-gray-100">
      <div className="max-w-3xl mx-auto px-5 py-10 space-y-8">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 pb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Toolx - Hello Ghana
          </Link>
          <span className="text-xs text-gray-500">Last updated: December 6, 2026</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Terms of Use</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Please read these Terms of Use carefully before using Hello Ghana.
          </p>
        </div>

        <section className="space-y-6 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Hello Ghana (&ldquo;the Platform&rdquo;), you agree to be bound by these Terms of Use and our{" "}
              <Link href="/privacy" className="text-amber-600 dark:text-amber-400 hover:underline font-medium">
                Privacy Policy
              </Link>
              . If you do not agree, please do not use the Platform.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">2. Student &amp; Productivity Tools</h2>
            <p>
              Hello Ghana provides browser-based document editing, PDF utilities, spreadsheets, presentations, design studios, study calculators, and community discussion features. Most tools run locally in your browser without requiring installation.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3. User Accounts &amp; Responsibilities</h2>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. You agree not to misuse the Platform, upload unlawful content, or attempt to disrupt service availability.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">4. Community Hub Guidelines</h2>
            <p>
              When posting ideas, discussions, or replies in the Community Hub, you agree to remain respectful, avoid spam or harassment, and only share content you have the right to post.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">5. Subscriptions &amp; Billing</h2>
            <p>
              Core student tools are available for free. Paid plans (Pro and Executive) unlock additional studio and AI capabilities and are billed according to the selected monthly or annual cycle.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">6. Contact</h2>
            <p>
              Questions about these Terms can be directed to the Hello Ghana team via the Community Hub or your workspace support channel.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
