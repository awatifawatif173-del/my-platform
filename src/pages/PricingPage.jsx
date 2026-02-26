import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PricingSection from "../components/home/PricingSection";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <Navbar />
      <div className="pt-20">
        <PricingSection />
      </div>
      <Footer />
    </div>
  );
}
