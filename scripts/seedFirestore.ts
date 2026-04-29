/**
 * Seed idempotente de Firestore para Ay Ombe Coffee.
 *
 * Uso:
 *   1. cp .env.example .env.local
 *   2. Completar VITE_FIREBASE_* y SEED_ADMIN_EMAIL.
 *   3. npm run seed
 *
 * Si ya existen documentos en `categories` o `products`, el seed se aborta
 * para no sobreescribir datos en producción.
 */

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp } from "firebase/app";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from "../src/data/products";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");

function loadEnv() {
  // Lightweight .env.local loader so this script runs without dotenv as dep.
  const envPath = resolve(ROOT, ".env.local");
  try {
    const raw = readFileSync(envPath, "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const rawValue = trimmed.slice(eq + 1).trim();
      const value = rawValue.replace(/^['"]|['"]$/g, "");
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      console.error(
        `❌  No se encontró ${envPath}. Copia .env.example a .env.local y rellénalo.`
      );
      process.exit(1);
    }
    throw err;
  }
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    console.error(`❌  Falta la variable de entorno ${key} en .env.local`);
    process.exit(1);
  }
  return value;
}

async function main() {
  loadEnv();

  const firebaseConfig = {
    apiKey: requireEnv("VITE_FIREBASE_API_KEY"),
    authDomain: requireEnv("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: requireEnv("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: requireEnv("VITE_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: requireEnv("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    appId: requireEnv("VITE_FIREBASE_APP_ID"),
  };
  const adminEmail = requireEnv("SEED_ADMIN_EMAIL").trim().toLowerCase();

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  console.log(`→ Conectado a proyecto ${firebaseConfig.projectId}`);
  console.log(`→ Admin email a configurar: ${adminEmail}`);

  // Idempotencia: aborta si ya hay datos en categories o products.
  const [catsSnap, prodsSnap] = await Promise.all([
    getDocs(collection(db, "categories")),
    getDocs(collection(db, "products")),
  ]);
  if (!catsSnap.empty || !prodsSnap.empty) {
    console.warn(
      `⚠️  Firestore ya contiene datos (categories=${catsSnap.size}, products=${prodsSnap.size}). Seed abortado.`
    );
    console.warn(
      "    Si quieres re-iniciar, borra esas colecciones manualmente desde la consola de Firebase."
    );
    process.exit(0);
  }

  const batch = writeBatch(db);

  // ---- categories ---------------------------------------------------------
  const categoryIdMap = new Map<string, string>();
  INITIAL_CATEGORIES.forEach((category, index) => {
    const ref = doc(collection(db, "categories"));
    categoryIdMap.set(category.id, ref.id);
    batch.set(ref, {
      label: category.label,
      order: index,
      createdAt: serverTimestamp(),
    });
  });

  // ---- products -----------------------------------------------------------
  INITIAL_PRODUCTS.forEach((product, index) => {
    const newCategoryId = categoryIdMap.get(product.categoryId);
    if (!newCategoryId) {
      throw new Error(
        `Producto "${product.name}" referencia categoría inexistente "${product.categoryId}"`
      );
    }
    const ref = doc(collection(db, "products"));
    batch.set(ref, {
      name: product.name,
      description: product.description,
      price: product.price,
      categoryId: newCategoryId,
      emoji: product.emoji,
      active: product.active,
      order: index,
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();

  // ---- config/settings ----------------------------------------------------
  await setDoc(doc(db, "config", "settings"), {
    paymentUrl: "https://link.payu.com/payment/AY-OMBE-COFFEE",
    adminEmail,
    adminEmails: [adminEmail],
    createdAt: serverTimestamp(),
  });

  console.log(
    `✅  Seed completo: ${INITIAL_CATEGORIES.length} categorías, ${INITIAL_PRODUCTS.length} productos y config/settings.`
  );
  console.log(
    `   Inicia sesión en /#admin con la cuenta Google "${adminEmail}" para administrar.`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("❌  Seed falló:", err);
  process.exit(1);
});
