import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import HeroSection from "../components/home/HeroSection";
import StatsSection from "../components/home/StatsSection";
import FormatsSection from "../components/home/FormatsSection";
import PricingSection from "../components/home/PricingSection";
import PartnersSection from "../components/home/PartnersSection";
import TestimonialsSection from "../components/home/TestimonialsSection";
import FAQSection from "../components/home/FAQSection";
import JoinTeamSection from "../components/home/JoinTeamSection";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <HeroSection />
      <StatsSection />
      <FormatsSection />
      <PricingSection />
      <PartnersSection />
      <TestimonialsSection />
      <FAQSection />
      <JoinTeamSection />
      <Footer />
    </div>
  );
}
