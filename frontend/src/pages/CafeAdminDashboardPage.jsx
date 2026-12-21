import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Armchair,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Minus,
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
import {
  CATEGORY_TAGS,
  DEFAULT_SEATING_ZONES,
  GUEST_CAPACITY_PRESETS,
  MENU_CATEGORIES,
  PAYMENT_METHODS,
  SEATING_TYPES,
} from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import {
  formatDateTime,
  formatRupees,
  formatShortDate,
  formatShortTime,
} from '../lib/currency.js';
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
  { id: 'tables', label: 'Table Management', icon: LayoutGrid },
  { id: 'seating', label: 'Seating Arrangements', icon: Armchair },
  { id: 'orders', label: 'Orders & Billing Counter', icon: ShoppingBag },
  { id: 'bookings', label: 'Table Bookings', icon: CalendarDays },
  { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed },
  { id: 'categories', label: 'Menu Categories', icon: Layers },
  { id: 'staff', label: 'Staff Management', icon: Users },
  { id: 'qr', label: 'Generate Table QR Links', icon: QrCode },
  { id: 'payments', label: 'Billing & Payments', icon: CreditCard },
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

const EMPTY_TABLE_FORM = {
  id: null,
  number: 1,
  label: 'Table 1',
  seats: 4,
  zone: 'Main Hall',
  status: 'Available',
  assignedStaffId: '',
  linkedBookingId: '',
  previousLinkedBookingId: '',
};

const EMPTY_SEATING_FORM = {
  id: null,
  name: '',
  seatingType: 'Indoor',
  chairsCount: 4,
  syncTableSeats: false,
  description: '',
  active: true,
  mappedTableIds: [],
};

const EMPTY_CATEGORY_FORM = {
  id: null,
  name: '',
  tag: 'Special Category',
  description: '',
  active: true,
  mappedItemIds: [],
};

