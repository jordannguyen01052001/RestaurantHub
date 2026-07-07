'use client';

import { useState, useCallback, useMemo } from 'react';
import { MenuItem, OrderItem } from '../types';

export function useCart(initialItems: OrderItem[] = []) {
  const [items, setItems] = useState<OrderItem[]>(initialItems);

  const addItem = useCallback((dish: MenuItem, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.dishId === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.dishId === dish.id
            ? { ...i, quantity: i.quantity + quantity, totalPrice: (i.quantity + quantity) * i.unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          dishName: dish.name,
          quantity,
          unitPrice: dish.price,
          totalPrice: dish.price * quantity,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((dishId: string) => {
    setItems((prev) => prev.filter((i) => i.dishId !== dishId));
  }, []);

  const updateQuantity = useCallback((dishId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.dishId !== dishId);
      return prev.map((i) => (i.dishId === dishId ? { ...i, quantity, totalPrice: quantity * i.unitPrice } : i));
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const total = useMemo(() => items.reduce((sum, i) => sum + i.totalPrice, 0), [items]);
  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  return { items, addItem, removeItem, updateQuantity, clear, total, itemCount };
}
