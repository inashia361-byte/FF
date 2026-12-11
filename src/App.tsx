import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ShieldCheck, Smartphone } from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { CheckoutPanel } from './components/CheckoutPanel';
import { DiamondEmblem, ResilientImage } from './components/DiamondEmblem';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { OrderTracker } from './components/OrderTracker';
import { PackageGrid } from './components/PackageGrid';
import {
  DEFAULT_PACKAGES,
  DEFAULT_PAYMENT_SETTINGS,
  HERO_IMAGE,
} from './data/defaults';
import { fetchActivePackages, fetchPaymentSettings } from './lib/storeService';
import type { DiamondPackage, PaymentSettings } from './types';

function Storefront() {
  const [packages, setPackages] = useState<DiamondPackage[]>(DEFAULT_PACKAGES);
  const [selectedPackage, setSelectedPackage] = useState<DiamondPackage | null>(
    DEFAULT_PACKAGES[2]
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );
  const [loadingStore, setLoadingStore] = useState(true);
  const [lastOrderId, setLastOrderId] = useState<string | undefined>(undefined);
  const [adminOpen, setAdminOpen] = useState(false);

  const loadStorefrontData = useCallback(async () => {
    setLoadingStore(true);
    try {
      const [pkgRes, settingsRes] = await Promise.all([
        fetchActivePackages(),
        fetchPaymentSettings(),
      ]);
      setPackages(pkgRes.packages);
      setPaymentSettings(settingsRes);
      setSelectedPackage((prev) => {
        if (prev && pkgRes.packages.some((p) => p.id === prev.id)) {
          return pkgRes.packages.find((p) => p.id === prev.id) || pkgRes.packages[0] || null;
        }
        return pkgRes.packages[2] || pkgRes.packages[0] || null;
      });
    } catch {
      // Fallback defaults stay visible if initial connection hiccups
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefrontData();
  }, [loadStorefrontData]);

  const scrollToTopup = () => {
    document.getElementById('topup-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <Navbar onOrderClick={scrollToTopup} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
        {/* Hero Split */}
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-5"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-red-400">
                <DiamondEmblem className="w-5 h-5" />
                <span>Pakistan Direct Top-Up · UID Only</span>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[0.98]"
                style={{ fontSize: 'clamp(2.5rem, 4.5vw, 4rem)', textWrap: 'balance' }}
              >
                Free Fire Diamonds Delivered to Your Player UID
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                Choose a fixed PKR diamond package, enter your Free Fire Player UID and Name, pay via SadaPay, and upload your receipt. No customer account or game password is ever required.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={scrollToTopup}
                  className="px-5 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Select Diamond Package</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#track-order"
                  className="px-4 py-3 rounded-lg bg-[#121216] hover:bg-zinc-900 border border-zinc-800 text-zinc-200 text-sm font-medium transition-colors"
                >
                  Track Existing Order
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 rounded-xl overflow-hidden border border-zinc-800/90 bg-[#121216] min-h-64 lg:min-h-[340px] relative"
            >
              <ResilientImage
                src={HERO_IMAGE}
                alt="Free Fire Diamonds Store tactical crystal cache"
                fallbackTitle="FF Diamonds Store"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-zinc-200">
                <span className="font-medium">Fixed Official Tiers · 13 to 14,580 Diamonds</span>
                <span className="font-mono-tabular text-red-400 font-semibold">PKR</span>
              </div>
            </motion.div>
          </div>

          {/* 4-column summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="rounded-xl bg-[#121216] border border-zinc-800/80 p-4">
              <div className="font-mono-tabular text-lg font-bold text-white">
                {packages.length} Tiers
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Fixed packages · No per-diamond rates
              </div>
            </div>
            <div className="rounded-xl bg-[#121216] border border-zinc-800/80 p-4">
              <div className="text-lg font-bold text-white">UID Only</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                No login, no signup, no password
              </div>
            </div>
            <div className="rounded-xl bg-[#121216] border border-zinc-800/80 p-4">
              <div className="text-lg font-bold text-white">SadaPay Only</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Verified receipt screenshot upload
              </div>
            </div>
            <div className="rounded-xl bg-[#121216] border border-zinc-800/80 p-4">
              <div className="text-lg font-bold text-white">Live Order ID</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Track all 5 fulfillment stages
              </div>
            </div>
          </div>
        </section>

        {/* Main Workspace: Top-Up Checkout above Diamond Packages */}
        <section id="topup-workspace" className="space-y-10">
          <CheckoutPanel
            selectedPackage={selectedPackage}
            paymentSettings={paymentSettings}
            onOrderCreated={(orderId) => setLastOrderId(orderId)}
          />

          <PackageGrid
            packages={packages}
            selectedPackageId={selectedPackage?.id || ''}
            onSelectPackage={(pkg) => {
              setSelectedPackage(pkg);
              scrollToTopup();
            }}
            loading={loadingStore}
          />
        </section>

        {/* How It Works & Payment Methods */}
        <section id="how-it-works" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-xl bg-[#121216] border border-zinc-800 p-6 sm:p-7 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-red-400">Simple Process</p>
              <h2 className="font-display text-3xl font-bold text-white">
                How Top-Up Verification Works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-lg bg-zinc-950 border border-zinc-800/80 p-4 space-y-1.5">
                <div className="font-mono-tabular text-xs font-bold text-red-400">01</div>
                <div className="text-sm font-semibold text-white">Enter UID & Pick Package</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Type your Free Fire Player UID and Name, select a fixed diamond tier, and click Buy Now.
                </p>
              </div>
              <div className="rounded-lg bg-zinc-950 border border-zinc-800/80 p-4 space-y-1.5">
                <div className="font-mono-tabular text-xs font-bold text-red-400">02</div>
                <div className="text-sm font-semibold text-white">Pay & Upload Screenshot</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Transfer the exact PKR amount via SadaPay and upload your payment screenshot.
                </p>
              </div>
              <div className="rounded-lg bg-zinc-950 border border-zinc-800/80 p-4 space-y-1.5">
                <div className="font-mono-tabular text-xs font-bold text-red-400">03</div>
                <div className="text-sm font-semibold text-white">Admin Payment Check</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Our team verifies your receipt first, moving the order from Pending to Payment Verified and Processing.
                </p>
              </div>
              <div className="rounded-lg bg-zinc-950 border border-zinc-800/80 p-4 space-y-1.5">
                <div className="font-mono-tabular text-xs font-bold text-red-400">04</div>
                <div className="text-sm font-semibold text-white">Verified Delivery</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Orders are marked Completed only after both payment and diamond delivery to your UID are verified.
                </p>
              </div>
            </div>
          </div>

          <div
            id="payment-methods"
            className="lg:col-span-5 rounded-xl bg-[#121216] border border-zinc-800 p-6 sm:p-7 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-red-400">Accepted Channel</p>
                <h2 className="font-display text-3xl font-bold text-white">
                  Payment Method
                </h2>
              </div>

              <div className="rounded-lg bg-zinc-950 border border-zinc-800/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Smartphone className="w-4 h-4 text-red-500" />
                  <span>SadaPay</span>
                </div>
                <div className="text-xs text-zinc-400">
                  Name: <span className="text-zinc-200 font-medium">{paymentSettings.sadaPayTitle}</span>
                </div>
                <div className="text-xs text-zinc-400">
                  Number:{' '}
                  <span className="font-mono-tabular text-red-400 font-semibold">
                    {paymentSettings.sadaPayNumber}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-zinc-800/80">
                  {paymentSettings.sadaPayInstructions}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-red-500 shrink-0" />
              <span>Keep your payment screenshot clear with transaction ID visible.</span>
            </div>
          </div>
        </section>

        {/* Order Tracker */}
        <OrderTracker externalOrderId={lastOrderId} />
      </main>

      <footer className="border-t border-zinc-900 bg-[#09090B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <div>
            FF Diamonds Store · Direct UID Top-Up · SadaPay
          </div>
          <div className="flex items-center gap-4">
            <span>All rights reserved</span>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      {adminOpen && (
        <AdminPortal
          onClose={() => setAdminOpen(false)}
          onStoreDataChanged={() => void loadStorefrontData()}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Storefront />
    </ErrorBoundary>
  );
}
