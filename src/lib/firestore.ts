import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Category, Product, Settings } from "../types/product";

const CATEGORIES_COLLECTION = "categories";
const PRODUCTS_COLLECTION = "products";
const SETTINGS_DOC = "config/settings";

const DEFAULT_SETTINGS: Settings = {
  paymentUrl: "",
  adminEmail: "",
  adminEmails: [],
  operatorPasswordHash: "",
};

// ----- Subscriptions ---------------------------------------------------------

export function subscribeCategories(
  cb: (categories: Category[]) => void
): Unsubscribe {
  const q = query(
    collection(db, CATEGORIES_COLLECTION),
    orderBy("order", "asc")
  );
  return onSnapshot(q, (snapshot) => {
    const categories: Category[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: data.label as string,
        order: typeof data.order === "number" ? data.order : 0,
      };
    });
    cb(categories);
  });
}

export function subscribeProducts(
  cb: (products: Product[]) => void
): Unsubscribe {
  const q = query(
    collection(db, PRODUCTS_COLLECTION),
    orderBy("order", "asc")
  );
  return onSnapshot(q, (snapshot) => {
    const products: Product[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name as string,
        description: (data.description as string) ?? "",
        price: typeof data.price === "number" ? data.price : 0,
        categoryId: data.categoryId as string,
        emoji: (data.emoji as string) ?? "☕",
        active: Boolean(data.active),
        order: typeof data.order === "number" ? data.order : 0,
      };
    });
    cb(products);
  });
}

export function subscribeSettings(
  cb: (settings: Settings) => void
): Unsubscribe {
  return onSnapshot(doc(db, SETTINGS_DOC), (snap) => {
    if (!snap.exists()) {
      cb(DEFAULT_SETTINGS);
      return;
    }
    const data = snap.data();
    const rawAdminEmails = data.adminEmails;
    const adminEmails = Array.isArray(rawAdminEmails)
      ? rawAdminEmails
          .filter((value): value is string => typeof value === "string")
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean)
      : [];
    const legacyAdminEmail =
      typeof data.adminEmail === "string"
        ? data.adminEmail.trim().toLowerCase()
        : "";
    const normalizedAdminEmails =
      adminEmails.length > 0
        ? Array.from(new Set(adminEmails))
        : legacyAdminEmail
          ? [legacyAdminEmail]
          : [];
    cb({
      paymentUrl: (data.paymentUrl as string) ?? "",
      adminEmail: normalizedAdminEmails[0] ?? legacyAdminEmail,
      adminEmails: normalizedAdminEmails,
      operatorPasswordHash: (data.operatorPasswordHash as string) ?? "",
    });
  });
}

// ----- Categories CRUD -------------------------------------------------------

export async function addCategory(
  payload: Omit<Category, "id">
): Promise<string> {
  const ref = await addDoc(collection(db, CATEGORIES_COLLECTION), {
    label: payload.label,
    order: payload.order ?? 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCategory(
  id: string,
  payload: Partial<Omit<Category, "id">>
): Promise<void> {
  await updateDoc(doc(db, CATEGORIES_COLLECTION, id), payload);
}

export async function deleteCategory(id: string): Promise<void> {
  // Guard: cannot delete a category that still has products.
  const productsInCategory = await getDocs(
    query(collection(db, PRODUCTS_COLLECTION), where("categoryId", "==", id))
  );
  if (!productsInCategory.empty) {
    throw new Error(
      "No se puede eliminar la categoría porque aún tiene productos asociados."
    );
  }
  await deleteDoc(doc(db, CATEGORIES_COLLECTION, id));
}

// ----- Products CRUD ---------------------------------------------------------

export async function addProduct(
  payload: Omit<Product, "id">
): Promise<string> {
  const ref = await addDoc(collection(db, PRODUCTS_COLLECTION), {
    name: payload.name,
    description: payload.description,
    price: payload.price,
    categoryId: payload.categoryId,
    emoji: payload.emoji,
    active: payload.active,
    order: payload.order ?? 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProduct(
  id: string,
  payload: Partial<Omit<Product, "id">>
): Promise<void> {
  await updateDoc(doc(db, PRODUCTS_COLLECTION, id), payload);
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteDoc(doc(db, PRODUCTS_COLLECTION, id));
}

export async function toggleProductActive(
  id: string,
  active: boolean
): Promise<void> {
  await updateDoc(doc(db, PRODUCTS_COLLECTION, id), { active });
}

// ----- Settings --------------------------------------------------------------

export async function updateSettings(
  payload: Partial<Settings>
): Promise<void> {
  // Sólo escribimos los campos definidos para no sobreescribir
  // accidentalmente (por ejemplo el hash de operadores cuando no cambia).
  const sanitized: Record<string, unknown> = {};
  if (payload.paymentUrl !== undefined)
    sanitized.paymentUrl = payload.paymentUrl;
  if (payload.adminEmail !== undefined)
    sanitized.adminEmail = payload.adminEmail;
  if (payload.adminEmails !== undefined)
    sanitized.adminEmails = payload.adminEmails;
  if (payload.operatorPasswordHash !== undefined)
    sanitized.operatorPasswordHash = payload.operatorPasswordHash;
  await setDoc(doc(db, SETTINGS_DOC), sanitized, { merge: true });
}
