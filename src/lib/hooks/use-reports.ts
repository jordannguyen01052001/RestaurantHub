'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';

export function useReports() {
  const { orders } = useOrders();

  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todays = orders.filter((o) => o.createdAt >= today);
    const paid = todays.filter((o) => o.status === 'paid');

    const totalRevenue = paid.reduce((sum, o) => sum + o.totalAmount, 0);
    const averageOrder = paid.length ? totalRevenue / paid.length : 0;

    const topItemsMap: Record<string, { name: string; count: number; revenue: number }> = {};
    todays.forEach((o) =>
      o.items.forEach((item) => {
        if (!topItemsMap[item.dishId]) topItemsMap[item.dishId] = { name: item.dishName, count: 0, revenue: 0 };
        topItemsMap[item.dishId].count += item.quantity;
        topItemsMap[item.dishId].revenue += item.totalPrice;
      })
    );
    const topItems = Object.values(topItemsMap).sort((a, b) => b.count - a.count).slice(0, 5);

    const byMethod = { qr_code: 0, cash: 0 };
    paid.forEach((o) => {
      if (o.paymentMethod === 'qr_code') byMethod.qr_code += o.totalAmount;
      if (o.paymentMethod === 'cash') byMethod.cash += o.totalAmount;
    });
    const methodTotal = byMethod.qr_code + byMethod.cash || 1;

    const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const byDay = dayLabels.map((_, idx) => {
      const dayOrders = orders.filter((o) => o.status === 'paid' && ((o.paidAt?.getDay() ?? 8) === (idx + 1) % 7));
      return dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    });

    return {
      totalRevenue,
      averageOrder,
      activeOrders: todays.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByDay: dayLabels.map((label, i) => ({ label, amount: byDay[i] })),
      recentTransactions: paid.slice(0, 10),
    };
  }, [orders]);
}
