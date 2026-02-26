import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import { PAYMENT_METHODS } from "../lib/constants";
import { Upload, CheckCircle2 } from "lucide-react";

export default function PaymentPage() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const orderId = location.state?.orderId;
  const price = location.state?.price;

  const [selectedMethod, setSelectedMethod] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [error, setError] = useState("");

  if (!orderId) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-md">
          <h2 className="text-2xl font-bold mb-4">No Order Found</h2>
          <p className="text-gray-500 mb-8">
            Please start a new order to proceed to payment.
          </p>
          <button
            onClick={() => navigate("/start")}
            className="bg-primary text-black px-8 py-3 rounded-full font-bold hover:bg-primary-hover transition-colors"
          >
            Start New Order
          </button>
        </div>
      </div>
    );
  }

  const handleReceiptUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError("");

    try {
      // 1. Upload file
      const formData = new FormData();
      formData.append("file", file);

      // Since we are using express.raw in the backend, we should send the file directly
      // Or we can use the Vercel Blob client directly if we had the token on the client,
      // but the prompt says to call POST /api/upload.

      const uploadRes = await fetch(
        `/api/upload?filename=${encodeURIComponent(file.name)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": file.type,
          },
          body: file,
        },
      );

      const uploadData = await uploadRes.json();

      if (!uploadData.success) {
        throw new Error(uploadData.error || "Upload failed");
      }

      // 2. Update order
      const updateRes = await fetch("/api/updatePayment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          paymentMethod: selectedMethod,
          paymentReceiptURL: uploadData.url,
        }),
      });

      const updateData = await updateRes.json();

      if (updateData.success) {
        setUploadSuccess(true);
        setTimeout(() => {
          navigate("/"); // Or to a success page
        }, 3000);
      } else {
        throw new Error(updateData.error || "Failed to update payment");
      }
    } catch (err) {
      setError(err.message || "An error occurred during upload");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-20 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-black mb-4">
            {t("payment.select_method")}
          </h1>
          <p className="text-gray-500 text-lg">
            Order #{orderId} • Total:{" "}
            <span className="font-bold text-black">{price} MAD</span>
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-2xl mb-8 text-center font-medium animate-fade-in">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {/* Binance */}
          <div
            onClick={() => setSelectedMethod(PAYMENT_METHODS.BINANCE)}
            className={`bg-white border-2 rounded-3xl p-8 cursor-pointer transition-all duration-300 hover:shadow-xl ${
              selectedMethod === PAYMENT_METHODS.BINANCE
                ? "border-primary shadow-lg scale-[1.02]"
                : "border-gray-100 hover:border-primary/50"
            }`}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center">
                <img
                  src="/logos/binance.png"
                  alt="Binance"
                  className="h-8 object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://picsum.photos/seed/binance/40/40";
                  }}
                />
              </div>
              <h3 className="text-xl font-bold">Binance Pay</h3>
            </div>
            <p className="text-gray-500 text-sm">
              Pay securely with cryptocurrency via Binance
            </p>
          </div>

          {/* CIH Bank */}
          <div
            onClick={() => setSelectedMethod(PAYMENT_METHODS.CIH_BANK)}
            className={`bg-white border-2 rounded-3xl p-8 cursor-pointer transition-all duration-300 hover:shadow-xl ${
              selectedMethod === PAYMENT_METHODS.CIH_BANK
                ? "border-primary shadow-lg scale-[1.02]"
                : "border-gray-100 hover:border-primary/50"
            }`}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center">
                <img
                  src="/logos/cih.png"
                  alt="CIH Bank"
                  className="h-8 object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://picsum.photos/seed/cih/40/40";
                  }}
                />
              </div>
              <h3 className="text-xl font-bold">CIH Bank</h3>
            </div>
            <p className="text-gray-500 text-sm">
              Direct bank transfer to our CIH account
            </p>
          </div>
        </div>

        {/* Payment Details */}
        {selectedMethod && (
          <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl p-8 md:p-12 animate-slide-up">
            {selectedMethod === PAYMENT_METHODS.BINANCE && (
              <div className="text-center mb-12">
                <h3 className="text-2xl font-bold mb-6">
                  Binance Transfer Details
                </h3>
                <div className="bg-gray-50 p-8 rounded-3xl inline-block mb-8 border border-gray-100">
                  <img
                    src="/assets/binance-qr-code.png"
                    alt="Binance QR"
                    className="w-48 h-48 mx-auto mix-blend-multiply"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = "https://picsum.photos/seed/qr/200/200";
                    }}
                  />
                </div>
                <div className="text-left bg-blue-50/50 p-6 rounded-2xl border border-blue-100 max-w-md mx-auto">
                  <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center text-xs">
                      i
                    </span>
                    Instructions
                  </h4>
                  <ol className="list-decimal list-inside space-y-3 text-blue-800 text-sm font-medium">
                    <li>Open your Binance app</li>
                    <li>Scan the QR code above</li>
                    <li>
                      Transfer exactly:{" "}
                      <strong className="text-black bg-white px-2 py-1 rounded ml-1">
                        {price} MAD
                      </strong>{" "}
                      equivalent
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {selectedMethod === PAYMENT_METHODS.CIH_BANK && (
              <div className="text-center mb-12">
                <h3 className="text-2xl font-bold mb-6">
                  CIH Bank Transfer Details
                </h3>
                <div className="text-left bg-orange-50/50 p-8 rounded-3xl border border-orange-100 max-w-md mx-auto">
                  <div className="space-y-6">
                    <div>
                      <p className="text-orange-800 text-sm font-bold mb-1">
                        Beneficiary Name
                      </p>
                      <p className="text-xl font-black text-black bg-white px-4 py-3 rounded-xl border border-orange-200">
                        DASH.MA
                      </p>
                    </div>
                    <div>
                      <p className="text-orange-800 text-sm font-bold mb-1">
                        RIB Number
                      </p>
                      <p className="text-lg font-mono font-bold text-black bg-white px-4 py-3 rounded-xl border border-orange-200 tracking-wider">
                        230 780 1234567890123456 78
                      </p>
                    </div>
                    <div>
                      <p className="text-orange-800 text-sm font-bold mb-1">
                        Amount to Transfer
                      </p>
                      <p className="text-2xl font-black text-primary bg-black px-4 py-3 rounded-xl">
                        {price} MAD
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Section */}
            {uploadSuccess ? (
              <div className="bg-green-50 border border-green-200 rounded-3xl p-10 text-center animate-fade-in">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 size={40} className="text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-green-800 mb-2">
                  Payment Submitted!
                </h3>
                <p className="text-green-700 font-medium">
                  Receipt uploaded successfully. We will start processing your
                  video shortly.
                </p>
                <p className="text-sm text-green-600 mt-4">
                  Redirecting to home...
                </p>
              </div>
            ) : (
              <div className="border-2 border-dashed border-primary/40 bg-primary-muted/10 rounded-3xl p-10 text-center hover:bg-primary-muted/20 transition-colors">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <Upload size={24} className="text-primary" />
                </div>
                <h4 className="text-xl font-bold mb-2">
                  {t("payment.upload_receipt")}
                </h4>
                <p className="text-sm text-gray-500 mb-8">
                  {t("payment.accepted_formats")}
                </p>

                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.gif,.pdf"
                  onChange={handleReceiptUpload}
                  className="hidden"
                  id="receipt-upload"
                  disabled={isUploading}
                />
                <label
                  htmlFor="receipt-upload"
                  className={`inline-flex items-center justify-center px-8 py-4 bg-primary text-black rounded-full font-bold text-lg cursor-pointer hover:bg-primary-hover hover:scale-105 transition-all shadow-[0_0_30px_rgba(181,254,83,0.3)] ${
                    isUploading
                      ? "opacity-70 pointer-events-none animate-pulse"
                      : ""
                  }`}
                >
                  {isUploading ? t("form.uploading") : "Upload Receipt"}
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
