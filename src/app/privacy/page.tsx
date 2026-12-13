import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — Toolx - Hello Ghana",
  description: "Privacy Policy for Toolx - Hello Ghana (https://toolx.helloghana.app).",
};

export default function PrivacyPage() {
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
          <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            How Toolx - Hello Ghana (toolx.helloghana.app) handles your local workspace data and optional account information.
          </p>
        </div>

        <section className="space-y-6 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">1. Local-First Processing</h2>
            <p>
              Hello Ghana is designed as a privacy-first workspace. Your documents, PDFs, spreadsheets, slides, and designs are processed locally in your browser and saved to your device&apos;s IndexedDB storage.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">2. Information We Collect</h2>
            <p>
              If you create an account, we collect your name, email address, and authentication metadata to manage your profile, plan status, and community participation.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">3. Payments &amp; Billing</h2>
            <p>
              Subscription payments are processed securely through our payment provider. We store only plan status and transaction reference metadata needed to activate your plan.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">4. Data Control &amp; Deletion</h2>
            <p>
              You can clear your local workspace data at any time from Settings. You may also request account deletion by contacting support.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">5. Updates to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Continued use of Hello Ghana after updates constitutes acceptance of the revised policy. See also our{" "}
              <Link href="/terms" className="text-amber-600 dark:text-amber-400 hover:underline font-medium">
                Terms of Use
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
