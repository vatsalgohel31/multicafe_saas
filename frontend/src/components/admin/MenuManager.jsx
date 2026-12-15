import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { formatSek, oreToSekInput, sekInputToOre } from '../../lib/format.js';
import { optimizeCloudinaryUrl } from '../../lib/cloudinary.js';
import { CloudinaryUploadButton } from './CloudinaryUploadButton.jsx';
import { LoadingSpinner } from '../common/LoadingSpinner.jsx';

const DIETARY_OPTIONS = ['vegan', 'vegetarian', 'gluten_free', 'lactose_free', 'organic'];
const ALLERGEN_OPTIONS = ['gluten', 'milk', 'eggs', 'nuts', 'peanuts', 'soy', 'crustaceans'];

export function MenuManager({ slug }) {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Category Form
  const [catNameSv, setCatNameSv] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);

  // Item Modal/Drawer State
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    categoryId: '',
    nameSv: '',
    nameEn: '',
    descriptionSv: '',
    descriptionEn: '',
    priceSek: '45.00',
    vatRateBps: 1200,
    dietaryTags: [],
    allergens: [],
    imageUrl: '',
    imagePublicId: '',
    isAvailable: true,
    posSku: '',
  });
  const [showItemForm, setShowItemForm] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, itemRes] = await Promise.all([
        apiRequest(`/api/admin/${slug}/menu/categories`),
        apiRequest(`/api/admin/${slug}/menu/items`),
      ]);
      setCategories(catRes.categories || []);
      setItems(itemRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [slug]);

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingCategory) {
        await apiRequest(`/api/admin/${slug}/menu/categories/${editingCategory.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nameSv: catNameSv,
            nameEn: catNameEn || null,
          }),
        });
        setEditingCategory(null);
      } else {
        await apiRequest(`/api/admin/${slug}/menu/categories`, {
          method: 'POST',
          body: JSON.stringify({
            nameSv: catNameSv,
            nameEn: catNameEn || null,
            sortOrder: categories.length + 1,
          }),
        });
      }
      setCatNameSv('');
      setCatNameEn('');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleCategoryActive = async (cat) => {
    try {
      await apiRequest(`/api/admin/${slug}/menu/categories/${cat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category and all its items?')) return;
    try {
      await apiRequest(`/api/admin/${slug}/menu/categories/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openNewItem = () => {
    setEditingItem(null);
    setItemForm({
      categoryId: categories[0]?.id || '',
      nameSv: '',
      nameEn: '',
      descriptionSv: '',
      descriptionEn: '',
      priceSek: '45.00',
      vatRateBps: 1200,
      dietaryTags: [],
      allergens: [],
      imageUrl: '',
      imagePublicId: '',
      isAvailable: true,
      posSku: '',
    });
    setShowItemForm(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setItemForm({
      categoryId: item.categoryId,
      nameSv: item.nameSv,
      nameEn: item.nameEn || '',
      descriptionSv: item.descriptionSv || '',
      descriptionEn: item.descriptionEn || '',
      priceSek: oreToSekInput(item.priceOre),
      vatRateBps: item.vatRateBps,
      dietaryTags: item.dietaryTags || [],
      allergens: item.allergens || [],
      imageUrl: item.imageUrl || '',
      imagePublicId: item.imagePublicId || '',
      isAvailable: item.isAvailable,
      posSku: item.posSku || '',
    });
    setShowItemForm(true);
  };

  const toggleArrayValue = (field, value) => {
    setItemForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((v) => v !== value) : [...prev[field], value],
      };
    });
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      categoryId: itemForm.categoryId,
      nameSv: itemForm.nameSv,
      nameEn: itemForm.nameEn || null,
      descriptionSv: itemForm.descriptionSv || null,
      descriptionEn: itemForm.descriptionEn || null,
      priceOre: sekInputToOre(itemForm.priceSek),
      vatRateBps: Number(itemForm.vatRateBps),
      dietaryTags: itemForm.dietaryTags,
      allergens: itemForm.allergens,
      imageUrl: itemForm.imageUrl || null,
      imagePublicId: itemForm.imagePublicId || null,
      isAvailable: itemForm.isAvailable,
      posSku: itemForm.posSku || null,
    };

    try {
      if (editingItem) {
        await apiRequest(`/api/admin/${slug}/menu/items/${editingItem.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(`/api/admin/${slug}/menu/items`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowItemForm(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await apiRequest(`/api/admin/${slug}/menu/items/${item.id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isAvailable: !i.isAvailable } : i))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await apiRequest(`/api/admin/${slug}/menu/items/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading menu..." />;

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Categories Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">Menu Categories</h2>
        <form onSubmit={handleSaveCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Swedish name (e.g. Kaffe & Fika)"
            value={catNameSv}
            onChange={(e) => setCatNameSv(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm"
          />
          <input
            type="text"
            placeholder="English name (optional)"
            value={catNameEn}
            onChange={(e) => setCatNameEn(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              {editingCategory ? 'Update Category' : 'Add Category'}
            </button>
            {editingCategory && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setCatNameSv('');
                  setCatNameEn('');
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                cat.isActive
                  ? 'border-slate-200 bg-slate-50 text-slate-800'
                  : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggleCategoryActive(cat)}
                title="Toggle category visibility"
                className="hover:underline"
              >
                {cat.nameEn || cat.nameSv} ({cat._count?.items ?? 0})
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(cat);
                  setCatNameSv(cat.nameSv);
                  setCatNameEn(cat.nameEn || '');
                }}
                className="text-slate-400 hover:text-slate-800"
                title="Edit category"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat.id)}
                className="text-slate-400 hover:text-rose-600"
                title="Delete category"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Menu Items Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Menu Items ({items.length})
          </h2>
          <button
            type="button"
            disabled={categories.length === 0}
            onClick={openNewItem}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            New Dish / Beverage
          </button>
        </div>

        {showItemForm && (
          <form
            onSubmit={handleSaveItem}
            className="rounded-2xl border border-amber-200 bg-white p-5 sm:p-6 shadow-md space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                {editingItem ? `Edit: ${editingItem.nameSv}` : 'Create Menu Item'}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemForm(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  required
                  value={itemForm.categoryId}
                  onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameSv}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Price (SEK, incl. VAT) *
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  required
                  value={itemForm.priceSek}
                  onChange={(e) => setItemForm({ ...itemForm, priceSek: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Swedish VAT Rate *
                </label>
                <select
                  value={itemForm.vatRateBps}
                  onChange={(e) => setItemForm({ ...itemForm, vatRateBps: Number(e.target.value) })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value={1200}>12% (Food / Cafe — Livsmedel)</option>
                  <option value={2500}>25% (Alcohol / Standard)</option>
                  <option value={600}>6% (Reduced)</option>
                  <option value={0}>0% (Exempt)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Name (Swedish) *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.nameSv}
                  onChange={(e) => setItemForm({ ...itemForm, nameSv: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Name (English)
                </label>
                <input
                  type="text"
                  value={itemForm.nameEn}
                  onChange={(e) => setItemForm({ ...itemForm, nameEn: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description (Swedish)
                </label>
                <textarea
                  rows={2}
                  value={itemForm.descriptionSv}
                  onChange={(e) => setItemForm({ ...itemForm, descriptionSv: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  value={itemForm.descriptionEn}
                  onChange={(e) => setItemForm({ ...itemForm, descriptionEn: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Dietary Tags</p>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map((tag) => (
                    <label
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={itemForm.dietaryTags.includes(tag)}
                        onChange={() => toggleArrayValue('dietaryTags', tag)}
                      />
                      {tag}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">EU Allergens</p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGEN_OPTIONS.map((a) => (
                    <label
                      key={a}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={itemForm.allergens.includes(a)}
                        onChange={() => toggleArrayValue('allergens', a)}
                      />
                      {a}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <CloudinaryUploadButton
                slug={slug}
                target="menu"
                label="Upload Dish Photo"
                onUploaded={({ secureUrl, publicId }) =>
                  setItemForm((prev) => ({
                    ...prev,
                    imageUrl: secureUrl,
                    imagePublicId: publicId,
                  }))
                }
                onError={setError}
              />
              <input
                type="url"
                placeholder="Or paste https:// image URL"
                value={itemForm.imageUrl}
                onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
                className="flex-1 min-w-[200px] min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs"
              />
              <input
                type="text"
                placeholder="POS SKU (Phase 2)"
                value={itemForm.posSku}
                onChange={(e) => setItemForm({ ...itemForm, posSku: e.target.value })}
                className="w-40 min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {editingItem ? 'Save Changes' : 'Create Item'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.imageUrl && (
                  <img
                    src={optimizeCloudinaryUrl(item.imageUrl, 200)}
                    alt={item.nameSv}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 border border-slate-200"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900 truncate">
                      {item.nameEn || item.nameSv}
                    </p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {item.category?.nameEn || item.category?.nameSv}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatSek(item.priceOre, 'en')} · {Math.round(item.vatRateBps / 100)}% VAT
                    {item.posSku ? ` · SKU: ${item.posSku}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleAvailability(item)}
                  className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold transition ${
                    item.isAvailable
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {item.isAvailable ? 'Available' : 'Sold Out'}
                </button>
                <button
                  type="button"
                  onClick={() => openEditItem(item)}
                  className="min-h-[36px] rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  aria-label="Edit item"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="min-h-[36px] rounded-xl border border-slate-200 p-2 text-rose-600 hover:bg-rose-50"
                  aria-label="Delete item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
