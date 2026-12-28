import React from 'react';
import { Link } from 'react-router-dom';
import { COMPANY, PolicyLayout, PolicyList, PolicySection } from '../components/PolicyLayout';
import { formatFeePercent, usePlatformFeePercent } from '../utils/payment';

export const TermsPage: React.FC = () => {
  const feePercent = usePlatformFeePercent();
  return (
  <PolicyLayout
    title="Terms & Conditions"
    subtitle="User agreement for customers and professionals on vaziro.in"
    intro={
      <p>
        Vaziro (<strong>vaziro.in</strong>) is operated by <strong>{COMPANY.legalName}</strong> (CIN{' '}
        {COMPANY.cin}), {COMPANY.address}. By creating an account, posting a requirement, sending a
        quotation or otherwise using Vaziro, you agree to these Terms, the{' '}
        <Link className="font-semibold underline" to="/privacy">Privacy Policy</Link>, the{' '}
        <Link className="font-semibold underline" to="/consent">Consent Policy</Link> and the{' '}
        <Link className="font-semibold underline" to="/refund-policy">Refund & Cancellation Policy</Link>.
        If you do not agree, please do not use the platform.
      </p>
    }
  >
    <PolicySection title="1. What Vaziro is">
      <p>
        Vaziro is an online marketplace and intermediary that helps customers find independent
        professionals — such as home nurses, elderly caregivers, physiotherapists, cooks, tutors,
        newborn-care helpers, fitness trainers and yoga instructors — and helps professionals find
        work. Vaziro is not the employer, agency, hospital or direct provider of the service. The
        service contract is between the customer and the professional, on the scope, schedule and
        price they agree.
      </p>
      <p>
        A verification badge means only the check shown on the profile was completed, for example
        identity verification through DigiLocker where that badge is shown. It is not a guarantee of
        skill, conduct, availability or outcome. Please check qualifications, references and
        suitability before hiring, especially before inviting someone home.
      </p>
    </PolicySection>

    <PolicySection title="2. Who can use Vaziro">
      <PolicyList
        items={[
          'You must be at least 18 years old and able to enter a contract under Indian law.',
          'Give true, complete and current information, and keep your profile, qualifications, service areas and availability updated.',
          'Keep your password and OTP private. Activity from your account is treated as yours unless you promptly report misuse.',
          'One person should not create accounts to impersonate another person, evade a suspension, or post fake requirements, quotations or reviews.',
          'A customer account and a professional account have different roles. Do not use a role to access data or features meant for another role.',
        ]}
      />
    </PolicySection>

    <PolicySection title="3. Requirements, quotations and hiring">
      <PolicyList
        items={[
          'Posting a requirement is free unless a charge is clearly shown before you confirm.',
          'Describe the work honestly: service needed, locality, schedule, budget and any care, health, child-safety or household information the professional genuinely needs. Do not post another person’s private details without their permission.',
          'Professionals set their own quotation and should state what is included, timing, travel or material charges, taxes and cancellation terms before the customer accepts.',
          'The customer chooses whether to hire. A quotation, chat or shortlist is not a confirmed booking until both sides confirm the job on Vaziro or otherwise clearly agree.',
          'Do not ask for or accept work that is unlawful, unsafe, or outside the professional’s qualification or licence.',
        ]}
      />
    </PolicySection>

    <PolicySection title="4. Prices, credits and payments">
      <PolicyList
        items={[
          feePercent != null
            ? `Prices are shown in Indian rupees (₹). Vaziro charges no placement commission. On a milestone payment released through Vaziro, a ${formatFeePercent(feePercent)}% platform fee is deducted from the professional payout; the fee and net payout are shown before release. Application credits/plans for professionals are separate.`
            : 'Prices are shown in Indian rupees (₹). Vaziro charges no placement commission. On a milestone payment released through Vaziro, the platform fee shown before release is deducted from the professional payout. Application credits/plans for professionals are separate.',
          'Professionals may buy platform credits to respond to customer requirements. Credits are for use on Vaziro only; they are not cash, a bank deposit or an investment, and they cannot be transferred or encashed except where the Refund Policy or law requires.',
          'Where milestone payment is offered, money paid through Vaziro is released according to the milestone and confirmation process shown for that job. Do not mark work complete until it is actually complete.',
          'Payments are processed through the payment method shown at checkout. Never share card PIN, CVV, net-banking password or OTP with Vaziro staff, a customer or a professional.',
          'If you pay a professional directly outside Vaziro, Vaziro may not be able to verify the payment, release milestones or help with a refund for that payment.',
        ]}
      />
    </PolicySection>

    <PolicySection title="5. Customer responsibilities">
      <PolicyList
        items={[
          'Provide a safe working environment, correct address and schedule, and clear instructions. Treat professionals with dignity; harassment, discrimination, abuse or unsafe demands are prohibited.',
          'For care of a child, elderly person or patient, ensure a responsible adult gives the necessary information and consent, and that medicines, equipment and emergency contacts are available where needed.',
          'Vaziro is not an emergency service. In a medical or safety emergency call 112 and contact the nearest hospital or authority.',
          'Confirm completion honestly and raise a dispute promptly with facts and evidence if work is deficient, not as agreed, or not delivered.',
        ]}
      />
    </PolicySection>

    <PolicySection title="6. Professional responsibilities">
      <PolicyList
        items={[
          'Only offer services you are qualified, trained and legally permitted to provide. Keep licences, registrations and certificates current where the service requires them.',
          'Arrive as agreed, follow the agreed scope, protect customer privacy and property, and do not photograph, record or share household, patient or child information without clear permission.',
          'Do not demand extra money beyond the agreed price, take a customer off-platform to avoid an agreed Vaziro payment process during an active job, or ask for payment to a personal account where Vaziro payment was agreed.',
          'If you cannot attend or complete work, inform the customer as early as possible through Vaziro.',
        ]}
      />
    </PolicySection>

    <PolicySection title="7. Prohibited content and conduct">
      <p>You must not host, upload, send or share content or do anything that:</p>
      <PolicyList
        items={[
          'belongs to another person without the right to use it, or infringes copyright, trademark, patent or other rights;',
          'is false, misleading, defamatory, obscene, harassing, hateful, threatening, harmful to a child, or invades another person’s privacy;',
          'impersonates a person or organisation, or misstates identity, qualification, price, reviews or availability;',
          'contains malware, attempts unauthorised access, scrapes or overloads the platform, or interferes with security or another user’s account;',
          'promotes unlawful services, discrimination, violence, or evasion of tax or other law.',
        ]}
      />
      <p>
        Vaziro may remove content, restrict visibility, suspend or close an account, or report
        unlawful activity where reasonably necessary, following applicable law and the grievance
        process. We will inform affected users of material policy changes and remind users of these
        rules as required by law.
      </p>
    </PolicySection>

    <PolicySection title="8. Reviews and profile content">
      <p>
        Reviews must be based on a genuine experience and must not be bought, exchanged for a
        benefit, or written to harm a competitor. By posting profile text, photos or other content,
        you confirm you have the right to share it and allow Vaziro to display it to operate and
        promote the marketplace. You remain responsible for your content.
      </p>
    </PolicySection>

    <PolicySection title="9. Cancellation, refunds and disputes">
      <p>
        Cancellation and refunds follow the{' '}
        <Link className="font-semibold underline" to="/refund-policy">Refund & Cancellation Policy</Link>.
        Nothing in these Terms removes a consumer’s right to a refund or remedy where a service is
        defective, deficient, not as described or agreed, or delivered late, under the Consumer
        Protection Act, 2019. First raise the issue through Vaziro support or the{' '}
        <Link className="font-semibold underline" to="/grievance">Grievance Policy</Link> so we can
        review the job record.
      </p>
    </PolicySection>

    <PolicySection title="10. Availability and liability">
      <p>
        We work to keep Vaziro available and accurate, but listings, availability and prices are
        provided by users and can change. To the extent permitted by Indian law, Vaziro is not
        liable for loss caused by a customer’s or professional’s act or omission, work done outside
        the agreed scope, or payment made outside Vaziro. Nothing limits liability that cannot
        lawfully be limited, or your statutory consumer rights.
      </p>
    </PolicySection>

    <PolicySection title="11. Changes, law and jurisdiction">
      <p>
        We may update these Terms for legal, safety or product reasons. The updated version and date
        will be published here; material changes will be brought to users’ attention through the
        website, app, email or message where appropriate. Continued use after the effective date
        means you accept the updated Terms, except where fresh consent is required by law.
      </p>
      <p>
        Indian law applies. Courts in New Delhi will have jurisdiction, without limiting a
        consumer’s right to approach the appropriate consumer commission or authority where the law
        allows.
      </p>
    </PolicySection>
  </PolicyLayout>
  );
};
