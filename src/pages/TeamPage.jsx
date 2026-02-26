import { useState } from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { CheckCircle2 } from "lucide-react";

export default function TeamPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    portfolioLink: "",
    instagramAccount: "",
    workStudy: "",
    workPreference: "",
    expertise: "",
    canEdit30Monthly: "",
    canEdit48H: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/submitEditor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setSuccessData(data);
      } else {
        setError(data.error || "Failed to submit application");
      }
    } catch (err) {
      setError("An error occurred. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar />

      <main className="flex-grow pt-32 pb-24 px-4 relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[150px] mix-blend-screen animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] mix-blend-screen"></div>
        </div>

        <div className="max-w-3xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight">
              Join our team!
            </h1>
            <p className="text-2xl text-primary font-medium mb-4">
              We're just getting started
            </p>
            <p className="text-xl text-muted">
              Choose what you're expert at, fill the form
            </p>
          </div>

          <div className="bg-dark-elevated border border-dark-border rounded-[2.5rem] p-10 md:p-16 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/20 via-primary to-primary/20"></div>

            {successData ? (
              <div className="text-center py-12 animate-fade-in">
                <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-primary/30">
                  <CheckCircle2 size={48} className="text-primary" />
                </div>
                <h3 className="text-3xl font-bold mb-4">
                  Application Submitted!
                </h3>
                <p className="text-muted text-lg mb-8">
                  Talab editor ttseft b najah.
                </p>
                <div className="bg-dark-card border border-dark-border inline-block px-8 py-4 rounded-2xl">
                  <p className="text-sm text-gray-400 mb-1 font-medium uppercase tracking-wider">
                    Reference Number
                  </p>
                  <p className="text-2xl font-mono font-bold text-primary tracking-widest">
                    {successData.referenceNumber}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 text-red-500 px-6 py-4 rounded-2xl mb-8 text-center font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        placeholder="Your full name"
                        value={formData.fullName}
                        onChange={handleChange}
                        required
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Email *
                      </label>
                      <input
                        type="email"
                        name="email"
                        placeholder="your@email.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        placeholder="+212 6XX XXX XXX"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Instagram Account
                      </label>
                      <input
                        type="url"
                        name="instagramAccount"
                        placeholder="Enter Instagram account link.."
                        value={formData.instagramAccount}
                        onChange={handleChange}
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-300">
                      Portfolio Link *
                    </label>
                    <input
                      type="url"
                      name="portfolioLink"
                      placeholder="Dkhl lien dyal portfolio dyalk.."
                      value={formData.portfolioLink}
                      onChange={handleChange}
                      required
                      className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Do you work or study? *
                      </label>
                      <select
                        name="workStudy"
                        value={formData.workStudy}
                        onChange={handleChange}
                        required
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                      >
                        <option value="" disabled>
                          Select an option
                        </option>
                        <option value="work">I work</option>
                        <option value="study">I study</option>
                        <option value="both">I work and study</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        How would you like to work with us? *
                      </label>
                      <select
                        name="workPreference"
                        value={formData.workPreference}
                        onChange={handleChange}
                        required
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                      >
                        <option value="" disabled>
                          Select an option
                        </option>
                        <option value="freelance">Freelance</option>
                        <option value="part-time">Part-time</option>
                        <option value="full-time">Full-time</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-300">
                      Choose what you're expert at *
                    </label>
                    <select
                      name="expertise"
                      value={formData.expertise}
                      onChange={handleChange}
                      required
                      className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                    >
                      <option value="" disabled>
                        Select an option
                      </option>
                      <option value="instagram_tiktok">
                        Instagram / TikTok editing
                      </option>
                      <option value="youtube">YouTube editing</option>
                      <option value="cinematic">Cinematic editing</option>
                      <option value="motion_graphics">Motion Graphics</option>
                      <option value="color_grading">Color Grading</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Are you able to edit 30 videos monthly?
                      </label>
                      <select
                        name="canEdit30Monthly"
                        value={formData.canEdit30Monthly}
                        onChange={handleChange}
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                      >
                        <option value="" disabled>
                          Select an option
                        </option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                        <option value="depends">Depends</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-2 text-gray-300">
                        Are you able to edit a video in 48H with premium
                        quality?
                      </label>
                      <select
                        name="canEdit48H"
                        value={formData.canEdit48H}
                        onChange={handleChange}
                        className="w-full bg-dark-card border border-dark-border text-white rounded-xl px-4 py-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                      >
                        <option value="" disabled>
                          Select an option
                        </option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-primary text-black font-bold py-5 rounded-full hover:bg-primary-hover hover:scale-[1.02] transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-[0_0_30px_rgba(181,254,83,0.2)] mt-8 text-lg"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
