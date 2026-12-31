import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of use — ChooseYourCreator",
  description: "The rules for using ChooseYourCreator as a brand or a creator.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="31 December 2026">
      <p>These terms apply when you use ChooseYourCreator. By creating an account you agree to them and to our <Link href="/privacy">Privacy policy</Link>.</p>

      <h2>What we do</h2>
      <p>We give brands and creators a place to find each other, agree terms in writing, exchange work and pay. The deal for a piece of work is between the brand and the creator; we are not their employer or agent.</p>

      <h2>Your account</h2>
      <ul>
        <li>Give true information and keep it up to date.</li>
        <li>Keep your login safe. You are responsible for what is done with it.</li>
        <li>Connect only social accounts you own or are allowed to manage.</li>
      </ul>

      <h2>Agreements and payment</h2>
      <ul>
        <li>Each job is set out in an agreement that both sides sign. Its deliverables, fee, deadlines, revision rounds and usage rights bind you both. You may also be asked to accept a separate platform agreement before signing.</li>
        <li>For a paid job the brand pays before work starts, and the fee is held until the work is approved.</li>
        <li>A submitted deliverable that is not reviewed in the time stated in the agreement is approved automatically.</li>
        <li>A commission is deducted from the creator’s payout. The rate is shown before you agree.</li>
        <li>Either side can open a dispute. Payment for the work in dispute is frozen while our team reviews it.</li>
        <li>You are responsible for your own taxes.</li>
      </ul>

      <h2>Plans</h2>
      <p>Brand plans, their limits and prices are shown before you subscribe. You can cancel a subscription under Billing.</p>

      <h2>Content and conduct</h2>
      <ul>
        <li>You keep the rights to what you upload, and allow us to store and show it to run the service. Rights a brand gets in a creator’s work are the ones written in the agreement.</li>
        <li>Follow the law and each social platform’s rules, including disclosing paid promotions.</li>
        <li>No fake followers or engagement, fraud, harassment, unlawful or infringing content, or attempts to break or scrape the service.</li>
        <li>Reviews must be honest and about a deal you completed.</li>
      </ul>

      <h2>Suspension and closing</h2>
      <p>We may suspend or close an account that breaks these terms or puts others at risk. You can delete yours at any time once open deals and payments are finished; see <Link href="/data-deletion">Data deletion</Link>.</p>

      <h2>Limits</h2>
      <p>We do not promise that you will get work or results from a campaign, or that the service will never be interrupted. Figures from social platforms are reported by those platforms and may be delayed or wrong. Nothing here removes rights the law does not allow us to remove.</p>

      <h2>Changes and contact</h2>
      <p>We may update these terms and will change the date above. Questions: <Contact />.</p>
    </LegalPage>
  );
}
