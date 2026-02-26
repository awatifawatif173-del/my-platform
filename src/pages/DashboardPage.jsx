import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { ORDER_STATUS } from "../lib/constants";
import { Clock, CheckCircle2, AlertCircle, PlayCircle } from "lucide-react";

export default function DashboardPage() {
  const { token, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const fetchOrders = async () => {
      try {
        const response = await fetch("/api/getDashboard", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (data.success) {
          setOrders(data.orders);
        } else {
          setError(data.error || "Failed to fetch orders");
          if (response.status === 401) {
            logout();
            navigate("/login");
          }
        }
      } catch (err) {
        setError("An error occurred while fetching orders");
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [isAuthenticated, token, navigate, logout]);

  const STAGES = [
    { key: ORDER_STATUS.PENDING, label: "Order Received", icon: "📥" },
    { key: ORDER_STATUS.IN_PROGRESS, label: "Editing in Progress", icon: "✂️" },
    { key: ORDER_STATUS.IN_REVIEW, label: "In Review", icon: "👁️" },
    { key: ORDER_STATUS.COMPLETED, label: "Delivered", icon: "✅" },
  ];

  const getStageIndex = (status) => {
    return STAGES.findIndex((s) => s.key === status);
  };

  const completedCount = orders.filter(
    (o) => o.status === ORDER_STATUS.COMPLETED,
  ).length;
  const inProgressCount = orders.filter(
    (o) => o.status === ORDER_STATUS.IN_PROGRESS,
  ).length;
  const inReviewCount = orders.filter(
    (o) => o.status === ORDER_STATUS.IN_REVIEW,
  ).length;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar />

      <main className="flex-grow pt-24 pb-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-12">
            <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
            <button
              onClick={logout}
              className="text-muted hover:text-white text-sm font-medium transition-colors"
            >
              Logout
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-xl mb-8 font-medium">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-32">
              <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className="bg-dark-elevated border border-dark-border rounded-3xl p-8 flex items-center gap-6 hover:border-primary/30 transition-colors">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 size={32} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-4xl font-black text-white mb-1">
                      {completedCount}
                    </p>
                    <p className="text-muted font-medium">Completed</p>
                  </div>
                </div>
                <div className="bg-dark-elevated border border-dark-border rounded-3xl p-8 flex items-center gap-6 hover:border-yellow-500/30 transition-colors">
                  <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 flex items-center justify-center">
                    <PlayCircle size={32} className="text-yellow-500" />
                  </div>
                  <div>
                    <p className="text-4xl font-black text-white mb-1">
                      {inProgressCount}
                    </p>
                    <p className="text-muted font-medium">In Progress</p>
                  </div>
                </div>
                <div className="bg-dark-elevated border border-dark-border rounded-3xl p-8 flex items-center gap-6 hover:border-blue-500/30 transition-colors">
                  <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                    <AlertCircle size={32} className="text-blue-500" />
                  </div>
                  <div>
                    <p className="text-4xl font-black text-white mb-1">
                      {inReviewCount}
                    </p>
                    <p className="text-muted font-medium">In Review</p>
                  </div>
                </div>
              </div>

              {/* Orders List */}
              <div className="space-y-8">
                <h2 className="text-2xl font-bold mb-6">Recent Orders</h2>
                {orders.length === 0 ? (
                  <div className="bg-dark-elevated border border-dark-border rounded-3xl p-16 text-center">
                    <p className="text-muted mb-6 text-lg">No orders found.</p>
                    <button
                      onClick={() => navigate("/start")}
                      className="bg-primary text-black px-8 py-3 rounded-full font-bold hover:bg-primary-hover transition-colors"
                    >
                      Start New Order
                    </button>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order.orderId}
                      className="bg-dark-elevated border border-dark-border rounded-3xl p-8 hover:border-primary/30 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">
                            Order #{order.orderId}
                          </h3>
                          <p className="text-muted text-sm">
                            {new Date(order.createdAt).toLocaleDateString()} •{" "}
                            {order.plan} Plan
                          </p>
                        </div>
                        <div className="bg-dark-card border border-dark-border px-4 py-2 rounded-full text-sm font-medium">
                          Status:{" "}
                          <span className="text-primary capitalize">
                            {order.status.replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="relative flex items-center justify-between mb-12 px-4 md:px-12">
                        {STAGES.map((stage, index) => {
                          const isActive = getStageIndex(order.status) >= index;
                          return (
                            <div
                              key={stage.key}
                              className="flex flex-col items-center relative z-10"
                            >
                              <div
                                className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all duration-500 ${
                                  isActive
                                    ? "bg-primary text-black shadow-[0_0_20px_rgba(181,254,83,0.3)] scale-110"
                                    : "bg-dark-card text-muted border border-dark-border"
                                }`}
                              >
                                {stage.icon}
                              </div>
                              <p
                                className={`text-xs mt-3 text-center font-medium absolute top-full w-24 -ml-12 left-1/2 ${
                                  isActive ? "text-white" : "text-muted"
                                }`}
                              >
                                {stage.label}
                              </p>
                            </div>
                          );
                        })}
                        {/* Connecting line background */}
                        <div className="absolute top-6 left-10 right-10 h-1 bg-dark-card rounded-full -z-10" />
                        {/* Connecting line active */}
                        <div
                          className="absolute top-6 left-10 h-1 bg-primary rounded-full -z-10 transition-all duration-1000 shadow-[0_0_10px_rgba(181,254,83,0.5)]"
                          style={{
                            width: `calc(${(getStageIndex(order.status) / (STAGES.length - 1)) * 100}% - 5rem)`,
                          }}
                        />
                      </div>

                      {/* Countdown Timer (Mocked for UI) */}
                      {order.status !== ORDER_STATUS.COMPLETED && (
                        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 flex flex-col items-center justify-center mt-16">
                          <div className="flex items-center gap-2 text-muted mb-4">
                            <Clock size={16} />
                            <span className="text-sm font-medium uppercase tracking-wider">
                              Estimated delivery in
                            </span>
                          </div>
                          <div className="flex gap-6 justify-center">
                            <div className="text-center">
                              <span className="text-5xl font-black text-primary font-mono">
                                47
                              </span>
                              <p className="text-xs text-muted mt-2 font-medium uppercase tracking-widest">
                                Hours
                              </p>
                            </div>
                            <span className="text-4xl font-black text-dark-border mt-1">
                              :
                            </span>
                            <div className="text-center">
                              <span className="text-5xl font-black text-primary font-mono">
                                59
                              </span>
                              <p className="text-xs text-muted mt-2 font-medium uppercase tracking-widest">
                                Minutes
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
