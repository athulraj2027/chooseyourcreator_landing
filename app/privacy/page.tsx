import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy — ChooseYourCreator",
  description: "What ChooseYourCreator collects, why, who sees it and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="31 December 2026">
      <p>ChooseYourCreator is a marketplace where brands and creators find each other and work under a written agreement. This policy says what we collect, why, who sees it and how to remove it.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> email, phone number, password (stored only as a hash) and, if you sign in with Google, your Google account id.</li>
        <li><strong>Creator profile:</strong> name, handle, photo, bio, city, age, gender, niches and rates.</li>
        <li><strong>Brand profile:</strong> company name, website, logo, description, industry and your role.</li>
        <li><strong>Work on the platform:</strong> campaigns, applications, invitations, agreements, uploaded deliverables, reviews, support tickets and chat messages with their attachments.</li>
        <li><strong>Payments:</strong> orders, payouts and invoices, plus a creator’s bank or UPI details. Card details are entered with our payment provider and do not reach us.</li>
        <li><strong>Shipping addresses:</strong> only if a creator adds one, for products sent by a brand.</li>
        <li><strong>Identity:</strong> the basic details DigiLocker returns when you connect it to sign agreements. We do not fetch your documents.</li>
        <li><strong>Technical:</strong> request logs and a record of important actions on your account, used for security and disputes.</li>
      </ul>

      <h2>Instagram, Facebook and YouTube</h2>
      <p>Connecting an account is your choice. You sign in on the platform’s own screen, so we never see that password. With your permission we read:</p>
      <ul>
        <li>your profile or Page name, handle, picture and follower or subscriber count;</li>
        <li>recent posts and videos and their engagement;</li>
        <li>for a post you deliver to a brand: views, likes, comments, shares, saves and reach;</li>
        <li>audience totals by age, gender, country and city. These are aggregates and do not identify anyone.</li>
      </ul>
      <p>We use this to show your reach on your profile to brands, and to report how a delivered post performed to you and the brand that paid for it. We do not post, edit or delete anything on your accounts, we do not sell this data, and we do not use it for advertising.</p>
      <p>Access tokens are stored encrypted. You can disconnect an account at any time under Social accounts, or remove our access from the platform’s own settings.</p>
      <p>YouTube features use YouTube API Services. By connecting YouTube you agree to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>; see also the <a href="https://policies.google.com/privacy">Google Privacy Policy</a> and <a href="https://myaccount.google.com/permissions">your Google account permissions</a>. Our use of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>

      <h2>Who sees it</h2>
      <ul>
        <li><strong>Other users:</strong> your public profile, connected-account figures and reviews.</li>
        <li><strong>The other side of a deal:</strong> what you send them, the agreement and its deliverables. A creator’s default shipping address is shown to a brand only while it has an active agreement with that creator.</li>
        <li><strong>Our team:</strong> to run the platform, settle disputes and answer support requests.</li>
        <li><strong>Service providers:</strong> hosting and database, file storage, email and SMS delivery, payments (Cashfree), sign-in (Google) and identity (DigiLocker). They receive what they need to do that job.</li>
        <li><strong>Authorities:</strong> when the law requires it.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Security</h2>
      <p>Traffic is sent over HTTPS. Connected-account tokens, bank account numbers and chat messages are encrypted where they are stored. No system is perfectly secure.</p>

      <h2>Cookies and storage</h2>
      <p>We keep you signed in using your browser’s storage and two small cookies that remember that you are signed in and whether you are a creator or a brand. We also remember your theme and unfinished signup answers. We do not use advertising cookies.</p>

      <h2>How long we keep it, and your choices</h2>
      <p>You can view and edit your details in the app, disconnect accounts and delete your account. Some records are kept after deletion, such as agreements and payments. See <Link href="/data-deletion">Data deletion</Link> for exactly what happens. To ask for a copy or correction of your data, or to complain, <Contact />.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update this page and its date.</p>
    </LegalPage>
  );
}
