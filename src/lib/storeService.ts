import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_PACKAGES, DEFAULT_PAYMENT_SETTINGS } from '../data/defaults';
import {
  type DiamondPackage,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type PaymentSettings,
  VALIDATION_RULES,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const ORDER_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateUniqueOrderId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += ORDER_ID_ALPHABET[bytes[i] % ORDER_ID_ALPHABET.length];
  }
  return `FF-${suffix}`;
}

export async function fetchActivePackages(): Promise<{
  packages: DiamondPackage[];
  isFromDatabase: boolean;
}> {
  const path = 'packages';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { packages: [...DEFAULT_PACKAGES], isFromDatabase: false };
    }
    const items = snap.docs
      .map((d) => d.data() as DiamondPackage)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.diamonds - b.diamonds);
    return { packages: items, isFromDatabase: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPackagesAdmin(): Promise<{
  packages: DiamondPackage[];
  hasDatabaseRecords: boolean;
}> {
  const path = 'packages';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { packages: [...DEFAULT_PACKAGES], hasDatabaseRecords: false };
    }
    const items = snap.docs
      .map((d) => d.data() as DiamondPackage)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.diamonds - b.diamonds);
    return { packages: items, hasDatabaseRecords: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncDefaultPackagesAdmin(
  packagesToSync: DiamondPackage[] = DEFAULT_PACKAGES
): Promise<void> {
  const path = 'packages';
  try {
    const batch = writeBatch(db);
    for (const pkg of packagesToSync) {
      const ref = doc(db, path, pkg.id);
      batch.set(ref, {
        id: pkg.id,
        diamonds: Math.round(pkg.diamonds),
        pricePkr: Math.round(pkg.pricePkr),
        tier: pkg.tier,
        sortOrder: Math.round(pkg.sortOrder),
        active: Boolean(pkg.active),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertPackageAdmin(pkg: DiamondPackage): Promise<void> {
  if (!VALIDATION_RULES.packageIdPattern.test(pkg.id)) {
    throw new Error('Invalid package ID format.');
  }
  const path = `packages/${pkg.id}`;
  try {
    const ref = doc(db, 'packages', pkg.id);
    const existingSnap = await getDoc(ref);
    const payload = {
      id: pkg.id,
      diamonds: Math.round(pkg.diamonds),
      pricePkr: Math.round(pkg.pricePkr),
      tier: pkg.tier,
      sortOrder: Math.round(pkg.sortOrder),
      active: Boolean(pkg.active),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        diamonds: payload.diamonds,
        pricePkr: payload.pricePkr,
        tier: payload.tier,
        sortOrder: payload.sortOrder,
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePackageAdmin(packageId: string): Promise<void> {
  const path = `packages/${packageId}`;
  try {
    await deleteDoc(doc(db, 'packages', packageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const path = 'settings/payment';
  try {
    const snap = await getDoc(doc(db, 'settings', 'payment'));
    if (!snap.exists()) {
      return { ...DEFAULT_PAYMENT_SETTINGS };
    }
    return {
      ...DEFAULT_PAYMENT_SETTINGS,
      ...(snap.data() as Partial<PaymentSettings>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePaymentSettingsAdmin(settings: PaymentSettings): Promise<void> {
  const path = 'settings/payment';
  try {
    const ref = doc(db, 'settings', 'payment');
    const payload = {
      sadaPayTitle: settings.sadaPayTitle.trim().slice(0, VALIDATION_RULES.sadaPayTitleMax),
      sadaPayNumber: settings.sadaPayNumber.trim().slice(0, 20),
      sadaPayInstructions: settings.sadaPayInstructions
        .trim()
        .slice(0, VALIDATION_RULES.instructionsMax),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadScreenshot(file: File): Promise<string> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WEBP payment screenshot.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Screenshot file size must be 5 MB or less.');
  }

  const dataUrl = await fileToDataUrl(file);
  const response = await fetch('/api/screenshots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataUrl }),
  });

  const result = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !result.url) {
    throw new Error(result.error || 'Failed to upload payment screenshot.');
  }
  if (!VALIDATION_RULES.screenshotUrlPattern.test(result.url)) {
    throw new Error('Unexpected screenshot URL returned by server.');
  }
  return result.url;
}

export interface CreateOrderInput {
  orderId: string;
  playerUid: string;
  playerName: string;
  selectedPackage: DiamondPackage;
  paymentMethod: PaymentMethod;
  screenshotUrl: string;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderRecord> {
  const orderId = input.orderId.trim().toUpperCase();
  const playerUid = input.playerUid.trim();
  const playerName = input.playerName.trim();

  if (!VALIDATION_RULES.orderIdPattern.test(orderId)) {
    throw new Error('Invalid generated Order ID.');
  }
  if (!VALIDATION_RULES.playerUidPattern.test(playerUid)) {
    throw new Error('Free Fire Player UID must be 6 to 15 digits.');
  }
  if (
    playerName.length < VALIDATION_RULES.playerNameMin ||
    playerName.length > VALIDATION_RULES.playerNameMax
  ) {
    throw new Error('Player Name must be between 2 and 32 characters.');
  }
  if (!VALIDATION_RULES.screenshotUrlPattern.test(input.screenshotUrl)) {
    throw new Error('A valid uploaded payment screenshot is required.');
  }

  const path = `orders/${orderId}`;
  try {
    const payload = {
      orderId,
      playerUid,
      playerName,
      packageId: input.selectedPackage.id,
      diamonds: Math.round(input.selectedPackage.diamonds),
      pricePkr: Math.round(input.selectedPackage.pricePkr),
      paymentMethod: input.paymentMethod,
      screenshotUrl: input.screenshotUrl,
      status: 'Pending' as OrderStatus,
      paymentVerified: false,
      deliveryVerified: false,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'orders', orderId), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function trackOrderById(rawOrderId: string): Promise<OrderRecord | null> {
  const normalized = rawOrderId.trim().toUpperCase();
  if (!VALIDATION_RULES.orderIdPattern.test(normalized)) {
    return null;
  }
  const path = `orders/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'orders', normalized));
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as OrderRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderAdmin(
  orderId: string,
  patch: {
    status: OrderStatus;
    paymentVerified: boolean;
    deliveryVerified: boolean;
    adminNote: string;
  },
  prevOrder: OrderRecord
): Promise<void> {
  if (patch.status === 'Payment Verified' && !patch.paymentVerified) {
    throw new Error('Verify the payment screenshot before marking Payment Verified.');
  }
  if (patch.status === 'Processing' && !patch.paymentVerified) {
    throw new Error('Payment must be verified before Processing.');
  }
  if (patch.status === 'Completed') {
    if (!patch.paymentVerified || !patch.deliveryVerified) {
      throw new Error(
        'Cannot mark order Completed until both payment and diamond delivery are verified.'
      );
    }
    if (prevOrder.status !== 'Processing' && prevOrder.status !== 'Completed') {
      throw new Error('Order must be in Processing status before marking Completed.');
    }
  }

  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: patch.status,
      paymentVerified: patch.paymentVerified,
      deliveryVerified: patch.deliveryVerified,
      adminNote: patch.adminNote.trim().slice(0, VALIDATION_RULES.adminNoteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminScreenshotBlobUrl(screenshotUrl: string): Promise<string> {
  if (!VALIDATION_RULES.screenshotUrlPattern.test(screenshotUrl)) {
    throw new Error('Invalid screenshot path.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Admin sign-in required.');
  }
  const token = await user.getIdToken();
  const response = await fetch(screenshotUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    throw new Error('Unable to load payment screenshot.');
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
