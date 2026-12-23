import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createInitialPlatformState,
  createStarterCategoriesForCafe,
  createStarterMenuForNewCafe,
  createStarterSeatingZonesForCafe,
  createStarterTablesForNewCafe,
  formatSeatingLabel,
} from '../data/demoData.js';
import { slugifyTenantId } from '../lib/currency.js';

const STATE_STORAGE_KEY = 'cafehub_platform_state_v1';
const SESSION_STORAGE_KEY = 'cafehub_session_v1';
const CHANNEL_NAME = 'cafehub_platform_sync_v1';

const CafePlatformContext = createContext(null);

function findMatchingCafe(cafes, tenantOrId) {
  const clean = String(tenantOrId || '').trim().toLowerCase();
  if (!clean) return null;
  return (
    cafes.find(
      (c) =>
        String(c.tenantId || '').trim().toLowerCase() === clean ||
        String(c.slug || '').trim().toLowerCase() === clean ||
        String(c.id || '').trim().toLowerCase() === clean
    ) || null
  );
}

function getStaffForCafe(staffByCafe, cafe) {
  if (!staffByCafe || !cafe) return [];
  const candidates = [
    staffByCafe[cafe.tenantId],
    cafe.slug ? staffByCafe[cafe.slug] : null,
    staffByCafe[cafe.id],
  ];
  for (const list of candidates) {
    if (Array.isArray(list) && list.length > 0) return list;
  }
  return Array.isArray(staffByCafe[cafe.tenantId]) ? staffByCafe[cafe.tenantId] : [];
}

function reconcilePlatformState(parsed) {
  const defaults = createInitialPlatformState();
  const nextStaffByCafe = { ...(parsed.staffByCafe || {}) };
  const nextCategoriesByCafe = { ...(parsed.categoriesByCafe || {}) };
  const nextSeatingZonesByCafe = { ...(parsed.seatingZonesByCafe || {}) };
  const nextTablesByCafe = { ...(parsed.tablesByCafe || {}) };

  for (const cafe of parsed.cafes) {
    const key = cafe.tenantId || cafe.id;
    const existing = getStaffForCafe(nextStaffByCafe, cafe);
    if (existing.length > 0) {
      nextStaffByCafe[key] = existing.map((member) => ({
        ...member,
        email: String(member.email || '').trim().toLowerCase(),
        password: String(member.password || '').trim(),
        assignedTables: Array.isArray(member.assignedTables)
          ? [...new Set(member.assignedTables.map(Number).filter((n) => n >= 1))].sort(
              (a, b) => a - b
            )
          : [],
        active: member.active ?? true,
      }));
    } else if (defaults.staffByCafe[key]) {
      nextStaffByCafe[key] = defaults.staffByCafe[key];
    } else {
      nextStaffByCafe[key] = [];
    }

    const existingCats = nextCategoriesByCafe[key];
    const baseCats =
      Array.isArray(existingCats) && existingCats.length > 0
        ? existingCats.map((c, idx) => ({
            id: c.id || `${key}-cat-${idx + 1}`,
            name: String(c.name || '').trim(),
            tag: String(c.tag || 'Standard').trim() || 'Standard',
            description: String(c.description || '').trim(),
            active: c.active ?? true,
          })).filter((c) => c.name)
        : createStarterCategoriesForCafe(key);

    const knownNames = new Set(baseCats.map((c) => c.name.toLowerCase()));
    const menuItems = (parsed.menuByCafe && parsed.menuByCafe[key]) || [];
    for (const item of menuItems) {
      const catName = String(item.category || '').trim();
      if (catName && !knownNames.has(catName.toLowerCase())) {
        knownNames.add(catName.toLowerCase());
        baseCats.push({
          id: `${key}-cat-${baseCats.length + 1}`,
          name: catName,
          tag: 'Standard',
          description: '',
          active: true,
        });
      }
    }
    nextCategoriesByCafe[key] = baseCats;

    const existingZones = nextSeatingZonesByCafe[key];
    const seenCounts = new Set();
    const baseZones = [];
    const rawZoneList =
      Array.isArray(existingZones) && existingZones.length > 0
        ? existingZones
        : createStarterSeatingZonesForCafe(key);

    for (let idx = 0; idx < rawZoneList.length; idx += 1) {
      const z = rawZoneList[idx];
      const count = Math.max(
        1,
        Math.min(
          50,
          Math.round(
            Number(z.chairsCount) ||
              (String(z.name || '').trim().toLowerCase() === 'window'
                ? 2
                : String(z.name || '').trim().toLowerCase() === 'lounge'
                  ? 6
                  : 4)
          )
        )
      );
      if (!seenCounts.has(count)) {
        seenCounts.add(count);
        baseZones.push({
          id: z.id || `${key}-zone-${baseZones.length + 1}`,
          name: formatSeatingLabel(count),
          chairsCount: count,
          active: true,
        });
      }
    }

    const cafeTables = nextTablesByCafe[key] || [];
    nextTablesByCafe[key] = cafeTables.map((tbl) => {
      const cleanSeats = Math.max(1, Math.min(50, Math.round(Number(tbl.seats) || 4)));
      if (!seenCounts.has(cleanSeats)) {
        seenCounts.add(cleanSeats);
        baseZones.push({
          id: `${key}-zone-${baseZones.length + 1}`,
          name: formatSeatingLabel(cleanSeats),
          chairsCount: cleanSeats,
          active: true,
        });
      }
      return {
        ...tbl,
        seats: cleanSeats,
        zone: formatSeatingLabel(cleanSeats),
      };
    });

    baseZones.sort((a, b) => a.chairsCount - b.chairsCount);
    nextSeatingZonesByCafe[key] = baseZones;
  }

  return {
    ...parsed,
    staffByCafe: nextStaffByCafe,
    categoriesByCafe: nextCategoriesByCafe,
    seatingZonesByCafe: nextSeatingZonesByCafe,
    tablesByCafe: nextTablesByCafe,
  };
}

function readStoredState() {
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialPlatformState();
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.cafes) || parsed.cafes.length === 0) {
      const seeded = createInitialPlatformState();
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return reconcilePlatformState(parsed);
  } catch {
    return createInitialPlatformState();
  }
}

function readStoredSession() {
  try {
    const tabRaw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (tabRaw) {
      const parsed = JSON.parse(tabRaw);
      return parsed && parsed.role ? parsed : null;
    }
    // Migrate a legacy localStorage session once into this tab without sharing across other tabs
    const legacyRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!legacyRaw) return null;
    const legacyParsed = JSON.parse(legacyRaw);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    if (legacyParsed && legacyParsed.role) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(legacyParsed));
      return legacyParsed;
    }
    return null;
  } catch {
    return null;
  }
}

function generateTxnId(method) {
  const randomDigits = Math.floor(100000 + Math.random() * 899999);
  if (method === 'UPI') return `UPI-${randomDigits}`;
  if (method === 'Card') return `CRD-${randomDigits}`;
  return `CSH-${randomDigits}`;
}

