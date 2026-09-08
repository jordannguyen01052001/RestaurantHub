'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';
import { usePaidOrders } from './use-paid-orders';
import { Order } from '../types';
import { getOrderType } from '../order-type';
import { getWeekStart, formatDateShort } from '../date-range';

export type ReportRange = 'day' | 'week' | 'month';

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTH_LABELS = [
  'Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6',
  'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12',
];

const HOUR_BUCKETS: Array<{ key: 'earlyMorning' | 'lunch' | 'afternoon' | 'dinner'; startHour: number; endHour: number }> = [
  { key: 'earlyMorning', startHour: 6, endHour: 10 },
  { key: 'lunch', startHour: 10, endHour: 14 },
  { key: 'afternoon', startHour: 14, endHour: 18 },
  { key: 'dinner', startHour: 18, endHour: 23 },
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

function getCurrentWindow(range: ReportRange, now: Date): { start: Date; end: Date } {
  if (range === 'day') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end: now };
  }
  if (range === 'week') {
    return { start: getWeekStart(now), end: now };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  return { start, end: now };
}

// The immediately preceding FULL period (not elapsed-time-matched — see spec
// for why this deliberate simplification is acceptable).
function getPreviousFullWindow(range: ReportRange, now: Date): { start: Date; end: Date } {
  if (range === 'day') {
    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - 1);
    return { start, end };
  }
  if (range === 'week') {
    const end = getWeekStart(now);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return { start, end };
  }
  const end = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  return { start, end };
}

function percentDelta(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function useReports(range: ReportRange = 'day') {
  const { orders } = useOrders();
  const { orders: paidHistory } = usePaidOrders();

  return useMemo(() => {
    const now = new Date();
    const currentWindow = getCurrentWindow(range, now);
    const previousWindow = getPreviousFullWindow(range, now);

    const currentPaid = paidHistory.filter(
      (o) => o.paidAt && o.paidAt >= currentWindow.start && o.paidAt <= currentWindow.end
    );
    const previousPaid = paidHistory.filter(
      (o) => o.paidAt && o.paidAt >= previousWindow.start && o.paidAt < previousWindow.end
    );

    const totalRevenue = currentPaid.reduce((sum, o) => sum + o.totalAmount, 0);
    const previousRevenue = previousPaid.reduce((sum, o) => sum + o.totalAmount, 0);

    const averageOrder = currentPaid.length ? totalRevenue / currentPaid.length : 0;
    const previousAverageOrder = previousPaid.length ? previousRevenue / previousPaid.length : 0;

    const orderCount = currentPaid.length;
    const previousOrderCount = previousPaid.length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const activeOrders = orders.filter(
      (o) => o.createdAt >= today && o.status !== 'paid' && o.status !== 'cancelled'
    ).length;

    const topItemsMap: Record<string, { name: string; count: number; revenue: number }> = {};
    currentPaid.forEach((o) =>
      o.items.forEach((item) => {
        if (!topItemsMap[item.dishId]) topItemsMap[item.dishId] = { name: item.dishName, count: 0, revenue: 0 };
        topItemsMap[item.dishId].count += item.quantity;
        topItemsMap[item.dishId].revenue += item.totalPrice;
      })
    );
    const topItems = Object.values(topItemsMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        pctOfRevenue: totalRevenue > 0 ? Math.round((item.revenue / totalRevenue) * 100) : null,
      }));

    const byMethod = { qr_code: 0, cash: 0 };
    currentPaid.forEach((o) => {
      if (o.paymentMethod === 'qr_code') byMethod.qr_code += o.totalAmount;
      if (o.paymentMethod === 'cash') byMethod.cash += o.totalAmount;
    });
    const methodTotal = byMethod.qr_code + byMethod.cash || 1;

    const revenueByPeriod =
      range === 'week' ? buildRevenueByWeek(paidHistory)
      : range === 'month' ? buildRevenueByMonth(paidHistory)
      : buildRevenueByDay(paidHistory);

    const peakHours = HOUR_BUCKETS.map((bucket) => {
      const count = currentPaid.filter((o) => {
        const hour = o.paidAt!.getHours();
        return hour >= bucket.startHour && hour < bucket.endHour;
      }).length;
      return {
        key: bucket.key,
        count,
        pct: currentPaid.length > 0 ? Math.round((count / currentPaid.length) * 100) : 0,
      };
    });

    const dineInOrders = currentPaid.filter((o) => getOrderType(o) === 'dine_in');
    const takeoutOrders = currentPaid.filter((o) => getOrderType(o) === 'takeout');
    const dineInRevenue = dineInOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const takeoutRevenue = takeoutOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const orderTypeSplit = {
      dineInCount: dineInOrders.length,
      takeoutCount: takeoutOrders.length,
      dineInPct: totalRevenue > 0 ? Math.round((dineInRevenue / totalRevenue) * 100) : 0,
      takeoutPct: totalRevenue > 0 ? Math.round((takeoutRevenue / totalRevenue) * 100) : 0,
    };

    return {
      totalRevenue,
      revenueDeltaPct: percentDelta(totalRevenue, previousRevenue),
      averageOrder,
      averageOrderDeltaPct: percentDelta(averageOrder, previousAverageOrder),
      orderCount,
      orderCountDeltaPct: percentDelta(orderCount, previousOrderCount),
      activeOrders,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByPeriod,
      recentTransactions: currentPaid.slice(0, 10),
      peakHours,
      orderTypeSplit,
    };
  }, [orders, paidHistory, range]);
}
