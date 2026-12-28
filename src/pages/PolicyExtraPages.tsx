import React from 'react';
import { Link } from 'react-router-dom';
import { COMPANY, PolicyLayout, PolicyList, PolicySection } from '../components/PolicyLayout';

export const CookiePolicyPage: React.FC = () => (
  <PolicyLayout
    title="Cookie Policy"
    subtitle="Cookies and essential local storage used by vaziro.in"
    intro={
      <p>
        Vaziro uses essential browser storage to run the website and app. We do not use advertising
        cookies to sell your data. If we add non-essential analytics or marketing cookies in future,
        we will update this policy and ask for consent where required before using them.
      </p>
    }
  >
    <PolicySection title="1. Essential storage">
      <PolicyList
        items={[
          <><strong>Sign-in session</strong> — keeps you signed in and protects account access.</>,
          <><strong>Requirement draft</strong> — saves an unfinished request on your device so you do not lose it while signing in.</>,
          <><strong>Preferences</strong> — remembers choices such as saved requirements, install-card dismissal and similar settings.</>,
          <><strong>Security and fraud prevention</strong> — helps detect misuse and keep forms and payments working.</>,
        ]}
      />
      <p>
        Blocking essential storage in your browser may stop sign-in, posting a requirement, payment
        or other core features from working.
      </p>
    </PolicySection>
    <PolicySection title="2. Third-party services">
      <p>
        When you choose Google sign-in, DigiLocker verification or a payment method, that provider
        may set its own cookies or storage under its own policy. Vaziro does not control those
        providers’ cookies.
      </p>
    </PolicySection>
    <PolicySection title="3. Your control">
      <p>
        You can clear cookies and site data in your browser settings. Clearing them may sign you out
        and remove drafts or preferences stored only on that device. For privacy choices, see the{' '}
        <Link className="font-semibold underline" to="/privacy">Privacy Policy</Link> and{' '}
        <Link className="font-semibold underline" to="/consent">Consent Policy</Link>.
      </p>
    </PolicySection>
  </PolicyLayout>
);

export const GrievancePolicyPage: React.FC = () => (
  <PolicyLayout
    title="Grievance Policy"
    subtitle="How to complain about a job, payment, profile, content or privacy issue"
    intro={
      <p>
        If something goes wrong on Vaziro, please tell us first so we can check the record and fix
        it. You may also approach the National Consumer Helpline, a consumer commission, the Data
        Protection Board of India or another authority where the law allows.
      </p>
    }
  >
    <PolicySection title="1. How to raise a grievance">
      <PolicyList
        items={[
          <>Email <a className="font-semibold underline" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> or call <a className="font-semibold underline" href="tel:+919354332286">{COMPANY.phone}</a>.</>,
          'Include your name, registered mobile/email, job/order/profile reference, date, what happened, and what outcome you want. Attach screenshots or documents only where needed; never send OTP, card PIN/CVV or banking password.',
          'For unlawful, impersonating, privacy-invading or harmful content, send the exact profile, message or page link so we can locate it quickly.',
          'For a medical or safety emergency, call 112 first. Do not wait for Vaziro support.',
        ]}
      />
    </PolicySection>
    <PolicySection title="2. Timelines">
      <PolicyList
        items={[
          'We acknowledge complaints within 24 hours with a reference where possible.',
          'Content, account and privacy grievances: we aim to resolve within 7 days. Urgent removal requests involving impersonation, private images or similar harm are prioritised for faster action as required by law.',
          'Consumer complaints about a job, payment or refund: we aim to resolve as soon as possible and within one month of receipt.',
          'If we need information from you, a professional, a payment provider or an authority, we will tell you what is pending rather than closing the complaint silently.',
        ]}
      />
    </PolicySection>
    <PolicySection title="3. What we may do">
      <p>
        Depending on the facts, we may correct a profile, remove content, restore credits, release or
        refund milestone money held by Vaziro, warn, restrict, suspend or close an account, or report
        unlawful activity. We will explain the outcome and the next step if you are not satisfied.
      </p>
    </PolicySection>
    <PolicySection title="4. Escalation">
      <p>
        If the first response does not resolve the issue, reply on the same email asking for review by
        the Grievance Officer, {COMPANY.grievanceOfficer}. Consumer grievances may also be taken to
        the National Consumer Helpline (1915) or the appropriate consumer commission. Privacy
        grievances may be taken to the Data Protection Board of India after using our grievance
        process, as applicable.
      </p>
    </PolicySection>
  </PolicyLayout>
);

export const ConsentPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Consent Policy"
    subtitle="Unticked, purpose-wise consent — and how to withdraw it"
    intro={
      <p>
        Consent on Vaziro must be a clear action by you. Consent boxes start <strong>unticked</strong>,
        the purpose is written next to the box, and optional marketing is separate from the consent
        needed to run your account or booking. Silence, a pre-ticked box or merely visiting the site
        is not consent.
      </p>
    }
  >
    <PolicySection title="1. Consent we ask for">
      <PolicyList
        items={[
          <><strong>Account/service consent (required to sign up)</strong> — process your name, contact details, role and account data to create and secure your account, verify you, provide matching, quotations, chat, jobs and support, and meet legal duties.</>,
          <><strong>Booking/requirement consent (required to post)</strong> — share the requirement details you submit with relevant professionals so they can quote, and use them to manage the job and disputes. Contact details are shared only as needed for a confirmed job or where you choose to share them.</>,
          <><strong>Public profile consent (professionals)</strong> — display your profile, photo, services, areas, rates and reviews in public search while visibility is set to Public. You can switch to Hidden in your profile.</>,
          <><strong>Verification consent</strong> — where you start DigiLocker or another verification, process the returned identity details only for that verification and badge.</>,
          <><strong>Marketing consent (optional)</strong> — send offers, tips and service updates by email, SMS, WhatsApp or call. This is a separate unticked box and is never required to create an account, post a requirement or hire.</>,
        ]}
      />
    </PolicySection>
    <PolicySection title="2. Consent records">
      <p>
        When you give or withdraw consent through Vaziro, we record the purpose, your choice, the
        policy version, where it was given (for example signup, profile or booking) and the time.
        This record helps us honour your choice and answer questions about it. It is kept with job,
        account and legal records as described in the{' '}
        <Link className="font-semibold underline" to="/privacy">Privacy Policy</Link>.
      </p>
    </PolicySection>
    <PolicySection title="3. How to withdraw">
      <PolicyList
        items={[
          'Marketing: use the unsubscribe/stop option in a message where provided, change the choice in your profile where available, or email support. We will stop future marketing for that purpose.',
          'Public profile: switch visibility to Hidden in Profile → Preferences & Visibility and save. Your profile will be paused from public search; past quotations and job records may remain for the parties and legal record.',
          'Account/service or booking consent: email support from your registered email or include your registered mobile. Withdrawing may mean we must close or limit the account, cancel an open requirement, or stop matching, because those features need the data.',
          'Withdrawal does not undo lawful processing already done before withdrawal, and some records must still be kept for payment, tax, dispute, safety or other legal reasons.',
        ]}
      />
    </PolicySection>
    <PolicySection title="4. Children and another person’s data">
      <p>
        Only an adult account holder should give consent. If you share information about a child,
        elderly person, patient or another adult, you confirm you have authority to share the minimum
        information needed for the service. Do not share another person’s identity documents, health
        records or photos without clear permission.
      </p>
    </PolicySection>
  </PolicyLayout>
);
