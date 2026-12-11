import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ImageUp,
  Loader2,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  createOrder,
  generateUniqueOrderId,
  uploadScreenshot,
} from '../lib/storeService';
import {
  type DiamondPackage,
  type OrderRecord,
  type PaymentMethod,
  type PaymentSettings,
  VALIDATION_RULES,
} from '../types';
import { TierCrystalBadge } from './DiamondEmblem';

interface CheckoutPanelProps {
  selectedPackage: DiamondPackage | null;
  paymentSettings: PaymentSettings;
  onOrderCreated: (orderId: string) => void;
}

type CheckoutStep = 'form' | 'payment' | 'receipt';

export function CheckoutPanel({
  selectedPackage,
  paymentSettings,
  onOrderCreated,
}: CheckoutPanelProps) {
  const [step, setStep] = useState<CheckoutStep>('form');
  const [playerUid, setPlayerUid] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [generatedOrderId, setGeneratedOrderId] = useState('');
  const [paymentMethod] = useState<PaymentMethod>('SadaPay');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [uploadedScreenshotUrl, setUploadedScreenshotUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const handleBuyNow = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedPackage) {
      setErrorMessage('Please select a diamond package first.');
      return;
    }

    const cleanUid = playerUid.trim();
    const cleanName = playerName.trim();

    if (!VALIDATION_RULES.playerUidPattern.test(cleanUid)) {
      setErrorMessage('Player UID must contain 6 to 15 numbers only.');
      return;
    }

    if (
      cleanName.length < VALIDATION_RULES.playerNameMin ||
      cleanName.length > VALIDATION_RULES.playerNameMax
    ) {
      setErrorMessage('Player Name must be between 2 and 32 characters.');
      return;
    }

    const nextOrderId = generateUniqueOrderId();
    setGeneratedOrderId(nextOrderId);
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUploadedScreenshotUrl('');
    setStep('payment');
  };

  const handleScreenshotChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage('');
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMessage('Please choose a PNG, JPG, or WEBP screenshot image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Screenshot file must be 5 MB or smaller.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setScreenshotFile(file);
    setScreenshotPreview(previewUrl);
    setUploadedScreenshotUrl('');
    setUploadingImage(true);

    try {
      const serverUrl = await uploadScreenshot(file);
      setUploadedScreenshotUrl(serverUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to upload screenshot.'
      );
      setScreenshotFile(null);
      setScreenshotPreview('');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleConfirmOrder = async () => {
    if (!selectedPackage || !generatedOrderId) return;
    setErrorMessage('');

    if (!uploadedScreenshotUrl) {
      setErrorMessage('Please upload your payment screenshot before submitting.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const created = await createOrder({
        orderId: generatedOrderId,
        playerUid: playerUid.trim(),
        playerName: playerName.trim(),
        selectedPackage,
        paymentMethod,
        screenshotUrl: uploadedScreenshotUrl,
      });
      setSubmittedOrder(created);
      setStep('receipt');
      onOrderCreated(created.orderId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not place order. Please try again.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const resetCheckout = () => {
    setStep('form');
    setGeneratedOrderId('');
    setScreenshotFile(null);
    setScreenshotPreview('');
    setUploadedScreenshotUrl('');
    setSubmittedOrder(null);
    setErrorMessage('');
  };

  return (
    <aside className="rounded-xl bg-[#121216] border border-zinc-800 p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div>
          <p className="text-xs font-medium text-red-400">
            {step === 'form'
              ? 'Step 1 of 2 · Player Details'
              : step === 'payment'
                ? 'Step 2 of 2 · Payment Proof'
                : 'Order Submitted'}
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {step === 'form'
              ? 'Top-Up Checkout'
              : step === 'payment'
                ? 'Send Payment & Upload Proof'
                : 'Order Receipt'}
          </h3>
        </div>
        {selectedPackage && (
          <div className="text-right shrink-0">
            <div className="flex items-center justify-end gap-1.5 text-sm font-semibold text-white tabular-nums">
              <TierCrystalBadge diamonds={selectedPackage.diamonds} className="w-4 h-4" />
              <span>{selectedPackage.diamonds.toLocaleString()}</span>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-red-400">
              {selectedPackage.pricePkr.toLocaleString()} PKR
            </div>
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg bg-red-950/50 border border-red-800/80 px-3.5 py-2.5 text-xs text-red-200 leading-relaxed"
        >
          {errorMessage}
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={handleBuyNow} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-1.5">
              <label
                htmlFor="ff-player-uid"
                className="block text-xs font-medium text-zinc-300"
              >
                Free Fire Player UID
              </label>
              <input
                id="ff-player-uid"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={15}
                value={playerUid}
                onChange={(e) => setPlayerUid(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="e.g. 2149085732"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white font-mono-tabular placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
              />
              <p className="text-[11px] text-zinc-500">
                Numeric UID only. Never enter any account password.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ff-player-name"
                className="block text-xs font-medium text-zinc-300"
              >
                Player Name
              </label>
              <input
                id="ff-player-name"
                type="text"
                autoComplete="off"
                maxLength={32}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. SHADOW_PK"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
              />
              <p className="text-[11px] text-zinc-500">
                Exact in-game nickname shown on your profile.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-red-500 shrink-0" />
              <span>No customer signup or password required.</span>
            </div>

            <button
              type="submit"
              disabled={!selectedPackage}
              className="sm:w-56 py-3 px-6 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              Buy Now
            </button>
          </div>
        </form>
      )}

      {step === 'payment' && selectedPackage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-lg bg-zinc-950 border border-red-900/60 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-zinc-400">Generated Order ID</div>
                <div className="font-mono-tabular text-lg font-bold text-white tracking-wide">
                  {generatedOrderId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('orderId', generatedOrderId)}
                className="px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedField === 'orderId' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
              <span>
                UID: <strong className="text-zinc-200 font-mono-tabular">{playerUid}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[200px]">
                Name: <strong className="text-zinc-200">{playerName}</strong>
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-zinc-300">Payment Method</div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Smartphone className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>SadaPay</span>
                </div>
              </div>

              <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Account Name</span>
                  <span className="text-xs font-semibold text-white">
                    {paymentSettings.sadaPayTitle}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400">SadaPay Number</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('spNum', paymentSettings.sadaPayNumber)
                    }
                    className="inline-flex items-center gap-1.5 font-mono-tabular text-sm font-bold text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <span>{paymentSettings.sadaPayNumber}</span>
                    {copiedField === 'spNum' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Exact Amount</span>
                  <span className="font-mono-tabular text-sm font-bold text-white">
                    {selectedPackage.pricePkr.toLocaleString()} PKR
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-zinc-800/80">
                  {paymentSettings.sadaPayInstructions}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-300">
                Upload Payment Screenshot
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleScreenshotChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="w-full rounded-lg border border-dashed border-zinc-700 hover:border-red-500 bg-zinc-950 p-5 text-center transition-colors cursor-pointer"
              >
                {uploadingImage ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-zinc-300">
                    <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                    <span>Uploading payment proof...</span>
                  </div>
                ) : screenshotPreview && uploadedScreenshotUrl ? (
                  <div className="flex items-center gap-3 text-left">
                    <img
                      src={screenshotPreview}
                      alt="Uploaded payment receipt preview"
                      className="w-16 h-16 object-cover rounded-md border border-zinc-700 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Screenshot attached</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {screenshotFile?.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Click to replace image
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-2">
                    <ImageUp className="w-6 h-6 text-red-400" />
                    <span className="text-xs font-medium text-zinc-200">
                      Choose payment receipt image
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      PNG, JPG, or WEBP up to 5 MB
                    </span>
                  </div>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep('form')}
                disabled={submittingOrder}
                className="py-2.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-300 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={!uploadedScreenshotUrl || uploadingImage || submittingOrder}
                className="col-span-2 py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submittingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Submit Order</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'receipt' && submittedOrder && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg bg-emerald-950/30 border border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Order Placed · Status: Pending</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Save your Order ID to track payment verification and diamond delivery.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="#track-order"
                className="py-2.5 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold text-center transition-colors"
              >
                Track Order
              </a>
              <button
                type="button"
                onClick={resetCheckout}
                className="py-2.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium cursor-pointer"
              >
                New Order
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg bg-zinc-950 border border-zinc-800 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Order ID</span>
              <button
                type="button"
                onClick={() => handleCopy('receiptId', submittedOrder.orderId)}
                className="font-mono-tabular text-sm font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{submittedOrder.orderId}</span>
                {copiedField === 'receiptId' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-zinc-400" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Player UID</span>
              <span className="font-mono-tabular text-zinc-200">
                {submittedOrder.playerUid}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Player Name</span>
              <span className="text-zinc-200">{submittedOrder.playerName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Package</span>
              <span className="text-zinc-200 tabular-nums">
                {submittedOrder.diamonds.toLocaleString()} Diamonds
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Amount Paid</span>
              <span className="font-mono-tabular text-red-400 font-semibold">
                {submittedOrder.pricePkr.toLocaleString()} PKR · {submittedOrder.paymentMethod}
              </span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
