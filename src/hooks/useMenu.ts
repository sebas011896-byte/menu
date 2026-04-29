import { useEffect, useState } from "react";
import {
  subscribeCategories,
  subscribeProducts,
  subscribeSettings,
} from "../lib/firestore";
import type { Category, Product, Settings } from "../types/product";

interface UseMenuResult {
  categories: Category[];
  products: Product[];
  settings: Settings;
  loading: boolean;
}

const EMPTY_SETTINGS: Settings = {
  paymentUrl: "",
  adminEmail: "",
  adminEmails: [],
  operatorPasswordHash: "",
};

export function useMenu(): UseMenuResult {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings>(EMPTY_SETTINGS);
  const [loaded, setLoaded] = useState({
    categories: false,
    products: false,
    settings: false,
  });

  useEffect(() => {
    const unsubCategories = subscribeCategories((next) => {
      setCategories(next);
      setLoaded((prev) => ({ ...prev, categories: true }));
    });
    const unsubProducts = subscribeProducts((next) => {
      setProducts(next);
      setLoaded((prev) => ({ ...prev, products: true }));
    });
    const unsubSettings = subscribeSettings((next) => {
      setSettings(next);
      setLoaded((prev) => ({ ...prev, settings: true }));
    });
    return () => {
      unsubCategories();
      unsubProducts();
      unsubSettings();
    };
  }, []);

  const loading = !(loaded.categories && loaded.products && loaded.settings);

  return { categories, products, settings, loading };
}
