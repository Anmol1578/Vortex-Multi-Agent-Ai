import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { setUserdata } from "../redux/userSlice.js";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Check,
  Zap,
  CreditCard,
  Sparkles,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { createOrder } from "../features/createOrder.js";
import { verifyPayment } from "../features/verifyPayment.js";
import { loadRazorpay } from "../features/loadRazorpay.js";

const PLANS = {
  free: {
    id: "free",
    name: "Free Plan",
    price: 0,
    credits: 100,
    description: "Starter credits for everyday tasks",
  },
  starter: {
    id: "starter",
    name: "Starter Plan",
    price: 399,
    credits: 500,
    description: "For regular research, code & docs",
  },
  pro: {
    id: "pro",
    name: "Pro Plan",
    price: 999,
    credits: 1200,
    description: "For heavy multi-agent workflows",
  },
};

const PLAN_LIST = [
  {
    ...PLANS.starter,
    icon: Zap,
    popular: false,
    features: [
      "500 monthly credits",
      "All 8 specialist assistants",
      "PDF, slide deck & code artifacts",
      "Image generation & visual Q&A",
    ],
  },
  {
    ...PLANS.pro,
    icon: Sparkles,
    popular: true,
    features: [
      "1,200 monthly credits",
      "Priority request handling",
      "Higher rate limits across all tools",
      "Extended PDF, slide & image usage",
    ],
  },
];

const EASE = [0.16, 1, 0.3, 1];

