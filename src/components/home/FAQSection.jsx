import { useLanguage } from "../../hooks/useLanguage";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";

export default function FAQSection() {
  const { t } = useLanguage();

  const faqs = [
    {
      question: t("faq.question_1"),
      answer: t("faq.answer_1"),
    },
    {
      question: t("faq.question_2"),
      answer: t("faq.answer_2"),
    },
    {
      question: t("faq.question_3"),
      answer: t("faq.answer_3"),
    },
    {
      question: t("faq.question_4"),
      answer: t("faq.answer_4"),
    },
  ];

  return (
    <section
      id="faq-section"
      className="bg-white py-32 px-4 relative overflow-hidden"
    >
      <div className="max-w-4xl mx-auto text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-bold text-black mb-6 tracking-tight">
          {t("faq.title")}
        </h2>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          {t("faq.subtitle")}
        </p>
      </div>

      <div className="max-w-3xl mx-auto">
        <Accordion type="single" collapsible className="w-full space-y-4">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="border border-gray-200 rounded-2xl px-6 bg-gray-50 hover:border-primary/50 transition-colors data-[state=open]:border-primary data-[state=open]:bg-primary-muted/10"
            >
              <AccordionTrigger className="text-lg font-bold text-black hover:text-primary transition-colors py-6 [&[data-state=open]>svg]:text-primary">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 text-base leading-relaxed pb-6">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
