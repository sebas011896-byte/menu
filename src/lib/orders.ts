import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  NewOrderInput,
  Order,
  OrderItem,
  OrderStatus,
} from "../types/order";

const ORDERS_COLLECTION = "orders";
const COUNTERS_COLLECTION = "counters";
const ORDERS_COUNTER_DOC = "orders";
const ORDER_NUMBER_PREFIX = "AYO";

function pad(value: number, size = 4): string {
  return value.toString().padStart(size, "0");
}

function tsToDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function startOfTodayDate(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function mapOrder(id: string, data: Record<string, unknown>): Order {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: OrderItem[] = rawItems.map((raw) => {
    const item = raw as Record<string, unknown>;
    return {
      productId: (item.productId as string) ?? "",
      name: (item.name as string) ?? "",
      emoji: (item.emoji as string) ?? "",
      price: typeof item.price === "number" ? item.price : 0,
      quantity: typeof item.quantity === "number" ? item.quantity : 0,
    };
  });
  const status =
    data.status === "preparing" || data.status === "delivered"
      ? (data.status as OrderStatus)
      : "pending";
  const paymentData = (data.payment as Record<string, unknown> | undefined) ?? {};
  const contactData = (data.contact as Record<string, unknown> | undefined) ?? {};
  const deliveryData =
    (data.delivery as Record<string, unknown> | undefined) ?? {};
  return {
    id,
    orderNumber: (data.orderNumber as string) ?? "",
    customerName: (data.customerName as string) ?? "",
    items,
    subtotal:
      typeof data.subtotal === "number"
        ? data.subtotal
        : typeof data.total === "number"
          ? data.total
          : 0,
    shippingCost: typeof data.shippingCost === "number" ? data.shippingCost : 0,
    tax: typeof data.tax === "number" ? data.tax : 0,
    total: typeof data.total === "number" ? data.total : 0,
    status,
    paymentProvider: (data.paymentProvider as string) ?? "",
    paymentReference: (data.paymentReference as string) ?? "",
    payment: {
      provider:
        (paymentData.provider as string) ??
        ((data.paymentProvider as string) ?? "manual"),
      referenceCode:
        (paymentData.referenceCode as string) ??
        ((data.paymentReference as string) ?? id),
      transactionId: (paymentData.transactionId as string) ?? null,
      method: (paymentData.method as string) ?? null,
      status:
        paymentData.status === "approved" ||
        paymentData.status === "rejected" ||
        paymentData.status === "pending"
          ? paymentData.status
          : "initiated",
    },
    contact: {
      email: (contactData.email as string) ?? null,
      phone: (contactData.phone as string) ?? null,
    },
    delivery: {
      country: (deliveryData.country as string) ?? null,
      city: (deliveryData.city as string) ?? null,
      region: (deliveryData.region as string) ?? null,
      address: (deliveryData.address as string) ?? null,
      postalCode: (deliveryData.postalCode as string) ?? null,
    },
    paymentConfirmed: Boolean(data.paymentConfirmed),
    operatorNote: (data.operatorNote as string) ?? "",
    createdAt: tsToDate(data.createdAt),
    updatedAt: tsToDate(data.updatedAt),
    preparingAt: tsToDate(data.preparingAt),
    deliveredAt: tsToDate(data.deliveredAt),
  };
}

// ----- Mutations -------------------------------------------------------------

export interface CreateOrderResult {
  id: string;
  orderNumber: string;
}

/**
 * Crea una orden en Firestore en una transacción atómica que también
 * incrementa el contador `counters/orders`. Devuelve `id` y `orderNumber`.
 *
 * El cliente público SÓLO puede crear órdenes con `paymentConfirmed: false`;
 * la confirmación se hace luego en `markOrderPaid`.
 */
export async function createOrder(
  input: NewOrderInput
): Promise<CreateOrderResult> {
  const customerName = input.customerName.trim();
  if (!customerName) throw new Error("El nombre o número de mesa es obligatorio.");
  if (!input.items.length) throw new Error("El pedido no tiene productos.");
  if (!Number.isFinite(input.total) || input.total <= 0) {
    throw new Error("El total del pedido es inválido.");
  }
  const subtotal =
    typeof input.subtotal === "number" ? input.subtotal : input.total;
  const shippingCost =
    typeof input.shippingCost === "number" ? input.shippingCost : 0;
  const tax = typeof input.tax === "number" ? input.tax : 0;

  const counterRef = doc(db, COUNTERS_COLLECTION, ORDERS_COUNTER_DOC);
  const orderRef = doc(collection(db, ORDERS_COLLECTION));

  const orderNumber = await runTransaction(db, async (tx) => {
    const counterSnap = await tx.get(counterRef);
    const current = counterSnap.exists()
      ? (counterSnap.data().value as number) ?? 0
      : 0;
    const next = current + 1;
    if (counterSnap.exists()) {
      tx.update(counterRef, { value: next });
    } else {
      tx.set(counterRef, { value: next });
    }
    const number = `${ORDER_NUMBER_PREFIX}-${pad(next)}`;
    tx.set(orderRef, {
      orderNumber: number,
      customerName,
      items: input.items,
      subtotal,
      shippingCost,
      tax,
      total: input.total,
      status: "pending",
      paymentProvider: "manual",
      paymentReference: orderRef.id,
      payment: {
        provider: "manual",
        referenceCode: orderRef.id,
        transactionId: null,
        method: null,
        status: "initiated",
      },
      contact: {
        email: input.contact?.email ?? null,
        phone: input.contact?.phone ?? null,
      },
      delivery: {
        country: input.delivery?.country ?? null,
        city: input.delivery?.city ?? null,
        region: input.delivery?.region ?? null,
        address: input.delivery?.address ?? null,
        postalCode: input.delivery?.postalCode ?? null,
      },
      paymentConfirmed: false,
      operatorNote: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return number;
  });

  return { id: orderRef.id, orderNumber };
}

export async function markOrderPaid(
  orderId: string,
  paymentProvider = "manual",
  paymentReference?: string
): Promise<void> {
  const now = Timestamp.now();
  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
    paymentConfirmed: true,
    paymentProvider,
    paymentReference: paymentReference ?? orderId,
    "payment.provider": paymentProvider,
    "payment.referenceCode": paymentReference ?? orderId,
    "payment.status": "approved",
    updatedAt: now,
  });
}

export async function setOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const now = Timestamp.now();
  const payload: Record<string, unknown> = {
    status,
    updatedAt: now,
  };
  if (status === "preparing") payload.preparingAt = now;
  if (status === "delivered") payload.deliveredAt = now;
  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), payload);
}

