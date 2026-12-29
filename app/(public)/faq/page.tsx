import type { Metadata } from "next";
import { query } from "@/lib/db";
import type { Faq } from "@/types";

export const revalidate = 3600;
import FaqClient from "./FaqClient";
import AnimatedSection from "@/components/ui/AnimatedSection";

export const metadata: Metadata = {
  title: "FAQ — Pertanyaan Umum",
  description:
    "Jawaban atas pertanyaan yang sering diajukan seputar jasa security PT Kekar Jaya Security: lingkup layanan, rekrutmen personel, hingga prosedur kerja sama.",
  alternates: { canonical: "/faq" },
};

async function getFaqs() {
  try {
    return await query<Faq>("SELECT * FROM faq ORDER BY sort_order");
  } catch {
    return [];
  }
}

export default async function FaqPage() {
  const faqs = await getFaqs();
  const list = Array.isArray(faqs) ? faqs : [];

  const faqJsonLd =
    list.length > 0
      ? JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: list.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer.replace(/<[^>]*>/g, ""),
            },
          })),
        })
      : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqJsonLd }}
        />
      )}
      <AnimatedSection variant="fadeInUp">
        <h1 className="text-4xl font-bold text-primary-700 mb-4">
          Pertanyaan yang Sering Diajukan
        </h1>
        <p className="text-gray-600 mb-12">
          Temukan jawaban untuk pertanyaan umum tentang layanan kami.
        </p>
      </AnimatedSection>
      <AnimatedSection variant="fadeInUp" delay={0.2}>
        <FaqClient faqs={list} />
      </AnimatedSection>
    </div>
  );
}