export function CafePlatformProvider({ children }) {
  const [state, setState] = useState(readStoredState);
  const [session, setSession] = useState(readStoredSession);

  const broadcastSync = useCallback((type) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage({ type, at: Date.now() });
        ch.close();
      }
    } catch {
      // Ignore if BroadcastChannel is unavailable
    }
  }, []);

  const commitState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(next));
          broadcastSync('STATE_UPDATED');
        } catch {
          // Ignore storage quota issues
        }
        return next;
      });
    },
    [broadcastSync]
  );

  // Keep auth session scoped per browser tab so Admin, Staff, and Super Admin tabs work simultaneously
  const commitSession = useCallback((nextSession) => {
    setSession(nextSession);
    try {
      if (nextSession) {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
      } else {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STATE_STORAGE_KEY) {
        setState(readStoredState());
      }
    };
    const handleFocusSync = () => {
      setState(readStoredState());
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleFocusSync();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleVisibility);

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (msg) => {
        if (msg?.data?.type === 'STATE_UPDATED') setState(readStoredState());
      };
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, []);

  // Unified email/password login for Cafe Admin (Manager) and Cafe Staff without Super Admin access
  const loginCafePortal = useCallback(
    (email, password) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const normalizedPassword = String(password || '').trim();
      if (!normalizedEmail || !normalizedPassword) {
        return { ok: false, error: 'Please enter both your email address and password.' };
      }

      // 1. Check Cafe Admin (Manager) credentials across all registered cafes
      const adminCandidates = state.cafes.filter(
        (c) => String(c.adminEmail || '').trim().toLowerCase() === normalizedEmail
      );
      for (const cafe of adminCandidates) {
        if (String(cafe.adminPassword || '').trim() === normalizedPassword) {
          if (cafe.status === 'Suspended') {
            return {
              ok: false,
              error: `${cafe.name} is currently suspended. Please contact platform support.`,
            };
          }
          const nextSession = {
            role: 'CAFE_ADMIN',
            name: cafe.adminName,
            email: cafe.adminEmail,
            tenantId: cafe.tenantId,
            impersonatedTenantId: null,
            loggedInAt: new Date().toISOString(),
          };
          commitSession(nextSession);
          return {
            ok: true,
            session: nextSession,
            redirectTo: `/${cafe.tenantId}/admin`,
          };
        }
      }

      // 2. Check Cafe Staff credentials across all registered cafes
      for (const cafe of state.cafes) {
        const staffList = getStaffForCafe(state.staffByCafe, cafe);
        const member = staffList.find(
          (s) =>
            String(s.email || '').trim().toLowerCase() === normalizedEmail &&
            String(s.password || '').trim() === normalizedPassword
        );
        if (member) {
          if (cafe.status === 'Suspended') {
            return { ok: false, error: `${cafe.name} is currently suspended.` };
          }
          if (member.active === false) {
            return { ok: false, error: 'This staff account is currently inactive.' };
          }
          const nextSession = {
            role: 'CAFE_STAFF',
            staffId: member.id,
            staffRoleTitle: member.role,
            name: member.name,
            email: member.email,
            assignedTables: member.assignedTables || [],
            tenantId: cafe.tenantId,
            impersonatedTenantId: null,
            loggedInAt: new Date().toISOString(),
          };
          commitSession(nextSession);
          return {
            ok: true,
            session: nextSession,
            redirectTo: `/${cafe.tenantId}/staff`,
          };
        }
      }

      return { ok: false, error: 'Incorrect email or password. Please check your credentials.' };
    },
    [state.cafes, state.staffByCafe, commitSession]
  );

  const loginSuperAdmin = useCallback(
    (email, password) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const normalizedPassword = String(password || '').trim();
      if (!normalizedEmail || !normalizedPassword) {
        return { ok: false, error: 'Please enter both your email address and password.' };
      }
      if (
        normalizedEmail !== String(state.superAdmin.email || '').trim().toLowerCase() ||
        normalizedPassword !== String(state.superAdmin.password || '').trim()
      ) {
        return { ok: false, error: 'Incorrect Super Admin email or password.' };
      }
      const nextSession = {
        role: 'SUPER_ADMIN',
        name: state.superAdmin.name,
        email: state.superAdmin.email,
        tenantId: null,
        impersonatedTenantId: null,
        loggedInAt: new Date().toISOString(),
      };
      commitSession(nextSession);
      return { ok: true, session: nextSession, redirectTo: '/superadmin/dashboard' };
    },
    [state.superAdmin, commitSession]
  );

  const loginCafeAdmin = useCallback(
    (tenantId, email, password) => {
      const cleanTenant = String(tenantId || '').trim().toLowerCase();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const normalizedPassword = String(password || '').trim();
      if (!cleanTenant) {
        return { ok: false, error: 'Please choose or enter a Cafe Tenant ID.' };
      }
      if (!normalizedEmail || !normalizedPassword) {
        return { ok: false, error: 'Please enter your manager email and password.' };
      }
      const cafe = findMatchingCafe(state.cafes, cleanTenant);
      if (!cafe) {
        return { ok: false, error: `No registered cafe found with ID "${cleanTenant}".` };
      }
      if (cafe.status === 'Suspended') {
        return {
          ok: false,
          error: `${cafe.name} is currently suspended. Please contact the platform administrator.`,
        };
      }
      if (
        normalizedEmail !== String(cafe.adminEmail || '').trim().toLowerCase() ||
        normalizedPassword !== String(cafe.adminPassword || '').trim()
      ) {
        return { ok: false, error: 'Incorrect manager email or password for this cafe.' };
      }
      const nextSession = {
        role: 'CAFE_ADMIN',
        name: cafe.adminName,
        email: cafe.adminEmail,
        tenantId: cafe.tenantId,
        impersonatedTenantId: null,
        loggedInAt: new Date().toISOString(),
      };
      commitSession(nextSession);
      return { ok: true, session: nextSession, redirectTo: `/${cafe.tenantId}/admin` };
    },
    [state.cafes, commitSession]
  );

  const loginCafeStaff = useCallback(
    (tenantId, email, password) => {
      const cleanTenant = String(tenantId || '').trim().toLowerCase();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const normalizedPassword = String(password || '').trim();
      if (!cleanTenant) {
        return { ok: false, error: 'Please select a cafe first.' };
      }
      if (!normalizedEmail || !normalizedPassword) {
        return { ok: false, error: 'Please enter your staff email and password.' };
      }
      const cafe = findMatchingCafe(state.cafes, cleanTenant);
      if (!cafe) {
        return { ok: false, error: `No registered cafe found with ID "${cleanTenant}".` };
      }
      if (cafe.status === 'Suspended') {
        return { ok: false, error: `${cafe.name} is currently suspended.` };
      }
      const staffList = getStaffForCafe(state.staffByCafe, cafe);
      const member = staffList.find(
        (s) => String(s.email || '').trim().toLowerCase() === normalizedEmail
      );
      if (!member || String(member.password || '').trim() !== normalizedPassword) {
        return { ok: false, error: 'Incorrect staff email or password for this cafe.' };
      }
      if (member.active === false) {
        return { ok: false, error: 'This staff account is currently inactive.' };
      }
      const nextSession = {
        role: 'CAFE_STAFF',
        staffId: member.id,
        staffRoleTitle: member.role,
        name: member.name,
        email: member.email,
        assignedTables: member.assignedTables || [],
        tenantId: cafe.tenantId,
        impersonatedTenantId: null,
        loggedInAt: new Date().toISOString(),
      };
      commitSession(nextSession);
      return { ok: true, session: nextSession, redirectTo: `/${cafe.tenantId}/staff` };
    },
    [state.cafes, state.staffByCafe, commitSession]
  );

  const logout = useCallback(() => {
    commitSession(null);
  }, [commitSession]);

  const impersonateCafe = useCallback(
    (tenantId) => {
      if (!session || session.role !== 'SUPER_ADMIN') return;
      commitSession({
        ...session,
        impersonatedTenantId: tenantId,
      });
    },
    [session, commitSession]
  );

  const exitImpersonation = useCallback(() => {
    if (!session || session.role !== 'SUPER_ADMIN') return;
    commitSession({
      ...session,
      impersonatedTenantId: null,
    });
  }, [session, commitSession]);

  const createCafe = useCallback(
    (payload) => {
      const cleanName = String(payload.name || '').trim();
      const baseSlug = slugifyTenantId(payload.tenantId || cleanName);
      const reservedSlugs = new Set([
        'superadmin',
        'super-admin',
        'login',
        'admin',
        'cafe',
        'assets',
        'api',
        'health',
      ]);
      if (!cleanName || !baseSlug) {
        return { ok: false, error: 'Cafe Name and Tenant ID are required.' };
      }
      if (reservedSlugs.has(baseSlug)) {
        return {
          ok: false,
          error: `"${baseSlug}" is a reserved route name. Please choose a different cafe name or Tenant ID.`,
        };
      }
      if (state.cafes.some((c) => c.tenantId === baseSlug)) {
        return { ok: false, error: `Tenant ID "${baseSlug}" already exists. Choose another.` };
      }
      const starterStaff = [
        {
          id: `${baseSlug}-staff-1`,
          name: payload.starterStaffName?.trim() || 'Floor Waiter',
          email: (payload.starterStaffEmail?.trim() || `waiter@${baseSlug.replace(/-/g, '')}.com`).toLowerCase(),
          password: payload.starterStaffPassword || 'staff123',
          role: 'Waiter',
          assignedTables: [1, 2, 3, 4],
          active: true,
        },
        {
          id: `${baseSlug}-staff-2`,
          name: 'Counter Cashier',
          email: `cashier@${baseSlug.replace(/-/g, '')}.com`,
          password: 'staff123',
          role: 'Cashier',
          assignedTables: [5, 6, 7, 8],
          active: true,
        },
      ];
      const newCafe = {
        id: baseSlug,
        tenantId: baseSlug,
        name: cleanName,
        city: String(payload.city || '').trim() || 'India',
        address: String(payload.address || '').trim() || `Main High Street, ${payload.city || 'India'}`,
        phone: String(payload.phone || '').trim() || '+91 98000 12000',
        tagline:
          String(payload.tagline || '').trim() ||
          'Handcrafted coffees, warm baked treats, and welcoming table hospitality.',
        story:
          String(payload.story || '').trim() ||
          `${cleanName} brings freshly roasted Indian coffee, spiced artisanal chai, and freshly made snacks together in a warm neighborhood space.`,
        openingHours: payload.openingHours || 'Mon–Sun · 8:00 AM to 11:00 PM',
        plan: payload.plan || 'Pro',
        status: payload.status || 'Active',
        monthlyRevenueBase: Number(payload.monthlyRevenueBase) || 95000,
        adminName: String(payload.adminName || '').trim() || `${cleanName} Manager`,
        adminEmail: String(payload.adminEmail || '').trim(),
        adminPassword: payload.adminPassword || 'cafe123',
        accentPrimary: '#3B2314',
        accentGold: '#C87A28',
        createdAt: new Date().toISOString(),
      };

      const starterCategories = createStarterCategoriesForCafe(baseSlug);
      const starterSeatingZones = createStarterSeatingZonesForCafe(baseSlug);
      const starterMenu = createStarterMenuForNewCafe(baseSlug, cleanName);
      const starterTables = createStarterTablesForNewCafe(
        baseSlug,
        starterStaff.map((s) => s.id)
      ).map((t) => ({
        ...t,
        assignedStaffId:
          starterStaff.find((s) => s.assignedTables.includes(t.number))?.id || t.assignedStaffId,
      }));

      commitState((prev) => ({
        ...prev,
        cafes: [newCafe, ...prev.cafes],
        categoriesByCafe: { ...prev.categoriesByCafe, [baseSlug]: starterCategories },
        seatingZonesByCafe: { ...prev.seatingZonesByCafe, [baseSlug]: starterSeatingZones },
        menuByCafe: { ...prev.menuByCafe, [baseSlug]: starterMenu },
        tablesByCafe: { ...prev.tablesByCafe, [baseSlug]: starterTables },
        staffByCafe: { ...prev.staffByCafe, [baseSlug]: starterStaff },
        ordersByCafe: { ...prev.ordersByCafe, [baseSlug]: [] },
        bookingsByCafe: { ...prev.bookingsByCafe, [baseSlug]: [] },
        paymentsByCafe: { ...prev.paymentsByCafe, [baseSlug]: [] },
      }));

      return { ok: true, cafe: newCafe };
    },
    [state.cafes, commitState]
  );

  const updateCafe = useCallback(
    (tenantId, updates) => {
      commitState((prev) => ({
        ...prev,
        cafes: prev.cafes.map((cafe) => {
          if (cafe.tenantId !== tenantId) return cafe;
          const cleanUpdates = { ...updates };
          if (!String(cleanUpdates.adminPassword || '').trim()) {
            delete cleanUpdates.adminPassword;
          } else {
            cleanUpdates.adminPassword = String(cleanUpdates.adminPassword).trim();
          }
          if (cleanUpdates.adminEmail) {
            cleanUpdates.adminEmail = String(cleanUpdates.adminEmail).trim().toLowerCase();
          }
          return { ...cafe, ...cleanUpdates };
        }),
      }));
    },
    [commitState]
  );

  const toggleCafeStatus = useCallback(
    (tenantId) => {
      commitState((prev) => ({
        ...prev,
        cafes: prev.cafes.map((cafe) => {
          if (cafe.tenantId !== tenantId) return cafe;
          const nextStatus = cafe.status === 'Suspended' ? 'Active' : 'Suspended';
          return { ...cafe, status: nextStatus };
        }),
      }));
    },
    [commitState]
  );

  const upsertMenuItem = useCallback(
    (tenantId, item) => {
      commitState((prev) => {
        const list = prev.menuByCafe[tenantId] || [];
        const exists = Boolean(item.id && list.some((m) => m.id === item.id));
        const nextItem = exists
          ? { ...list.find((m) => m.id === item.id), ...item, price: Number(item.price) }
          : {
              ...item,
              id: `${tenantId}-item-${Date.now()}`,
              itemCode: item.itemCode || `${tenantId.slice(0, 2).toUpperCase()}-${list.length + 101}`,
              price: Number(item.price),
              available: item.available ?? true,
              featured: item.featured ?? false,
              prepTimeMins: Number(item.prepTimeMins) || 6,
            };
        return {
          ...prev,
          menuByCafe: {
            ...prev.menuByCafe,
            [tenantId]: exists
              ? list.map((m) => (m.id === item.id ? nextItem : m))
              : [nextItem, ...list],
          },
        };
      });
    },
    [commitState]
  );

  const deleteMenuItem = useCallback(
    (tenantId, itemId) => {
      commitState((prev) => ({
        ...prev,
        menuByCafe: {
          ...prev.menuByCafe,
          [tenantId]: (prev.menuByCafe[tenantId] || []).filter((m) => m.id !== itemId),
        },
      }));
    },
    [commitState]
  );

  const toggleMenuItemAvailability = useCallback(
    (tenantId, itemId) => {
      commitState((prev) => ({
        ...prev,
        menuByCafe: {
          ...prev.menuByCafe,
          [tenantId]: (prev.menuByCafe[tenantId] || []).map((m) =>
            m.id === itemId ? { ...m, available: !m.available } : m
          ),
        },
      }));
    },
    [commitState]
  );

  const upsertMenuCategory = useCallback(
    (tenantId, categoryData) => {
      const cleanName = String(categoryData.name || '').trim();
      if (!cleanName) {
        return { ok: false, error: 'Category name is required.' };
      }

      const matchedCafe = findMatchingCafe(state.cafes, tenantId);
      const targetKey = matchedCafe?.tenantId || tenantId;
      const latest = state.categoriesByCafe?.[targetKey] ? state : readStoredState();
      const existingList = latest.categoriesByCafe?.[targetKey] || [];
      const duplicate = existingList.some(
        (c) =>
          c.id !== categoryData.id &&
          String(c.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Category "${cleanName}" already exists in this cafe.` };
      }

      let savedCategory = null;
      commitState((prev) => {
        const list = prev.categoriesByCafe?.[targetKey] || [];
        const existing = categoryData.id ? list.find((c) => c.id === categoryData.id) : null;
        const oldName = existing ? String(existing.name || '').trim() : null;

        savedCategory = existing
          ? {
              ...existing,
              name: cleanName,
              tag: String(categoryData.tag || 'Standard').trim() || 'Standard',
              description: String(categoryData.description || '').trim(),
              active: categoryData.active ?? true,
            }
          : {
              id: `${targetKey}-cat-${Date.now()}`,
              name: cleanName,
              tag: String(categoryData.tag || 'Standard').trim() || 'Standard',
              description: String(categoryData.description || '').trim(),
              active: categoryData.active ?? true,
            };

        const nextCategories = existing
          ? list.map((c) => (c.id === existing.id ? savedCategory : c))
          : [...list, savedCategory];

        let nextMenu = prev.menuByCafe?.[targetKey] || [];
        if (oldName && oldName !== cleanName) {
          nextMenu = nextMenu.map((item) =>
            item.category === oldName ? { ...item, category: cleanName } : item
          );
        }

        if (Array.isArray(categoryData.mappedItemIds)) {
          const mappedSet = new Set(categoryData.mappedItemIds);
          const fallbackCategory =
            nextCategories.find((c) => c.id !== savedCategory.id)?.name || cleanName;
          nextMenu = nextMenu.map((item) => {
            if (mappedSet.has(item.id)) {
              return { ...item, category: cleanName };
            }
            if (existing && item.category === cleanName && fallbackCategory !== cleanName) {
              return { ...item, category: fallbackCategory };
            }
            return item;
          });
        }

        return {
          ...prev,
          categoriesByCafe: {
            ...prev.categoriesByCafe,
            [targetKey]: nextCategories,
          },
          menuByCafe: {
            ...prev.menuByCafe,
            [targetKey]: nextMenu,
          },
        };
      });

      return { ok: true, category: savedCategory };
    },
    [state, commitState]
  );

  const deleteMenuCategory = useCallback(
    (tenantId, categoryId) => {
      const matchedCafe = findMatchingCafe(state.cafes, tenantId);
      const targetKey = matchedCafe?.tenantId || tenantId;
      const latest = state.categoriesByCafe?.[targetKey] ? state : readStoredState();
      const currentList = latest.categoriesByCafe?.[targetKey] || [];
      const target = currentList.find((c) => c.id === categoryId);
      if (!target) {
        return { ok: false, error: 'Category not found.' };
      }
      if (currentList.length <= 1) {
        return { ok: false, error: 'At least one menu category must remain.' };
      }

      const fallbackCategory = currentList.find((c) => c.id !== categoryId)?.name || '';
      commitState((prev) => {
        const list = prev.categoriesByCafe?.[targetKey] || [];
        const remaining = list.filter((c) => c.id !== categoryId);
        const fallback = remaining[0]?.name || fallbackCategory;
        const nextMenu = (prev.menuByCafe?.[targetKey] || []).map((item) =>
          item.category === target.name ? { ...item, category: fallback } : item
        );

        return {
          ...prev,
          categoriesByCafe: {
            ...prev.categoriesByCafe,
            [targetKey]: remaining,
          },
          menuByCafe: {
            ...prev.menuByCafe,
            [targetKey]: nextMenu,
          },
        };
      });

      return { ok: true };
    },
    [state, commitState]
  );

  const upsertSeatingArrangement = useCallback(
    (tenantId, zoneData) => {
      const parsedChairs = Number(zoneData.chairsCount);
      if (!Number.isInteger(parsedChairs) || parsedChairs < 1 || parsedChairs > 50) {
        return {
          ok: false,
          error: 'Number of guests / chairs must be a whole number between 1 and 50.',
        };
      }
      const cleanChairs = parsedChairs;
      const cleanName = formatSeatingLabel(cleanChairs);

      const matchedCafe = findMatchingCafe(state.cafes, tenantId);
      const targetKey = matchedCafe?.tenantId || tenantId;
      const latest = state.seatingZonesByCafe?.[targetKey] ? state : readStoredState();
      const existingList = latest.seatingZonesByCafe?.[targetKey] || [];
      const duplicate = existingList.some(
        (z) => z.id !== zoneData.id && Number(z.chairsCount) === cleanChairs
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Seating for "${cleanName}" already exists.`,
        };
      }

      let savedZone = null;
      commitState((prev) => {
        const list = prev.seatingZonesByCafe?.[targetKey] || [];
        const existing = zoneData.id ? list.find((z) => z.id === zoneData.id) : null;
        const oldName = existing ? String(existing.name || '').trim() : null;
        const oldChairs = existing ? Number(existing.chairsCount) : null;

        savedZone = existing
          ? {
              id: existing.id,
              name: cleanName,
              chairsCount: cleanChairs,
              active: true,
            }
          : {
              id: `${targetKey}-zone-${Date.now()}`,
              name: cleanName,
              chairsCount: cleanChairs,
              active: true,
            };

        const nextZones = (
          existing
            ? list.map((z) => (z.id === existing.id ? savedZone : z))
            : [...list, savedZone]
        ).sort((a, b) => Number(a.chairsCount) - Number(b.chairsCount));

        let nextTables = prev.tablesByCafe?.[targetKey] || [];
        if (existing && (oldName !== cleanName || oldChairs !== cleanChairs)) {
          nextTables = nextTables.map((t) =>
            t.zone === oldName || Number(t.seats) === oldChairs
              ? { ...t, zone: cleanName, seats: cleanChairs }
              : t
          );
        }

        if (Array.isArray(zoneData.mappedTableIds)) {
          const mappedSet = new Set(zoneData.mappedTableIds);
          const fallbackZone = nextZones.find((z) => z.id !== savedZone.id) || savedZone;
          nextTables = nextTables.map((t) => {
            if (mappedSet.has(t.id)) {
              return { ...t, zone: cleanName, seats: cleanChairs };
            }
            if (
              existing &&
              (t.zone === cleanName || Number(t.seats) === cleanChairs) &&
              fallbackZone.id !== savedZone.id
            ) {
              return {
                ...t,
                zone: fallbackZone.name,
                seats: Number(fallbackZone.chairsCount) || 4,
              };
            }
            return t;
          });
        } else if (zoneData.syncTableSeats) {
          nextTables = nextTables.map((t) =>
            t.zone === cleanName || Number(t.seats) === cleanChairs
              ? { ...t, zone: cleanName, seats: cleanChairs }
              : t
          );
        }

        return {
          ...prev,
          seatingZonesByCafe: {
            ...prev.seatingZonesByCafe,
            [targetKey]: nextZones,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
        };
      });

      return { ok: true, zone: savedZone };
    },
    [state, commitState]
  );

  const deleteSeatingArrangement = useCallback(
    (tenantId, zoneId) => {
      const matchedCafe = findMatchingCafe(state.cafes, tenantId);
      const targetKey = matchedCafe?.tenantId || tenantId;
      const latest = state.seatingZonesByCafe?.[targetKey] ? state : readStoredState();
      const currentList = latest.seatingZonesByCafe?.[targetKey] || [];
      const target = currentList.find((z) => z.id === zoneId);
      if (!target) {
        return { ok: false, error: 'Seating arrangement not found.' };
      }
      if (currentList.length <= 1) {
        return { ok: false, error: 'At least one seating option must remain.' };
      }

      const fallbackZone = currentList.find((z) => z.id !== zoneId);
      commitState((prev) => {
        const list = prev.seatingZonesByCafe?.[targetKey] || [];
        const remaining = list.filter((z) => z.id !== zoneId);
        const fallback = remaining[0] || fallbackZone;
        const nextTables = (prev.tablesByCafe?.[targetKey] || []).map((t) =>
          t.zone === target.name || Number(t.seats) === Number(target.chairsCount)
            ? {
                ...t,
                zone: fallback.name,
                seats: Number(fallback.chairsCount) || 4,
              }
            : t
        );

        return {
          ...prev,
          seatingZonesByCafe: {
            ...prev.seatingZonesByCafe,
            [targetKey]: remaining,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
        };
      });

      return { ok: true };
    },
    [state, commitState]
  );

  const upsertStaff = useCallback(
    (tenantId, staffData) => {
      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        const list = getStaffForCafe(
          prev.staffByCafe,
          matchedCafe || { tenantId: targetKey, id: targetKey }
        );
        const normalizedEmail = String(staffData.email || '').trim().toLowerCase();
        const trimmedPassword = String(staffData.password || '').trim();
        const existingMember = staffData.id ? list.find((s) => s.id === staffData.id) : null;
        const assignedTables = Array.isArray(staffData.assignedTables)
          ? [...new Set(staffData.assignedTables.map(Number).filter((n) => n >= 1))].sort(
              (a, b) => a - b
            )
          : [1, 2];

        const nextMember = existingMember
          ? {
              ...existingMember,
              ...staffData,
              name: String(staffData.name || '').trim(),
              email: normalizedEmail,
              password: trimmedPassword || existingMember.password,
              assignedTables,
            }
          : {
              ...staffData,
              id: `${targetKey}-staff-${Date.now()}`,
              name: String(staffData.name || '').trim(),
              email: normalizedEmail,
              password: trimmedPassword || 'staff123',
              active: staffData.active ?? true,
              assignedTables,
            };

        const nextStaffList = existingMember
          ? list.map((s) => (s.id === staffData.id ? nextMember : s))
          : [...list, nextMember];

        // Keep table assignedStaffId synchronized across old & newly created cafes
        const existingTables = prev.tablesByCafe[targetKey] || [];
        const nextTables = existingTables.map((t) => {
          if (nextMember.assignedTables.includes(t.number)) {
            return { ...t, assignedStaffId: nextMember.id };
          }
          if (t.assignedStaffId === nextMember.id) {
            const fallbackStaff = nextStaffList.find(
              (s) => s.id !== nextMember.id && (s.assignedTables || []).includes(t.number)
            );
            return { ...t, assignedStaffId: fallbackStaff?.id || null };
          }
          return t;
        });

        return {
          ...prev,
          staffByCafe: {
            ...prev.staffByCafe,
            [targetKey]: nextStaffList,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
        };
      });
    },
    [commitState]
  );

  const deleteStaff = useCallback(
    (tenantId, staffId) => {
      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        const nextStaff = (prev.staffByCafe[targetKey] || []).filter((s) => s.id !== staffId);
        const nextTables = (prev.tablesByCafe[targetKey] || []).map((t) => {
          if (t.assignedStaffId !== staffId) return t;
          const fallbackStaff = nextStaff.find((s) =>
            (s.assignedTables || []).map(Number).includes(Number(t.number))
          );
          return { ...t, assignedStaffId: fallbackStaff?.id || null };
        });

        return {
          ...prev,
          staffByCafe: {
            ...prev.staffByCafe,
            [targetKey]: nextStaff,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
        };
      });
    },
    [commitState]
  );

  const upsertTable = useCallback(
    (tenantId, tableData) => {
      const cleanNumber = Number(tableData.number);
      if (!Number.isInteger(cleanNumber) || cleanNumber < 1 || cleanNumber > 99) {
        return { ok: false, error: 'Table number must be a whole number between 1 and 99.' };
      }

      const currentTables = state.tablesByCafe[tenantId] || [];
      const duplicate = currentTables.some(
        (t) => t.id !== tableData.id && Number(t.number) === cleanNumber
      );
      if (duplicate) {
        return { ok: false, error: `Table ${cleanNumber} already exists in this cafe.` };
      }

      let savedTable = null;
      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        const list = prev.tablesByCafe[targetKey] || [];
        const existing = tableData.id ? list.find((t) => t.id === tableData.id) : null;
        const oldNumber = existing ? Number(existing.number) : null;
        const previousStaffId = existing?.assignedStaffId || null;
        const nextStaffId = String(tableData.assignedStaffId || '').trim() || null;

        const cleanLabel =
          String(tableData.label || '').trim() || `Table ${cleanNumber}`;
        const cleanSeats = Math.max(1, Math.min(50, Math.round(Number(tableData.seats) || 4)));
        const cleanZone = formatSeatingLabel(cleanSeats);
        const cleanStatus = tableData.status || existing?.status || 'Available';

        savedTable = existing
          ? {
              ...existing,
              number: cleanNumber,
              label: cleanLabel,
              seats: cleanSeats,
              zone: cleanZone,
              status: cleanStatus,
              assignedStaffId: nextStaffId,
            }
          : {
              id: `${targetKey}-table-${Date.now()}-${cleanNumber}`,
              number: cleanNumber,
              label: cleanLabel,
              seats: cleanSeats,
              zone: cleanZone,
              status: cleanStatus,
              assignedStaffId: nextStaffId,
            };

        let nextBookings = prev.bookingsByCafe[targetKey] || [];
        if (oldNumber !== null && oldNumber !== cleanNumber) {
          nextBookings = nextBookings.map((b) =>
            Number(b.preferredTable) === oldNumber ? { ...b, preferredTable: cleanNumber } : b
          );
        }

        const previousLinkedBookingId = String(tableData.previousLinkedBookingId || '').trim();
        const linkedBookingId = String(tableData.linkedBookingId || '').trim();
        if (previousLinkedBookingId && previousLinkedBookingId !== linkedBookingId) {
          nextBookings = nextBookings.map((b) =>
            b.id === previousLinkedBookingId && Number(b.preferredTable) === (oldNumber ?? cleanNumber)
              ? { ...b, preferredTable: null }
              : b
          );
        }
        if (linkedBookingId) {
          const targetBooking = nextBookings.find((b) => b.id === linkedBookingId);
          nextBookings = nextBookings.map((b) =>
            b.id === linkedBookingId ? { ...b, preferredTable: cleanNumber } : b
          );
          if (
            targetBooking &&
            !tableData.status &&
            savedTable.status === 'Available' &&
            (targetBooking.status === 'Confirmed' || targetBooking.status === 'Pending')
          ) {
            savedTable = { ...savedTable, status: 'Reserved' };
          }
        }

        const nextTables = (
          existing ? list.map((t) => (t.id === existing.id ? savedTable : t)) : [...list, savedTable]
        ).sort((a, b) => Number(a.number) - Number(b.number));

        // Sync Waiter assignedTables with this table's number and selected waiter
        const staffList = getStaffForCafe(
          prev.staffByCafe,
          matchedCafe || { tenantId: targetKey, id: targetKey }
        );
        const nextStaffList = staffList.map((member) => {
          let assigned = Array.isArray(member.assignedTables)
            ? [...new Set(member.assignedTables.map(Number).filter((n) => n >= 1))]
            : [];

          if (oldNumber !== null && oldNumber !== cleanNumber) {
            assigned = assigned.map((n) => (n === oldNumber ? cleanNumber : n));
          }

          if (previousStaffId && member.id === previousStaffId && previousStaffId !== nextStaffId) {
            assigned = assigned.filter((n) => n !== cleanNumber && n !== oldNumber);
          }

          if (!nextStaffId && member.id === previousStaffId) {
            assigned = assigned.filter((n) => n !== cleanNumber && n !== oldNumber);
          }

          if (nextStaffId && member.id === nextStaffId && !assigned.includes(cleanNumber)) {
            assigned.push(cleanNumber);
          }

          return {
            ...member,
            assignedTables: [...new Set(assigned)].sort((a, b) => a - b),
          };
        });

        let nextOrders = prev.ordersByCafe[targetKey] || [];
        if (oldNumber !== null && oldNumber !== cleanNumber) {
          nextOrders = nextOrders.map((ord) =>
            Number(ord.tableNumber) === oldNumber
              ? { ...ord, tableNumber: cleanNumber, tableLabel: cleanLabel }
              : ord
          );
        }

        const existingZones = prev.seatingZonesByCafe?.[targetKey] || [];
        const hasCapacityOption = existingZones.some(
          (z) => Number(z.chairsCount) === cleanSeats
        );
        const nextZones = hasCapacityOption
          ? existingZones
          : [
              ...existingZones,
              {
                id: `${targetKey}-zone-${Date.now()}`,
                name: cleanZone,
                chairsCount: cleanSeats,
                active: true,
              },
            ].sort((a, b) => Number(a.chairsCount) - Number(b.chairsCount));

        return {
          ...prev,
          seatingZonesByCafe: {
            ...prev.seatingZonesByCafe,
            [targetKey]: nextZones,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
          staffByCafe: {
            ...prev.staffByCafe,
            [targetKey]: nextStaffList,
          },
          bookingsByCafe: {
            ...prev.bookingsByCafe,
            [targetKey]: nextBookings,
          },
          ordersByCafe: {
            ...prev.ordersByCafe,
            [targetKey]: nextOrders,
          },
        };
      });

      return { ok: true, table: savedTable };
    },
    [state.tablesByCafe, commitState]
  );

  const deleteTable = useCallback(
    (tenantId, tableId) => {
      const currentTables = state.tablesByCafe[tenantId] || [];
      const target = currentTables.find((t) => t.id === tableId);
      if (!target) {
        return { ok: false, error: 'Table not found.' };
      }

      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        const nextTables = (prev.tablesByCafe[targetKey] || []).filter((t) => t.id !== tableId);
        const staffList = getStaffForCafe(
          prev.staffByCafe,
          matchedCafe || { tenantId: targetKey, id: targetKey }
        );
        const nextStaff = staffList.map((member) => ({
          ...member,
          assignedTables: (member.assignedTables || [])
            .map(Number)
            .filter((n) => n !== Number(target.number)),
        }));
        const nextBookings = (prev.bookingsByCafe[targetKey] || []).map((b) =>
          Number(b.preferredTable) === Number(target.number) ? { ...b, preferredTable: null } : b
        );
        const nextOrders = (prev.ordersByCafe[targetKey] || []).map((o) =>
          Number(o.tableNumber) === Number(target.number) && o.paymentStatus === 'Unpaid'
            ? {
                ...o,
                tableNumber: 0,
                tableLabel: `Counter (${target.label} removed)`,
              }
            : o
        );

        return {
          ...prev,
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: nextTables,
          },
          staffByCafe: {
            ...prev.staffByCafe,
            [targetKey]: nextStaff,
          },
          bookingsByCafe: {
            ...prev.bookingsByCafe,
            [targetKey]: nextBookings,
          },
          ordersByCafe: {
            ...prev.ordersByCafe,
            [targetKey]: nextOrders,
          },
        };
      });

      return { ok: true };
    },
    [state.tablesByCafe, commitState]
  );

  const updateTableStatus = useCallback(
    (tenantId, tableNumber, status) => {
      const normalizedStatus = status === 'Open' ? 'Available' : status;
      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        return {
          ...prev,
          tablesByCafe: {
            ...prev.tablesByCafe,
            [targetKey]: (prev.tablesByCafe[targetKey] || []).map((t) =>
              Number(t.number) === Number(tableNumber) ? { ...t, status: normalizedStatus } : t
            ),
          },
        };
      });
    },
    [commitState]
  );

  const placeOrder = useCallback(
    ({
      tenantId,
      tableNumber = 0,
      items = [],
      customerName = 'Guest',
      notes = '',
      source = 'Counter Order',
      waiterName = 'Counter Staff',
      payNow = false,
      paymentMethod = 'UPI',
      collectedBy = 'Counter Cashier',
    }) => {
      const normalizedTableNum = Number(tableNumber) || 0;
      const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
      const tax = Math.round(subtotal * 0.05);
      const total = subtotal + tax;
      const nowIso = new Date().toISOString();
      const orderId = `${tenantId}-ord-${Date.now()}`;
      const orderNumber = `${tenantId.slice(0, 2).toUpperCase()}-${Math.floor(1100 + Math.random() * 8800)}`;
      const tableLabel = normalizedTableNum > 0 ? `Table ${normalizedTableNum}` : 'Billing Counter';

      const newOrder = {
        id: orderId,
        orderNumber,
        cafeId: tenantId,
        tableNumber: normalizedTableNum,
        tableLabel,
        source,
        customerName: String(customerName || '').trim() || (normalizedTableNum ? `Table ${normalizedTableNum} Guest` : 'Walk-in Guest'),
        notes: String(notes || '').trim(),
        status: payNow && source === 'Counter Order' ? 'Served' : 'New Order',
        paymentStatus: payNow ? 'Paid' : 'Unpaid',
        paymentMethod: payNow ? paymentMethod : null,
        waiterName,
        items: items.map((item) => ({
          menuItemId: item.menuItemId || item.id,
          itemCode: item.itemCode || '',
          name: item.name,
          price: Number(item.price),
          quantity: Number(item.quantity),
        })),
        subtotal,
        tax,
        total,
        createdAt: nowIso,
      };

      let newPayment = null;
      if (payNow) {
        newPayment = {
          id: `${tenantId}-pay-${Date.now()}`,
          receiptNumber: `RCP-${tenantId.slice(0, 2).toUpperCase()}-${Math.floor(202700 + Math.random() * 79000)}`,
          transactionId: generateTxnId(paymentMethod),
          cafeId: tenantId,
          orderId,
          orderNumber,
          tableLabel,
          customerName: newOrder.customerName,
          amount: total,
          subtotal,
          tax,
          method: paymentMethod,
          collectedBy,
          items: newOrder.items,
          paidAt: nowIso,
        };
      }

      commitState((prev) => ({
        ...prev,
        ordersByCafe: {
          ...prev.ordersByCafe,
          [tenantId]: [newOrder, ...(prev.ordersByCafe[tenantId] || [])],
        },
        paymentsByCafe: newPayment
          ? {
              ...prev.paymentsByCafe,
              [tenantId]: [newPayment, ...(prev.paymentsByCafe[tenantId] || [])],
            }
          : prev.paymentsByCafe,
        tablesByCafe:
          normalizedTableNum > 0
            ? {
                ...prev.tablesByCafe,
                [tenantId]: (prev.tablesByCafe[tenantId] || []).map((t) =>
                  t.number === normalizedTableNum ? { ...t, status: 'Occupied' } : t
                ),
              }
            : prev.tablesByCafe,
      }));

      return { order: newOrder, payment: newPayment };
    },
    [commitState]
  );

  const updateOrderStatus = useCallback(
    (tenantId, orderId, nextStatus) => {
      commitState((prev) => ({
        ...prev,
        ordersByCafe: {
          ...prev.ordersByCafe,
          [tenantId]: (prev.ordersByCafe[tenantId] || []).map((ord) =>
            ord.id === orderId ? { ...ord, status: nextStatus } : ord
          ),
        },
      }));
    },
    [commitState]
  );

  const recordOrderPayment = useCallback(
    (tenantId, orderId, method = 'UPI', collectedBy = 'Counter Cashier', freeTable = true) => {
      const matchedCafe = findMatchingCafe(state.cafes, tenantId);
      const targetKey = matchedCafe?.tenantId || tenantId;
      const latestState = state.ordersByCafe?.[targetKey] ? state : readStoredState();
      const orders = latestState.ordersByCafe?.[targetKey] || [];
      const existingPayments = latestState.paymentsByCafe?.[targetKey] || [];
      const target = orders.find((o) => o.id === orderId);

      if (!target) return null;
      if (target.paymentStatus === 'Paid') {
        return existingPayments.find((p) => p.orderId === target.id) || null;
      }

      const paidAt = new Date().toISOString();
      const generatedPayment = {
        id: `${targetKey}-pay-${Date.now()}`,
        receiptNumber: `RCP-${targetKey.slice(0, 2).toUpperCase()}-${Math.floor(202700 + Math.random() * 79000)}`,
        transactionId: generateTxnId(method),
        cafeId: targetKey,
        orderId: target.id,
        orderNumber: target.orderNumber,
        tableLabel: target.tableLabel,
        customerName: target.customerName,
        amount: target.total,
        subtotal: target.subtotal,
        tax: target.tax,
        method,
        collectedBy,
        items: target.items,
        paidAt,
      };

      commitState((prev) => {
        const prevOrders = prev.ordersByCafe[targetKey] || [];
        const prevPayments = prev.paymentsByCafe[targetKey] || [];
        const nextOrders = prevOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: 'Paid',
                paymentMethod: method,
                status: o.status === 'New Order' ? 'Served' : o.status,
              }
            : o
        );
        const alreadyHasReceipt = prevPayments.some((p) => p.orderId === orderId);
        const hasOtherUnpaidForTable =
          Number(target.tableNumber) > 0 &&
          nextOrders.some(
            (o) =>
              o.id !== orderId &&
              Number(o.tableNumber) === Number(target.tableNumber) &&
              o.paymentStatus !== 'Paid'
          );

        return {
          ...prev,
          ordersByCafe: {
            ...prev.ordersByCafe,
            [targetKey]: nextOrders,
          },
          paymentsByCafe: alreadyHasReceipt
            ? prev.paymentsByCafe
            : {
                ...prev.paymentsByCafe,
                [targetKey]: [generatedPayment, ...prevPayments],
              },
          tablesByCafe:
            freeTable && Number(target.tableNumber) > 0 && !hasOtherUnpaidForTable
              ? {
                  ...prev.tablesByCafe,
                  [targetKey]: (prev.tablesByCafe[targetKey] || []).map((t) =>
                    Number(t.number) === Number(target.tableNumber)
                      ? { ...t, status: 'Available' }
                      : t
                  ),
                }
              : prev.tablesByCafe,
        };
      });

      return generatedPayment;
    },
    [state, commitState]
  );

  const markOrderUnpaid = useCallback(
    (tenantId, orderId) => {
      commitState((prev) => {
        const matchedCafe = findMatchingCafe(prev.cafes, tenantId);
        const targetKey = matchedCafe?.tenantId || tenantId;
        const orders = prev.ordersByCafe[targetKey] || [];
        const target = orders.find((o) => o.id === orderId);
        if (!target) return prev;

        const nextOrders = orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: 'Unpaid',
                paymentMethod: null,
              }
            : o
        );
        const nextPayments = (prev.paymentsByCafe[targetKey] || []).filter(
          (p) => p.orderId !== orderId
        );

        return {
          ...prev,
          ordersByCafe: {
            ...prev.ordersByCafe,
            [targetKey]: nextOrders,
          },
          paymentsByCafe: {
            ...prev.paymentsByCafe,
            [targetKey]: nextPayments,
          },
          tablesByCafe:
            Number(target.tableNumber) > 0
              ? {
                  ...prev.tablesByCafe,
                  [targetKey]: (prev.tablesByCafe[targetKey] || []).map((t) =>
                    Number(t.number) === Number(target.tableNumber) && t.status === 'Available'
                      ? { ...t, status: 'Occupied' }
                      : t
                  ),
                }
              : prev.tablesByCafe,
        };
      });
    },
    [commitState]
  );

  const createBooking = useCallback(
    (tenantId, bookingData) => {
      const preferredTable = Number(bookingData.preferredTable) || null;
      const newBooking = {
        id: `${tenantId}-bkg-${Date.now()}`,
        bookingCode: `BK-${tenantId.slice(0, 2).toUpperCase()}-${Math.floor(500 + Math.random() * 499)}`,
        cafeId: tenantId,
        customerName: String(bookingData.customerName || '').trim(),
        phone: String(bookingData.phone || '').trim(),
        email: String(bookingData.email || '').trim(),
        date: bookingData.date,
        timeSlot: bookingData.timeSlot,
        guests: Number(bookingData.guests) || 2,
        preferredTable,
        notes: String(bookingData.notes || '').trim(),
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
      };

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      const shouldReserveTable =
        preferredTable && (bookingData.reserveTableNow || bookingData.date <= todayStr);

      commitState((prev) => ({
        ...prev,
        bookingsByCafe: {
          ...prev.bookingsByCafe,
          [tenantId]: [newBooking, ...(prev.bookingsByCafe[tenantId] || [])],
        },
        tablesByCafe: shouldReserveTable
          ? {
              ...prev.tablesByCafe,
              [tenantId]: (prev.tablesByCafe[tenantId] || []).map((t) =>
                Number(t.number) === Number(preferredTable) && t.status !== 'Occupied'
                  ? { ...t, status: 'Reserved' }
                  : t
              ),
            }
          : prev.tablesByCafe,
      }));

      return newBooking;
    },
    [commitState]
  );

  const updateBookingAssignment = useCallback(
    (tenantId, bookingId, updates = {}) => {
      commitState((prev) => {
        const list = prev.bookingsByCafe[tenantId] || [];
        const target = list.find((b) => b.id === bookingId);
        if (!target) return prev;

        const nextStatus = updates.status !== undefined ? updates.status : target.status;
        const nextPreferredTable =
          updates.preferredTable !== undefined
            ? updates.preferredTable
              ? Number(updates.preferredTable)
              : null
            : target.preferredTable;

        const nextBookings = list.map((b) =>
          b.id === bookingId
            ? { ...b, status: nextStatus, preferredTable: nextPreferredTable }
            : b
        );

        let nextTables = prev.tablesByCafe[tenantId] || [];

        if (
          target.preferredTable &&
          Number(target.preferredTable) !== Number(nextPreferredTable)
        ) {
          const stillHasActiveReservation = nextBookings.some(
            (b) =>
              Number(b.preferredTable) === Number(target.preferredTable) &&
              (b.status === 'Confirmed' || b.status === 'Pending')
          );
          if (!stillHasActiveReservation) {
            nextTables = nextTables.map((t) =>
              Number(t.number) === Number(target.preferredTable) && t.status === 'Reserved'
                ? { ...t, status: 'Available' }
                : t
            );
          }
        }

        if (nextPreferredTable) {
          if (nextStatus === 'Seated') {
            nextTables = nextTables.map((t) =>
              Number(t.number) === Number(nextPreferredTable) ? { ...t, status: 'Occupied' } : t
            );
          } else if (nextStatus === 'Confirmed' || nextStatus === 'Pending') {
            nextTables = nextTables.map((t) =>
              Number(t.number) === Number(nextPreferredTable) && t.status === 'Available'
                ? { ...t, status: 'Reserved' }
                : t
            );
          } else if (nextStatus === 'Cancelled' || nextStatus === 'Completed') {
            nextTables = nextTables.map((t) =>
              Number(t.number) === Number(nextPreferredTable) && t.status === 'Reserved'
                ? { ...t, status: 'Available' }
                : t
            );
          }
        }

        return {
          ...prev,
          bookingsByCafe: {
            ...prev.bookingsByCafe,
            [tenantId]: nextBookings,
          },
          tablesByCafe: {
            ...prev.tablesByCafe,
            [tenantId]: nextTables,
          },
        };
      });
    },
    [commitState]
  );

  const updateBookingStatus = useCallback(
    (tenantId, bookingId, status) => {
      updateBookingAssignment(tenantId, bookingId, { status });
    },
    [updateBookingAssignment]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialPlatformState();
    commitState(fresh);
    commitSession(null);
  }, [commitState, commitSession]);

  const value = useMemo(
    () => ({
      state,
      session,
      loginSuperAdmin,
      loginCafePortal,
      loginCafeAdmin,
      loginCafeStaff,
      logout,
      impersonateCafe,
      exitImpersonation,
      createCafe,
      updateCafe,
      toggleCafeStatus,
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
      resetDemoData,
    }),
    [
      state,
      session,
      loginSuperAdmin,
      loginCafePortal,
      loginCafeAdmin,
      loginCafeStaff,
      logout,
      impersonateCafe,
      exitImpersonation,
      createCafe,
      updateCafe,
      toggleCafeStatus,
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
      resetDemoData,
    ]
  );

  return <CafePlatformContext.Provider value={value}>{children}</CafePlatformContext.Provider>;
}

export function useCafePlatform() {
  const ctx = useContext(CafePlatformContext);
  if (!ctx) {
    throw new Error('useCafePlatform must be used within CafePlatformProvider');
  }
  return ctx;
}