function PlanCard({
  plan,
  isCurrent,
  isSelected,
  isLoading,
  onSelect,
  onUpgrade,
}) {
  const Icon = plan.icon;
  return (
    <motion.div
      onClick={onSelect}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.995 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={`relative rounded-xl border bg-[#FAFBFB] p-5 cursor-pointer transition-colors flex flex-col justify-between ${
        isSelected
          ? "border-[#4E7E68]/60 ring-1 ring-[#4E7E68]/20"
          : "border-slate-300/70 hover:border-slate-400/70"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#E4EFE9] border border-[#C6DDD1] flex items-center justify-center text-[#2B5943]">
              <Icon size={16} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                {plan.name}
              </h3>
              <p className="text-[11px] text-slate-500">{plan.description}</p>
            </div>
          </div>

          {plan.popular && (
            <span className="px-2 py-0.5 rounded-md bg-[#E4EFE9] border border-[#C6DDD1] text-[#2B5943] text-[10px] font-semibold">
              Popular
            </span>
          )}
        </div>

        <div className="mt-5 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-slate-800">
            ₹{plan.price}
          </span>
          <span className="text-xs text-slate-400">/ 30 days</span>
        </div>

        <div className="mt-3 rounded-lg bg-[#ECEEEB]/80 border border-slate-300/50 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-500">Included credits</span>
          <span className="font-mono font-semibold text-[#2B5943]">
            {plan.credits.toLocaleString()}
          </span>
        </div>

        <div className="mt-4 space-y-2">
          {plan.features.map((feature) => (
            <div key={feature} className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-full bg-[#E4EFE9] flex items-center justify-center shrink-0">
                <Check size={10} strokeWidth={2.5} className="text-[#2B5943]" />
              </div>
              <span className="text-xs text-slate-600">{feature}</span>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={isCurrent || isLoading}
        onClick={(e) => {
          e.stopPropagation();
          onUpgrade(plan.id);
        }}
        className={`mt-5 w-full flex items-center justify-center gap-2 rounded-lg text-xs font-medium py-2.5 transition-colors ${
          isCurrent
            ? "bg-slate-200/70 text-slate-400 cursor-not-allowed"
            : "bg-[#14151A] text-white hover:bg-[#24262E] cursor-pointer"
        }`}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" /> Processing...
          </span>
        ) : isCurrent ? (
          <span>Current Plan</span>
        ) : (
          <span className="flex items-center gap-2">
            Upgrade to {plan.name.replace(" Plan", "")}
            <ArrowRight size={14} />
          </span>
        )}
      </button>
    </motion.div>
  );
}

function StatusBanner({ status }) {
  if (!status) return null;
  const styles = {
    success: "bg-[#E4EFE9] border-[#C6DDD1] text-[#214A37]",
    processing: "bg-slate-100 border-slate-200 text-slate-600",
    error: "bg-red-50 border-red-200 text-red-700",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className={`mt-4 rounded-lg border px-4 py-3 text-xs ${styles[status.type]}`}
    >
      <div className="flex items-center gap-2">
        {status.type === "success" && <ShieldCheck size={15} />}
        {status.type === "processing" && (
          <Loader2 size={15} className="animate-spin" />
        )}
        <span>{status.message}</span>
      </div>
    </motion.div>
  );
}

function BillingDrawer({ open, onClose, userData }) {
  const [selectedPlan, setSelectedPlan] = useState("pro");
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);

  const dispatch = useDispatch();

  const currentPlanId = userData?.plan || "free";
  const currentPlan = useMemo(
    () => PLANS[currentPlanId] || PLANS.free,
    [currentPlanId],
  );

  const usedCredits = Math.max(
    (userData?.totalCredits ?? 0) - (userData?.credits ?? 0),
    0,
  );
  const totalCredits = userData?.totalCredits ?? currentPlan.credits;
  const remainingCredits = userData?.credits ?? totalCredits;
  const usedPct =
    totalCredits > 0 ? Math.min((usedCredits / totalCredits) * 100, 100) : 0;

  const handleUpgrade = async (planId) => {
    const plan = PLANS[planId];
    if (!plan || plan.price === 0) return;

    if (!userData?.userId) {
      setPaymentStatus({
        type: "error",
        message: "User information is missing.",
      });
      return;
    }

    setLoadingPlan(planId);
    setPaymentStatus(null);

    try {
      await loadRazorpay();
      const orderData = await createOrder({
        plan: planId,
        userId: userData.userId,
      });
      if (!orderData?.order) throw new Error("Failed to create payment order");

      const { order, plan: serverPlan } = orderData;

      const razorpay = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "Vortex-Ai",
        description: `${serverPlan.name} - ${serverPlan.credits} credits`,
        order_id: order.id,
        prefill: {
          name: userData?.name || userData?.displayName || "",
          email: userData?.email || "",
        },
        theme: { color: "#14151A" },
        modal: { ondismiss: () => setLoadingPlan(null) },
        handler: async (response) => {
          setPaymentStatus({
            type: "processing",
            message: "Verifying payment...",
          });

          const verifyData = await verifyPayment(
            {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
            userData.userId,
          );

          if (!verifyData) {
            setPaymentStatus({
              type: "error",
              message: "Payment verification failed.",
            });
            setLoadingPlan(null);
            return;
          }

          if (verifyData.user) {
            dispatch(setUserdata(verifyData.user));
          }

          setPaymentStatus({ type: "success", message: verifyData.message });
          setLoadingPlan(null);
          setTimeout(onClose, 1800);
        },
      });

      razorpay.on("payment.failed", (response) => {
        setPaymentStatus({
          type: "error",
          message:
            response?.error?.description || "Payment failed. Please try again.",
        });
        setLoadingPlan(null);
      });

      razorpay.open();
    } catch (error) {
      console.error("Upgrade error:", error);
      setPaymentStatus({
        type: "error",
        message: error.message || "Something went wrong. Please try again.",
      });
      setLoadingPlan(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[9998] bg-slate-900/25 backdrop-blur-[3px] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl bg-[#F4F4F5] border border-zinc-300/70 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-200/80 bg-[#FAFAFA] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#E4EFE9] border border-[#C6DDD1] flex items-center justify-center">
                  <CreditCard size={16} className="text-[#2B5943]" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-800">
                    Billing &amp; Plans
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Manage your credits and subscription
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                title="Close billing"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Current Plan + Usage Summary */}
              <div className="rounded-xl border border-slate-300/70 bg-[#FAFBFB] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EFE9] border border-[#C6DDD1] px-2.5 py-0.5 text-[10px] font-semibold text-[#2B5943]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4E7E68]" />
                      ACTIVE PLAN
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-slate-800">
                      {currentPlan.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {currentPlan.description}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-2xl font-bold text-slate-800">
                      {remainingCredits.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      of {totalCredits.toLocaleString()} credits remaining
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${usedPct}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full bg-[#4E7E68]"
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{usedCredits.toLocaleString()} used</span>
                    <span>30-day cycle</span>
                  </div>
                </div>
              </div>

              {/* Plans */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PLAN_LIST.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    isCurrent={currentPlanId === plan.id}
                    isSelected={selectedPlan === plan.id}
                    isLoading={loadingPlan === plan.id}
                    onSelect={() => setSelectedPlan(plan.id)}
                    onUpgrade={handleUpgrade}
                  />
                ))}
              </div>

              <AnimatePresence>
                <StatusBanner status={paymentStatus} />
              </AnimatePresence>

              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-slate-400">
                <ShieldCheck size={13} />
                <span>Secure payments powered by Razorpay</span>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-zinc-200/80 bg-[#FAFAFA] flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-zinc-500 hidden sm:inline">
                Selected: <strong className="text-zinc-700">{PLANS[selectedPlan]?.name}</strong>
              </span>
              <button
                onClick={onClose}
                className="w-full sm:w-auto rounded-lg border border-zinc-300/80 bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-800 transition-colors cursor-pointer"
              >
                Continue with {currentPlan.name}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default BillingDrawer;
