import { useEffect, useState } from "react";
import {
  subscribeAllOrders,
  subscribeOrdersByStatus,
  subscribeTodayOrders,
} from "../lib/orders";
import type { Order, OrderStatus } from "../types/order";

interface UseOrdersByStatusResult {
  orders: Order[];
  loading: boolean;
}

export function useOrdersByStatus(
  status: OrderStatus,
  options?: { paymentConfirmedOnly?: boolean; todayOnly?: boolean }
): UseOrdersByStatusResult {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const paymentConfirmedOnly = options?.paymentConfirmedOnly ?? false;
  const todayOnly = options?.todayOnly ?? false;

  useEffect(() => {
    const unsub = subscribeOrdersByStatus(status, (next) => {
      let filtered = next;
      if (paymentConfirmedOnly) {
        filtered = filtered.filter((o) => o.paymentConfirmed);
      }
      if (todayOnly) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        filtered = filtered.filter(
          (o) => o.createdAt && o.createdAt >= startOfDay
        );
      }
      setOrders(filtered);
      setLoading(false);
    });
    return unsub;
  }, [status, paymentConfirmedOnly, todayOnly]);

  return { orders, loading };
}

export function useTodayOrders(): UseOrdersByStatusResult {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const unsub = subscribeTodayOrders((next) => {
      setOrders(next);
      setLoading(false);
    });
    return unsub;
  }, []);
  return { orders, loading };
}

export function useAllOrders(): UseOrdersByStatusResult {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const unsub = subscribeAllOrders((next) => {
      setOrders(next);
      setLoading(false);
    });
    return unsub;
  }, []);
  return { orders, loading };
}
