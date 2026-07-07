'use client';

import { useRef, useState } from 'react';
import { MenuItem } from '@/lib/types';
import { cloudinaryEnabled, resizeImage, uploadToCloudinary } from '@/lib/cloudinary';
import { useLanguage } from '@/lib/hooks/use-language';

const CATEGORIES = ['Rice Dishes', 'Noodle Dishes', 'Soup', 'Appetizers', 'Beverages', 'Desserts'];

function formatPrice(value: number): string {
  return value === 0 ? '' : value.toLocaleString('vi-VN');
}

export function DishForm({
  onSubmit,
  onCancel,
  initialData,
  loading,
}: {
  onSubmit: (data: { name: string; category: string; price: number; description: string; image: string }) => Promise<void>;
  onCancel?: () => void;
  initialData?: MenuItem;
  loading?: boolean;
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [price, setPrice] = useState(initialData?.price || 0);
  const [description, setDescription] = useState(initialData?.description || '');
  const [image, setImage] = useState(initialData?.image || '');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name || !category || !price) {
      setError(t('menu.fillRequiredFields'));
      return;
    }
    await onSubmit({ name, category, price, description, image });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setError('');
    try {
      const resized = await resizeImage(file);
      const url = await uploadToCloudinary(resized);
      setImage(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('menu.uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose">
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.dishName')}</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.category')}</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="">{t('menu.selectCategory')}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.price')}</label>
        <input
          type="text"
          inputMode="numeric"
          value={formatPrice(price)}
          onChange={(e) => setPrice(parseInt(e.target.value.replace(/\D/g, ''), 10) || 0)}
          placeholder="0"
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.description')}</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">{t('menu.image')}</label>
        <div className="mt-1 flex gap-2">
          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder={t('menu.imageUrlPlaceholder')}
            className="flex-1 px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
          {cloudinaryEnabled && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="tap-target px-4 border border-border-subtle rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50 whitespace-nowrap"
              >
                {uploading ? t('menu.uploading') : t('menu.upload')}
              </button>
            </>
          )}
        </div>
        {image && (
          <div className="mt-2 w-24 h-24 rounded-lg overflow-hidden border border-border-subtle bg-surface-container-low">
            <img src={image} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
          </div>
        )}
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <div className="flex gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="tap-target flex-1 border border-border-subtle text-on-surface-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-low disabled:opacity-50"
          >
            {t('common.back')}
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="tap-target flex-1 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
        >
          {loading ? t('menu.saving') : initialData ? t('menu.updateDish') : t('menu.addDish')}
        </button>
      </div>
    </form>
  );
}
