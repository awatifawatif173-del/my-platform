import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Mail, Instagram, Youtube, MessageCircle, Video } from "lucide-react";

export default function ContactPage() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess(false);

    try {
      const response = await fetch("/api/submitContact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setFormData({ firstName: "", lastName: "", email: "", message: "" });
      } else {
        setError(data.error || "Failed to submit message");
      }
    } catch (err) {
      setError("An error occurred. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black flex flex-col">
      <Navbar />

      <main className="flex-grow pt-32 pb-24 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Left Column */}
          <div>
            <h1 className="text-5xl md:text-6xl font-black mb-8 tracking-tight">
              {t("contact.title")}
            </h1>

            <div className="mb-12">
              <p className="text-gray-500 font-medium mb-2">
                {t("contact.email_text")}
              </p>
              <a
                href="mailto:contact@dash.ma"
                className="text-2xl font-bold text-black hover:text-primary transition-colors flex items-center gap-3"
              >
                <Mail size={28} className="text-primary" /> contact@dash.ma
              </a>
            </div>

            <div className="mb-16">
              <p className="text-gray-500 font-medium mb-6">
                {t("contact.social_text")}
              </p>
              <div className="flex items-center gap-4">
                <a
                  href="#"
                  className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-primary hover:border-primary hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <Instagram size={24} />
                </a>
                <a
                  href="#"
                  className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-primary hover:border-primary hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <Youtube size={24} />
                </a>
                <a
                  href="#"
                  className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-primary hover:border-primary hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <MessageCircle size={24} />
                </a>
                <a
                  href="#"
                  className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-primary hover:border-primary hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <Video size={24} />
                </a>
              </div>
            </div>

            <div className="bg-primary-muted/30 border border-primary/20 rounded-3xl p-8 max-w-sm">
              <h3 className="font-bold text-lg mb-2">Have questions?</h3>
              <p className="text-gray-600 text-sm mb-6">
                Check out our frequently asked questions before reaching out.
              </p>
              <Link
                to="/#faq-section"
                className="inline-flex items-center gap-2 text-primary font-bold hover:underline"
              >
                {t("contact.explore_qa")} →
              </Link>
            </div>
          </div>

          {/* Right Column - Form */}
          <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl p-10 md:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10"></div>

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-6 py-4 rounded-2xl mb-8 font-medium">
                Message sent successfully! We'll get back to you soon.
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-2xl mb-8 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700">
                    {t("contact.first_name")}
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    placeholder={t("contact.first_name_placeholder")}
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-2 text-gray-700">
                    {t("contact.last_name")}
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    placeholder={t("contact.last_name_placeholder")}
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold mb-2 text-gray-700">
                  {t("contact.email")}
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder={t("contact.email_placeholder")}
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2 text-gray-700">
                  {t("contact.message")}
                </label>
                <textarea
                  name="message"
                  placeholder={t("contact.message_placeholder")}
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-black text-white font-bold py-4 rounded-full hover:bg-gray-800 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-lg mt-4"
              >
                {isSubmitting ? "Sending..." : t("contact.submit")}
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
