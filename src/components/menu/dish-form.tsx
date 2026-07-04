'use client';

import { useState } from 'react';
import { MenuItem } from '@/lib/types';

const CATEGORIES = ['Rice Dishes', 'Noodle Dishes', 'Soup', 'Appetizers', 'Beverages', 'Desserts'];

export function DishForm({
  onSubmit,
  initialData,
  loading,
}: {
  onSubmit: (data: { name: string; category: string; price: number; description: string; image: string }) => Promise<void>;
  initialData?: MenuItem;
  loading?: boolean;
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [price, setPrice] = useState(initialData?.price || 0);
  const [description, setDescription] = useState(initialData?.description || '');
  const [image, setImage] = useState(initialData?.image || '');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name || !category || !price) {
      setError('Please fill in all required fields');
      return;
    }
    await onSubmit({ name, category, price, description, image });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose">
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Dish Name *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Category *</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="">Select category...</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Price (đ) *</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
          required
          min={0}
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Image URL</label>
        <input
          type="url"
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder="https://example.com/dish-photo.jpg"
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
        {image && (
          <div className="mt-2 w-24 h-24 rounded-lg overflow-hidden border border-border-subtle bg-surface-container-low">
            <img src={image} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
          </div>
        )}
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
      >
        {loading ? 'Saving...' : initialData ? 'Update Dish' : 'Add Dish'}
      </button>
    </form>
  );
}
