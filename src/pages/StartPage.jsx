import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import { VIDEO_FORMATS, PLANS, calculatePrice } from "../lib/constants";
import { Smartphone, MonitorPlay, ArrowLeft, Check } from "lucide-react";

export default function StartPage() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [selectedFormat, setSelectedFormat] = useState(
    location.state?.format || null,
  );
  const [selectedPlan, setSelectedPlan] = useState(null);

  // Form State
  const [videoLinks, setVideoLinks] = useState([""]);
  const [videoMinutes, setVideoMinutes] = useState([""]);
  const [videoVision, setVideoVision] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [instagramAccount, setInstagramAccount] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Calculate Price
  const calculatedPrice = selectedPlan
    ? calculatePrice(selectedPlan.id, selectedFormat, videoMinutes)
    : 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const handleNextStep = () => {
    if (step === 1 && !selectedFormat) {
      setError("Please select a video format first");
      return;
    }
    if (step === 2 && !selectedPlan) {
      setError("Please select a pricing plan first");
      return;
    }
    if (
      step === 3 &&
      (videoLinks.some((l) => !l) || videoMinutes.some((m) => !m))
    ) {
      setError("Please provide all video links and timings");
      return;
    }
    setError("");
    setStep((prev) => prev + 1);
  };

  const handlePrevStep = () => {
    setStep((prev) => prev - 1);
    setError("");
  };

  const addVideoLink = () => setVideoLinks([...videoLinks, ""]);
  const updateVideoLink = (index, value) => {
    const newLinks = [...videoLinks];
    newLinks[index] = value;
    setVideoLinks(newLinks);
  };

  const addVideoTiming = () => setVideoMinutes([...videoMinutes, ""]);
  const updateVideoMinutes = (index, value) => {
    const newMinutes = [...videoMinutes];
    newMinutes[index] = value;
    setVideoMinutes(newMinutes);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/submitForm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          whatsapp,
          instagramAccount,
          selectedPlan,
          selectedFormat,
          videoLinks,
          videoMinutes,
          videoVision,
          calculatedPrice,
        }),
      });

      const data = await response.json();

      if (data.success) {
        navigate("/payment", {
          state: { orderId: data.orderId, price: calculatedPrice },
        });
      } else {
        setError(data.error || "Failed to submit order");
      }
    } catch (err) {
      setError("An error occurred while submitting your order");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-4 px-6 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-gray-500 hover:text-black transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Back to Home</span>
          </Link>
          <img
            src="/logos/dash.png"
            alt="DASH.MA"
            className="h-6 invert"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "https://picsum.photos/seed/dash/100/40";
            }}
          />
          <div className="text-sm font-semibold text-gray-400">
            Step {step} of 4
          </div>
        </div>
      </header>

      <main className="flex-grow py-12 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Progress Indicator */}
          <div className="flex items-center justify-between mb-12 relative">
            <div className="absolute left-0 right-0 top-1/2 h-1 bg-gray-200 -z-10 rounded-full"></div>
            <div
              className="absolute left-0 top-1/2 h-1 bg-primary -z-10 rounded-full transition-all duration-500"
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            ></div>

            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                  step >= i
                    ? "bg-primary text-black shadow-md scale-110"
                    : "bg-white text-gray-400 border-2 border-gray-200"
                }`}
              >
                {step > i ? <Check size={16} strokeWidth={3} /> : i}
              </div>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-2xl mb-8 text-center font-medium animate-fade-in">
              {error}
            </div>
          )}

          <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl p-8 md:p-12">
            {/* STEP 1: FORMAT */}
            {step === 1 && (
              <div className="animate-fade-in">
                <h2 className="text-3xl font-bold mb-2 text-center">
                  {t("formats.title")}
                </h2>
                <p className="text-gray-500 text-center mb-10">
                  {t("formats.subtitle")}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div
                    onClick={() =>
                      setSelectedFormat(VIDEO_FORMATS.INSTAGRAM_TIKTOK)
                    }
                    className={`p-8 rounded-3xl border-2 cursor-pointer transition-all duration-300 flex flex-col items-center text-center ${
                      selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                        ? "border-primary bg-primary-muted/30 shadow-lg scale-[1.02]"
                        : "border-gray-100 hover:border-primary/50 hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
                        selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                          ? "bg-primary text-black"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      <Smartphone size={32} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">
                      {t("formats.instagram_tiktok")}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {t("formats.vertical_format")}
                    </p>
                  </div>

                  <div
                    onClick={() =>
                      setSelectedFormat(VIDEO_FORMATS.YOUTUBE_WIDE)
                    }
                    className={`p-8 rounded-3xl border-2 cursor-pointer transition-all duration-300 flex flex-col items-center text-center ${
                      selectedFormat === VIDEO_FORMATS.YOUTUBE_WIDE
                        ? "border-primary bg-primary-muted/30 shadow-lg scale-[1.02]"
                        : "border-gray-100 hover:border-primary/50 hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
                        selectedFormat === VIDEO_FORMATS.YOUTUBE_WIDE
                          ? "bg-primary text-black"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      <MonitorPlay size={32} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">
                      {t("formats.youtube_wide")}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {t("formats.horizontal_format")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: PLAN */}
            {step === 2 && (
              <div className="animate-fade-in">
                <h2 className="text-3xl font-bold mb-2 text-center">
                  {t("pricing.title")}
                </h2>
                <p className="text-gray-500 text-center mb-10">
                  {t("pricing.subtitle")}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {PLANS[selectedFormat]?.map((plan) => (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan)}
                      className={`p-8 rounded-3xl border-2 cursor-pointer transition-all duration-300 relative ${
                        selectedPlan?.id === plan.id
                          ? "border-primary bg-primary-muted/30 shadow-lg scale-[1.02]"
                          : "border-gray-100 hover:border-primary/50 hover:bg-gray-50"
                      }`}
                    >
                      {plan.isPopular && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-black text-xs font-bold px-4 py-1 rounded-full">
                          Popular
                        </span>
                      )}
                      <h3 className="text-xl font-bold mb-1">
                        {language === "ar" ? plan.nameAr : plan.name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-6">
                        {plan.description}
                      </p>
                      <div className="mb-6">
                        <span className="text-4xl font-black">
                          {plan.price}
                        </span>
                        <span className="text-gray-500 font-medium ml-1">
                          {plan.currency}
                        </span>
                      </div>
                      <ul className="space-y-3">
                        {plan.features.slice(0, 3).map((feature, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-sm text-gray-600"
                          >
                            <Check
                              size={16}
                              className="text-primary shrink-0 mt-0.5"
                              strokeWidth={3}
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: VIDEO DETAILS */}
            {step === 3 && (
              <div className="animate-fade-in">
                <h2 className="text-3xl font-bold mb-2 text-center">
                  Video Details
                </h2>
                <p className="text-gray-500 text-center mb-10">
                  Provide your footage and requirements
                </p>

                <div className="space-y-8">
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <label className="block text-sm font-bold mb-4 text-gray-700">
                      Insert your video(s) link (WeTransfer, Google Drive..)
                    </label>
                    <div className="space-y-3">
                      {videoLinks.map((link, index) => (
                        <input
                          key={index}
                          type="url"
                          placeholder="https://..."
                          value={link}
                          onChange={(e) =>
                            updateVideoLink(index, e.target.value)
                          }
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                        />
                      ))}
                    </div>
                    <button
                      onClick={addVideoLink}
                      className="mt-4 text-primary font-bold text-sm hover:underline flex items-center gap-1"
                    >
                      + Add another video link
                    </button>
                  </div>

                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <label className="block text-sm font-bold mb-4 text-gray-700">
                      {t("form.video_minutes")}
                    </label>
                    <div className="space-y-3">
                      {videoMinutes.map((minutes, index) => (
                        <input
                          key={index}
                          type="number"
                          placeholder="e.g., 2.5"
                          min="0.5"
                          step="0.5"
                          value={minutes}
                          onChange={(e) =>
                            updateVideoMinutes(index, e.target.value)
                          }
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                        />
                      ))}
                    </div>
                    <button
                      onClick={addVideoTiming}
                      className="mt-4 text-primary font-bold text-sm hover:underline flex items-center gap-1"
                    >
                      + {t("form.add_video_timing")}
                    </button>
                    <p className="text-xs text-gray-500 mt-4 font-medium">
                      Note: {selectedPlan?.description}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-bold mb-2 text-gray-700">
                      {t("form.video_vision")}
                    </label>
                    <textarea
                      placeholder={t("form.vision_placeholder")}
                      rows={4}
                      value={videoVision}
                      onChange={(e) => setVideoVision(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: PERSONAL INFO */}
            {step === 4 && (
              <div className="animate-fade-in">
                <h2 className="text-3xl font-bold mb-2 text-center">
                  {t("form.title_request")}
                </h2>
                <p className="text-gray-500 text-center mb-10">
                  {t("form.subtitle")}
                </p>

                <form
                  id="order-form"
                  onSubmit={handleSubmit}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold mb-2 text-gray-700">
                        {t("form.full_name")}
                      </label>
                      <input
                        type="text"
                        placeholder="Your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold mb-2 text-gray-700">
                        {t("form.email")}
                      </label>
                      <input
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold mb-2 text-gray-700">
                        {t("form.whatsapp")}
                      </label>
                      <input
                        type="tel"
                        placeholder="+212 6XX XXX XXX"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        required
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold mb-2 text-gray-700">
                        {t("form.instagram_account")}
                      </label>
                      <input
                        type="url"
                        placeholder="https://instagram.com/yourhandle"
                        value={instagramAccount}
                        onChange={(e) => setInstagramAccount(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Order Summary Box */}
                  <div className="bg-black text-white rounded-2xl p-6 mt-8 shadow-xl relative overflow-hidden">
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
                    <h3 className="text-lg font-bold mb-4">Order Summary</h3>
                    <div className="space-y-2 text-sm text-gray-300">
                      <div className="flex justify-between">
                        <span>Format:</span>
                        <span className="font-medium text-white">
                          {selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                            ? "Short-Form"
                            : "Long-Form"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Plan:</span>
                        <span className="font-medium text-white">
                          {selectedPlan?.name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Videos:</span>
                        <span className="font-medium text-white">
                          {videoLinks.filter((l) => l).length}
                        </span>
                      </div>
                    </div>
                    <div className="mt-6 pt-6 border-t border-white/10 flex justify-between items-end">
                      <span className="text-sm text-gray-400">Total Price</span>
                      <div className="text-right">
                        <span className="text-3xl font-black text-primary">
                          {calculatedPrice}
                        </span>
                        <span className="text-primary ml-1 font-medium">
                          MAD
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 flex items-center justify-center gap-1.5 mt-6 font-medium">
                    <span className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                      🔒
                    </span>
                    {t("form.security_message")}
                  </p>
                </form>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center mt-12 pt-8 border-t border-gray-100">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 py-3 rounded-full font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  Back
                </button>
              ) : (
                <div></div>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8 py-4 rounded-full bg-black text-white font-bold hover:bg-gray-800 hover:scale-105 transition-all shadow-lg flex items-center gap-2"
                >
                  Continue <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  type="submit"
                  form="order-form"
                  disabled={isSubmitting}
                  className="px-10 py-4 rounded-full bg-primary text-black font-bold text-lg hover:bg-primary-hover hover:scale-105 transition-all shadow-[0_0_30px_rgba(181,254,83,0.3)] disabled:opacity-50 disabled:hover:scale-100"
                >
                  {isSubmitting
                    ? t("form.processing")
                    : t("form.proceed_payment")}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ArrowRight icon component since it wasn't imported
function ArrowRight({ size = 24, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
