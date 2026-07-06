import * as XLSX from 'xlsx';
import { Order } from './types';
import { getOrderTypeLabel } from './order-type';

export function exportOrdersToExcel(orders: Order[], filename: string): void {
  const rows = orders.map((o) => ({
    'Ngày': o.paidAt ? o.paidAt.toLocaleDateString('vi-VN') : '',
    'Mã đơn': `#${o.id.slice(-6).toUpperCase()}`,
    'Bàn / Loại đơn': o.tableLabel || getOrderTypeLabel(o),
    'Phương thức': o.paymentMethod === 'qr_code' ? 'QR Code' : 'Cash',
    'Số tiền': o.totalAmount,
  }));

  const total = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  rows.push({
    'Ngày': '',
    'Mã đơn': '',
    'Bàn / Loại đơn': '',
    'Phương thức': 'Tổng cộng',
    'Số tiền': total,
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Revenue');
  XLSX.writeFile(workbook, filename);
}
