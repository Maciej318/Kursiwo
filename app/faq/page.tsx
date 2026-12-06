import type { Metadata } from 'next';
import FaqMore from '../Components/FaqMore';
import FaqScene from '../Components/FaqScene';
import PageHeader from '../Components/PageHeader';
import PageLayout from '../Components/PageLayout';
import { extraFaq, mainFaq } from '../data/faq';

export const metadata: Metadata = {
  title: 'FAQ – Kursiwo',
  description: 'Najczęstsze pytania o Kursiwo. Odpowiada kura.',
};

export default function FaqPage() {
  return (
    <PageLayout>
      <PageHeader
        title="FAQ"
        description="Najczęstsze pytania o Kursiwo. Kura zna odpowiedzi i, jak to samuraj, nie owija w bawełnę."
      />
      <FaqScene items={mainFaq} />
      <FaqMore items={extraFaq} />
    </PageLayout>
  );
}
