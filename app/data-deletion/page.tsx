import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Data deletion — ChooseYourCreator",
  description: "How to disconnect Instagram, Facebook or YouTube and delete your ChooseYourCreator account and data.",
};

export default function DataDeletionPage() {
  return (
    <LegalPage title="Data deletion" updated="31 December 2026">
      <h2>Disconnect Instagram, Facebook or YouTube</h2>
      <ol>
        <li>Sign in and open <Link href="/social">Social accounts</Link>.</li>
        <li>Choose <strong>Disconnect</strong> on the account and confirm.</li>
      </ol>
      <p>This deletes the stored access token and the account’s profile figures. Performance figures already recorded for posts you delivered under an agreement stay with that agreement.</p>
      <p>You can also remove our access from the platform itself: in Facebook under Settings → Business integrations, in Instagram under Settings → Apps and websites, and in Google under <a href="https://myaccount.google.com/permissions">account permissions</a>. To have the data we already hold removed as well, disconnect here or ask us.</p>

      <h2>Delete your account</h2>
      <ol>
        <li>Sign in and open <Link href="/settings">Settings</Link>.</li>
        <li>Choose <strong>Delete my account</strong> and confirm.</li>
      </ol>
      <p>Finish open agreements, pending payouts or payments and any live subscription first; the screen lists whatever is in the way.</p>
      <ul>
        <li><strong>At once:</strong> your account is hidden and signed out.</li>
        <li><strong>After 30 days:</strong> your name, contact details, profile, pictures, bank details, addresses, connected accounts, DigiLocker connection, follows, notifications and chat messages are removed or blanked. Signing in before then cancels the deletion.</li>
        <li><strong>Kept for records:</strong> agreements, payments, payouts, refunds, reviews, support tickets, recorded post performance and security logs, because accounting, disputes and the other party depend on them. They are no longer linked to your profile details.</li>
      </ul>

      <h2>Ask us to delete it</h2>
      <p>If you cannot sign in, or want something else removed, <Contact />. Write from the email on your account so we can confirm it is yours.</p>
    </LegalPage>
  );
}
