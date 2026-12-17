import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Coffee,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MENU_CATEGORIES, PAYMENT_METHODS } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatDateTime, formatRupees, formatShortTime } from '../lib/currency.js';
import {
  isValidEmail,
  isValidItemCode,
  isValidPhone,
  validatePasswordField,
  validatePriceField,
  validateTextField,
  validateTodayOrFutureDate,
} from '../lib/validation.js';
import { OffCanvasDrawer } from '../components/common/OffCanvasDrawer.jsx';
import { PlainStatusBadge, VegNonVegIndicator } from '../components/common/PlainBadges.jsx';
import { ReceiptDrawer } from '../components/common/ReceiptDrawer.jsx';
import { QuickOrderPanel } from '../components/cafe/QuickOrderPanel.jsx';

const TABS = [
  { id: 'overview', label: 'Overview & Tables', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & Billing Counter', icon: ShoppingBag },
  { id: 'bookings', label: 'Table Bookings', icon: CalendarDays },
  { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed },
  { id: 'staff', label: 'Staff Management', icon: Users },
  { id: 'qr', label: 'Generate Table QR Links', icon: QrCode },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
];

const EMPTY_MENU_FORM = {
  id: null,
  itemCode: '',
  name: '',
  category: 'Hot Coffee',
  price: 180,
  isVeg: true,
  available: true,
  featured: false,
  prepTimeMins: 5,
  description: '',
};

const EMPTY_STAFF_FORM = {
  id: null,
  name: '',
  email: '',
  password: '',
  role: 'Waiter',
  assignedTables: [1, 2],
  active: true,
};

export function CafeAdminDashboardPage() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const {
    state,
    session,
    logout,
    exitImpersonation,
    upsertMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    upsertStaff,
    deleteStaff,
    updateTableStatus,
    placeOrder,
    updateOrderStatus,
    recordOrderPayment,
    createBooking,
    updateBookingStatus,
  } = useCafePlatform();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Off-Canvas states
  const [inspectedOrderId, setInspectedOrderId] = useState(null);
  const [settleMethod, setSettleMethod] = useState('UPI');
  const [freeTableOnPay, setFreeTableOnPay] = useState(true);

  const [inspectedBookingId, setInspectedBookingId] = useState(null);
  const [newBookingDrawerOpen, setNewBookingDrawerOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '07:00 PM',
    guests: 2,
    preferredTable: 1,
    notes: '',
  });

  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [menuForm, setMenuForm] = useState(EMPTY_MENU_FORM);
  const [menuFormError, setMenuFormError] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('All');

  const [staffDrawerOpen, setStaffDrawerOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [staffFormError, setStaffFormError] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [bookingFormError, setBookingFormError] = useState('');

  const [receiptPayment, setReceiptPayment] = useState(null);
  const [copiedTable, setCopiedTable] = useState(null);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const menu = state.menuByCafe[tenantId] || [];
  const tables = state.tablesByCafe[tenantId] || [];
  const staffList = state.staffByCafe[tenantId] || [];
  const orders = state.ordersByCafe[tenantId] || [];
  const bookings = state.bookingsByCafe[tenantId] || [];
  const payments = state.paymentsByCafe[tenantId] || [];

  const isAuthorized =
    session &&
    (session.role === 'SUPER_ADMIN' ||
      (session.role === 'CAFE_ADMIN' && session.tenantId === tenantId));

  const inspectedOrder = useMemo(
    () => orders.find((o) => o.id === inspectedOrderId) || null,
    [orders, inspectedOrderId]
  );
  const inspectedBooking = useMemo(
    () => bookings.find((b) => b.id === inspectedBookingId) || null,
    [bookings, inspectedBookingId]
  );

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menu.filter((item) => {
      if (menuCategoryFilter !== 'All' && item.category !== menuCategoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.itemCode || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [menu, menuSearch, menuCategoryFilter]);

  if (!isAuthorized) {
    if (session?.role === 'CAFE_STAFF' && session.tenantId === tenantId) {
      return <Navigate to={`/cafe/${tenantId}/staff`} replace />;
    }
    return <Navigate to="/" replace />;
  }

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-display text-2xl font-bold text-[#3B2314]">Cafe Not Found</p>
        <p className="text-sm text-slate-600">No cafe matched Tenant ID &quot;{tenantId}&quot;.</p>
        <Link
          to="/"
          className="rounded-xl bg-[#3B2314] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Login
        </Link>
      </div>
    );
  }

  const dailyRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const activeOrdersCount = orders.filter((o) => o.status !== 'Served' && o.paymentStatus !== 'Paid').length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'Occupied').length;
  const upcomingBookingsCount = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending').length;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleReturnSuperAdmin = () => {
    exitImpersonation();
    navigate('/superadmin/dashboard');
  };

  const openAddMenu = () => {
    setMenuFormError('');
    setMenuForm({
      ...EMPTY_MENU_FORM,
      itemCode: `${tenantId.slice(0, 2).toUpperCase()}-${menu.length + 101}`,
    });
    setMenuDrawerOpen(true);
  };

  const openEditMenu = (item) => {
    setMenuFormError('');
    setMenuForm({ ...item });
    setMenuDrawerOpen(true);
  };

  const handleSaveMenu = (e) => {
    e.preventDefault();
    setMenuFormError('');

    const nameErr = validateTextField(menuForm.name, 'Item Name', { min: 2, max: 80 });
    if (nameErr) {
      setMenuFormError(nameErr);
      return;
    }
    const cleanCode = String(menuForm.itemCode || '').trim().toUpperCase();
    if (!isValidItemCode(cleanCode)) {
      setMenuFormError('Item Code must be 2–20 letters, numbers, or hyphens.');
      return;
    }
    const duplicateCode = menu.some(
      (m) => m.id !== menuForm.id && String(m.itemCode || '').trim().toUpperCase() === cleanCode
    );
    if (duplicateCode) {
      setMenuFormError(`Item Code "${cleanCode}" is already used by another dish.`);
      return;
    }
    const priceErr = validatePriceField(menuForm.price, { min: 10, max: 50000 });
    if (priceErr) {
      setMenuFormError(priceErr);
      return;
    }
    const descErr = validateTextField(menuForm.description, 'Description', {
      min: 5,
      max: 240,
      required: false,
    });
    if (descErr) {
      setMenuFormError(descErr);
      return;
    }

    upsertMenuItem(tenantId, {
      ...menuForm,
      name: menuForm.name.trim(),
      itemCode: cleanCode,
      description: String(menuForm.description || '').trim(),
    });
    setMenuDrawerOpen(false);
  };

  const openAddStaff = () => {
    setStaffFormError('');
    setShowStaffPassword(false);
    setStaffForm({ ...EMPTY_STAFF_FORM, password: '' });
    setStaffDrawerOpen(true);
  };

  const openEditStaff = (member) => {
    setStaffFormError('');
    setShowStaffPassword(false);
    setStaffForm({ ...member, password: '' });
    setStaffDrawerOpen(true);
  };

  const handleToggleStaffTable = (tableNum) => {
    setStaffFormError('');
    setStaffForm((prev) => {
      const exists = prev.assignedTables.includes(tableNum);
      return {
        ...prev,
        assignedTables: exists
          ? prev.assignedTables.filter((n) => n !== tableNum)
          : [...prev.assignedTables, tableNum].sort((a, b) => a - b),
      };
    });
  };

  const handleSaveStaff = (e) => {
    e.preventDefault();
    setStaffFormError('');

    const nameErr = validateTextField(staffForm.name, 'Full Name', { min: 2, max: 60 });
    if (nameErr) {
      setStaffFormError(nameErr);
      return;
    }
    if (!isValidEmail(staffForm.email)) {
      setStaffFormError('Please enter a valid Staff Login Email address.');
      return;
    }
    const normalizedEmail = staffForm.email.trim().toLowerCase();
    const duplicateEmail = staffList.some(
      (s) => s.id !== staffForm.id && String(s.email || '').trim().toLowerCase() === normalizedEmail
    );
    if (duplicateEmail) {
      setStaffFormError(`A staff account with "${normalizedEmail}" already exists in this cafe.`);
      return;
    }
    const pwdErr = validatePasswordField(staffForm.password, {
      required: !staffForm.id,
      min: 6,
    });
    if (pwdErr) {
      setStaffFormError(pwdErr);
      return;
    }
    if (!staffForm.assignedTables || staffForm.assignedTables.length === 0) {
      setStaffFormError('Please assign at least one table to this staff member.');
      return;
    }

    upsertStaff(tenantId, staffForm);
    setStaffDrawerOpen(false);
    setShowStaffPassword(false);
  };

  const handleCreateWalkInBooking = (e) => {
    e.preventDefault();
    setBookingFormError('');

    const nameErr = validateTextField(bookingForm.customerName, 'Customer Name', {
      min: 2,
      max: 60,
    });
    if (nameErr) {
      setBookingFormError(nameErr);
      return;
    }
    if (!isValidPhone(bookingForm.phone)) {
      setBookingFormError('Please enter a valid 10-digit phone number.');
      return;
    }
    const dateErr = validateTodayOrFutureDate(bookingForm.date);
    if (dateErr) {
      setBookingFormError(dateErr);
      return;
    }
    const guestsNum = Number(bookingForm.guests);
    if (Number.isNaN(guestsNum) || guestsNum < 1 || guestsNum > 20) {
      setBookingFormError('Number of guests must be between 1 and 20.');
      return;
    }

    createBooking(tenantId, bookingForm);
    setBookingForm({
      customerName: '',
      phone: '',
      email: '',
      date: new Date().toISOString().slice(0, 10),
      timeSlot: '07:00 PM',
      guests: 2,
      preferredTable: 1,
      notes: '',
    });
    setNewBookingDrawerOpen(false);
  };

  const handleSettleInspectedOrder = () => {
    if (!inspectedOrder) return;
    const payment = recordOrderPayment(
      tenantId,
      inspectedOrder.id,
      settleMethod,
      session.name,
      freeTableOnPay
    );
    setInspectedOrderId(null);
    if (payment) setReceiptPayment(payment);
  };

  const handleCopyQrLink = async (tableNumber) => {
    const fullUrl = `${window.location.origin}/cafe/${tenantId}/table/${tableNumber}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedTable(tableNumber);
      setTimeout(() => setCopiedTable(null), 1800);
    } catch {
      setCopiedTable(tableNumber);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F1] text-slate-900 flex flex-col">
      {/* Super Admin Impersonation Return Banner — only when explicitly impersonating via "Login as Cafe Admin" */}
      {session.role === 'SUPER_ADMIN' && session.impersonatedTenantId === tenantId && (
        <div className="no-print bg-slate-900 text-white px-4 py-2.5 border-b border-indigo-500/40">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-medium">
              Viewing Cafe Admin Portal for <strong>{cafe.name}</strong> ({cafe.tenantId}) as Super
              Admin
            </span>
            <button
              type="button"
              onClick={handleReturnSuperAdmin}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Super Admin
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-1">
        {/* Desktop Espresso Sidebar */}
        <aside className="no-print hidden lg:flex w-72 flex-col justify-between bg-[#2C1A10] text-amber-50 border-r border-[#462919]">
          <div className="p-5 space-y-6">
            {/* Cafe Brand Header */}
            <div className="flex items-center gap-3 border-b border-white/10 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-[#2C1A10] font-bold shadow-md">
                <Coffee className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg font-bold truncate text-white">{cafe.name}</h1>
                <p className="text-xs text-amber-200/80 truncate">
                  {cafe.city} · Cafe Admin Portal
                </p>
              </div>
            </div>

            <nav className="space-y-1">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                      active
                        ? 'bg-amber-500 text-[#2C1A10] font-semibold shadow-sm'
                        : 'text-amber-100/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-5 border-t border-white/10 space-y-2.5">
            <Link
              to={`/cafe/${tenantId}`}
              className="w-full flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10 transition"
            >
              <span>Open Cafe Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              to={`/cafe/${tenantId}/staff`}
              className="w-full flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10 transition"
            >
              <span>Open Waiter & Staff Screen</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-950/60 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-100 hover:bg-rose-900/70 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile / Top Action Header */}
          <header className="no-print sticky top-0 z-20 border-b border-amber-200/80 bg-white/95 backdrop-blur px-4 py-3.5 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-xl border border-slate-300 p-2 text-slate-700"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#3B2314] truncate">
                  {TABS.find((t) => t.id === activeTab)?.label}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {cafe.name} ({cafe.tenantId}) · Manager: {cafe.adminName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/cafe/${tenantId}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
              >
                Live Website
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="lg:hidden inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log Out
              </button>
            </div>
          </header>

          {/* Mobile Drawer Nav */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/50"
              />
              <div className="relative z-10 w-72 bg-[#2C1A10] text-amber-50 p-5 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold">{cafe.name}</span>
                    <button type="button" onClick={() => setMobileMenuOpen(false)}>
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <nav className="space-y-1">
                    {TABS.map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                            activeTab === tab.id
                              ? 'bg-amber-500 text-[#2C1A10] font-semibold'
                              : 'text-amber-100 hover:bg-white/10'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
                <div className="space-y-2 pt-4 border-t border-white/10">
                  <Link
                    to={`/cafe/${tenantId}`}
                    className="block rounded-xl bg-white/10 px-3 py-2 text-center text-xs font-semibold"
                  >
                    Open Cafe Website
                  </Link>
                  <Link
                    to={`/cafe/${tenantId}/staff`}
                    className="block rounded-xl bg-white/10 px-3 py-2 text-center text-xs font-semibold"
                  >
                    Open Waiter & Staff Screen
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Main Workspace Panels */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Summary KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Today&apos;s Orders
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#3B2314]">
                      {orders.length}
                    </p>
                    <p className="mt-1 text-xs text-amber-800">
                      {activeOrdersCount} currently active in kitchen/tables
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Daily Revenue
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#3B2314]">
                      {formatRupees(dailyRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-emerald-700">
                      From {payments.length} completed receipts
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Live Table Status
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#3B2314]">
                      {occupiedTablesCount} / {tables.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Tables currently occupied</p>
                  </div>

                  <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Table Bookings
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#3B2314]">
                      {upcomingBookingsCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Confirmed or pending reservations</p>
                  </div>
                </div>

                {/* Live Tables 1-8 Grid */}
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Live Table Floor (Tables 1–8)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Updates automatically when customers scan QR codes, waiters take orders, or
                        bills are settled.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="rounded-xl bg-[#3B2314] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                    >
                      Open Billing Counter
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {tables.map((table) => {
                      const activeOrder = orders.find(
                        (o) =>
                          o.tableNumber === table.number &&
                          (o.paymentStatus === 'Unpaid' || o.status !== 'Served')
                      );
                      const waiter = staffList.find((s) => s.id === table.assignedStaffId);
                      return (
                        <div
                          key={table.id}
                          className="rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-base font-bold text-[#3B2314]">
                                {table.label}
                              </p>
                              <p className="text-xs text-slate-500">
                                {table.seats} Seats · {table.zone}
                              </p>
                            </div>
                            <PlainStatusBadge label={table.status} />
                          </div>

                          <div className="text-xs text-slate-600 space-y-1">
                            <p>Waiter: {waiter?.name || 'Any Staff'}</p>
                            {activeOrder ? (
                              <p className="font-semibold text-amber-900">
                                Open Bill: {formatRupees(activeOrder.total)} ({activeOrder.status})
                              </p>
                            ) : (
                              <p className="text-slate-400">No unpaid table order</p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-100">
                            {activeOrder && (
                              <button
                                type="button"
                                onClick={() => setInspectedOrderId(activeOrder.id)}
                                className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                              >
                                Inspect Order
                              </button>
                            )}
                            <select
                              aria-label={`Change status for ${table.label}`}
                              value={table.status}
                              onChange={(e) =>
                                updateTableStatus(tenantId, table.number, e.target.value)
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                            >
                              <option value="Available">Available</option>
                              <option value="Occupied">Occupied</option>
                              <option value="Reserved">Reserved</option>
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Active Orders Quick Preview */}
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Recent Table & Counter Orders
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-amber-800 hover:underline"
                    >
                      Manage All Orders
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                        <tr>
                          <th className="px-3 py-2.5">Order</th>
                          <th className="px-3 py-2.5">Table / Source</th>
                          <th className="px-3 py-2.5">Items</th>
                          <th className="px-3 py-2.5">Amount</th>
                          <th className="px-3 py-2.5">Order Status</th>
                          <th className="px-3 py-2.5">Payment</th>
                          <th className="px-3 py-2.5 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.slice(0, 6).map((ord) => (
                          <tr key={ord.id} className="hover:bg-amber-50/40">
                            <td className="px-3 py-3 font-semibold text-[#3B2314]">
                              {ord.orderNumber}
                              <span className="block text-[11px] font-normal text-slate-500">
                                {formatShortTime(ord.createdAt)}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <span className="font-medium text-slate-900">{ord.tableLabel}</span>
                              <span className="block text-[11px] text-slate-500">{ord.source}</span>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600">
                              {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                            </td>
                            <td className="px-3 py-3 font-bold text-[#3B2314]">
                              {formatRupees(ord.total)}
                            </td>
                            <td className="px-3 py-3">
                              <PlainStatusBadge label={ord.status} />
                            </td>
                            <td className="px-3 py-3">
                              <PlainStatusBadge label={ord.paymentStatus} />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setInspectedOrderId(ord.id)}
                                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Active & Completed Orders Queue
                    </h3>
                    <p className="text-xs text-slate-500">
                      Advance preparation steps or click Inspect to collect Cash / UPI / Card
                      payment and print receipt.
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                        <tr>
                          <th className="px-3 py-3">Order & Time</th>
                          <th className="px-3 py-3">Table / Guest</th>
                          <th className="px-3 py-3">Ordered Items</th>
                          <th className="px-3 py-3">Total</th>
                          <th className="px-3 py-3">Kitchen Status</th>
                          <th className="px-3 py-3">Payment</th>
                          <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-amber-50/40">
                            <td className="px-3 py-3 font-semibold text-[#3B2314]">
                              {ord.orderNumber}
                              <span className="block text-[11px] font-normal text-slate-500">
                                {formatShortTime(ord.createdAt)}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-medium text-slate-900">
                                {ord.tableLabel} · {ord.customerName}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {ord.source} · {ord.waiterName}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-700 max-w-xs">
                              {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                              {ord.notes && (
                                <p className="mt-1 text-[11px] text-amber-800 font-medium">
                                  Note: {ord.notes}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3 font-bold text-[#3B2314]">
                              {formatRupees(ord.total)}
                            </td>
                            <td className="px-3 py-3">
                              <select
                                aria-label={`Status for ${ord.orderNumber}`}
                                value={ord.status}
                                onChange={(e) => updateOrderStatus(tenantId, ord.id, e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                              >
                                <option value="New Order">New Order</option>
                                <option value="Preparing">Preparing</option>
                                <option value="Ready to Serve">Ready to Serve</option>
                                <option value="Served">Served</option>
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <PlainStatusBadge label={ord.paymentStatus} />
                              {ord.paymentMethod && (
                                <span className="block text-[11px] text-slate-500 mt-0.5">
                                  {ord.paymentMethod}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setInspectedOrderId(ord.id)}
                                className="rounded-xl bg-[#3B2314] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#52301B]"
                              >
                                {ord.paymentStatus === 'Paid' ? 'View Order' : 'Bill & Pay'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Counter Billing / Point of Sale Builder */}
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Counter Billing & Quick Order Entry
                    </h3>
                    <p className="text-xs text-slate-500">
                      Create walk-in counter or table orders and record Cash, UPI, or Card payments.
                    </p>
                  </div>
                  <QuickOrderPanel
                    tables={tables}
                    menu={menu}
                    mode="counter"
                    operatorName={session.name}
                    onSubmitOrder={(orderPayload) => placeOrder({ ...orderPayload, tenantId })}
                    onOrderPaidReceipt={(pay) => setReceiptPayment(pay)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'bookings' && (
              <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Customer Table Bookings
                    </h3>
                    <p className="text-xs text-slate-500">
                      Reservations submitted online appear here immediately and can be seated or
                      updated.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingFormError('');
                      setNewBookingDrawerOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Walk-in / Phone Booking
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                    <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                      <tr>
                        <th className="px-3 py-3">Booking Code</th>
                        <th className="px-3 py-3">Guest & Contact</th>
                        <th className="px-3 py-3">Date & Slot</th>
                        <th className="px-3 py-3">Party Size</th>
                        <th className="px-3 py-3">Preferred Table</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3 text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.map((b) => (
                        <tr key={b.id} className="hover:bg-amber-50/40">
                          <td className="px-3 py-3 font-mono text-xs font-semibold text-[#3B2314]">
                            {b.bookingCode}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-semibold text-slate-900">{b.customerName}</p>
                            <p className="text-xs text-slate-500">{b.phone}</p>
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium text-slate-900">{b.date}</p>
                            <p className="text-xs text-slate-500">{b.timeSlot}</p>
                          </td>
                          <td className="px-3 py-3 font-medium">{b.guests} Guests</td>
                          <td className="px-3 py-3">
                            {b.preferredTable ? `Table ${b.preferredTable}` : 'Any Available'}
                          </td>
                          <td className="px-3 py-3">
                            <PlainStatusBadge label={b.status} />
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectedBookingId(b.id)}
                              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))}
                      {bookings.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                            No table bookings yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'menu' && (
              <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Menu Management ({menu.length} Items)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Add or update dishes, item codes, prices in ₹, and stock availability.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                        placeholder="Search menu..."
                        className="rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                    <select
                      value={menuCategoryFilter}
                      onChange={(e) => setMenuCategoryFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                    >
                      <option value="All">All Categories</option>
                      {MENU_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={openAddMenu}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Menu Item
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredMenu.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                        item.available
                          ? 'border-amber-200/80 bg-[#FFFDF9]'
                          : 'border-slate-200 bg-slate-50 opacity-75'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <VegNonVegIndicator isVeg={item.isVeg} />
                            <h4 className="font-semibold text-slate-900 text-sm">{item.name}</h4>
                          </div>
                          <span className="font-bold text-[#3B2314] text-sm">
                            {formatRupees(item.price)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Item Code: <span className="font-mono">{item.itemCode}</span> ·{' '}
                          {item.category}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-100">
                        <button
                          type="button"
                          onClick={() => toggleMenuItemAvailability(tenantId, item.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            item.available
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {item.available ? 'In Stock' : 'Out of Stock'}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditMenu(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMenuItem(tenantId, item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'staff' && (
              <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Cafe Staff & Table Assignments
                    </h3>
                    <p className="text-xs text-slate-500">
                      Manage waiter and cashier accounts for {cafe.name}. All accounts can sign in
                      via the Staff Login tab.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddStaff}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Staff Member
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {staffList.map((member) => (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-4 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900">{member.name}</p>
                          <PlainStatusBadge label={member.active ? 'Active' : 'Suspended'} />
                        </div>
                        <p className="text-xs text-amber-900 font-medium">{member.role}</p>
                        <p className="text-xs text-slate-600">
                          Login: <span className="font-mono">{member.email}</span> · Password:{' '}
                          <span className="font-mono tracking-widest">••••••••</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          Assigned Tables:{' '}
                          {(member.assignedTables || []).length > 0
                            ? member.assignedTables.map((n) => `Table ${n}`).join(', ')
                            : 'All Tables'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditStaff(member)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStaff(tenantId, member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'qr' && (
              <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#3B2314]">
                    Generate Table QR Links (Tables 1–8)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Each table link automatically locks orders to that specific table so guests can
                    order without signing in.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {tables.map((table) => {
                    const tablePath = `/cafe/${tenantId}/table/${table.number}`;
                    const fullUrl = `${window.location.origin}${tablePath}`;
                    return (
                      <div
                        key={table.id}
                        className="print-only-card rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-4 flex flex-col items-center text-center gap-3"
                      >
                        <div>
                          <p className="font-display text-base font-bold text-[#3B2314]">
                            {table.label}
                          </p>
                          <p className="text-xs text-slate-500">
                            {table.seats} Seats · {table.zone}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-white p-3 border border-slate-200 shadow-xs">
                          <QRCodeSVG value={fullUrl} size={120} />
                        </div>

                        <p className="w-full truncate rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                          {tablePath}
                        </p>

                        <div className="w-full flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyQrLink(table.number)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
                          >
                            {copiedTable === table.number ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                                Link Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Table Link
                              </>
                            )}
                          </button>

                          <Link
                            to={tablePath}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3B2314] px-3 py-2 text-xs font-semibold text-white hover:bg-[#52301B] transition"
                          >
                            Test Table Ordering
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">
                      Payment History & Receipts
                    </h3>
                    <p className="text-xs text-slate-500">
                      Complete transaction history across Cash, UPI, and Card payments in ₹.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-900">
                    <IndianRupee className="h-4 w-4" />
                    Total Collected: {formatRupees(dailyRevenue)}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                    <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                      <tr>
                        <th className="px-3 py-3">Receipt Number</th>
                        <th className="px-3 py-3">Transaction ID</th>
                        <th className="px-3 py-3">Order & Table</th>
                        <th className="px-3 py-3">Mode</th>
                        <th className="px-3 py-3">Amount</th>
                        <th className="px-3 py-3">Timestamp</th>
                        <th className="px-3 py-3 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-amber-50/40">
                          <td className="px-3 py-3 font-semibold text-[#3B2314]">
                            {pay.receiptNumber}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-slate-600">
                            {pay.transactionId}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium text-slate-900">
                              {pay.orderNumber} · {pay.tableLabel}
                            </p>
                            <p className="text-xs text-slate-500">{pay.customerName}</p>
                          </td>
                          <td className="px-3 py-3">
                            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                              {pay.method}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-bold text-emerald-800">
                            {formatRupees(pay.amount)}
                          </td>
                          <td className="px-3 py-3 text-xs text-slate-500">
                            {formatDateTime(pay.paidAt)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setReceiptPayment(pay)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                            >
                              <Receipt className="h-3.5 w-3.5" />
                              View Receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Off-Canvas Drawer: Order Details & Billing Settlement */}
      <OffCanvasDrawer
        open={Boolean(inspectedOrder)}
        onClose={() => setInspectedOrderId(null)}
        title={inspectedOrder ? `Order ${inspectedOrder.orderNumber}` : 'Order Details'}
        subtitle={
          inspectedOrder
            ? `${inspectedOrder.tableLabel} · ${inspectedOrder.source}`
            : ''
        }
        headerTone="espresso"
      >
        {inspectedOrder && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] p-4 border border-amber-200/70">
              <div>
                <p className="text-xs text-slate-500">Guest & Handler</p>
                <p className="text-sm font-bold text-slate-900">
                  {inspectedOrder.customerName} · {inspectedOrder.waiterName}
                </p>
                <p className="text-xs text-slate-500">{formatDateTime(inspectedOrder.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <PlainStatusBadge label={inspectedOrder.status} />
                <PlainStatusBadge label={inspectedOrder.paymentStatus} />
              </div>
            </div>

            {inspectedOrder.notes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <strong>Preparation Note:</strong> {inspectedOrder.notes}
              </div>
            )}

            <div className="space-y-2 border-t border-b border-slate-200 py-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Items in Order
              </p>
              {inspectedOrder.items.map((item, idx) => (
                <div key={`${item.menuItemId || idx}`} className="flex justify-between text-sm">
                  <span>
                    {item.quantity}x <strong>{item.name}</strong>
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatRupees(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatRupees(inspectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Taxes (5%)</span>
                <span>{formatRupees(inspectedOrder.tax)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#3B2314] pt-1">
                <span>Total Amount</span>
                <span>{formatRupees(inspectedOrder.total)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Update Kitchen / Serving Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['New Order', 'Preparing', 'Ready to Serve', 'Served'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateOrderStatus(tenantId, inspectedOrder.id, st)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      inspectedOrder.status === st
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {inspectedOrder.paymentStatus === 'Unpaid' ? (
              <div className="rounded-2xl border border-amber-200 bg-[#FFFDF9] p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#3B2314]">
                  Collect Counter Payment
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSettleMethod(method)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        settleMethod === method
                          ? 'border-[#3B2314] bg-[#3B2314] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
                {inspectedOrder.tableNumber > 0 && (
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freeTableOnPay}
                      onChange={(e) => setFreeTableOnPay(e.target.checked)}
                      className="accent-[#3B2314]"
                    />
                    Mark {inspectedOrder.tableLabel} Available after payment
                  </label>
                )}
                <button
                  type="button"
                  onClick={handleSettleInspectedOrder}
                  className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                >
                  Confirm {settleMethod} Payment ({formatRupees(inspectedOrder.total)})
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const matchedPayment = payments.find((p) => p.orderId === inspectedOrder.id);
                  setInspectedOrderId(null);
                  if (matchedPayment) setReceiptPayment(matchedPayment);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B2314] py-2.5 text-sm font-semibold text-white hover:bg-[#52301B]"
              >
                <Receipt className="h-4 w-4" />
                Open Payment Receipt
              </button>
            )}
          </div>
        )}
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Manage Booking */}
      <OffCanvasDrawer
        open={Boolean(inspectedBooking)}
        onClose={() => setInspectedBookingId(null)}
        title={inspectedBooking ? `Booking ${inspectedBooking.bookingCode}` : 'Manage Booking'}
        subtitle={inspectedBooking ? inspectedBooking.customerName : ''}
        headerTone="espresso"
      >
        {inspectedBooking && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-200 bg-[#FAF6F1] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer</span>
                <span className="font-semibold">{inspectedBooking.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone</span>
                <span className="font-semibold">{inspectedBooking.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Slot</span>
                <span className="font-semibold">
                  {inspectedBooking.date} · {inspectedBooking.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Guests & Table</span>
                <span className="font-semibold">
                  {inspectedBooking.guests} Guests ·{' '}
                  {inspectedBooking.preferredTable
                    ? `Table ${inspectedBooking.preferredTable}`
                    : 'Any'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-slate-500">Current Status</span>
                <PlainStatusBadge label={inspectedBooking.status} />
              </div>
            </div>

            {inspectedBooking.notes && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Guest Notes:</strong> {inspectedBooking.notes}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Update Reservation Status
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {['Confirmed', 'Seated', 'Completed', 'Cancelled'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateBookingStatus(tenantId, inspectedBooking.id, status)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      inspectedBooking.status === status
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Add Walk-in Booking */}
      <OffCanvasDrawer
        open={newBookingDrawerOpen}
        onClose={() => setNewBookingDrawerOpen(false)}
        title="Add Walk-in / Phone Booking"
        subtitle={`Reserve a table at ${cafe.name}`}
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNewBookingDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="admin-booking-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              Save Reservation
            </button>
          </div>
        }
      >
        <form id="admin-booking-form" noValidate onSubmit={handleCreateWalkInBooking} className="space-y-4">
          {bookingFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {bookingFormError}
            </div>
          )}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Customer Name *</label>
            <input
              type="text"
              required
              value={bookingForm.customerName}
              onChange={(e) => setBookingForm((p) => ({ ...p, customerName: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Phone Number *</label>
            <input
              type="tel"
              required
              value={bookingForm.phone}
              onChange={(e) => setBookingForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Date</label>
              <input
                type="date"
                value={bookingForm.date}
                onChange={(e) => setBookingForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Time Slot</label>
              <select
                value={bookingForm.timeSlot}
                onChange={(e) => setBookingForm((p) => ({ ...p, timeSlot: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {['09:30 AM', '11:00 AM', '01:00 PM', '04:30 PM', '07:00 PM', '08:30 PM'].map(
                  (slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Guests</label>
              <input
                type="number"
                min={1}
                max={12}
                value={bookingForm.guests}
                onChange={(e) => setBookingForm((p) => ({ ...p, guests: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Preferred Table</label>
              <select
                value={bookingForm.preferredTable}
                onChange={(e) =>
                  setBookingForm((p) => ({ ...p, preferredTable: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.number}>
                    {t.label} ({t.seats} seats)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Special Requests</label>
            <textarea
              rows={2}
              value={bookingForm.notes}
              onChange={(e) => setBookingForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </form>
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Add / Edit Menu Item */}
      <OffCanvasDrawer
        open={menuDrawerOpen}
        onClose={() => setMenuDrawerOpen(false)}
        title={menuForm.id ? 'Edit Menu Item' : 'Add Menu Item'}
        subtitle={`${cafe.name} Menu Catalog`}
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setMenuDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="menu-item-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              {menuForm.id ? 'Update Item' : 'Add to Menu'}
            </button>
          </div>
        }
      >
        <form id="menu-item-form" noValidate onSubmit={handleSaveMenu} className="space-y-4">
          {menuFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {menuFormError}
            </div>
          )}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Item Name *</label>
            <input
              type="text"
              required
              value={menuForm.name}
              onChange={(e) => setMenuForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., Cinnamon Oat Cortado"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Item Code</label>
              <input
                type="text"
                value={menuForm.itemCode}
                onChange={(e) => setMenuForm((p) => ({ ...p, itemCode: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Price (₹) *</label>
              <input
                type="number"
                min={10}
                required
                value={menuForm.price}
                onChange={(e) => setMenuForm((p) => ({ ...p, price: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={menuForm.category}
                onChange={(e) => setMenuForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {MENU_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Dietary Type</label>
              <select
                value={menuForm.isVeg ? 'veg' : 'nonveg'}
                onChange={(e) => setMenuForm((p) => ({ ...p, isVeg: e.target.value === 'veg' }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="veg">Vegetarian</option>
                <option value="nonveg">Non-Vegetarian</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              value={menuForm.description}
              onChange={(e) => setMenuForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={menuForm.available}
                onChange={(e) => setMenuForm((p) => ({ ...p, available: e.target.checked }))}
                className="accent-[#3B2314]"
              />
              Available for Ordering
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={menuForm.featured}
                onChange={(e) => setMenuForm((p) => ({ ...p, featured: e.target.checked }))}
                className="accent-[#3B2314]"
              />
              Show in 3D Website Showcase
            </label>
          </div>
        </form>
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Add / Edit Staff Member */}
      <OffCanvasDrawer
        open={staffDrawerOpen}
        onClose={() => {
          setStaffDrawerOpen(false);
          setShowStaffPassword(false);
        }}
        title={staffForm.id ? `Edit ${staffForm.name}` : 'Add Staff Member'}
        subtitle="Create waiter or cashier credentials for Staff Login"
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setStaffDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="staff-member-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              {staffForm.id ? 'Save Staff' : 'Add Staff'}
            </button>
          </div>
        }
      >
        <form id="staff-member-form" noValidate onSubmit={handleSaveStaff} className="space-y-4">
          {staffFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {staffFormError}
            </div>
          )}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={staffForm.name}
              onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Staff Login Email *</label>
            <input
              type="email"
              required
              value={staffForm.email}
              onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="staff-password-input"
                className="block text-xs font-semibold text-slate-700"
              >
                {staffForm.id ? 'New Password (Optional)' : 'Password *'}
              </label>
              <div className="relative">
                <input
                  id="staff-password-input"
                  type={showStaffPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder={staffForm.id ? 'Leave blank to keep existing' : 'Min 6 characters'}
                  className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPassword((prev) => !prev)}
                  aria-label={showStaffPassword ? 'Hide staff password' : 'Show staff password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showStaffPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Role Title</label>
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="Waiter">Waiter</option>
                <option value="Cashier">Cashier</option>
                <option value="Barista & Cashier">Barista & Cashier</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Assigned Tables</p>
            <div className="flex flex-wrap gap-2">
              {tables.map((t) => {
                const selected = staffForm.assignedTables.includes(t.number);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToggleStaffTable(t.number)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      selected
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={staffForm.active}
              onChange={(e) => setStaffForm((p) => ({ ...p, active: e.target.checked }))}
              className="accent-[#3B2314]"
            />
            Account Active
          </label>
        </form>
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Payment Receipt */}
      <ReceiptDrawer
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        cafe={cafe}
      />
    </div>
  );
}