export async function setOperatorNote(
  orderId: string,
  note: string
): Promise<void> {
  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
    operatorNote: note,
    updatedAt: Timestamp.now(),
  });
}

// ----- Subscriptions ---------------------------------------------------------

/**
 * Suscribe órdenes filtradas por estado, ordenadas por `createdAt`.
 * `pending` se ordena ascendente (la más antigua primero, FIFO).
 * `preparing` y `delivered` también ascendente; el operador decide.
 */
export function subscribeOrdersByStatus(
  status: OrderStatus,
  cb: (orders: Order[]) => void
): Unsubscribe {
  // Evita dependencia de índices compuestos (status + createdAt) en Spark:
  // leemos ordenadas por fecha y filtramos status en cliente.
  const q = query(collection(db, ORDERS_COLLECTION), orderBy("createdAt", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs
        .map((d) => mapOrder(d.id, d.data()))
        .filter((order) => order.status === status);
      cb(orders);
    },
    (error) => {
      console.error("[orders] subscribeOrdersByStatus error", error);
      cb([]);
    }
  );
}

/**
 * Suscribe todas las órdenes creadas hoy (00:00 local en adelante).
 * Útil para `DaySummaryBar` y para el feed del operador.
 */
export function subscribeTodayOrders(
  cb: (orders: Order[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ORDERS_COLLECTION),
    where("createdAt", ">=", Timestamp.fromDate(startOfTodayDate())),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(q, (snap) => {
    const orders = snap.docs.map((d) => mapOrder(d.id, d.data()));
    cb(orders);
  });
}

/**
 * Suscribe todas las órdenes (sin filtro). Para el tab admin / historial.
 * Limita a las últimas 200 ordenadas por fecha desc.
 */
export function subscribeAllOrders(
  cb: (orders: Order[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ORDERS_COLLECTION),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => {
    const orders = snap.docs.map((d) => mapOrder(d.id, d.data()));
    cb(orders);
  });
}
