import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicyList, PolicySection } from '../components/PolicyLayout';

export const RefundPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Refund & Cancellation Policy"
    subtitle="Clear cancellation and refund rules for jobs, milestones and credits"
    intro={
      <p>
        This policy explains cancellation and refunds on Vaziro. It does not limit your rights under
        the Consumer Protection Act, 2019. If a service is defective, deficient, not as described or
        agreed, or delivered late, tell us promptly through support or the{' '}
        <Link className="font-semibold underline" to="/grievance">Grievance Policy</Link> with the job
        and payment reference.
      </p>
    }
  >
    <PolicySection title="1. Before a professional is hired">
      <PolicyList
        items={[
          'Posting a requirement and receiving quotations does not by itself create a charge for the customer.',
          'You may cancel or close a requirement before hiring. If any amount was paid to Vaziro for that requirement and no service was provided, the eligible amount will be refunded to the original payment method.',
          'A professional who spends credits to quote follows the credit rules in section 4.',
        ]}
      />
    </PolicySection>

    <PolicySection title="2. Cancelling a confirmed job or milestone">
      <PolicyList
        items={[
          <><strong>At least 12 hours before the scheduled start:</strong> if the customer cancels a milestone-funded job through Vaziro, the unused milestone amount paid to Vaziro is refunded in full, except any non-refundable third-party charge that was clearly disclosed before payment and has actually been incurred.</>,
          <><strong>Less than 12 hours before start, or after work begins:</strong> completed and verified work may be paid to the professional. Unused milestone money held by Vaziro is refunded after reviewing attendance, work done, agreed cancellation terms and evidence from both sides.</>,
          <><strong>Professional cancels or does not attend:</strong> the customer may choose a replacement where available or a refund of unused milestone money paid to Vaziro for the unperformed work.</>,
          <><strong>Vaziro cancels:</strong> if Vaziro cancels a paid job for a reason other than customer misuse, unused money paid to Vaziro for unperformed work is refunded. Vaziro will not charge a consumer a cancellation charge unless a similar charge applies when Vaziro cancels, as required by e-commerce rules.</>,
          'Cancellation terms agreed in a quotation must be clear before hiring and cannot remove statutory consumer rights.',
        ]}
      />
    </PolicySection>

    <PolicySection title="3. Deficient, wrong or late service">
      <p>
        If work is not as agreed, is deficient, or is not delivered on the agreed schedule, raise a
        dispute before confirming the milestone complete where possible. We may ask for messages,
        photos or other evidence, hear both sides, and decide whether to release, partly release or
        refund the milestone amount held by Vaziro. This platform review does not stop you approaching
        a consumer commission or other authority.
      </p>
    </PolicySection>

    <PolicySection title="4. Professional credits">
      <PolicyList
        items={[
          'Application credits: credits deducted to send a quotation are restored to the professional wallet if the customer hires another professional, or the requirement expires or is cancelled without hiring that professional. This is a credit restore, not a cash refund.',
          'Unused credit packages may be refunded to the original payment method within 7 calendar days of purchase if no credit from that package has been used; contact support with the payment reference to request it.',
          'Purchased credits are valid for 90 days. Unused purchased credits remaining at expiry become eligible for a refund of their purchase value (bonus credits expire without refund); the wallet shows the refund-pending amount, and support processes the payment to the original method after verification.',
          'Credits used for a quotation that leads to a hire are not refundable because the lead/quotation service has been provided. If a requirement is confirmed by Vaziro as spam, fraudulent or materially false, the credits used for it will be restored.',
          'If a payment succeeds but credits are not added, do not pay again — contact support with the transaction reference. We will add the credits or refund the amount after verification.',
        ]}
      />
    </PolicySection>

    <PolicySection title="5. How refunds are paid">
      <PolicyList
        items={[
          'Approved refunds are processed to the original payment method where possible. We do not ask for your card PIN, CVV, OTP or banking password to process a refund.',
          'After Vaziro processes an approved refund with the payment provider, banks and payment providers usually take 5–7 business days to reflect it. The exact time depends on the provider and your bank. A refund shown as pending in Vaziro has not yet been sent to your bank.',
          'If the original method is closed or cannot receive the refund, support will verify an alternative method in the payer’s name.',
          'Taxes and charges that were collected and are legally refundable with the service amount will be included. Any deduction will be explained.',
        ]}
      />
    </PolicySection>

    <PolicySection title="6. Payments outside Vaziro">
      <p>
        If you pay a professional directly in cash or to a personal account outside a Vaziro payment
        flow, Vaziro does not hold that money and may not be able to refund it. Keep proof of payment
        and raise a grievance; we will still review account conduct and help with the job record.
      </p>
    </PolicySection>
  </PolicyLayout>
);
