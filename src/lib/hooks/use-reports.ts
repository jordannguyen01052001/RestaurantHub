'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';
import { usePaidOrders } from './use-paid-orders';
import { Order } from '../types';
import { getWeekStart, formatDateShort } from '../date-range';

export type ReportRange = 'day' | 'week' | 'month';

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTH_LABELS = [
  'Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6',
  'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12',
];

function revenueInRange(orders: Order[], start: Date, end: Date): number {
  return orders
    .filter((o) => o.paidAt && o.paidAt >= start && o.paidAt < end)
    .reduce((sum, o) => sum + o.totalAmount, 0);
}

function buildRevenueByDay(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: Array<{ label: string; amount: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);
    days.push({
      label: `${WEEKDAY_LABELS[day.getDay()]} ${formatDateShort(day)}`,
      amount: revenueInRange(paidOrders, day, nextDay),
    });
  }
  return days;
}

function buildRevenueByWeek(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const currentWeekStart = getWeekStart(new Date());
  const weeks: Array<{ label: string; amount: number }> = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(currentWeekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    weeks.push({
      label: formatDateShort(weekStart),
      amount: revenueInRange(paidOrders, weekStart, weekEnd),
    });
  }
  return weeks;
}

function buildRevenueByMonth(paidOrders: Order[]): Array<{ label: string; amount: number }> {
  const now = new Date();
  const months: Array<{ label: string; amount: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    months.push({
      label: MONTH_LABELS[monthStart.getMonth()],
      amount: revenueInRange(paidOrders, monthStart, monthEnd),
    });
  }
  return months;
}

export function useReports(range: ReportRange = 'day') {
  const { orders } = useOrders();
  const { orders: paidHistory } = usePaidOrders();

  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todays = orders.filter((o) => o.createdAt >= today);
    const paid = todays.filter((o) => o.status === 'paid');
    const allPaid = paidHistory;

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

    const revenueByPeriod =
      range === 'week' ? buildRevenueByWeek(allPaid)
      : range === 'month' ? buildRevenueByMonth(allPaid)
      : buildRevenueByDay(allPaid);

    return {
      totalRevenue,
      averageOrder,
      activeOrders: todays.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByPeriod,
      recentTransactions: paid.slice(0, 10),
    };
  }, [orders, paidHistory, range]);
}
