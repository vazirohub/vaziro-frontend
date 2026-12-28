import React from 'react';
import { PolicyLayout, PolicyList, PolicySection } from '../components/PolicyLayout';

export const DisclaimerPage: React.FC = () => (
  <PolicyLayout
    title="Disclaimer"
    subtitle="Limits of the marketplace, verification badges and health-related services"
    intro={
      <p>
        <strong>Important:</strong> Vaziro is a technology marketplace. It does not itself provide
        nursing, medical treatment, physiotherapy, cooking, tutoring, fitness or other home
        services. Independent professionals provide services directly to customers.
      </p>
    }
  >
    <PolicySection title="1. Not an emergency or medical service">
      <p>
        Vaziro is not a hospital, ambulance or emergency service and does not diagnose or prescribe.
        In an emergency — including chest pain, breathing difficulty, severe bleeding, stroke signs,
        serious injury or danger to a child — call <strong>112</strong> immediately and go to the
        nearest hospital or authority. Home nursing, elderly care and physiotherapy through Vaziro
        support care at home; they do not replace a doctor’s diagnosis, treatment plan or emergency
        care.
      </p>
    </PolicySection>

    <PolicySection title="2. Verification badges">
      <PolicyList
        items={[
          'A DigiLocker or identity badge means the identity check shown was completed at that time. It does not by itself prove professional skill, licence status, police verification, character or future conduct.',
          'Qualifications, experience, rates, availability and reviews are provided or confirmed through the marketplace flow and can change. Check original certificates and references before hiring for sensitive care.',
          'If a badge or profile looks wrong, report it through support or the grievance process.',
        ]}
      />
    </PolicySection>

    <PolicySection title="3. Information on the website">
      <p>
        Guides, blogs, FAQs, chatbot answers and service descriptions are general information, not
        medical, legal, tax or professional advice for your situation. Prices and availability shown
        by professionals are their offers, not a Vaziro guarantee that the same price or person will
        remain available.
      </p>
    </PolicySection>

    <PolicySection title="4. Independent professionals">
      <p>
        Professionals are independent service providers, not Vaziro employees or agents, unless a
        written agreement clearly says otherwise. The customer and professional are responsible for
        the agreed scope, lawful conduct, tax and employment or contractor obligations that apply to
        their arrangement.
      </p>
    </PolicySection>

    <PolicySection title="5. Liability">
      <p>
        To the extent permitted by Indian law, Vaziro is not responsible for acts or omissions of a
        customer or professional, work outside the agreed scope, or loss from payment made outside
        Vaziro. Nothing in this disclaimer limits liability or consumer rights that cannot lawfully
        be limited.
      </p>
    </PolicySection>
  </PolicyLayout>
);
