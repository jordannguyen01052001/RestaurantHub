import * as XLSX from 'xlsx';

export interface MenuImportRow {
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  available: boolean;
}

export interface MenuImportResult {
  valid: MenuImportRow[];
  errorCount: number;
}

export async function parseMenuImportFile(file: File): Promise<MenuImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const valid: MenuImportRow[] = [];
  let errorCount = 0;

  for (const raw of rawRows) {
    const normalized: Record<string, unknown> = {};
    for (const key of Object.keys(raw)) {
      normalized[key.trim().toLowerCase()] = raw[key];
    }

    const name = typeof normalized.name === 'string' ? normalized.name.trim() : '';
    const category = typeof normalized.category === 'string' ? normalized.category.trim() : '';
    const price = Number(normalized.price);
    const description = typeof normalized.description === 'string' ? normalized.description.trim() : '';
    const image = typeof normalized.image === 'string' ? normalized.image.trim() : '';
    const availableRaw = normalized.available;
    const available =
      availableRaw === undefined || availableRaw === ''
        ? true
        : availableRaw === true ||
          availableRaw === 1 ||
          String(availableRaw).trim().toLowerCase() === 'true';

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      errorCount += 1;
      continue;
    }

    valid.push({ name, category, price, description: description || undefined, image: image || undefined, available });
  }

  return { valid, errorCount };
}
