import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_PACKAGES, inferPackageTier } from '../data/defaults';
import { ADMIN_EMAIL, auth, db, googleProvider } from '../lib/firebase';
import {
  deletePackageAdmin,
  fetchAdminScreenshotBlobUrl,
  fetchAllOrdersAdmin,
  fetchAllPackagesAdmin,
  fetchPaymentSettings,
  savePaymentSettingsAdmin,
  syncDefaultPackagesAdmin,
  updateOrderAdmin,
  upsertPackageAdmin,
} from '../lib/storeService';
import {
  ALL_ORDER_STATUSES,
  type DiamondPackage,
  type OrderRecord,
  type OrderStatus,
  type PaymentSettings,
} from '../types';

interface AdminPortalProps {
  onClose: () => void;
  onStoreDataChanged: () => void;
}

type AdminTab = 'orders' | 'packages' | 'payment';

export function AdminPortal({ onClose, onStoreDataChanged }: AdminPortalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // Orders state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [screenshotObjectUrl, setScreenshotObjectUrl] = useState('');
  const [loadingScreenshot, setLoadingScreenshot] = useState(false);
  const [screenshotError, setScreenshotError] = useState('');
  const [zoomScreenshot, setZoomScreenshot] = useState(false);

  // Order edit buffer
  const [editPaymentVerified, setEditPaymentVerified] = useState(false);
  const [editDeliveryVerified, setEditDeliveryVerified] = useState(false);
  const [editAdminNote, setEditAdminNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Packages state
  const [packages, setPackages] = useState<DiamondPackage[]>([]);
  const [hasDbPackages, setHasDbPackages] = useState(true);
  const [newDiamonds, setNewDiamonds] = useState('');
  const [newPricePkr, setNewPricePkr] = useState('');
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editPkgDiamonds, setEditPkgDiamonds] = useState('');
  const [editPkgPrice, setEditPkgPrice] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  // Payment settings state
  const [paymentForm, setPaymentForm] = useState<PaymentSettings | null>(null);
  const [savingPayment, setSavingPayment] = useState(false);

  const checkAdminAuthorization = useCallback(async (candidate: User | null) => {
    if (!candidate) {
      setIsAuthorized(false);
      return false;
    }

    if (candidate.emailVerified && candidate.email === ADMIN_EMAIL) {
      setIsAuthorized(true);
      return true;
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admins', candidate.uid));
      if (adminSnap.exists() && candidate.emailVerified) {
        setIsAuthorized(true);
        return true;
      }
    } catch {
      // Denied by rules
    }

    setIsAuthorized(false);
    setAuthError('Access Denied: Only an authorized administrator account can access this console.');
    await signOut(auth);
    return false;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      await checkAdminAuthorization(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [checkAdminAuthorization]);

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingData(true);
    setActionError('');
    try {
      const [ordersList, pkgResult, paySettings] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchAllPackagesAdmin(),
        fetchPaymentSettings(),
      ]);
      setOrders(ordersList);
      setPackages(pkgResult.packages);
      setHasDbPackages(pkgResult.hasDatabaseRecords);
      setPaymentForm(paySettings);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load admin records.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && isAuthorized) {
      void loadAdminWorkspace();
    }
  }, [authReady, isAuthorized, loadAdminWorkspace]);

  useEffect(() => {
    let active = true;
    let currentBlobUrl = '';

    if (!selectedOrder) {
      setScreenshotObjectUrl('');
      setScreenshotError('');
      return;
    }

    setEditPaymentVerified(selectedOrder.paymentVerified);
    setEditDeliveryVerified(selectedOrder.deliveryVerified);
    setEditAdminNote(selectedOrder.adminNote || '');
    setScreenshotObjectUrl('');
    setScreenshotError('');
    setLoadingScreenshot(true);

    fetchAdminScreenshotBlobUrl(selectedOrder.screenshotUrl)
      .then((blobUrl) => {
        if (!active) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        currentBlobUrl = blobUrl;
        setScreenshotObjectUrl(blobUrl);
      })
      .catch((err) => {
        if (active) {
          setScreenshotError(
            err instanceof Error ? err.message : 'Could not load screenshot.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingScreenshot(false);
      });

    return () => {
      active = false;
      if (currentBlobUrl) {
        URL.revokeObjectURL(currentBlobUrl);
      }
    };
  }, [selectedOrder]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await checkAdminAuthorization(cred.user);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Admin sign-in cancelled or failed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAuthorized(false);
    setOrders([]);
    setSelectedOrder(null);
  };

  const handleUpdateOrderStatus = async (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;
    setActionMessage('');
    setActionError('');

    let nextPaymentVerified = editPaymentVerified;
    let nextDeliveryVerified = editDeliveryVerified;

    if (nextStatus === 'Payment Verified') {
      nextPaymentVerified = true;
      setEditPaymentVerified(true);
    } else if (nextStatus === 'Processing') {
      if (!nextPaymentVerified) {
        setActionError('Verify the payment screenshot before moving to Processing.');
        return;
      }
    } else if (nextStatus === 'Completed') {
      if (!nextPaymentVerified || !nextDeliveryVerified) {
        setActionError(
          'Cannot mark Completed until both Payment Verified and Delivery Verified are checked.'
        );
        return;
      }
      if (selectedOrder.status !== 'Processing' && selectedOrder.status !== 'Completed') {
        setActionError('Move order to Processing before marking Completed.');
        return;
      }
    }

    setSavingOrder(true);
    try {
      await updateOrderAdmin(
        selectedOrder.orderId,
        {
          status: nextStatus,
          paymentVerified: nextPaymentVerified,
          deliveryVerified: nextDeliveryVerified,
          adminNote: editAdminNote,
        },
        selectedOrder
      );

      const updated: OrderRecord = {
        ...selectedOrder,
        status: nextStatus,
        paymentVerified: nextPaymentVerified,
        deliveryVerified: nextDeliveryVerified,
        adminNote: editAdminNote.trim(),
      };
      setOrders((prev) =>
        prev.map((o) => (o.orderId === updated.orderId ? updated : o))
      );
      setSelectedOrder(updated);
      setActionMessage(`Order ${updated.orderId} updated to ${nextStatus}.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update order.'
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const ensurePackagesSynced = async (): Promise<void> => {
    if (!hasDbPackages) {
      await syncDefaultPackagesAdmin(packages);
      setHasDbPackages(true);
    }
  };

  const handleSyncDefaults = async () => {
    setSavingPkg(true);
    setActionError('');
    setActionMessage('');
    try {
      await syncDefaultPackagesAdmin(DEFAULT_PACKAGES);
      const refreshed = await fetchAllPackagesAdmin();
      setPackages(refreshed.packages);
      setHasDbPackages(true);
      onStoreDataChanged();
      setActionMessage('All 14 default diamond packages synced to database.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to sync packages.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleAddPackage = async (e: FormEvent) => {
    e.preventDefault();
    const diamonds = Number(newDiamonds);
    const pricePkr = Number(newPricePkr);
    if (!Number.isInteger(diamonds) || diamonds < 1 || !Number.isInteger(pricePkr) || pricePkr < 1) {
      setActionError('Enter valid whole numbers for diamonds and PKR price.');
      return;
    }

    setSavingPkg(true);
    setActionError('');
    setActionMessage('');
    try {
      await ensurePackagesSynced();
      const id = `pkg_${diamonds}_${Date.now().toString(36)}`;
      const maxSort = packages.reduce((m, p) => Math.max(m, p.sortOrder), 0);
      await upsertPackageAdmin({
        id,
        diamonds,
        pricePkr,
        tier: inferPackageTier(diamonds),
        sortOrder: maxSort + 1,
        active: true,
      });
      const refreshed = await fetchAllPackagesAdmin();
      setPackages(refreshed.packages);
      setNewDiamonds('');
      setNewPricePkr('');
      onStoreDataChanged();
      setActionMessage(`Added ${diamonds} Diamonds package (${pricePkr} PKR).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleSavePkgEdit = async (pkg: DiamondPackage) => {
    const diamonds = Number(editPkgDiamonds);
    const pricePkr = Number(editPkgPrice);
    if (!Number.isInteger(diamonds) || diamonds < 1 || !Number.isInteger(pricePkr) || pricePkr < 1) {
      setActionError('Enter valid whole numbers for diamonds and PKR price.');
      return;
    }

    setSavingPkg(true);
    setActionError('');
    setActionMessage('');
    try {
      await ensurePackagesSynced();
      await upsertPackageAdmin({
        ...pkg,
        diamonds,
        pricePkr,
        tier: inferPackageTier(diamonds),
      });
      const refreshed = await fetchAllPackagesAdmin();
      setPackages(refreshed.packages);
      setEditingPkgId(null);
      onStoreDataChanged();
      setActionMessage(`Updated package to ${diamonds} Diamonds = ${pricePkr} PKR.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleTogglePkgActive = async (pkg: DiamondPackage) => {
    setSavingPkg(true);
    setActionError('');
    try {
      await ensurePackagesSynced();
      await upsertPackageAdmin({
        ...pkg,
        active: !pkg.active,
      });
      const refreshed = await fetchAllPackagesAdmin();
      setPackages(refreshed.packages);
      onStoreDataChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePkg = async (packageId: string) => {
    setSavingPkg(true);
    setActionError('');
    try {
      await ensurePackagesSynced();
      await deletePackageAdmin(packageId);
      const refreshed = await fetchAllPackagesAdmin();
      setPackages(refreshed.packages);
      onStoreDataChanged();
      setActionMessage('Package removed.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleSavePaymentSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!paymentForm) return;
    setSavingPayment(true);
    setActionError('');
    setActionMessage('');
    try {
      await savePaymentSettingsAdmin(paymentForm);
      onStoreDataChanged();
      setActionMessage('SadaPay payment details updated.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save payment settings.'
      );
    } finally {
      setSavingPayment(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderFilter === 'All' || o.status === orderFilter;
    const term = orderSearch.trim().toUpperCase();
    const matchesSearch =
      !term ||
      o.orderId.toUpperCase().includes(term) ||
      o.playerUid.includes(term) ||
      o.playerName.toUpperCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-6xl bg-[#0D0D11] border border-zinc-800 rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4 bg-[#121216]">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-red-500" />
            <h2 className="font-display text-xl font-bold text-white">
              FF Diamonds Store · Admin Console
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {isAuthorized && user && (
              <>
                <span className="hidden sm:inline text-xs text-zinc-400">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Console"
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!authReady ? (
          <div className="p-12 flex items-center justify-center gap-2 text-sm text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin text-red-500" />
            <span>Checking admin session...</span>
          </div>
        ) : !isAuthorized ? (
          <div className="p-8 sm:p-12 max-w-md mx-auto text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-red-950/50 border border-red-800/70 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6 text-red-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl font-bold text-white">
                Protected Admin Login
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Sign in with the verified store administrator Google account to manage orders, inspect payment screenshots, edit diamond packages, and update payment details.
              </p>
            </div>

            {authError && (
              <div className="rounded-lg bg-red-950/50 border border-red-800/70 p-3 text-xs text-red-200 text-left">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full py-3 px-4 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Sign In as Admin with Google</span>
              )}
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="inline-flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'orders'
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Orders ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('packages')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'packages'
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Diamond Packages ({packages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('payment')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'payment'
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  SadaPay Details
                </button>
              </div>

              <button
                type="button"
                onClick={loadAdminWorkspace}
                disabled={loadingData}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {actionError && (
              <div className="rounded-lg bg-red-950/50 border border-red-800/70 px-4 py-2.5 text-xs text-red-200">
                {actionError}
              </div>
            )}
            {actionMessage && (
              <div className="rounded-lg bg-emerald-950/40 border border-emerald-800/70 px-4 py-2.5 text-xs text-emerald-200">
                {actionMessage}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search Order ID, UID, or Player Name..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                      />
                    </div>
                    <select
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value as 'All' | OrderStatus)}
                      aria-label="Filter orders by status"
                      className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-red-500"
                    >
                      <option value="All">All Statuses</option>
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loadingData ? (
                    <div className="p-8 text-center text-xs text-zinc-400">
                      Loading orders...
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-8 text-center text-xs text-zinc-400">
                      No matching orders found.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                      {filteredOrders.map((order) => {
                        const active = selectedOrder?.orderId === order.orderId;
                        return (
                          <button
                            key={order.orderId}
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1A1316] border-red-500'
                                : 'bg-[#121216] border-zinc-800 hover:border-zinc-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="font-mono-tabular text-sm font-bold text-white">
                                {order.orderId}
                              </div>
                              <div className="text-xs font-semibold text-zinc-200">
                                {order.status}
                              </div>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                              <span>
                                UID: <strong className="text-zinc-200 font-mono-tabular">{order.playerUid}</strong> · {order.playerName}
                              </span>
                              <span className="font-mono-tabular text-red-400 font-semibold">
                                {order.diamonds.toLocaleString()}D · {order.pricePkr.toLocaleString()} PKR · {order.paymentMethod}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5">
                  {!selectedOrder ? (
                    <div className="rounded-lg bg-[#121216] border border-zinc-800 p-8 text-center text-xs text-zinc-400">
                      Select an order from the list to inspect its payment screenshot and update fulfillment status.
                    </div>
                  ) : (
                    <div className="rounded-lg bg-[#121216] border border-zinc-800 p-4 space-y-4">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <div>
                          <div className="font-mono-tabular text-base font-bold text-white">
                            {selectedOrder.orderId}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">
                            Current: <strong className="text-white">{selectedOrder.status}</strong>
                          </div>
                        </div>
                        <div className="text-right text-xs">
                          <div className="font-semibold text-white tabular-nums">
                            {selectedOrder.diamonds.toLocaleString()} Diamonds
                          </div>
                          <div className="font-mono-tabular text-red-400 font-bold">
                            {selectedOrder.pricePkr.toLocaleString()} PKR
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                        <div>
                          <span className="text-zinc-500">UID</span>
                          <div className="font-mono-tabular text-white font-semibold">
                            {selectedOrder.playerUid}
                          </div>
                        </div>
                        <div>
                          <span className="text-zinc-500">Player Name</span>
                          <div className="text-white font-semibold truncate">
                            {selectedOrder.playerName}
                          </div>
                        </div>
                        <div>
                          <span className="text-zinc-500">Method</span>
                          <div className="text-zinc-200">{selectedOrder.paymentMethod}</div>
                        </div>
                        <div>
                          <span className="text-zinc-500">Checks</span>
                          <div className="text-zinc-200">
                            {selectedOrder.paymentVerified ? 'Paid' : 'Unpaid'} ·{' '}
                            {selectedOrder.deliveryVerified ? 'Delivered' : 'Undelivered'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-300">
                            Payment Screenshot
                          </span>
                          {screenshotObjectUrl && (
                            <button
                              type="button"
                              onClick={() => setZoomScreenshot(true)}
                              className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Expand</span>
                            </button>
                          )}
                        </div>
                        <div className="rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden min-h-40 flex items-center justify-center">
                          {loadingScreenshot ? (
                            <div className="flex items-center gap-2 text-xs text-zinc-400 p-6">
                              <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                              <span>Loading screenshot...</span>
                            </div>
                          ) : screenshotError ? (
                            <div className="p-4 text-xs text-red-300 text-center">
                              {screenshotError}
                            </div>
                          ) : screenshotObjectUrl ? (
                            <img
                              src={screenshotObjectUrl}
                              alt={`Payment proof for ${selectedOrder.orderId}`}
                              className="max-h-56 w-full object-contain bg-black"
                            />
                          ) : null}
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-1">
                        <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editPaymentVerified}
                            onChange={(e) => setEditPaymentVerified(e.target.checked)}
                            className="rounded border-zinc-700 bg-zinc-950 text-red-600 focus:ring-red-500"
                          />
                          <span>Payment screenshot verified (exact PKR received)</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editDeliveryVerified}
                            onChange={(e) => setEditDeliveryVerified(e.target.checked)}
                            className="rounded border-zinc-700 bg-zinc-950 text-red-600 focus:ring-red-500"
                          />
                          <span>Diamond delivery to Player UID verified</span>
                        </label>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="admin-order-note"
                          className="block text-xs font-medium text-zinc-400"
                        >
                          Admin Note (visible on Order Tracker)
                        </label>
                        <input
                          id="admin-order-note"
                          type="text"
                          maxLength={300}
                          value={editAdminNote}
                          onChange={(e) => setEditAdminNote(e.target.value)}
                          placeholder="Optional note or rejection reason..."
                          className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() => handleUpdateOrderStatus('Payment Verified')}
                          className="py-2 px-3 rounded-lg bg-sky-950/60 hover:bg-sky-900/60 border border-sky-700/70 text-xs font-semibold text-sky-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verify Payment</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingOrder || !editPaymentVerified}
                          onClick={() => handleUpdateOrderStatus('Processing')}
                          className="py-2 px-3 rounded-lg bg-indigo-950/60 hover:bg-indigo-900/60 disabled:opacity-40 border border-indigo-700/70 text-xs font-semibold text-indigo-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>Mark Processing</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            savingOrder ||
                            !editPaymentVerified ||
                            !editDeliveryVerified ||
                            (selectedOrder.status !== 'Processing' &&
                              selectedOrder.status !== 'Completed')
                          }
                          onClick={() => handleUpdateOrderStatus('Completed')}
                          className="py-2 px-3 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 disabled:opacity-40 border border-emerald-700/70 text-xs font-semibold text-emerald-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete Order</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() => handleUpdateOrderStatus('Rejected')}
                          className="py-2 px-3 rounded-lg bg-red-950/60 hover:bg-red-900/60 border border-red-800/70 text-xs font-semibold text-red-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject Order</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'packages' && (
              <div className="space-y-5">
                {!hasDbPackages && (
                  <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-zinc-300">
                      Storefront is currently showing the 14 default fixed packages. Sync them to Firestore to customize or add packages.
                    </div>
                    <button
                      type="button"
                      onClick={handleSyncDefaults}
                      disabled={savingPkg}
                      className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Sync 14 Defaults to DB
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleAddPackage}
                  className="rounded-lg bg-[#121216] border border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-end gap-3"
                >
                  <div className="flex-1 space-y-1">
                    <label className="block text-xs text-zinc-400">Diamonds</label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      value={newDiamonds}
                      onChange={(e) => setNewDiamonds(e.target.value)}
                      placeholder="e.g. 520"
                      required
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white font-mono-tabular focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="block text-xs text-zinc-400">Fixed Price (PKR)</label>
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      value={newPricePkr}
                      onChange={(e) => setNewPricePkr(e.target.value)}
                      placeholder="e.g. 850"
                      required
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white font-mono-tabular focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPkg}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Package</span>
                  </button>
                </form>

                <div className="overflow-x-auto rounded-lg border border-zinc-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#121216] text-zinc-400 border-b border-zinc-800">
                      <tr>
                        <th className="py-3 px-4 font-medium">Diamonds</th>
                        <th className="py-3 px-4 font-medium">Price (PKR)</th>
                        <th className="py-3 px-4 font-medium">Tier</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 bg-zinc-950">
                      {packages.map((pkg) => {
                        const isEditing = editingPkgId === pkg.id;
                        return (
                          <tr key={pkg.id} className="hover:bg-zinc-900/50">
                            <td className="py-3 px-4 font-mono-tabular font-semibold text-white">
                              {isEditing ? (
                                <input
                                  type="number"
                                  value={editPkgDiamonds}
                                  onChange={(e) => setEditPkgDiamonds(e.target.value)}
                                  className="w-24 px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-white"
                                />
                              ) : (
                                `${pkg.diamonds.toLocaleString()} Diamonds`
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-red-400 font-semibold">
                              {isEditing ? (
                                <input
                                  type="number"
                                  value={editPkgPrice}
                                  onChange={(e) => setEditPkgPrice(e.target.value)}
                                  className="w-24 px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-white"
                                />
                              ) : (
                                `${pkg.pricePkr.toLocaleString()} PKR`
                              )}
                            </td>
                            <td className="py-3 px-4 text-zinc-400 capitalize">{pkg.tier}</td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                disabled={savingPkg}
                                onClick={() => handleTogglePkgActive(pkg)}
                                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                                  pkg.active
                                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                                }`}
                              >
                                {pkg.active ? 'Active' : 'Hidden'}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={savingPkg}
                                    onClick={() => handleSavePkgEdit(pkg)}
                                    className="text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPkgId(null)}
                                    className="text-zinc-400 hover:text-white cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPkgId(pkg.id);
                                      setEditPkgDiamonds(String(pkg.diamonds));
                                      setEditPkgPrice(String(pkg.pricePkr));
                                    }}
                                    className="text-zinc-300 hover:text-white font-medium cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingPkg}
                                    onClick={() => handleDeletePkg(pkg.id)}
                                    aria-label={`Delete ${pkg.diamonds} diamonds package`}
                                    className="text-red-400 hover:text-red-300 inline-flex items-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'payment' && paymentForm && (
              <form onSubmit={handleSavePaymentSettings} className="space-y-6 max-w-lg">
                <div className="rounded-xl bg-[#121216] border border-zinc-800 p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white border-b border-zinc-800 pb-3">
                    <Smartphone className="w-4 h-4 text-red-500" />
                    <span>SadaPay Account Details</span>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-400">Account Name</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={paymentForm.sadaPayTitle}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, sadaPayTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-400">SadaPay Number</label>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={paymentForm.sadaPayNumber}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, sadaPayNumber: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white font-mono-tabular focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-400">
                      Customer Instructions
                    </label>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={paymentForm.sadaPayInstructions}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          sadaPayInstructions: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 text-xs sm:text-sm font-semibold text-white cursor-pointer transition-colors"
                  >
                    {savingPayment ? 'Saving...' : 'Save SadaPay Details'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {zoomScreenshot && screenshotObjectUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomScreenshot(false)}
        >
          <button
            type="button"
            onClick={() => setZoomScreenshot(false)}
            aria-label="Close full screenshot"
            className="absolute top-4 right-4 p-2 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={screenshotObjectUrl}
            alt="Full payment receipt"
            className="max-w-full max-h-[90vh] object-contain rounded-lg border border-zinc-700"
          />
        </div>
      )}
    </div>
  );
}
