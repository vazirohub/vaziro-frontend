import React from 'react';
import { Link } from 'react-router-dom';
import { COMPANY, PolicyLayout, PolicyList, PolicySection } from '../components/PolicyLayout';

export const PrivacyPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Privacy Policy"
    subtitle="What personal data Vaziro collects, why, and your choices"
    intro={
      <p>
        <strong>{COMPANY.legalName}</strong> operates Vaziro and decides why and how personal data is
        processed for the marketplace. This notice explains our processing in plain language. Please
        also read the <Link className="font-semibold underline" to="/consent">Consent Policy</Link>{' '}
        and <Link className="font-semibold underline" to="/cookie-policy">Cookie Policy</Link>. We do
        not sell personal data.
      </p>
    }
  >
    <PolicySection title="1. Data we collect and why">
      <PolicyList
        items={[
          <><strong>Account and contact data</strong> — name, email, mobile number, role, password in protected hashed form, and Google account identifier/email/photo if you choose Google sign-in. Used to create and secure your account, verify contact details, and send service messages such as OTPs and job updates.</>,
          <><strong>Customer requirement data</strong> — service needed, locality/PIN code, schedule, budget, instructions and messages. Used to show your requirement to relevant professionals and receive quotations. Do not include sensitive health or family details that are not needed to describe the work.</>,
          <><strong>Professional profile data</strong> — photo, bio, category, skills, experience, languages, service areas, availability, rates, qualifications and reviews. Used to display your profile where you choose public visibility and to match you with requirements.</>,
          <><strong>Verification data</strong> — where you start DigiLocker or another verification shown on Vaziro, the verification result and the identity details returned for that purpose. Used only to verify identity and show the correct badge. Do not upload identity documents in chat or profile text.</>,
          <><strong>Job, chat and support data</strong> — quotations, hiring and milestone status, in-platform messages, reports, disputes and support/grievance records. Used to run the job, prevent misuse, resolve disputes and keep an audit record.</>,
          <><strong>Payment and credit data</strong> — order, credit, milestone and refund references and payment status. Card and bank credentials are handled by the payment provider shown at checkout; Vaziro does not ask for your card PIN, CVV or banking password.</>,
          <><strong>Device and usage data</strong> — IP address, browser/device information, pages and actions, and essential local storage described in the Cookie Policy. Used for security, fraud prevention, troubleshooting and improving the service.</>,
          <><strong>Consent records</strong> — the purpose, choice, policy version, source and time of consent or withdrawal. Used to honour your choices and show what was agreed.</>,
        ]}
      />
    </PolicySection>

    <PolicySection title="2. Consent and other lawful grounds">
      <p>
        Where we ask for consent, the checkbox starts unticked, the purpose is stated next to it, and
        marketing consent is separate from service consent. Refusing optional marketing does not stop
        you using Vaziro. Some processing is necessary to provide the account or job you request, to
        comply with law, prevent fraud, or protect safety; in those cases we process only what is
        needed for that purpose. See the <Link className="font-semibold underline" to="/consent">Consent Policy</Link>{' '}
        for withdrawal.
      </p>
    </PolicySection>

    <PolicySection title="3. Who receives data">
      <PolicyList
        items={[
          'Relevant professionals receive the requirement details needed to quote. Customers receive the professional profile and quotation details needed to decide.',
          'Contact details are shared only as needed for a confirmed job or where a user chooses to share them. Do not share OTPs or financial credentials in chat.',
          'Service providers that help us run Vaziro, such as hosting, email/SMS/OTP, payment, identity-verification and customer-support providers, receive only the data needed for their work and must protect it.',
          'Google receives sign-in information if you choose Google sign-in. DigiLocker/APISetu processes verification if you start that flow.',
          'Authorities, courts or advisers where disclosure is required by law, needed to protect rights or safety, or to investigate fraud or misuse.',
        ]}
      />
      <p>
        Some providers may process data outside India. Where that happens, we take reasonable steps
        to ensure the transfer and processing follow applicable Indian law.
      </p>
    </PolicySection>

    <PolicySection title="4. Children and care information">
      <p>
        Vaziro accounts are for adults (18+). A parent, guardian or responsible adult may describe a
        service needed for a child, elderly person or patient, but should share only the minimum
        information needed and must have authority to share it. Professionals must not collect or
        share a child’s or patient’s photos, records or health details without clear permission from
        the responsible adult and a genuine service need.
      </p>
    </PolicySection>

    <PolicySection title="5. How long we keep data">
      <PolicyList
        items={[
          'Account and profile data: while your account is active and for a reasonable period after closure to handle disputes, safety and legal duties.',
          'Registration information may be retained for 180 days after cancellation or withdrawal of registration where intermediary rules require it.',
          'Job, payment, tax, dispute and consent records: for the period needed for accounting, consumer, tax and other legal requirements, then deleted or anonymised where possible.',
          'Drafts and essential local storage on your device remain until you clear them, log out where applicable, or they expire.',
        ]}
      />
    </PolicySection>

    <PolicySection title="6. Security">
      <p>
        We use reasonable technical and organisational safeguards, including access controls,
        protected password storage, encrypted connections and monitoring for misuse. No online
        service can promise absolute security. If a personal-data breach occurs, we will take
        containment steps and notify affected users and the Data Protection Board of India as
        required by applicable law.
      </p>
    </PolicySection>

    <PolicySection title="7. Your rights and choices">
      <p>You may ask us to:</p>
      <PolicyList
        items={[
          'give a summary of personal data we process about you and who it has been shared with;',
          'correct, complete or update inaccurate or incomplete data;',
          'erase data that is no longer needed, subject to legal retention;',
          'withdraw consent for a purpose, including marketing, through your profile where available or by contacting support;',
          'nominate another person to exercise rights if you die or cannot act, where applicable;',
          'raise a grievance about privacy or data processing.',
        ]}
      />
      <p>
        Email <a className="font-semibold underline" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>{' '}
        from your registered email or include your registered mobile so we can verify the request. We
        acknowledge grievances within 24 hours and aim to resolve privacy grievances within 7 days;
        if a request needs more time, we will tell you why. If you are not satisfied after using our
        grievance process, you may complain to the Data Protection Board of India or the appropriate
        authority.
      </p>
      <p>
        Withdrawing service consent or deleting an account may stop us providing the account,
        matching or job features that need that data. It does not undo processing already done
        lawfully before withdrawal.
      </p>
    </PolicySection>

    <PolicySection title="8. Changes to this policy">
      <p>
        We will publish updates here with a new date and version. Where a change needs fresh consent,
        we will ask for it separately rather than treating silence or a pre-ticked box as consent.
      </p>
    </PolicySection>
  </PolicyLayout>
);
