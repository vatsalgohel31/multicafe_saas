import { vi } from 'vitest';
import { setPrismaClientForTest } from '../../src/lib/prismaRls.js';

export function createMockPrisma(txHandlers = {}) {
  const executedSetConfigs = [];

  const tx = {
    $executeRaw: vi.fn(async (strings, ...values) => {
      executedSetConfigs.push({ strings: [...strings], values });
      return 1;
    }),
    cafe: {
      findUnique: vi.fn(async () => null),
      findMany: vi.fn(async () => []),
      create: vi.fn(),
      update: vi.fn(),
      ...txHandlers.cafe,
    },
    user: {
      findUnique: vi.fn(async () => null),
      findFirst: vi.fn(async () => null),
      findMany: vi.fn(async () => []),
      create: vi.fn(),
      update: vi.fn(),
      ...txHandlers.user,
    },
    refreshToken: {
      findUnique: vi.fn(async () => null),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(async () => ({ count: 0 })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
      ...txHandlers.refreshToken,
    },
    cafeGalleryImage: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      create: vi.fn(),
      delete: vi.fn(),
      ...txHandlers.cafeGalleryImage,
    },
    menuCategory: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      ...txHandlers.menuCategory,
    },
    menuItem: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      ...txHandlers.menuItem,
    },
    cafeTable: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      ...txHandlers.cafeTable,
    },
    tableBooking: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(),
      createMany: vi.fn(async ({ data }) => ({ count: Array.isArray(data) ? data.length : 1 })),
      update: vi.fn(),
      deleteMany: vi.fn(async () => ({ count: 0 })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      ...txHandlers.tableBooking,
    },
    order: {
      findMany: vi.fn(async () => []),
      create: vi.fn(),
      createMany: vi.fn(async ({ data }) => ({ count: Array.isArray(data) ? data.length : 1 })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      ...txHandlers.order,
    },
    orderItem: {
      createMany: vi.fn(async ({ data }) => ({ count: Array.isArray(data) ? data.length : 1 })),
      ...txHandlers.orderItem,
    },
    gdprRequest: {
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
      create: vi.fn(async ({ data }) => ({ id: 'gdpr-1', ...data })),
      ...txHandlers.gdprRequest,
    },
    auditLog: {
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }) => ({ id: 'audit-1', ...data })),
      createMany: vi.fn(async ({ data }) => ({ count: Array.isArray(data) ? data.length : 1 })),
      ...txHandlers.auditLog,
    },
    cookieConsentLog: {
      create: vi.fn(async ({ data }) => ({ id: 'cookie-1', recordedAt: new Date(), ...data })),
      createMany: vi.fn(async ({ data }) => ({ count: Array.isArray(data) ? data.length : 1 })),
      ...txHandlers.cookieConsentLog,
    },
  };

  const mockPrisma = {
    $transaction: vi.fn(async (cb) => cb(tx)),
    $disconnect: vi.fn(async () => {}),
    __tx: tx,
    __setConfigs: executedSetConfigs,
  };

  setPrismaClientForTest(mockPrisma);
  return mockPrisma;
}