function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);
  return pages;
}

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
    upsertMenuCategory,
    deleteMenuCategory,
    upsertSeatingArrangement,
    deleteSeatingArrangement,
    upsertStaff,
    deleteStaff,
    upsertTable,
    deleteTable,
    updateTableStatus,
    placeOrder,
    updateOrderStatus,
    recordOrderPayment,
    markOrderUnpaid,
    createBooking,
    updateBookingAssignment,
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
    reserveTableNow: true,
    notes: '',
  });

  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [menuForm, setMenuForm] = useState(EMPTY_MENU_FORM);
  const [menuFormError, setMenuFormError] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('All');

  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);
  const [categoryFormError, setCategoryFormError] = useState('');
  const [categoryActionError, setCategoryActionError] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryItemSearch, setCategoryItemSearch] = useState('');
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState(null);

  const [staffDrawerOpen, setStaffDrawerOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [staffFormError, setStaffFormError] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [tableDrawerOpen, setTableDrawerOpen] = useState(false);
  const [tableForm, setTableForm] = useState(EMPTY_TABLE_FORM);
  const [tableFormError, setTableFormError] = useState('');
  const [tableActionError, setTableActionError] = useState('');
  const [confirmDeleteTableId, setConfirmDeleteTableId] = useState(null);
  const [tableSearch, setTableSearch] = useState('');
  const [tableStatusFilter, setTableStatusFilter] = useState('All');
  const [tableZoneFilter, setTableZoneFilter] = useState('All');
  const [seatingDrawerOpen, setSeatingDrawerOpen] = useState(false);
  const [seatingForm, setSeatingForm] = useState(EMPTY_SEATING_FORM);
  const [seatingFormError, setSeatingFormError] = useState('');
  const [seatingActionError, setSeatingActionError] = useState('');
  const [seatingSyncNotice, setSeatingSyncNotice] = useState('');
  const [seatingSearch, setSeatingSearch] = useState('');
  const [seatingTableSearch, setSeatingTableSearch] = useState('');
  const [confirmDeleteSeatingId, setConfirmDeleteSeatingId] = useState(null);
  const [bookingFormError, setBookingFormError] = useState('');

  const [receiptPayment, setReceiptPayment] = useState(null);
  const [copiedTable, setCopiedTable] = useState(null);
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('All');
  const [orderPage, setOrderPage] = useState(1);
  const [orderPageSize, setOrderPageSize] = useState(5);
  const [billingFilter, setBillingFilter] = useState('All');
  const [rowPaymentMethod, setRowPaymentMethod] = useState({});

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const cafeCategories = useMemo(() => {
    const raw = state.categoriesByCafe?.[tenantId];
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return MENU_CATEGORIES.map((name, idx) => ({
      id: `${tenantId}-cat-${idx + 1}`,
      name,
      tag: name === 'Cold Brews' ? 'Cold Menu' : 'Standard',
      description: '',
      active: true,
    }));
  }, [state.categoriesByCafe, tenantId]);
  const cafeSeatingZones = useMemo(() => {
    const raw = state.seatingZonesByCafe?.[tenantId];
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return DEFAULT_SEATING_ZONES.map((name, idx) => ({
      id: `${tenantId}-zone-${idx + 1}`,
      name,
      seatingType: name === 'Window' ? 'Window' : name === 'Garden Patio' ? 'Outdoor' : 'Indoor',
      chairsCount: name === 'Window' ? 2 : name === 'Lounge' ? 6 : 4,
      description: '',
      active: true,
    }));
  }, [state.seatingZonesByCafe, tenantId]);
  const menu = state.menuByCafe[tenantId] || [];
  const tables = state.tablesByCafe[tenantId] || [];
  const staffList = state.staffByCafe[tenantId] || [];
  const orders = state.ordersByCafe[tenantId] || [];
  const bookings = state.bookingsByCafe[tenantId] || [];
  const payments = state.paymentsByCafe[tenantId] || [];

  useEffect(() => {
    if (
      menuCategoryFilter !== 'All' &&
      !cafeCategories.some((c) => c.name === menuCategoryFilter)
    ) {
      setMenuCategoryFilter('All');
    }
  }, [cafeCategories, menuCategoryFilter]);

  useEffect(() => {
    if (
      tableZoneFilter !== 'All' &&
      !cafeSeatingZones.some((z) => z.name === tableZoneFilter)
    ) {
      setTableZoneFilter('All');
    }
  }, [cafeSeatingZones, tableZoneFilter]);

  useEffect(() => {
    setOrderPage(1);
  }, [tenantId, orderPaymentFilter, orderPageSize]);

  const filteredSeatingZones = useMemo(() => {
    const q = seatingSearch.trim().toLowerCase();
    return cafeSeatingZones.filter((zone) => {
      if (!q) return true;
      return (
        String(zone.name || '').toLowerCase().includes(q) ||
        String(zone.seatingType || '').toLowerCase().includes(q) ||
        String(zone.description || '').toLowerCase().includes(q)
      );
    });
  }, [cafeSeatingZones, seatingSearch]);

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return cafeCategories.filter((cat) => {
      if (!q) return true;
      return (
        String(cat.name || '').toLowerCase().includes(q) ||
        String(cat.tag || '').toLowerCase().includes(q) ||
        String(cat.description || '').toLowerCase().includes(q)
      );
    });
  }, [cafeCategories, categorySearch]);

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

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (tableStatusFilter !== 'All' && t.status !== tableStatusFilter) return false;
      if (tableZoneFilter !== 'All' && t.zone !== tableZoneFilter) return false;
      if (!q) return true;
      const waiterNames = staffList
        .filter(
          (s) =>
            s.id === t.assignedStaffId ||
            (s.assignedTables || []).map(Number).includes(Number(t.number))
        )
        .map((s) => s.name.toLowerCase())
        .join(' ');
      return (
        String(t.label || '').toLowerCase().includes(q) ||
        String(t.number).includes(q) ||
        String(t.zone || '').toLowerCase().includes(q) ||
        waiterNames.includes(q)
      );
    });
  }, [tables, staffList, tableSearch, tableStatusFilter, tableZoneFilter]);

  if (!isAuthorized) {
    if (session?.role === 'CAFE_STAFF' && session.tenantId === tenantId) {
      return <Navigate to={`/${tenantId}/staff`} replace />;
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

  if (cafe.status === 'Suspended' && session?.role !== 'SUPER_ADMIN') {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Service Turned Off</p>
        <h1 className="font-display text-2xl font-bold text-[#3B2314]">
          {cafe.name} Is Currently Suspended
        </h1>
        <p className="text-sm text-slate-600 max-w-md">
          This cafe&apos;s admin portal and website are offline because service is turned off by the platform administrator.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="rounded-xl bg-[#3B2314] px-4 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
        >
          Back to Login
        </button>
      </div>
    );
  }

  const dailyRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const unpaidOrders = orders.filter((o) => o.paymentStatus !== 'Paid');
  const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid');
  const unpaidTotal = unpaidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const activeOrdersCount = orders.filter((o) => o.status !== 'Served' && o.paymentStatus !== 'Paid').length;
  const openTablesCount = tables.filter((t) => t.status === 'Available' || t.status === 'Open').length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'Occupied').length;
  const reservedTablesCount = tables.filter((t) => t.status === 'Reserved').length;
  const upcomingBookingsCount = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending').length;

  const filteredQueueOrders = orders.filter((ord) => {
    if (orderPaymentFilter === 'Unpaid') return ord.paymentStatus !== 'Paid';
    if (orderPaymentFilter === 'Paid') return ord.paymentStatus === 'Paid';
    return true;
  });

  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredQueueOrders.length / orderPageSize)
  );
  const safeOrderPage = Math.min(Math.max(1, orderPage), totalOrderPages);
  const orderStartIndex = (safeOrderPage - 1) * orderPageSize;
  const paginatedQueueOrders = filteredQueueOrders.slice(
    orderStartIndex,
    orderStartIndex + orderPageSize
  );
  const orderPageNumbers = getPaginationRange(safeOrderPage, totalOrderPages);

  const filteredBillingOrders = orders.filter((ord) => {
    if (billingFilter === 'Unpaid') return ord.paymentStatus !== 'Paid';
    if (billingFilter === 'Paid') return ord.paymentStatus === 'Paid';
    return true;
  });

  const buildFallbackReceipt = (order) => ({
    id: `rcpt-${order.id}`,
    receiptNumber: `RCP-${tenantId.slice(0, 2).toUpperCase()}-${order.orderNumber}`,
    transactionId: `${order.paymentMethod || 'UPI'}-${order.orderNumber}`,
    cafeId: tenantId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    tableLabel: order.tableLabel,
    customerName: order.customerName,
    amount: order.total,
    subtotal: order.subtotal,
    tax: order.tax,
    method: order.paymentMethod || 'UPI',
    collectedBy: session?.name || 'Counter Cashier',
    items: order.items,
    paidAt: order.createdAt,
  });

  const handleQuickPayOrder = (order) => {
    const method = rowPaymentMethod[order.id] || 'UPI';
    const payment = recordOrderPayment(tenantId, order.id, method, session?.name || 'Cafe Admin', true);
    if (payment) setReceiptPayment(payment);
  };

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
      category: cafeCategories[0]?.name || 'Hot Coffee',
      itemCode: `${tenantId.slice(0, 2).toUpperCase()}-${menu.length + 101}`,
    });
    setMenuDrawerOpen(true);
  };

  const openEditMenu = (item) => {
    setMenuFormError('');
    setMenuForm({ ...item });
    setMenuDrawerOpen(true);
  };

  const openAddCategory = () => {
    setCategoryFormError('');
    setCategoryActionError('');
    setCategoryItemSearch('');
    setCategoryForm({
      ...EMPTY_CATEGORY_FORM,
      mappedItemIds: [],
    });
    setCategoryDrawerOpen(true);
  };

  const openEditCategory = (cat) => {
    setCategoryFormError('');
    setCategoryActionError('');
    setCategoryItemSearch('');
    setCategoryForm({
      id: cat.id,
      name: cat.name,
      tag: cat.tag || 'Standard',
      description: cat.description || '',
      active: cat.active ?? true,
      mappedItemIds: menu
        .filter((m) => m.category === cat.name)
        .map((m) => m.id),
    });
    setCategoryDrawerOpen(true);
  };

  const handleToggleCategoryDish = (itemId) => {
    setCategoryForm((prev) => {
      const exists = prev.mappedItemIds.includes(itemId);
      return {
        ...prev,
        mappedItemIds: exists
          ? prev.mappedItemIds.filter((id) => id !== itemId)
          : [...prev.mappedItemIds, itemId],
      };
    });
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    setCategoryFormError('');

    const nameErr = validateTextField(categoryForm.name, 'Category Name', { min: 2, max: 40 });
    if (nameErr) {
      setCategoryFormError(nameErr);
      return;
    }

    const descErr = validateTextField(categoryForm.description, 'Description', {
      min: 2,
      max: 160,
      required: false,
    });
    if (descErr) {
      setCategoryFormError(descErr);
      return;
    }

    const result = upsertMenuCategory(tenantId, categoryForm);
    if (!result.ok) {
      setCategoryFormError(result.error);
      return;
    }
    setCategoryDrawerOpen(false);
  };

  const handleDeleteCategory = (catId) => {
    setCategoryActionError('');
    const result = deleteMenuCategory(tenantId, catId);
    if (!result.ok) {
      setCategoryActionError(result.error);
      return;
    }
    setConfirmDeleteCategoryId(null);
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
    setStaffForm({
      ...EMPTY_STAFF_FORM,
      password: '',
      assignedTables: tables.slice(0, 2).map((t) => Number(t.number)),
    });
    setStaffDrawerOpen(true);
  };

  const openEditStaff = (member) => {
    setStaffFormError('');
    setShowStaffPassword(false);
    const validTableNums = tables.map((t) => Number(t.number));
    setStaffForm({
      ...member,
      password: '',
      assignedTables: (member.assignedTables || [])
        .map(Number)
        .filter((n) => validTableNums.includes(n)),
    });
    setStaffDrawerOpen(true);
  };

  const openAddTable = () => {
    setTableFormError('');
    setTableActionError('');
    const maxNum = tables.reduce((max, t) => Math.max(max, Number(t.number) || 0), 0);
    const nextNum = Math.min(99, maxNum + 1);
    const defaultZone = cafeSeatingZones[0];
    setTableForm({
      ...EMPTY_TABLE_FORM,
      number: nextNum,
      label: `Table ${nextNum}`,
      seats: Number(defaultZone?.chairsCount) || 4,
      zone: defaultZone?.name || 'Main Hall',
      assignedStaffId: staffList[0]?.id || '',
      linkedBookingId: '',
      previousLinkedBookingId: '',
    });
    setTableDrawerOpen(true);
  };

  const openAddSeating = () => {
    setSeatingFormError('');
    setSeatingActionError('');
    setSeatingSyncNotice('');
    setSeatingTableSearch('');
    setSeatingForm({
      ...EMPTY_SEATING_FORM,
      chairsCount: 4,
      syncTableSeats: false,
      mappedTableIds: [],
    });
    setSeatingDrawerOpen(true);
  };

  const openEditSeating = (zoneObj) => {
    setSeatingFormError('');
    setSeatingActionError('');
    setSeatingSyncNotice('');
    setSeatingTableSearch('');
    setSeatingForm({
      id: zoneObj.id,
      name: zoneObj.name,
      seatingType: zoneObj.seatingType || 'Indoor',
      chairsCount: Number(zoneObj.chairsCount) || 4,
      syncTableSeats: false,
      description: zoneObj.description || '',
      active: zoneObj.active ?? true,
      mappedTableIds: tables
        .filter((t) => t.zone === zoneObj.name)
        .map((t) => t.id),
    });
    setSeatingDrawerOpen(true);
  };

  const handleToggleSeatingTable = (tableId) => {
    setSeatingForm((prev) => {
      const exists = prev.mappedTableIds.includes(tableId);
      return {
        ...prev,
        mappedTableIds: exists
          ? prev.mappedTableIds.filter((id) => id !== tableId)
          : [...prev.mappedTableIds, tableId],
      };
    });
  };

  const handleSaveSeating = (e) => {
    e.preventDefault();
    setSeatingFormError('');

    const nameErr = validateTextField(seatingForm.name, 'Seating Name', { min: 2, max: 40 });
    if (nameErr) {
      setSeatingFormError(nameErr);
      return;
    }

    const chairsVal = Number(seatingForm.chairsCount);
    if (!Number.isInteger(chairsVal) || chairsVal < 1 || chairsVal > 50) {
      setSeatingFormError('Chairs / number of guests must be a whole number between 1 and 50.');
      return;
    }

    const descErr = validateTextField(seatingForm.description, 'Description', {
      min: 2,
      max: 160,
      required: false,
    });
    if (descErr) {
      setSeatingFormError(descErr);
      return;
    }

    const result = upsertSeatingArrangement(tenantId, {
      ...seatingForm,
      chairsCount: chairsVal,
    });
    if (!result.ok) {
      setSeatingFormError(result.error);
      return;
    }
    if (seatingForm.syncTableSeats) {
      setSeatingSyncNotice(
        `Saved "${seatingForm.name.trim()}" (${chairsVal} chairs / guests) and updated mapped tables.`
      );
    }
    setSeatingDrawerOpen(false);
  };

  const handleAdjustZoneChairs = (zoneObj, delta) => {
    setSeatingActionError('');
    setSeatingSyncNotice('');
    const current = Number(zoneObj.chairsCount) || 4;
    const nextCount = Math.max(1, Math.min(50, current + delta));
    if (nextCount === current) return;
    const result = upsertSeatingArrangement(tenantId, {
      ...zoneObj,
      chairsCount: nextCount,
      syncTableSeats: false,
    });
    if (!result.ok) {
      setSeatingActionError(result.error);
    }
  };

  const handleSyncChairsToTables = (zoneObj) => {
    setSeatingActionError('');
    const chairsVal = Math.max(1, Math.min(50, Number(zoneObj.chairsCount) || 4));
    const result = upsertSeatingArrangement(tenantId, {
      ...zoneObj,
      chairsCount: chairsVal,
      syncTableSeats: true,
    });
    if (!result.ok) {
      setSeatingActionError(result.error);
      return;
    }
    const mappedCount = tables.filter((t) => t.zone === zoneObj.name).length;
    setSeatingSyncNotice(
      `Applied ${chairsVal} chairs / guests to ${mappedCount} mapped ${mappedCount === 1 ? 'table' : 'tables'} in "${zoneObj.name}".`
    );
  };

  const handleDeleteSeating = (zoneId) => {
    setSeatingActionError('');
    setSeatingSyncNotice('');
    const result = deleteSeatingArrangement(tenantId, zoneId);
    if (!result.ok) {
      setSeatingActionError(result.error);
      return;
    }
    setConfirmDeleteSeatingId(null);
  };

  const openEditTable = (table) => {
    setTableFormError('');
    setTableActionError('');
    const activeLinkedBooking = bookings.find(
      (b) =>
        Number(b.preferredTable) === Number(table.number) &&
        (b.status === 'Pending' || b.status === 'Confirmed' || b.status === 'Seated')
    );
    setTableForm({
      id: table.id,
      number: Number(table.number),
      label: table.label,
      seats: Number(table.seats) || 4,
      zone: table.zone || 'Main Hall',
      status: table.status || 'Available',
      assignedStaffId: table.assignedStaffId || '',
      linkedBookingId: activeLinkedBooking?.id || '',
      previousLinkedBookingId: activeLinkedBooking?.id || '',
    });
    setTableDrawerOpen(true);
  };

  const handleSaveTable = (e) => {
    e.preventDefault();
    setTableFormError('');

    const numVal = Number(tableForm.number);
    if (!Number.isInteger(numVal) || numVal < 1 || numVal > 99) {
      setTableFormError('Table Number must be a whole number between 1 and 99.');
      return;
    }
    const labelErr = validateTextField(tableForm.label, 'Table Label', { min: 2, max: 30 });
    if (labelErr) {
      setTableFormError(labelErr);
      return;
    }
    const seatsVal = Number(tableForm.seats);
    if (!Number.isInteger(seatsVal) || seatsVal < 1 || seatsVal > 50) {
      setTableFormError('Chairs / seating capacity must be between 1 and 50 guests.');
      return;
    }
    const zoneErr = validateTextField(tableForm.zone, 'Floor Zone', { min: 2, max: 30 });
    if (zoneErr) {
      setTableFormError(zoneErr);
      return;
    }

    const result = upsertTable(tenantId, {
      ...tableForm,
      number: numVal,
      label: tableForm.label.trim(),
      seats: seatsVal,
      zone: tableForm.zone.trim(),
    });
    if (!result.ok) {
      setTableFormError(result.error);
      return;
    }

    setTableDrawerOpen(false);
  };

  const handleRemoveTable = (tableId) => {
    setTableActionError('');
    const result = deleteTable(tenantId, tableId);
    if (!result.ok) {
      setTableActionError(result.error);
      return;
    }
    setConfirmDeleteTableId(null);
  };

  const openBookTable = (preferredTableNum = '') => {
    setBookingFormError('');
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const chosenTable =
      preferredTableNum !== '' && preferredTableNum !== null && preferredTableNum !== undefined
        ? Number(preferredTableNum)
        : tables[0]?.number || '';
    const matched = tables.find((t) => Number(t.number) === Number(chosenTable));
    setBookingForm({
      customerName: '',
      phone: '',
      email: '',
      date: localToday,
      timeSlot: '07:00 PM',
      guests: matched ? Number(matched.seats) || 2 : 2,
      preferredTable: chosenTable,
      reserveTableNow: true,
      notes: '',
    });
    setNewBookingDrawerOpen(true);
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
    if (Number.isNaN(guestsNum) || guestsNum < 1 || guestsNum > 50) {
      setBookingFormError('Number of guests must be between 1 and 50.');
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
      preferredTable: tables[0]?.number || '',
      reserveTableNow: true,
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
    const fullUrl = `${window.location.origin}/${tenantId}/table/${tableNumber}`;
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
        <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:max-h-screen w-72 shrink-0 flex-col bg-[#2C1A10] text-amber-50 border-r border-[#462919] overflow-hidden">
          {/* Cafe Brand Header */}
          <div className="shrink-0 p-5 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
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
          </div>

          <nav
            aria-label="Cafe Admin Navigation"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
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

          <div className="shrink-0 p-5 border-t border-white/10 space-y-2.5">
            <Link
              to={`/${tenantId}`}
              className="w-full flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10 transition"
            >
              <span>Open Cafe Website</span>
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
                to={`/${tenantId}`}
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
              <div className="relative z-10 w-72 max-w-[85vw] bg-[#2C1A10] text-amber-50 flex flex-col h-full max-h-screen overflow-hidden">
                <div className="shrink-0 p-5 pb-4 border-b border-white/10 flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold truncate">{cafe.name}</span>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav
                  aria-label="Mobile Cafe Admin Navigation"
                  className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-1"
                >
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setMobileMenuOpen(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                          activeTab === tab.id
                            ? 'bg-amber-500 text-[#2C1A10] font-semibold'
                            : 'text-amber-100 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <div className="shrink-0 space-y-2 p-4 border-t border-white/10">
                  <Link
                    to={`/${tenantId}`}
                    className="block rounded-xl bg-white/10 px-3 py-2 text-center text-xs font-semibold"
                  >
                    Open Cafe Website
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-950/60 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-900/70 transition"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log Out
                  </button>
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
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#3B2314]">
                      {openTablesCount} Open · {occupiedTablesCount} Busy
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {reservedTablesCount} Reserved · {tables.length} Total Tables (Live with Staff)
                    </p>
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

                {/* Live Tables Floor */}
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Live Table Floor ({tables.length} {tables.length === 1 ? 'Table' : 'Tables'})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add, update, or remove tables, map waiters, and link customer table bookings.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('tables')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <LayoutGrid className="h-4 w-4" />
                        Manage All Tables
                      </button>
                      <button
                        type="button"
                        onClick={() => openBookTable()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 transition"
                      >
                        <CalendarDays className="h-4 w-4" />
                        Book / Reserve Table
                      </button>
                      <button
                        type="button"
                        onClick={openAddTable}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
                      >
                        <Plus className="h-4 w-4" />
                        Add Table
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="rounded-xl bg-[#3B2314] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                      >
                        Open Billing Counter
                      </button>
                    </div>
                  </div>

                  {tableActionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center justify-between gap-3"
                    >
                      <span>{tableActionError}</span>
                      <button
                        type="button"
                        onClick={() => setTableActionError('')}
                        className="font-semibold underline shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {tables.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-amber-300 bg-[#FFFDF9] p-8 text-center space-y-3">
                      <p className="text-sm font-semibold text-[#3B2314]">
                        No dining tables configured yet.
                      </p>
                      <button
                        type="button"
                        onClick={openAddTable}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                      >
                        <Plus className="h-4 w-4" />
                        Add First Table
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {tables.map((table) => {
                        const activeOrder = orders.find(
                          (o) =>
                            Number(o.tableNumber) === Number(table.number) &&
                            (o.paymentStatus === 'Unpaid' || o.status !== 'Served')
                        );
                        const linkedBooking = bookings.find(
                          (b) =>
                            Number(b.preferredTable) === Number(table.number) &&
                            (b.status === 'Confirmed' || b.status === 'Pending' || b.status === 'Seated')
                        );
                        const mappedStaffNames = staffList
                          .filter(
                            (s) =>
                              s.id === table.assignedStaffId ||
                              (s.assignedTables || []).map(Number).includes(Number(table.number))
                          )
                          .map((s) => s.name);
                        const isConfirmingDelete = confirmDeleteTableId === table.id;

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

                            <div className="text-xs text-slate-600 space-y-1.5">
                              <p className="truncate">
                                <span className="font-medium text-slate-700">Waiter:</span>{' '}
                                {mappedStaffNames.length > 0
                                  ? mappedStaffNames.join(', ')
                                  : 'Any Staff'}
                              </p>
                              {linkedBooking ? (
                                <button
                                  type="button"
                                  onClick={() => setInspectedBookingId(linkedBooking.id)}
                                  className="w-full text-left rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-950 hover:bg-amber-100 transition truncate"
                                >
                                  Booked: {linkedBooking.customerName} ({linkedBooking.timeSlot})
                                </button>
                              ) : (
                                <p className="text-[11px] text-slate-400">No table booking mapped</p>
                              )}
                              {activeOrder ? (
                                <p className="font-semibold text-amber-900">
                                  Open Bill: {formatRupees(activeOrder.total)} ({activeOrder.status})
                                </p>
                              ) : (
                                <p className="text-slate-400">No unpaid table order</p>
                              )}
                            </div>

                            <div className="space-y-2 pt-2 border-t border-amber-100">
                              <div className="grid grid-cols-3 gap-1">
                                {[
                                  { value: 'Available', label: 'Open' },
                                  { value: 'Occupied', label: 'Occupied' },
                                  { value: 'Reserved', label: 'Reserved' },
                                ].map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateTableStatus(tenantId, table.number, opt.value)}
                                    className={`rounded-lg border py-1 text-[11px] font-semibold transition ${
                                      table.status === opt.value
                                        ? opt.value === 'Available'
                                          ? 'border-emerald-700 bg-emerald-700 text-white'
                                          : opt.value === 'Occupied'
                                            ? 'border-amber-700 bg-amber-700 text-white'
                                            : 'border-sky-700 bg-sky-700 text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {activeOrder && (
                                  <button
                                    type="button"
                                    onClick={() => setInspectedOrderId(activeOrder.id)}
                                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                                  >
                                    Inspect Order
                                  </button>
                                )}
                                {!linkedBooking && (
                                  <button
                                    type="button"
                                    onClick={() => openBookTable(table.number)}
                                    className="flex-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-900 hover:bg-sky-100"
                                  >
                                    Book Table
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditTable(table)}
                                  aria-label={`Edit ${table.label}`}
                                  className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteTableId(isConfirmingDelete ? null : table.id)
                                  }
                                  aria-label={`Remove ${table.label}`}
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {isConfirmingDelete && (
                                <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px]">
                                  <span className="font-semibold text-rose-800">Remove {table.label}?</span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTable(table.id)}
                                      className="rounded bg-rose-700 px-2 py-0.5 font-semibold text-white hover:bg-rose-800"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTableId(null)}
                                      className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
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

            {activeTab === 'tables' && (
              <div className="space-y-6">
                {/* Connected Live Floor Summary & Filter Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { key: 'All', label: 'All Cafe Tables', count: tables.length, tone: 'border-amber-200 bg-white text-[#3B2314]' },
                    { key: 'Available', label: 'Open Tables', count: openTablesCount, tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-900' },
                    { key: 'Occupied', label: 'Occupied Tables', count: occupiedTablesCount, tone: 'border-amber-300 bg-amber-50 text-amber-950' },
                    { key: 'Reserved', label: 'Reserved Tables', count: reservedTablesCount, tone: 'border-sky-200 bg-sky-50/70 text-sky-900' },
                  ].map((pill) => {
                    const isSelected = tableStatusFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        onClick={() => setTableStatusFilter(pill.key)}
                        className={`rounded-2xl border p-4 text-left transition ${pill.tone} ${
                          isSelected ? 'ring-2 ring-[#3B2314]/60 shadow-sm' : 'hover:border-amber-400'
                        }`}
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                          {pill.label}
                        </p>
                        <p className="mt-1.5 font-display text-2xl font-bold">{pill.count}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Full Table Management Panel */}
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Table Management ({filteredTables.length} of {tables.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add, update, or remove tables anytime, map waiters, reserve or open tables, and connect bookings live with Staff Portal.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={tableSearch}
                          onChange={(e) => setTableSearch(e.target.value)}
                          placeholder="Search table, zone, waiter..."
                          className="rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={openAddSeating}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
                      >
                        <Armchair className="h-4 w-4" />
                        + Add Seating
                      </button>
                      <button
                        type="button"
                        onClick={() => openBookTable()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 transition"
                      >
                        <CalendarDays className="h-4 w-4" />
                        Add Table Booking
                      </button>
                      <button
                        type="button"
                        onClick={openAddTable}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B] transition"
                      >
                        <Plus className="h-4 w-4" />
                        Add New Table
                      </button>
                    </div>
                  </div>

                  {/* Live Seating Arrangement Filter Pills mapped to Table Management */}
                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-100 bg-[#FAF6F1] p-3">
                    <button
                      type="button"
                      onClick={() => setTableZoneFilter('All')}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        tableZoneFilter === 'All'
                          ? 'bg-[#3B2314] text-white'
                          : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
                      }`}
                    >
                      All Seating ({tables.length})
                    </button>
                    {cafeSeatingZones.map((zoneObj) => {
                      const count = tables.filter((t) => t.zone === zoneObj.name).length;
                      const active = tableZoneFilter === zoneObj.name;
                      return (
                        <button
                          key={zoneObj.id}
                          type="button"
                          onClick={() => setTableZoneFilter(zoneObj.name)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'bg-[#3B2314] text-white'
                              : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
                          }`}
                        >
                          <span>
                            {zoneObj.name} ({count})
                          </span>
                          {zoneObj.seatingType && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                active ? 'bg-amber-500 text-[#2C1A10]' : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {zoneObj.seatingType}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setActiveTab('seating')}
                      className="ml-auto text-xs font-semibold text-amber-900 hover:underline px-2"
                    >
                      Manage Seating →
                    </button>
                  </div>

                  {tableActionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center justify-between gap-3"
                    >
                      <span>{tableActionError}</span>
                      <button
                        type="button"
                        onClick={() => setTableActionError('')}
                        className="font-semibold underline shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {filteredTables.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-amber-300 bg-[#FFFDF9] p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-[#3B2314]">
                        No tables match your current search or filter.
                      </p>
                      <div className="flex justify-center gap-2">
                        {tableStatusFilter !== 'All' && (
                          <button
                            type="button"
                            onClick={() => setTableStatusFilter('All')}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                          >
                            Show All Tables
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={openAddTable}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Plus className="h-4 w-4" />
                          Add New Table
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredTables.map((table) => {
                        const activeOrder = orders.find(
                          (o) =>
                            Number(o.tableNumber) === Number(table.number) &&
                            (o.paymentStatus === 'Unpaid' || o.status !== 'Served')
                        );
                        const linkedBooking = bookings.find(
                          (b) =>
                            Number(b.preferredTable) === Number(table.number) &&
                            (b.status === 'Confirmed' || b.status === 'Pending' || b.status === 'Seated')
                        );
                        const isConfirmingDelete = confirmDeleteTableId === table.id;

                        return (
                          <div
                            key={table.id}
                            className="rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-display text-base font-bold text-[#3B2314]">
                                  {table.label}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Table #{table.number} · {table.seats} Seats · {table.zone}
                                </p>
                              </div>
                              <PlainStatusBadge label={table.status} />
                            </div>

                            {/* Quick 1-click Open / Occupied / Reserved controls */}
                            <div className="space-y-1.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Table Status (Live Sync)
                              </p>
                              <div className="grid grid-cols-3 gap-1.5">
                                {[
                                  { value: 'Available', label: 'Open' },
                                  { value: 'Occupied', label: 'Occupied' },
                                  { value: 'Reserved', label: 'Reserved' },
                                ].map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateTableStatus(tenantId, table.number, opt.value)}
                                    className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                                      table.status === opt.value
                                        ? opt.value === 'Available'
                                          ? 'border-emerald-700 bg-emerald-700 text-white'
                                          : opt.value === 'Occupied'
                                            ? 'border-amber-700 bg-amber-700 text-white'
                                            : 'border-sky-700 bg-sky-700 text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Inline Seating Arrangement Mapping */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`table-seating-${table.id}`}
                                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                              >
                                Seating Arrangement
                              </label>
                              <select
                                id={`table-seating-${table.id}`}
                                value={table.zone}
                                onChange={(e) =>
                                  upsertTable(tenantId, {
                                    ...table,
                                    zone: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-[#3B2314] focus:border-amber-600 focus:outline-none"
                              >
                                {(cafeSeatingZones.some((z) => z.name === table.zone)
                                  ? cafeSeatingZones
                                  : [{ id: table.zone, name: table.zone }, ...cafeSeatingZones]
                                ).map((z) => (
                                  <option key={z.id} value={z.name}>
                                    {z.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Inline Waiter Mapping */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`table-waiter-${table.id}`}
                                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                              >
                                Assigned Waiter / Staff
                              </label>
                              <select
                                id={`table-waiter-${table.id}`}
                                value={table.assignedStaffId || ''}
                                onChange={(e) =>
                                  upsertTable(tenantId, {
                                    ...table,
                                    assignedStaffId: e.target.value || null,
                                  })
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-600 focus:outline-none"
                              >
                                <option value="">Unassigned (Any Staff)</option>
                                {staffList
                                  .filter((s) => s.active !== false)
                                  .map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name} ({s.role})
                                    </option>
                                  ))}
                              </select>
                            </div>

                            {/* Linked Booking & Active Bill */}
                            <div className="space-y-1.5 text-xs">
                              {linkedBooking ? (
                                <button
                                  type="button"
                                  onClick={() => setInspectedBookingId(linkedBooking.id)}
                                  className="w-full text-left rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-950 hover:bg-sky-100 transition"
                                >
                                  Booking: <strong>{linkedBooking.customerName}</strong> ·{' '}
                                  {linkedBooking.timeSlot} ({linkedBooking.status})
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openBookTable(table.number)}
                                  className="w-full rounded-xl border border-dashed border-sky-300 bg-sky-50/40 px-3 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-50 transition"
                                >
                                  + Book / Reserve {table.label}
                                </button>
                              )}

                              {activeOrder && (
                                <button
                                  type="button"
                                  onClick={() => setInspectedOrderId(activeOrder.id)}
                                  className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition text-left"
                                >
                                  Active Bill: {formatRupees(activeOrder.total)} ({activeOrder.status})
                                </button>
                              )}
                            </div>

                            {/* Edit / Delete anytime */}
                            <div className="space-y-2 border-t border-amber-100 pt-2.5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditTable(table)}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit Table
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteTableId(isConfirmingDelete ? null : table.id)
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>

                              {isConfirmingDelete && (
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                                  <span className="font-semibold text-rose-800">
                                    Delete {table.label} permanently?
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTable(table.id)}
                                      className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white hover:bg-rose-800"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTableId(null)}
                                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'seating' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Seating Arrangements ({cafeSeatingZones.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Create custom seating sections, set chairs / number of guests per table, update or delete them, and sync mapped tables directly.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={seatingSearch}
                          onChange={(e) => setSeatingSearch(e.target.value)}
                          placeholder="Search seating zones or types..."
                          className="rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('tables')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutGrid className="h-4 w-4" />
                        Open Table Management
                      </button>
                      <button
                        type="button"
                        onClick={openAddSeating}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                      >
                        <Plus className="h-4 w-4" />
                        Add Seating
                      </button>
                    </div>
                  </div>

                  {seatingSyncNotice && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3">
                      <span>{seatingSyncNotice}</span>
                      <button
                        type="button"
                        onClick={() => setSeatingSyncNotice('')}
                        className="font-semibold underline shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {seatingActionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center justify-between gap-3"
                    >
                      <span>{seatingActionError}</span>
                      <button
                        type="button"
                        onClick={() => setSeatingActionError('')}
                        className="font-semibold underline shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredSeatingZones.map((zoneObj) => {
                      const mappedTables = tables.filter((t) => t.zone === zoneObj.name);
                      const totalSeats = mappedTables.reduce((sum, t) => sum + (Number(t.seats) || 0), 0);
                      const zoneChairs = Math.max(1, Number(zoneObj.chairsCount) || 4);
                      const isConfirmingDelete = confirmDeleteSeatingId === zoneObj.id;

                      return (
                        <div
                          key={zoneObj.id}
                          className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition ${
                            zoneObj.active !== false
                              ? 'border-amber-200/80 bg-[#FFFDF9]'
                              : 'border-slate-200 bg-slate-50 opacity-80'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <h4 className="font-display text-base font-bold text-[#3B2314]">
                                  {zoneObj.name}
                                </h4>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                      zoneObj.seatingType === 'VIP / Private'
                                        ? 'border-amber-300 bg-amber-100 text-amber-950'
                                        : zoneObj.seatingType === 'Outdoor'
                                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                          : zoneObj.seatingType === 'Window'
                                            ? 'border-sky-200 bg-sky-50 text-sky-900'
                                            : 'border-slate-200 bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {zoneObj.seatingType || 'Indoor'}
                                  </span>
                                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                                    {zoneChairs} {zoneChairs === 1 ? 'Chair / Guest' : 'Chairs / Guests'}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                      zoneObj.active !== false
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                        : 'border-slate-300 bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {zoneObj.active !== false ? 'Active Floor' : 'Hidden'}
                                  </span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="inline-block rounded-xl bg-[#3B2314] px-2.5 py-1 text-xs font-bold text-white">
                                  {mappedTables.length} {mappedTables.length === 1 ? 'Table' : 'Tables'}
                                </span>
                                <p className="mt-1 text-[11px] font-medium text-slate-500">
                                  {totalSeats} Total Guest Seats
                                </p>
                              </div>
                            </div>

                            {zoneObj.description && (
                              <p className="text-xs text-slate-600">{zoneObj.description}</p>
                            )}

                            <div className="rounded-xl border border-amber-200/80 bg-[#FAF6F1] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                                  Chairs / No. of Guests
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Default guests per table
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustZoneChairs(zoneObj, -1)}
                                  disabled={zoneChairs <= 1}
                                  title="Decrease chairs / guests"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-[68px] text-center rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs font-bold text-[#3B2314]">
                                  {zoneChairs} {zoneChairs === 1 ? 'Guest' : 'Guests'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustZoneChairs(zoneObj, 1)}
                                  disabled={zoneChairs >= 50}
                                  title="Increase chairs / guests"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                                {mappedTables.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleSyncChairsToTables(zoneObj)}
                                    className="rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-200 transition"
                                  >
                                    Apply to Tables
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Mapped Dining Tables
                              </p>
                              {mappedTables.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {mappedTables.map((tbl) => (
                                    <span
                                      key={tbl.id}
                                      className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                                    >
                                      {tbl.label} ({tbl.seats} {tbl.seats === 1 ? 'Guest' : 'Guests'})
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400">
                                  No tables mapped yet — click Edit &amp; Map Tables to assign tables.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 border-t border-amber-100 pt-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditSeating(zoneObj)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit &amp; Map Tables
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteSeatingId(isConfirmingDelete ? null : zoneObj.id)
                                }
                                className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>

                            {isConfirmingDelete && (
                              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs space-y-2">
                                <p className="font-semibold text-rose-800">
                                  Delete &quot;{zoneObj.name}&quot;?
                                  {mappedTables.length > 0
                                    ? ` (${mappedTables.length} tables move to fallback seating)`
                                    : ''}
                                </p>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSeating(zoneObj.id)}
                                    className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white hover:bg-rose-800"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSeatingId(null)}
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {filteredSeatingZones.length === 0 && (
                      <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-[#FFFDF9] p-10 text-center space-y-2">
                        <p className="text-sm font-semibold text-[#3B2314]">
                          No seating arrangements matched your search.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Active &amp; Completed Orders Queue
                      </h3>
                      <p className="text-xs text-slate-500">
                        Filter orders by payment status, update kitchen status, settle bills, or inspect details and receipts.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FAF6F1] p-1 border border-amber-200">
                      {[
                        { key: 'All', label: `All (${orders.length})` },
                        { key: 'Unpaid', label: `Unpaid (${unpaidOrders.length} · ${formatRupees(unpaidTotal)})` },
                        { key: 'Paid', label: `Paid (${paidOrders.length} · ${formatRupees(dailyRevenue)})` },
                      ].map((tabOpt) => (
                        <button
                          key={tabOpt.key}
                          type="button"
                          onClick={() => setOrderPaymentFilter(tabOpt.key)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            orderPaymentFilter === tabOpt.key
                              ? 'bg-[#3B2314] text-white'
                              : 'text-[#3B2314] hover:bg-amber-100'
                          }`}
                        >
                          {tabOpt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                        <tr>
                          <th className="px-3 py-3">Order &amp; Time</th>
                          <th className="px-3 py-3">Table / Guest</th>
                          <th className="px-3 py-3">Ordered Items</th>
                          <th className="px-3 py-3">Total</th>
                          <th className="px-3 py-3">Kitchen Status</th>
                          <th className="px-3 py-3">Payment</th>
                          <th className="px-3 py-3 text-right">Billing Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedQueueOrders.map((ord) => {
                          const matchedPayment = payments.find((p) => p.orderId === ord.id);
                          const orderDateLabel = formatShortDate(ord.createdAt);
                          const orderTimeLabel = formatShortTime(ord.createdAt);
                          return (
                            <tr key={ord.id} className="hover:bg-amber-50/40">
                              <td className="px-3 py-3 font-semibold text-[#3B2314]">
                                {ord.orderNumber}
                                <span className="block text-[11px] font-normal text-slate-500 whitespace-nowrap">
                                  {orderDateLabel
                                    ? `${orderDateLabel} · ${orderTimeLabel}`
                                    : orderTimeLabel}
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
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  {ord.paymentStatus === 'Paid' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReceiptPayment(matchedPayment || buildFallbackReceipt(ord))
                                      }
                                      className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                                    >
                                      Receipt
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setInspectedOrderId(ord.id)}
                                    className="rounded-xl bg-[#3B2314] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#52301B]"
                                  >
                                    {ord.paymentStatus === 'Paid' ? 'Details' : 'Bill & Pay'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredQueueOrders.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                              No matching {orderPaymentFilter.toLowerCase()} orders found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {filteredQueueOrders.length > 0 && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-amber-100 pt-4">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>
                          Showing{' '}
                          <strong className="text-[#3B2314]">{orderStartIndex + 1}</strong>
                          {'–'}
                          <strong className="text-[#3B2314]">
                            {Math.min(
                              orderStartIndex + orderPageSize,
                              filteredQueueOrders.length
                            )}
                          </strong>{' '}
                          of{' '}
                          <strong className="text-[#3B2314]">
                            {filteredQueueOrders.length}
                          </strong>{' '}
                          {filteredQueueOrders.length === 1 ? 'order' : 'orders'}
                        </span>
                        <label className="inline-flex items-center gap-1.5">
                          <span className="text-slate-500">Rows per page:</span>
                          <select
                            aria-label="Orders per page"
                            value={orderPageSize}
                            onChange={(e) => setOrderPageSize(Number(e.target.value))}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#3B2314]"
                          >
                            {[5, 10, 20, 50].map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                          disabled={safeOrderPage <= 1}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Previous
                        </button>

                        {orderPageNumbers.map((pageItem) =>
                          typeof pageItem === 'number' ? (
                            <button
                              key={pageItem}
                              type="button"
                              onClick={() => setOrderPage(pageItem)}
                              aria-current={safeOrderPage === pageItem ? 'page' : undefined}
                              className={`min-w-[32px] rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                                safeOrderPage === pageItem
                                  ? 'bg-[#3B2314] text-white'
                                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-amber-50'
                              }`}
                            >
                              {pageItem}
                            </button>
                          ) : (
                            <span
                              key={pageItem}
                              className="px-1.5 text-xs font-semibold text-slate-400"
                            >
                              ...
                            </span>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setOrderPage((p) => Math.min(totalOrderPages, p + 1))
                          }
                          disabled={safeOrderPage >= totalOrderPages}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Next
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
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
                    categories={cafeCategories}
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
                    onClick={() => openBookTable()}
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
                        <th className="px-3 py-3">Table &amp; Waiter</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3 text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.map((b) => {
                        const matchedTable = tables.find(
                          (t) => Number(t.number) === Number(b.preferredTable)
                        );
                        const mappedWaiters = b.preferredTable
                          ? staffList
                              .filter(
                                (s) =>
                                  (matchedTable && s.id === matchedTable.assignedStaffId) ||
                                  (s.assignedTables || []).map(Number).includes(Number(b.preferredTable))
                              )
                              .map((s) => s.name)
                          : [];

                        return (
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
                              <p className="font-medium text-slate-900">
                                {b.preferredTable ? matchedTable?.label || `Table ${b.preferredTable}` : 'Any Available'}
                              </p>
                              {mappedWaiters.length > 0 && (
                                <p className="text-[11px] text-amber-800">
                                  Waiter: {mappedWaiters.join(', ')}
                                </p>
                              )}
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
                        );
                      })}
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
                      Add or update dishes, assign them to categories, prices in ₹, and stock availability.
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
                      {cafeCategories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={openAddCategory}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      <Layers className="h-4 w-4" />
                      + Add Category
                    </button>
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

                {/* Live Category Pills mapped to Menu */}
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-100 bg-[#FAF6F1] p-3">
                  <button
                    type="button"
                    onClick={() => setMenuCategoryFilter('All')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      menuCategoryFilter === 'All'
                        ? 'bg-[#3B2314] text-white'
                        : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
                    }`}
                  >
                    All ({menu.length})
                  </button>
                  {cafeCategories.map((cat) => {
                    const count = menu.filter((m) => m.category === cat.name).length;
                    const active = menuCategoryFilter === cat.name;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setMenuCategoryFilter(cat.name)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#3B2314] text-white'
                            : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
                        }`}
                      >
                        <span>
                          {cat.name} ({count})
                        </span>
                        {cat.tag && cat.tag !== 'Standard' && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                              active ? 'bg-amber-500 text-[#2C1A10]' : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {cat.tag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setActiveTab('categories')}
                    className="ml-auto text-xs font-semibold text-amber-900 hover:underline px-2"
                  >
                    Manage Categories →
                  </button>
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
                        <div className="pt-1">
                          <label className="sr-only" htmlFor={`item-cat-${item.id}`}>
                            Map category for {item.name}
                          </label>
                          <select
                            id={`item-cat-${item.id}`}
                            value={item.category}
                            onChange={(e) =>
                              upsertMenuItem(tenantId, { ...item, category: e.target.value })
                            }
                            className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#3B2314] focus:border-amber-600 focus:outline-none"
                          >
                            {(cafeCategories.some((c) => c.name === item.category)
                              ? cafeCategories
                              : [{ id: item.category, name: item.category }, ...cafeCategories]
                            ).map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                Category: {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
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
                  {filteredMenu.length === 0 && (
                    <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-[#FFFDF9] p-10 text-center space-y-2">
                      <p className="text-sm font-semibold text-[#3B2314]">
                        No menu items in this category yet.
                      </p>
                      <button
                        type="button"
                        onClick={openAddMenu}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white"
                      >
                        <Plus className="h-4 w-4" />
                        Add Dish to {menuCategoryFilter === 'All' ? 'Menu' : menuCategoryFilter}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Menu Categories ({cafeCategories.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Create custom categories like Special Category or Cold Menu, update or remove categories, and map menu items directly.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          placeholder="Search categories or tags..."
                          className="rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('menu')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <UtensilsCrossed className="h-4 w-4" />
                        Open Menu Items
                      </button>
                      <button
                        type="button"
                        onClick={openAddCategory}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B]"
                      >
                        <Plus className="h-4 w-4" />
                        Add Category
                      </button>
                    </div>
                  </div>

                  {categoryActionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center justify-between gap-3"
                    >
                      <span>{categoryActionError}</span>
                      <button
                        type="button"
                        onClick={() => setCategoryActionError('')}
                        className="font-semibold underline shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredCategories.map((cat) => {
                      const mappedDishes = menu.filter((m) => m.category === cat.name);
                      const isConfirmingDelete = confirmDeleteCategoryId === cat.id;

                      return (
                        <div
                          key={cat.id}
                          className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition ${
                            cat.active !== false
                              ? 'border-amber-200/80 bg-[#FFFDF9]'
                              : 'border-slate-200 bg-slate-50 opacity-80'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <h4 className="font-display text-base font-bold text-[#3B2314]">
                                  {cat.name}
                                </h4>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                      cat.tag === 'Special Category' || cat.tag === 'Chef Recommended'
                                        ? 'border-amber-300 bg-amber-100 text-amber-950'
                                        : cat.tag === 'Cold Menu'
                                          ? 'border-sky-200 bg-sky-50 text-sky-900'
                                          : 'border-slate-200 bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {cat.tag || 'Standard'}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                      cat.active !== false
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                        : 'border-slate-300 bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {cat.active !== false ? 'Visible on Menu' : 'Hidden'}
                                  </span>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-xl bg-[#3B2314] px-2.5 py-1 text-xs font-bold text-white">
                                {mappedDishes.length} {mappedDishes.length === 1 ? 'Item' : 'Items'}
                              </span>
                            </div>

                            {cat.description && (
                              <p className="text-xs text-slate-600">{cat.description}</p>
                            )}

                            <div className="space-y-1.5 pt-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Mapped Menu Items
                              </p>
                              {mappedDishes.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {mappedDishes.slice(0, 5).map((dish) => (
                                    <span
                                      key={dish.id}
                                      className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                                    >
                                      {dish.name}
                                    </span>
                                  ))}
                                  {mappedDishes.length > 5 && (
                                    <span className="rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-950">
                                      +{mappedDishes.length - 5} more
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400">
                                  No dishes mapped yet — click Edit &amp; Map Menu to assign dishes.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 border-t border-amber-100 pt-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditCategory(cat)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit &amp; Map Menu
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteCategoryId(isConfirmingDelete ? null : cat.id)
                                }
                                className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>

                            {isConfirmingDelete && (
                              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs space-y-2">
                                <p className="font-semibold text-rose-800">
                                  Delete &quot;{cat.name}&quot;?
                                  {mappedDishes.length > 0
                                    ? ` (${mappedDishes.length} dishes move to fallback category)`
                                    : ''}
                                </p>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(cat.id)}
                                    className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white hover:bg-rose-800"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCategoryId(null)}
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {filteredCategories.length === 0 && (
                      <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-[#FFFDF9] p-10 text-center space-y-2">
                        <p className="text-sm font-semibold text-[#3B2314]">
                          No menu categories matched your search.
                        </p>
                      </div>
                    )}
                  </div>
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
                            : 'No tables assigned'}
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
                    Generate Table QR Links ({tables.length} {tables.length === 1 ? 'Table' : 'Tables'})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Each table link automatically locks orders to that specific table so guests can
                    order without signing in.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {tables.map((table) => {
                    const tablePath = `/${tenantId}/table/${table.number}`;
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
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                      Total Paid Revenue
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold text-emerald-950">
                      {formatRupees(dailyRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                      {paidOrders.length} Paid Bills · {payments.length} Receipts
                    </p>
                  </div>

                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                      Pending Unpaid Bills
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold text-rose-950">
                      {formatRupees(unpaidTotal)}
                    </p>
                    <p className="mt-1 text-xs text-rose-800">
                      {unpaidOrders.length} Unpaid Orders awaiting payment
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3B2314]">
                        Billing Management &amp; Payment History
                      </h3>
                      <p className="text-xs text-slate-500">
                        Switch any order between Paid and Unpaid, collect Cash / UPI / Card payments, and view or print receipts.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FAF6F1] p-1 border border-amber-200">
                      {[
                        { key: 'All', label: `All Bills (${orders.length})` },
                        { key: 'Unpaid', label: `Unpaid (${unpaidOrders.length})` },
                        { key: 'Paid', label: `Paid (${paidOrders.length})` },
                      ].map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setBillingFilter(opt.key)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            billingFilter === opt.key
                              ? 'bg-[#3B2314] text-white'
                              : 'text-[#3B2314] hover:bg-amber-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 bg-[#FAF6F1]">
                        <tr>
                          <th className="px-3 py-3">Order &amp; Receipt</th>
                          <th className="px-3 py-3">Table &amp; Customer</th>
                          <th className="px-3 py-3">Payment Status</th>
                          <th className="px-3 py-3">Payment Mode</th>
                          <th className="px-3 py-3">Amount</th>
                          <th className="px-3 py-3">Timestamp</th>
                          <th className="px-3 py-3 text-right">Billing Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredBillingOrders.map((ord) => {
                          const matchedPayment = payments.find((p) => p.orderId === ord.id);
                          const chosenMethod = rowPaymentMethod[ord.id] || 'UPI';
                          return (
                            <tr key={ord.id} className="hover:bg-amber-50/40">
                              <td className="px-3 py-3">
                                <p className="font-semibold text-[#3B2314]">{ord.orderNumber}</p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  {matchedPayment?.receiptNumber || 'Not settled yet'}
                                </p>
                              </td>
                              <td className="px-3 py-3">
                                <p className="font-medium text-slate-900">
                                  {ord.tableLabel} · {ord.customerName}
                                </p>
                                <p className="text-xs text-slate-500">{ord.source}</p>
                              </td>
                              <td className="px-3 py-3">
                                <PlainStatusBadge label={ord.paymentStatus} />
                              </td>
                              <td className="px-3 py-3">
                                {ord.paymentStatus === 'Paid' ? (
                                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                                    {ord.paymentMethod || matchedPayment?.method || 'UPI'}
                                  </span>
                                ) : (
                                  <select
                                    aria-label={`Payment method for ${ord.orderNumber}`}
                                    value={chosenMethod}
                                    onChange={(e) =>
                                      setRowPaymentMethod((prev) => ({
                                        ...prev,
                                        [ord.id]: e.target.value,
                                      }))
                                    }
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                                  >
                                    {PAYMENT_METHODS.map((m) => (
                                      <option key={m} value={m}>
                                        {m}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </td>
                              <td className="px-3 py-3 font-bold text-[#3B2314]">
                                {formatRupees(ord.total)}
                              </td>
                              <td className="px-3 py-3 text-xs text-slate-500">
                                {formatDateTime(matchedPayment?.paidAt || ord.createdAt)}
                              </td>
                              <td className="px-3 py-3 text-right">
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  {ord.paymentStatus !== 'Paid' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleQuickPayOrder(ord)}
                                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                    >
                                      Mark Paid
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setReceiptPayment(matchedPayment || buildFallbackReceipt(ord))
                                        }
                                        className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                                      >
                                        <Receipt className="h-3.5 w-3.5" />
                                        View Receipt
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => markOrderUnpaid(tenantId, ord.id)}
                                        className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                      >
                                        Mark Unpaid
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredBillingOrders.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                              No {billingFilter.toLowerCase()} bills found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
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
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const matchedPayment = payments.find((p) => p.orderId === inspectedOrder.id);
                    const targetReceipt = matchedPayment || buildFallbackReceipt(inspectedOrder);
                    setInspectedOrderId(null);
                    setReceiptPayment(targetReceipt);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B2314] py-2.5 text-sm font-semibold text-white hover:bg-[#52301B]"
                >
                  <Receipt className="h-4 w-4" />
                  Open Payment Receipt
                </button>
                <button
                  type="button"
                  onClick={() => markOrderUnpaid(tenantId, inspectedOrder.id)}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                >
                  Mark Order as Unpaid
                </button>
              </div>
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
                <span className="text-slate-500">Guests &amp; Table</span>
                <span className="font-semibold">
                  {inspectedBooking.guests} Guests ·{' '}
                  {inspectedBooking.preferredTable
                    ? `Table ${inspectedBooking.preferredTable}`
                    : 'Any Available'}
                </span>
              </div>
              {inspectedBooking.preferredTable && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned Waiter</span>
                  <span className="font-semibold text-amber-900">
                    {staffList
                      .filter((s) =>
                        (s.assignedTables || [])
                          .map(Number)
                          .includes(Number(inspectedBooking.preferredTable))
                      )
                      .map((s) => s.name)
                      .join(', ') || 'Any Staff'}
                  </span>
                </div>
              )}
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

            <div className="space-y-1.5">
              <label
                htmlFor="booking-assign-table-select"
                className="block text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                Map Booking to Table &amp; Waiter
              </label>
              <select
                id="booking-assign-table-select"
                value={inspectedBooking.preferredTable || ''}
                onChange={(e) =>
                  updateBookingAssignment(tenantId, inspectedBooking.id, {
                    preferredTable: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-amber-600 focus:outline-none"
              >
                <option value="">Any Available Table</option>
                {tables.map((t) => {
                  const waiter = staffList.find(
                    (s) =>
                      s.id === t.assignedStaffId ||
                      (s.assignedTables || []).map(Number).includes(Number(t.number))
                  );
                  return (
                    <option key={t.id} value={t.number}>
                      {t.label} ({t.seats} seats · {t.zone} · Waiter: {waiter?.name || 'Any Staff'})
                    </option>
                  );
                })}
              </select>
            </div>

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
              <label className="block text-xs font-semibold text-slate-700">Number of Guests</label>
              <input
                type="number"
                min={1}
                max={50}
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
                  setBookingForm((p) => ({
                    ...p,
                    preferredTable: e.target.value ? Number(e.target.value) : '',
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Any Available Table</option>
                {tables.map((t) => {
                  const waiter = staffList.find(
                    (s) =>
                      s.id === t.assignedStaffId ||
                      (s.assignedTables || []).map(Number).includes(Number(t.number))
                  );
                  return (
                    <option key={t.id} value={t.number}>
                      {t.label} ({t.seats} seats · {waiter?.name || 'Any Staff'})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(bookingForm.reserveTableNow)}
                onChange={(e) =>
                  setBookingForm((p) => ({ ...p, reserveTableNow: e.target.checked }))
                }
                className="accent-[#3B2314]"
              />
              Mark selected table as Reserved immediately
            </label>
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
                {(cafeCategories.some((c) => c.name === menuForm.category)
                  ? cafeCategories
                  : [{ id: menuForm.category, name: menuForm.category }, ...cafeCategories]
                ).map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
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
              {tables.length === 0 && (
                <p className="text-xs text-slate-500">
                  No tables configured yet. Add tables in Overview &amp; Tables first.
                </p>
              )}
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

      {/* Off-Canvas Drawer: Add / Edit Table */}
      <OffCanvasDrawer
        open={tableDrawerOpen}
        onClose={() => setTableDrawerOpen(false)}
        title={tableForm.id ? `Edit ${tableForm.label}` : 'Add New Table'}
        subtitle="Configure table seats, map assigned waiter, and link reservations"
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setTableDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="cafe-table-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              {tableForm.id ? 'Save Table' : 'Add Table'}
            </button>
          </div>
        }
      >
        <form id="cafe-table-form" noValidate onSubmit={handleSaveTable} className="space-y-4">
          {tableFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {tableFormError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Table Number *</label>
              <input
                type="number"
                min={1}
                max={99}
                required
                value={tableForm.number}
                onChange={(e) => {
                  const val = e.target.value;
                  setTableForm((p) => {
                    const prevAuto = `Table ${p.number}`;
                    const nextNum = Number(val) || '';
                    return {
                      ...p,
                      number: val === '' ? '' : Number(val),
                      label: !p.id && (!p.label || p.label === prevAuto)
                        ? nextNum
                          ? `Table ${nextNum}`
                          : ''
                        : p.label,
                    };
                  });
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Table Name *</label>
              <input
                type="text"
                required
                value={tableForm.label}
                onChange={(e) => setTableForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="e.g., Table 9 or VIP Booth"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Chairs / No. of Guests *
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setTableForm((p) => ({
                      ...p,
                      seats: Math.max(1, (Number(p.seats) || 1) - 1),
                    }))
                  }
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  title="Decrease chairs / guests"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={tableForm.seats}
                  onChange={(e) =>
                    setTableForm((p) => ({
                      ...p,
                      seats: e.target.value === '' ? '' : Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setTableForm((p) => ({
                      ...p,
                      seats: Math.min(50, (Number(p.seats) || 0) + 1),
                    }))
                  }
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  title="Increase chairs / guests"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Seating Arrangement *
              </label>
              <select
                value={tableForm.zone}
                onChange={(e) => {
                  const nextZoneName = e.target.value;
                  const matchedZone = cafeSeatingZones.find((z) => z.name === nextZoneName);
                  setTableForm((p) => ({
                    ...p,
                    zone: nextZoneName,
                    seats: !p.id && matchedZone?.chairsCount ? Number(matchedZone.chairsCount) : p.seats,
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {(cafeSeatingZones.some((z) => z.name === tableForm.zone)
                  ? cafeSeatingZones
                  : [{ id: tableForm.zone, name: tableForm.zone, chairsCount: tableForm.seats }, ...cafeSeatingZones]
                ).map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name} ({z.chairsCount || 4} Guests)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Table Status</label>
            <select
              value={tableForm.status}
              onChange={(e) => setTableForm((p) => ({ ...p, status: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="Available">Open (Available)</option>
              <option value="Occupied">Occupied</option>
              <option value="Reserved">Reserved</option>
            </select>
          </div>

          <div className="space-y-1 border-t border-slate-200 pt-3">
            <label className="block text-xs font-semibold text-slate-700">
              Map to Waiter / Staff Member
            </label>
            <select
              value={tableForm.assignedStaffId}
              onChange={(e) =>
                setTableForm((p) => ({ ...p, assignedStaffId: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">Unassigned (Any Staff)</option>
              {staffList
                .filter((s) => s.active !== false)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
            </select>
            <p className="text-[11px] text-slate-500">
              Automatically assigns this table in the selected waiter&apos;s Staff Portal.
            </p>
          </div>

          <div className="space-y-1 border-t border-slate-200 pt-3">
            <label className="block text-xs font-semibold text-slate-700">
              Map to Table Booking (Optional)
            </label>
            <select
              value={tableForm.linkedBookingId}
              onChange={(e) => {
                const nextId = e.target.value;
                setTableForm((p) => ({
                  ...p,
                  linkedBookingId: nextId,
                  status:
                    nextId && p.status === 'Available'
                      ? 'Reserved'
                      : !nextId && p.status === 'Reserved'
                        ? 'Available'
                        : p.status,
                }));
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">No reservation mapped</option>
              {bookings
                .filter(
                  (b) => b.status === 'Pending' || b.status === 'Confirmed' || b.status === 'Seated'
                )
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookingCode} · {b.customerName} ({b.date} {b.timeSlot} · {b.guests} guests
                    {b.preferredTable ? ` · Table ${b.preferredTable}` : ' · Any Table'})
                  </option>
                ))}
            </select>
            <p className="text-[11px] text-slate-500">
              Links an active customer reservation directly to this dining table.
            </p>
          </div>
        </form>
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Add / Edit Menu Category */}
      <OffCanvasDrawer
        open={categoryDrawerOpen}
        onClose={() => setCategoryDrawerOpen(false)}
        title={categoryForm.id ? `Edit Category: ${categoryForm.name}` : 'Create Menu Category'}
        subtitle="Set up Special, Cold, Seasonal, or custom categories and map menu dishes"
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCategoryDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="menu-category-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              {categoryForm.id ? 'Save Category' : 'Create Category'}
            </button>
          </div>
        }
      >
        <form id="menu-category-form" noValidate onSubmit={handleSaveCategory} className="space-y-4">
          {categoryFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {categoryFormError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Special Category or Cold Menu"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Category Highlight / Type
              </label>
              <select
                value={categoryForm.tag}
                onChange={(e) => setCategoryForm((p) => ({ ...p, tag: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {CATEGORY_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={categoryForm.description}
              onChange={(e) => setCategoryForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="e.g., Chilled drinks, cold brews, and seasonal favorites"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={categoryForm.active}
              onChange={(e) => setCategoryForm((p) => ({ ...p, active: e.target.checked }))}
              className="accent-[#3B2314]"
            />
            Show this category on Cafe Menu &amp; Ordering screens
          </label>

          <div className="border-t border-slate-200 pt-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Map Menu Dishes to This Category ({categoryForm.mappedItemIds.length} selected)
              </p>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setCategoryForm((p) => ({ ...p, mappedItemIds: menu.map((m) => m.id) }))
                  }
                  className="font-semibold text-amber-800 hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryForm((p) => ({ ...p, mappedItemIds: [] }))}
                  className="font-semibold text-slate-500 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={categoryItemSearch}
                onChange={(e) => setCategoryItemSearch(e.target.value)}
                placeholder="Search dishes to map..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {menu
                .filter((m) => {
                  const q = categoryItemSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    m.name.toLowerCase().includes(q) ||
                    String(m.category || '').toLowerCase().includes(q)
                  );
                })
                .map((item) => {
                  const checked = categoryForm.mappedItemIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                        checked
                          ? 'border-[#3B2314] bg-amber-50'
                          : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleCategoryDish(item.id)}
                          className="accent-[#3B2314] shrink-0"
                        />
                        <span className="font-semibold text-slate-900 truncate">{item.name}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {item.category} · {formatRupees(item.price)}
                      </span>
                    </label>
                  );
                })}
            </div>
          </div>
        </form>
      </OffCanvasDrawer>

      {/* Off-Canvas Drawer: Add / Edit Seating Arrangement */}
      <OffCanvasDrawer
        open={seatingDrawerOpen}
        onClose={() => setSeatingDrawerOpen(false)}
        title={seatingForm.id ? `Edit Seating: ${seatingForm.name}` : 'Create Seating Arrangement'}
        subtitle="Set up floor zones (VIP, Patio, Rooftop, Window) and map tables"
        headerTone="espresso"
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSeatingDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="seating-arrangement-form"
              className="rounded-xl bg-[#3B2314] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
            >
              {seatingForm.id ? 'Save Seating' : 'Create Seating'}
            </button>
          </div>
        }
      >
        <form
          id="seating-arrangement-form"
          noValidate
          onSubmit={handleSaveSeating}
          className="space-y-4"
        >
          {seatingFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {seatingFormError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Seating Name *
              </label>
              <input
                type="text"
                required
                value={seatingForm.name}
                onChange={(e) => setSeatingForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., VIP Lounge or Rooftop Deck"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Seating Style / Type
              </label>
              <select
                value={seatingForm.seatingType}
                onChange={(e) => setSeatingForm((p) => ({ ...p, seatingType: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {SEATING_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-[#FAF6F1] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                Chairs / Number of Guests (Per Table) *
              </label>
              <span className="text-[11px] font-medium text-slate-500">1 to 50 guests</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSeatingForm((p) => ({
                    ...p,
                    chairsCount: Math.max(1, (Number(p.chairsCount) || 1) - 1),
                  }))
                }
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                title="Decrease chairs / guests"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={seatingForm.chairsCount}
                onChange={(e) =>
                  setSeatingForm((p) => ({
                    ...p,
                    chairsCount: e.target.value === '' ? '' : Number(e.target.value),
                  }))
                }
                className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold text-[#3B2314]"
              />
              <button
                type="button"
                onClick={() =>
                  setSeatingForm((p) => ({
                    ...p,
                    chairsCount: Math.min(50, (Number(p.chairsCount) || 0) + 1),
                  }))
                }
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                title="Increase chairs / guests"
              >
                <Plus className="h-4 w-4" />
              </button>
              <div className="flex flex-wrap gap-1.5">
                {GUEST_CAPACITY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSeatingForm((p) => ({ ...p, chairsCount: preset }))}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      Number(seatingForm.chairsCount) === preset
                        ? 'border-[#3B2314] bg-[#3B2314] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(seatingForm.syncTableSeats)}
                onChange={(e) =>
                  setSeatingForm((p) => ({ ...p, syncTableSeats: e.target.checked }))
                }
                className="accent-[#3B2314]"
              />
              Update chairs / number of guests on all mapped tables to match (
              {Number(seatingForm.chairsCount) || 4} guests)
            </label>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={seatingForm.description}
              onChange={(e) => setSeatingForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="e.g., Quiet air-conditioned booths near barista bar"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={seatingForm.active}
              onChange={(e) => setSeatingForm((p) => ({ ...p, active: e.target.checked }))}
              className="accent-[#3B2314]"
            />
            Show as active floor seating section
          </label>

          <div className="border-t border-slate-200 pt-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Map Tables to This Seating ({seatingForm.mappedTableIds.length} selected)
              </p>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setSeatingForm((p) => ({ ...p, mappedTableIds: tables.map((t) => t.id) }))
                  }
                  className="font-semibold text-amber-800 hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSeatingForm((p) => ({ ...p, mappedTableIds: [] }))}
                  className="font-semibold text-slate-500 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={seatingTableSearch}
                onChange={(e) => setSeatingTableSearch(e.target.value)}
                placeholder="Search tables to map..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {tables
                .filter((t) => {
                  const q = seatingTableSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    String(t.label || '').toLowerCase().includes(q) ||
                    String(t.zone || '').toLowerCase().includes(q) ||
                    String(t.number).includes(q)
                  );
                })
                .map((tbl) => {
                  const checked = seatingForm.mappedTableIds.includes(tbl.id);
                  return (
                    <label
                      key={tbl.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                        checked
                          ? 'border-[#3B2314] bg-amber-50'
                          : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleSeatingTable(tbl.id)}
                          className="accent-[#3B2314] shrink-0"
                        />
                        <span className="font-semibold text-slate-900 truncate">
                          {tbl.label} ({tbl.seats} {tbl.seats === 1 ? 'Guest' : 'Guests'})
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {tbl.zone} · {tbl.status === 'Available' ? 'Open' : tbl.status}
                      </span>
                    </label>
                  );
                })}
            </div>
          </div>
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
