import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, Receipt, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { MENU_CATEGORIES, PAYMENT_METHODS } from '../../data/demoData.js';
import { formatRupees } from '../../lib/currency.js';
import { validateTextField } from '../../lib/validation.js';
import { VegNonVegIndicator } from '../common/PlainBadges.jsx';

export function QuickOrderPanel({
  tables = [],
  menu = [],
  categories = [],
  mode = 'counter', // 'counter' | 'waiter'
  defaultTableNumber = 1,
  selectedTable: controlledTable,
  onSelectTable,
  assignedTables = [],
  strictAssignedOnly = false,
  operatorName = 'Staff',
  onSubmitOrder,
  onOrderPaidReceipt,
}) {
  const normalizedAssigned = useMemo(
    () =>
      (Array.isArray(assignedTables) ? assignedTables : [])
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n > 0),
    [assignedTables]
  );

  const [internalTable, setInternalTable] = useState(
    mode === 'counter'
      ? 0
      : strictAssignedOnly
        ? normalizedAssigned[0] || tables[0]?.number || 0
        : defaultTableNumber || tables[0]?.number || 1
  );
  const selectedTable = controlledTable !== undefined ? controlledTable : internalTable;

  const chooseTable = (num) => {
    setInternalTable(num);
    onSelectTable?.(num);
    setOrderError('');
  };

  useEffect(() => {
    if (controlledTable === undefined && mode === 'waiter' && normalizedAssigned.length > 0) {
      setInternalTable((prev) =>
        tables.some((t) => Number(t.number) === Number(prev)) &&
        (!strictAssignedOnly || normalizedAssigned.includes(Number(prev)))
          ? prev
          : normalizedAssigned[0]
      );
    }
  }, [controlledTable, mode, normalizedAssigned, strictAssignedOnly, tables]);

  const [onlyMyTables, setOnlyMyTables] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [settleImmediately, setSettleImmediately] = useState(mode === 'counter');
  const [feedback, setFeedback] = useState('');
  const [orderError, setOrderError] = useState('');

  const displayedTables = useMemo(() => {
    if (strictAssignedOnly) {
      return tables.filter((t) => normalizedAssigned.includes(Number(t.number)));
    }
    if (mode === 'waiter' && onlyMyTables && normalizedAssigned.length > 0) {
      return tables.filter((t) => normalizedAssigned.includes(Number(t.number)));
    }
    return tables;
  }, [tables, mode, strictAssignedOnly, onlyMyTables, normalizedAssigned]);

  const activeCategoryNames = useMemo(() => {
    if (Array.isArray(categories) && categories.length > 0) {
      return categories.filter((c) => c.active !== false).map((c) => c.name);
    }
    const fromMenu = [...new Set(menu.map((m) => m.category).filter(Boolean))];
    return fromMenu.length > 0 ? fromMenu : MENU_CATEGORIES;
  }, [categories, menu]);

  useEffect(() => {
    if (categoryFilter !== 'All' && !activeCategoryNames.includes(categoryFilter)) {
      setCategoryFilter('All');
    }
  }, [activeCategoryNames, categoryFilter]);

  const hiddenCategoryNames = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return new Set();
    return new Set(categories.filter((c) => c.active === false).map((c) => c.name));
  }, [categories]);

  const availableMenu = useMemo(
    () =>
      menu.filter((item) => {
        if (!item.available) return false;
        if (hiddenCategoryNames.has(item.category)) return false;
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            item.name.toLowerCase().includes(q) ||
            (item.itemCode || '').toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [menu, hiddenCategoryNames, categoryFilter, search]
  );

  const addItem = (item) => {
    setFeedback('');
    setOrderError('');
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const adjustQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  const handleSubmit = (e) => {
    e.preventDefault();
    setOrderError('');
    setFeedback('');

    if (cart.length === 0) {
      setOrderError('Please add at least one menu item before placing this order.');
      return;
    }

    if (mode === 'waiter' && (!selectedTable || Number(selectedTable) < 1)) {
      setOrderError('Please select one of your assigned tables before placing this order.');
      return;
    }

    if (strictAssignedOnly && !normalizedAssigned.includes(Number(selectedTable))) {
      setOrderError('You can only take orders for tables assigned to you.');
      return;
    }

    const nameErr = validateTextField(customerName, 'Guest Name', {
      min: 2,
      max: 60,
      required: false,
    });
    if (nameErr) {
      setOrderError(nameErr);
      return;
    }

    const notesErr = validateTextField(notes, 'Kitchen Notes', {
      min: 2,
      max: 200,
      required: false,
    });
    if (notesErr) {
      setOrderError(notesErr);
      return;
    }

    const result = onSubmitOrder({
      tableNumber: selectedTable,
      items: cart,
      customerName: customerName.trim(),
      notes: notes.trim(),
      source:
        selectedTable > 0
          ? mode === 'waiter'
            ? 'Waiter Table Order'
            : 'Table Order'
          : 'Counter Order',
      waiterName: operatorName,
      payNow: settleImmediately,
      paymentMethod,
      collectedBy: operatorName,
    });

    if (!result || !result.order) {
      setOrderError('Unable to place order for this table. Check your assigned tables.');
      return;
    }

    setCart([]);
    setCustomerName('');
    setNotes('');
    setFeedback(
      settleImmediately
        ? `Order ${result.order.orderNumber} paid via ${paymentMethod} and receipt generated.`
        : `Order ${result.order.orderNumber} sent to Kitchen Screen and Billing Counter.`
    );

    if (result?.payment && onOrderPaidReceipt) {
      onOrderPaidReceipt(result.payment);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: Table Picker & Menu Grid */}
      <div className="xl:col-span-7 space-y-5">
        <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#3B2314]">
              {mode === 'waiter'
                ? strictAssignedOnly
                  ? 'Select Your Assigned Table for Order'
                  : 'Select Table for Order'
                : 'Choose Counter or Table'}
            </h3>
            {normalizedAssigned.length > 0 && (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-amber-800">
                  Assigned: {normalizedAssigned.map((n) => `Table ${n}`).join(', ')}
                </span>
                {mode === 'waiter' && !strictAssignedOnly && (
                  <button
                    type="button"
                    onClick={() => setOnlyMyTables((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      onlyMyTables
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-amber-300 bg-amber-50 text-amber-950'
                    }`}
                  >
                    {onlyMyTables ? 'Show All Tables' : 'My Tables Only'}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {mode === 'counter' && !strictAssignedOnly && (
              <button
                type="button"
                onClick={() => chooseTable(0)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  selectedTable === 0
                    ? 'border-[#3B2314] bg-[#3B2314] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400'
                }`}
              >
                Billing Counter (Walk-in)
              </button>
            )}
            {displayedTables.map((table) => {
              const isAssigned = normalizedAssigned.includes(Number(table.number));
              const isSelected = Number(selectedTable) === Number(table.number);
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => chooseTable(table.number)}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'border-[#3B2314] bg-[#3B2314] text-white'
                      : isAssigned
                        ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                  }`}
                >
                  <span>{table.label}</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      table.status === 'Occupied'
                        ? 'bg-amber-400'
                        : table.status === 'Reserved'
                          ? 'bg-sky-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                </button>
              );
            })}
            {displayedTables.length === 0 && (
              <p className="text-xs font-medium text-amber-800 py-1">
                No tables are currently assigned to you. Ask your Cafe Admin to assign tables.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item name or item code..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-amber-600 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {activeCategoryNames.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[430px] overflow-y-auto pr-1">
            {availableMenu.map((item) => {
              const inCart = cart.find((c) => c.id === item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3 hover:border-amber-300 transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <VegNonVegIndicator isVeg={item.isVeg} />
                      <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.itemCode} · {item.category}
                    </p>
                    <p className="text-sm font-bold text-[#3B2314]">{formatRupees(item.price)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItem(item)}
                    className="shrink-0 min-h-[40px] rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-200 transition"
                  >
                    {inCart ? `Add (${inCart.quantity})` : '+ Add'}
                  </button>
                </div>
              );
            })}
            {availableMenu.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-slate-500">
                No matching menu items available.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Right: Current Order Ticket & Payment */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="xl:col-span-5 rounded-2xl border border-amber-200/80 bg-white p-5 flex flex-col justify-between gap-5 h-fit"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#3B2314] flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-amber-700" />
                {Number(selectedTable) > 0
                  ? `Table ${selectedTable} Order`
                  : strictAssignedOnly || mode === 'waiter'
                    ? 'No Assigned Table Selected'
                    : 'Billing Counter Ticket'}
              </h3>
              <p className="text-xs text-slate-500">Handled by {operatorName}</p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {orderError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
            >
              {orderError}
            </div>
          )}

          {feedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                Select menu items on the left to build an order.
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{formatRupees(item.price)} each</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustQty(item.id, -1)}
                      aria-label={`Decrease ${item.name}`}
                      className="rounded-lg border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => adjustQty(item.id, 1)}
                      aria-label={`Increase ${item.name}`}
                      className="rounded-lg border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="w-16 text-right text-xs font-bold text-[#3B2314]">
                    {formatRupees(item.price * item.quantity)}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Guest Name (Optional)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Rahul Verma"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kitchen / Preparation Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Less sugar, no ice"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <span>Collect Payment &amp; Generate Receipt Now</span>
              <input
                type="checkbox"
                checked={settleImmediately}
                onChange={(e) => setSettleImmediately(e.target.checked)}
                className="h-4 w-4 accent-[#3B2314]"
              />
            </label>

            {settleImmediately && (
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      paymentMethod === method
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatRupees(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxes (5%)</span>
              <span>{formatRupees(tax)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#3B2314] pt-1">
              <span>Grand Total</span>
              <span>{formatRupees(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={cart.length === 0 || (strictAssignedOnly && displayedTables.length === 0)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B2314] px-4 py-3 text-sm font-semibold text-white hover:bg-[#52301B] disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            <Receipt className="h-4 w-4" />
            {settleImmediately
              ? `Record ${paymentMethod} Payment & Generate Receipt`
              : 'Send Order to Kitchen & Counter'}
          </button>
        </div>
      </form>
    </div>
  );
}
