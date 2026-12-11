import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  PackageCheck,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { trackOrderById } from '../lib/storeService';
import { ORDER_STATUS_FLOW, type OrderRecord, type OrderStatus } from '../types';

interface OrderTrackerProps {
  externalOrderId?: string;
}

const STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  Pending: 'Order received. Waiting for admin to inspect your payment screenshot.',
  'Payment Verified': 'Payment screenshot verified. Queued for Free Fire UID top-up.',
  Processing: 'Diamonds are being delivered to your Free Fire Player UID.',
  Completed: 'Payment and diamond delivery are both verified. Top-up completed.',
  Rejected: 'Order was rejected during verification. Check the admin note below.',
};

function getStatusColors(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'text-amber-300 border-amber-800/70 bg-amber-950/40';
    case 'Payment Verified':
      return 'text-sky-300 border-sky-800/70 bg-sky-950/40';
    case 'Processing':
      return 'text-indigo-300 border-indigo-800/70 bg-indigo-950/40';
    case 'Completed':
      return 'text-emerald-300 border-emerald-800/70 bg-emerald-950/40';
    case 'Rejected':
      return 'text-red-300 border-red-800/70 bg-red-950/40';
  }
}

export function OrderTracker({ externalOrderId }: OrderTrackerProps) {
  const [queryId, setQueryId] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const runSearch = async (idToFind: string) => {
    const clean = idToFind.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const result = await trackOrderById(clean);
      setOrder(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch order status right now.'
      );
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (externalOrderId) {
      setQueryId(externalOrderId);
      void runSearch(externalOrderId);
    }
  }, [externalOrderId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(queryId);
  };

  const activeStageIndex = order
    ? ORDER_STATUS_FLOW.indexOf(order.status)
    : -1;

  return (
    <section
      id="track-order"
      className="rounded-xl bg-[#121216] border border-zinc-800 p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-red-400">Live Status Lookup</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Track Your Order
          </h2>
          <p className="text-sm text-zinc-400 max-w-xl">
            Enter your generated Order ID (for example, FF-8K49P2) to check real-time payment verification and delivery progress.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value.toUpperCase())}
              placeholder="FF-XXXXXX"
              maxLength={16}
              aria-label="Order ID"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white font-mono-tabular placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !queryId.trim()}
            className="px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {loading ? 'Checking...' : 'Track Order'}
          </button>
        </form>
      </div>

      {loading && (
        <div className="py-8 flex items-center justify-center gap-2 text-sm text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin text-red-500" />
          <span>Looking up order status...</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg bg-red-950/40 border border-red-800/70 p-4 flex items-center gap-2.5 text-sm text-red-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {!loading && searched && !error && !order && (
        <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-6 text-center space-y-1">
          <p className="text-sm font-medium text-zinc-200">Order ID not found</p>
          <p className="text-xs text-zinc-500">
            Double-check your Order ID format (e.g. FF-8K49P2) and try again.
          </p>
        </div>
      )}

      {!loading && order && (
        <div className="space-y-6 pt-2 border-t border-zinc-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-zinc-400">Order Reference</div>
              <div className="font-mono-tabular text-2xl font-bold text-white">
                {order.orderId}
              </div>
            </div>
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-semibold ${getStatusColors(
                order.status
              )}`}
            >
              {order.status === 'Completed' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : order.status === 'Rejected' ? (
                <XCircle className="w-4 h-4" />
              ) : order.status === 'Payment Verified' ? (
                <ShieldCheck className="w-4 h-4" />
              ) : order.status === 'Processing' ? (
                <PackageCheck className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
              <span>{order.status}</span>
            </div>
          </div>

          {order.status !== 'Rejected' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ORDER_STATUS_FLOW.map((stage, idx) => {
                const reached = activeStageIndex >= idx;
                return (
                  <div
                    key={stage}
                    className={`rounded-lg border p-3 transition-colors ${
                      reached
                        ? 'bg-red-950/25 border-red-700/70 text-white'
                        : 'bg-zinc-950 border-zinc-800/80 text-zinc-500'
                    }`}
                  >
                    <div className="text-[11px] font-mono-tabular">
                      0{idx + 1}
                    </div>
                    <div className="text-xs font-semibold mt-1">{stage}</div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-sm text-zinc-300">{STATUS_DESCRIPTIONS[order.status]}</p>

          {order.adminNote && (
            <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-3.5 text-xs text-zinc-300">
              <span className="font-semibold text-white">Verification Note: </span>
              {order.adminNote}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-zinc-800/80 text-xs">
            <div>
              <div className="text-zinc-500">Free Fire UID</div>
              <div className="font-mono-tabular text-sm font-semibold text-white mt-0.5">
                {order.playerUid}
              </div>
            </div>
            <div>
              <div className="text-zinc-500">Player Name</div>
              <div className="text-sm font-semibold text-white mt-0.5 truncate">
                {order.playerName}
              </div>
            </div>
            <div>
              <div className="text-zinc-500">Package</div>
              <div className="text-sm font-semibold text-white tabular-nums mt-0.5">
                {order.diamonds.toLocaleString()} Diamonds
              </div>
            </div>
            <div>
              <div className="text-zinc-500">Payment</div>
              <div className="font-mono-tabular text-sm font-semibold text-red-400 mt-0.5">
                {order.pricePkr.toLocaleString()} PKR · {order.paymentMethod}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
