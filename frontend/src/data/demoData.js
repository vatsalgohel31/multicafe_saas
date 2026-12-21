export const MENU_CATEGORIES = [
  'Hot Coffee',
  'Cold Brews',
  'Artisanal Chai',
  'Sandwiches & Snacks',
  'Desserts',
];

export const CATEGORY_TAGS = [
  'Standard',
  'Special Category',
  'Cold Menu',
  'Seasonal',
  'Chef Recommended',
];

export const DEFAULT_SEATING_ZONES = ['Window', 'Main Hall', 'Garden Patio', 'Lounge'];

export const SEATING_TYPES = [
  'Indoor',
  'Outdoor',
  'Window',
  'VIP / Private',
  'Bar / Counter',
];

export const GUEST_CAPACITY_PRESETS = [2, 4, 6, 8, 10];

export function createStarterCategoriesForCafe(cafeId) {
  const descriptions = {
    'Hot Coffee': 'Single-estate espresso & hot pours',
    'Cold Brews': 'Slow-steeped cold coffee, tonics & iced pours',
    'Artisanal Chai': 'Slow-simmered Indian spiced chai infusions',
    'Sandwiches & Snacks': 'Fresh bakes, melts & cafe plates',
    Desserts: 'Handcrafted cakes, tarts & sweet finishes',
  };

  return MENU_CATEGORIES.map((name, idx) => ({
    id: `${cafeId}-cat-${idx + 1}`,
    name,
    tag: name === 'Cold Brews' ? 'Cold Menu' : 'Standard',
    description: descriptions[name] || '',
    active: true,
  }));
}

export function createStarterSeatingZonesForCafe(cafeId) {
  const meta = {
    Window: {
      type: 'Window',
      chairsCount: 2,
      description: 'Bright street-side window tables',
    },
    'Main Hall': {
      type: 'Indoor',
      chairsCount: 4,
      description: 'Central espresso bar dining floor',
    },
    'Garden Patio': {
      type: 'Outdoor',
      chairsCount: 4,
      description: 'Open-air courtyard and patio seating',
    },
    Lounge: {
      type: 'VIP / Private',
      chairsCount: 6,
      description: 'Cozy sofa booths and quiet lounge tables',
    },
  };

  return DEFAULT_SEATING_ZONES.map((name, idx) => ({
    id: `${cafeId}-zone-${idx + 1}`,
    name,
    seatingType: meta[name]?.type || 'Indoor',
    chairsCount: meta[name]?.chairsCount || 4,
    description: meta[name]?.description || '',
    active: true,
  }));
}

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card'];
export const SUBSCRIPTION_PLANS = ['Basic', 'Pro', 'Enterprise'];
export const CAFE_STATUSES = ['Active', 'Trial', 'Suspended'];

function buildMenuForCafe(prefix, priceOffset = 0, signatureDish = 'House Special') {
  const catalog = [
    // Hot Coffee (4)
    {
      offset: 1,
      name: `${signatureDish} Pour Over`,
      category: 'Hot Coffee',
      price: 220,
      isVeg: true,
      featured: true,
      prepTimeMins: 6,
      description: 'Hand-brewed single-estate Chikmagalur beans with bright caramel notes.',
    },
    {
      offset: 2,
      name: 'South Indian Filter Cappuccino',
      category: 'Hot Coffee',
      price: 190,
      isVeg: true,
      featured: true,
      prepTimeMins: 5,
      description: 'Slow-dripped peaberry decoction finished with silky micro-foam.',
    },
    {
      offset: 3,
      name: 'Roasted Hazelnut Cortado',
      category: 'Hot Coffee',
      price: 210,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Equal parts bold double espresso and toasted hazelnut steamed milk.',
    },
    {
      offset: 4,
      name: 'Jaggery Cinnamon Mocha',
      category: 'Hot Coffee',
      price: 230,
      isVeg: true,
      featured: false,
      prepTimeMins: 5,
      description: 'Dark cocoa melted into espresso and sweetened naturally with organic jaggery.',
    },
    // Cold Brews (4)
    {
      offset: 5,
      name: '18-Hour Slow Steeped Cold Brew',
      category: 'Cold Brews',
      price: 210,
      isVeg: true,
      featured: true,
      prepTimeMins: 3,
      description: 'Smooth chocolate-toned cold brew served chilled over crystal ice.',
    },
    {
      offset: 6,
      name: 'Valencia Orange Espresso Tonic',
      category: 'Cold Brews',
      price: 240,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Sparkling botanical tonic layered with cold brew and fresh citrus zest.',
    },
    {
      offset: 7,
      name: 'Vietnamese Condensed Iced Coffee',
      category: 'Cold Brews',
      price: 225,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Strong dark roast poured slowly over velvety sweetened condensed milk.',
    },
    {
      offset: 8,
      name: 'Salted Caramel Shakerato',
      category: 'Cold Brews',
      price: 250,
      isVeg: true,
      featured: true,
      prepTimeMins: 4,
      description: 'Chilled espresso shaken frothy with house-made sea salt caramel.',
    },
    // Artisanal Chai (4)
    {
      offset: 9,
      name: 'Bombay Cutting Masala Chai',
      category: 'Artisanal Chai',
      price: 120,
      isVeg: true,
      featured: true,
      prepTimeMins: 5,
      description: 'Assam CTC leaves simmered with crushed ginger, green cardamom, and cloves.',
    },
    {
      offset: 10,
      name: 'Kashmiri Saffron Kahwa',
      category: 'Artisanal Chai',
      price: 180,
      isVeg: true,
      featured: false,
      prepTimeMins: 6,
      description: 'Fragrant green tea infused with Pampore saffron, almonds, and cinnamon bark.',
    },
    {
      offset: 11,
      name: 'Adrak Tulsi Kulhad Chai',
      category: 'Artisanal Chai',
      price: 140,
      isVeg: true,
      featured: false,
      prepTimeMins: 5,
      description: 'Fresh holy basil and warming ginger brewed traditional style in a clay cup.',
    },
    {
      offset: 12,
      name: 'Rose & Cardamom Iced Chai Latte',
      category: 'Artisanal Chai',
      price: 195,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Chilled spiced black tea swirled with Damascus rose and frothy oat or dairy milk.',
    },
    // Sandwiches & Snacks (4)
    {
      offset: 13,
      name: 'Bombay Chutney & Cheese Grill',
      category: 'Sandwiches & Snacks',
      price: 220,
      isVeg: true,
      featured: true,
      prepTimeMins: 9,
      description: 'Toasted sourdough layered with mint-coriander chutney, spiced potato, and cheddar.',
    },
    {
      offset: 14,
      name: 'Peri Peri Paneer Butter Croissant',
      category: 'Sandwiches & Snacks',
      price: 270,
      isVeg: true,
      featured: false,
      prepTimeMins: 8,
      description: 'Flaky French-butter croissant stuffed with smoky grilled paneer and herb mayo.',
    },
    {
      offset: 15,
      name: 'Smoked Chicken & Pesto Panini',
      category: 'Sandwiches & Snacks',
      price: 310,
      isVeg: false,
      featured: true,
      prepTimeMins: 10,
      description: 'Char-grilled chicken breast, basil pesto, roasted peppers, and melted mozzarella.',
    },
    {
      offset: 16,
      name: 'Truffle Chilli Cheese Toasties',
      category: 'Sandwiches & Snacks',
      price: 240,
      isVeg: true,
      featured: false,
      prepTimeMins: 7,
      description: 'Crisp brioche soldiers topped with aged cheddar, green chillies, and truffle oil.',
    },
    // Desserts (4)
    {
      offset: 17,
      name: 'Warm Biscoff Tres Leches',
      category: 'Desserts',
      price: 290,
      isVeg: true,
      featured: true,
      prepTimeMins: 5,
      description: 'Three-milk soaked sponge topped with whipped mascarpone and caramelized biscuit.',
    },
    {
      offset: 18,
      name: 'Dark Chocolate Sea Salt Brownie',
      category: 'Desserts',
      price: 210,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Fudgy 70% Idukki dark cocoa brownie served warm with roasted walnuts.',
    },
    {
      offset: 19,
      name: 'Classic Espresso Tiramisu Cup',
      category: 'Desserts',
      price: 310,
      isVeg: false,
      featured: true,
      prepTimeMins: 4,
      description: 'Espresso-soaked savoiardi layered with vanilla bean cream and dark cocoa dust.',
    },
    {
      offset: 20,
      name: 'Gulab Jamun Cheesecake Jar',
      category: 'Desserts',
      price: 280,
      isVeg: true,
      featured: false,
      prepTimeMins: 4,
      description: 'Creamy cardamom baked cheesecake crowned with warm saffron syrup gulab jamun.',
    },
  ];

  return catalog.map((item) => ({
    id: `${prefix.toLowerCase()}-item-${item.offset}`,
    itemCode: `${prefix}-${100 + item.offset}`,
    name: item.name,
    category: item.category,
    price: item.price + priceOffset,
    isVeg: item.isVeg,
    featured: item.featured,
    available: true,
    prepTimeMins: item.prepTimeMins,
    description: item.description,
  }));
}

function buildTables(cafeId, staffIds, occupiedTables = [1, 3], reservedTables = [5]) {
  const zones = ['Window', 'Window', 'Main Hall', 'Main Hall', 'Garden Patio', 'Garden Patio', 'Lounge', 'Lounge'];
  const seats = [2, 2, 4, 4, 4, 6, 2, 4];

  return Array.from({ length: 8 }, (_, idx) => {
    const number = idx + 1;
    let status = 'Available';
    if (occupiedTables.includes(number)) status = 'Occupied';
    else if (reservedTables.includes(number)) status = 'Reserved';

    return {
      id: `${cafeId}-table-${number}`,
      number,
      label: `Table ${number}`,
      seats: seats[idx],
      zone: zones[idx],
      status,
      assignedStaffId: staffIds[idx % staffIds.length] || null,
    };
  });
}

function buildStarterOrders(cafeId, menu, tables, staffList) {
  const m = (idx) => menu[idx];
  const calc = (items) => {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const tax = Math.round(subtotal * 0.05);
    return { subtotal, tax, total: subtotal + tax };
  };

  const order1Items = [
    { menuItemId: m(0).id, itemCode: m(0).itemCode, name: m(0).name, price: m(0).price, quantity: 2 },
    { menuItemId: m(12).id, itemCode: m(12).itemCode, name: m(12).name, price: m(12).price, quantity: 1 },
  ];
  const o1 = calc(order1Items);

  const order2Items = [
    { menuItemId: m(4).id, itemCode: m(4).itemCode, name: m(4).name, price: m(4).price, quantity: 1 },
    { menuItemId: m(16).id, itemCode: m(16).itemCode, name: m(16).name, price: m(16).price, quantity: 1 },
  ];
  const o2 = calc(order2Items);

  const order3Items = [
    { menuItemId: m(8).id, itemCode: m(8).itemCode, name: m(8).name, price: m(8).price, quantity: 2 },
    { menuItemId: m(14).id, itemCode: m(14).itemCode, name: m(14).name, price: m(14).price, quantity: 1 },
  ];
  const o3 = calc(order3Items);

  const order4Items = [
    { menuItemId: m(1).id, itemCode: m(1).itemCode, name: m(1).name, price: m(1).price, quantity: 2 },
    { menuItemId: m(17).id, itemCode: m(17).itemCode, name: m(17).name, price: m(17).price, quantity: 2 },
  ];
  const o4 = calc(order4Items);

  const now = Date.now();
  const minsAgo = (mins) => new Date(now - mins * 60_000).toISOString();

  return [
    {
      id: `${cafeId}-ord-1001`,
      orderNumber: `${cafeId.slice(0, 2).toUpperCase()}-1001`,
      cafeId,
      tableNumber: tables[0].number,
      tableLabel: tables[0].label,
      source: 'Table QR Order',
      customerName: 'Kavya Nair',
      notes: 'Less ice on cold brew, extra toasted sandwich.',
      status: 'Preparing',
      paymentStatus: 'Unpaid',
      paymentMethod: null,
      waiterName: staffList[0]?.name || 'Floor Waiter',
      items: order1Items,
      ...o1,
      createdAt: minsAgo(14),
    },
    {
      id: `${cafeId}-ord-1002`,
      orderNumber: `${cafeId.slice(0, 2).toUpperCase()}-1002`,
      cafeId,
      tableNumber: tables[2].number,
      tableLabel: tables[2].label,
      source: 'Waiter Table Order',
      customerName: 'Rohan Malhotra',
      notes: 'Serve brownie warm.',
      status: 'Ready to Serve',
      paymentStatus: 'Unpaid',
      paymentMethod: null,
      waiterName: staffList[1]?.name || 'Floor Waiter',
      items: order2Items,
      ...o2,
      createdAt: minsAgo(26),
    },
    {
      id: `${cafeId}-ord-1003`,
      orderNumber: `${cafeId.slice(0, 2).toUpperCase()}-1003`,
      cafeId,
      tableNumber: tables[3].number,
      tableLabel: tables[3].label,
      source: 'Waiter Table Order',
      customerName: 'Nisha Kapoor',
      notes: 'Extra ginger in cutting chai.',
      status: 'Served',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      waiterName: staffList[0]?.name || 'Floor Waiter',
      items: order3Items,
      ...o3,
      createdAt: minsAgo(75),
    },
    {
      id: `${cafeId}-ord-1004`,
      orderNumber: `${cafeId.slice(0, 2).toUpperCase()}-1004`,
      cafeId,
      tableNumber: 0,
      tableLabel: 'Billing Counter',
      source: 'Counter Order',
      customerName: 'Walk-in Guest',
      notes: 'Packed neatly for takeaway.',
      status: 'Served',
      paymentStatus: 'Paid',
      paymentMethod: 'Card',
      waiterName: staffList[1]?.name || 'Counter Cashier',
      items: order4Items,
      ...o4,
      createdAt: minsAgo(135),
    },
  ];
}

function buildStarterPayments(cafeId, orders, staffList) {
  const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid');
  return paidOrders.map((ord, idx) => ({
    id: `${cafeId}-pay-${idx + 1}`,
    receiptNumber: `RCP-${cafeId.slice(0, 2).toUpperCase()}-${202601 + idx}`,
    transactionId:
      ord.paymentMethod === 'UPI'
        ? `UPI-${Math.abs(cafeId.charCodeAt(0) * 100000 + idx * 719 + 48291)}`
        : ord.paymentMethod === 'Card'
          ? `CRD-${Math.abs(cafeId.charCodeAt(1) * 100000 + idx * 313 + 91420)}`
          : `CSH-${Math.abs(cafeId.charCodeAt(0) * 10000 + idx * 91 + 3011)}`,
    cafeId,
    orderId: ord.id,
    orderNumber: ord.orderNumber,
    tableLabel: ord.tableLabel,
    customerName: ord.customerName,
    amount: ord.total,
    subtotal: ord.subtotal,
    tax: ord.tax,
    method: ord.paymentMethod || 'UPI',
    collectedBy: staffList[idx % staffList.length]?.name || 'Counter Cashier',
    items: ord.items,
    paidAt: ord.createdAt,
  }));
}

function buildStarterBookings(cafeId, todayStr) {
  return [
    {
      id: `${cafeId}-bkg-1`,
      bookingCode: `BK-${cafeId.slice(0, 2).toUpperCase()}-401`,
      cafeId,
      customerName: 'Aarti Verma',
      phone: '+91 98250 11420',
      email: 'aarti.verma@example.in',
      date: todayStr,
      timeSlot: '04:30 PM',
      guests: 4,
      preferredTable: 5,
      notes: 'Window or garden table preferred for coffee catch-up.',
      status: 'Confirmed',
      createdAt: new Date(Date.now() - 4 * 3600_000).toISOString(),
    },
    {
      id: `${cafeId}-bkg-2`,
      bookingCode: `BK-${cafeId.slice(0, 2).toUpperCase()}-402`,
      cafeId,
      customerName: 'Siddharth Rao',
      phone: '+91 98451 67210',
      email: 'siddharth.rao@example.in',
      date: todayStr,
      timeSlot: '07:00 PM',
      guests: 2,
      preferredTable: 2,
      notes: 'Quiet corner for evening snacks and pour-over.',
      status: 'Pending',
      createdAt: new Date(Date.now() - 90 * 60_000).toISOString(),
    },
    {
      id: `${cafeId}-bkg-3`,
      bookingCode: `BK-${cafeId.slice(0, 2).toUpperCase()}-403`,
      cafeId,
      customerName: 'Mehek Trivedi',
      phone: '+91 97654 22890',
      email: 'mehek.t@example.in',
      date: todayStr,
      timeSlot: '08:30 PM',
      guests: 6,
      preferredTable: 6,
      notes: 'Birthday dessert platter request.',
      status: 'Confirmed',
      createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    },
  ];
}

export function createStarterMenuForNewCafe(cafeId, cafeName) {
  const code = cafeId
    .split('-')
    .map((part) => part[0] || 'C')
    .join('')
    .toUpperCase()
    .slice(0, 3);
  return buildMenuForCafe(code || 'CF', 0, cafeName.split(' ')[0]);
}

export function createStarterTablesForNewCafe(cafeId, staffIds = []) {
  return buildTables(cafeId, staffIds, [], []);
}

export function createInitialPlatformState() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const cafeBlueprints = [
    {
      id: 'brew-haven',
      tenantId: 'brew-haven',
      name: 'Brew Haven Coffee',
      city: 'Ahmedabad',
      address: '204 Sindhu Bhavan Road, Bodakdev, Ahmedabad 380054',
      phone: '+91 79 4002 8810',
      tagline: 'Small-batch Chikmagalur roasts, warm artisanal bakes, and calm neighborhood mornings.',
      story:
        'Founded in Ahmedabad with a single drum roaster, Brew Haven pairs Indian estate single-origin coffees with freshly baked savoury croissants and handcrafted desserts.',
      openingHours: 'Mon–Sun · 8:00 AM to 11:30 PM',
      plan: 'Pro',
      status: 'Active',
      monthlyRevenueBase: 184500,
      adminName: 'Rohan Patel',
      adminEmail: 'manager@brewhaven.com',
      adminPassword: 'cafe123',
      accentPrimary: '#3B2314',
      accentGold: '#C87A28',
      menuOffset: 0,
      signature: 'Estate Reserve',
      occupiedTables: [1, 3],
      reservedTables: [5],
      staff: [
        {
          id: 'bh-staff-1',
          name: 'Arjun Sharma',
          email: 'arjun@brewhaven.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [1, 2, 3],
          active: true,
        },
        {
          id: 'bh-staff-2',
          name: 'Priya Nair',
          email: 'priya@brewhaven.com',
          password: 'staff123',
          role: 'Cashier',
          assignedTables: [4, 5],
          active: true,
        },
        {
          id: 'bh-staff-3',
          name: 'Kabir Desai',
          email: 'kabir@brewhaven.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [6, 7, 8],
          active: true,
        },
        {
          id: 'bh-staff-4',
          name: 'Neha Joshi',
          email: 'neha@brewhaven.com',
          password: 'staff123',
          role: 'Barista & Cashier',
          assignedTables: [1, 4, 8],
          active: true,
        },
      ],
    },
    {
      id: 'chai-and-co',
      tenantId: 'chai-and-co',
      name: 'Chai & Co.',
      city: 'Mumbai',
      address: '14 Chapel Road, Bandra West, Mumbai 400050',
      phone: '+91 22 2640 7721',
      tagline: 'Artisanal Assam tea blends, cold-brewed coffee tonics, and Bandra street-inspired toasties.',
      story:
        'A vibrant Bandra corner house celebrating slow-simmered masala chai alongside contemporary specialty cold brews and comforting bakery classics.',
      openingHours: 'Mon–Sun · 7:30 AM to 12:00 AM',
      plan: 'Enterprise',
      status: 'Active',
      monthlyRevenueBase: 262000,
      adminName: 'Ananya Rao',
      adminEmail: 'manager@chaiandco.com',
      adminPassword: 'cafe123',
      accentPrimary: '#422006',
      accentGold: '#D97706',
      menuOffset: 15,
      signature: 'Bandra House',
      occupiedTables: [1, 4, 6],
      reservedTables: [2, 5],
      staff: [
        {
          id: 'cc-staff-1',
          name: 'Rahul Sawant',
          email: 'rahul@chaiandco.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [1, 2, 3, 4],
          active: true,
        },
        {
          id: 'cc-staff-2',
          name: 'Simran Kaur',
          email: 'simran@chaiandco.com',
          password: 'staff123',
          role: 'Cashier',
          assignedTables: [5, 6],
          active: true,
        },
        {
          id: 'cc-staff-3',
          name: 'Devansh Mehta',
          email: 'dev@chaiandco.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [7, 8],
          active: true,
        },
      ],
    },
    {
      id: 'roast-rituals',
      tenantId: 'roast-rituals',
      name: 'Roast Rituals',
      city: 'Bengaluru',
      address: '89 12th Main Road, Indiranagar, Bengaluru 560038',
      phone: '+91 80 4112 9044',
      tagline: 'Precision pour-overs, Coorg microlots, and creative brunch plates in leafy Indiranagar.',
      story:
        'Built for Bengaluru coffee purists and remote creators, Roast Rituals roasts daily micro-batches with transparent brew recipes and welcoming garden seating.',
      openingHours: 'Mon–Sun · 7:30 AM to 11:00 PM',
      plan: 'Pro',
      status: 'Active',
      monthlyRevenueBase: 218400,
      adminName: 'Vikram Krishnan',
      adminEmail: 'manager@roastrituals.com',
      adminPassword: 'cafe123',
      accentPrimary: '#29170E',
      accentGold: '#B45309',
      menuOffset: 10,
      signature: 'Coorg Microlot',
      occupiedTables: [2, 3],
      reservedTables: [5, 7],
      staff: [
        {
          id: 'rr-staff-1',
          name: 'Meera Iyer',
          email: 'meera@roastrituals.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [1, 2, 3],
          active: true,
        },
        {
          id: 'rr-staff-2',
          name: 'Aditya Menon',
          email: 'aditya@roastrituals.com',
          password: 'staff123',
          role: 'Barista & Cashier',
          assignedTables: [4, 5],
          active: true,
        },
        {
          id: 'rr-staff-3',
          name: 'Pooja Gowda',
          email: 'pooja@roastrituals.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [6, 7, 8],
          active: true,
        },
      ],
    },
    {
      id: 'mocha-junction',
      tenantId: 'mocha-junction',
      name: 'Mocha Junction',
      city: 'Pune',
      address: '32 Lane 7, Koregaon Park, Pune 411001',
      phone: '+91 20 2615 3309',
      tagline: 'Velvety mochas, decadent fusion desserts, and tree-lined patio seating in Koregaon Park.',
      story:
        'A warm neighborhood hangout in Pune known for stone-ground chocolate mochas, lively evening chai sessions, and cozy patio tables.',
      openingHours: 'Mon–Sun · 8:30 AM to 11:30 PM',
      plan: 'Basic',
      status: 'Active',
      monthlyRevenueBase: 129800,
      adminName: 'Sneha Kulkarni',
      adminEmail: 'manager@mochajunction.com',
      adminPassword: 'cafe123',
      accentPrimary: '#361F13',
      accentGold: '#D97706',
      menuOffset: 5,
      signature: 'Koregaon Blend',
      occupiedTables: [1, 7],
      reservedTables: [5],
      staff: [
        {
          id: 'mj-staff-1',
          name: 'Nikhil Bhosale',
          email: 'nikhil@mochajunction.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [1, 2, 3, 4],
          active: true,
        },
        {
          id: 'mj-staff-2',
          name: 'Tara Deshmukh',
          email: 'tara@mochajunction.com',
          password: 'staff123',
          role: 'Cashier',
          assignedTables: [5, 6],
          active: true,
        },
        {
          id: 'mj-staff-3',
          name: 'Omkar Joshi',
          email: 'omkar@mochajunction.com',
          password: 'staff123',
          role: 'Waiter',
          assignedTables: [7, 8],
          active: true,
        },
      ],
    },
  ];

  const cafes = [];
  const categoriesByCafe = {};
  const seatingZonesByCafe = {};
  const menuByCafe = {};
  const tablesByCafe = {};
  const staffByCafe = {};
  const ordersByCafe = {};
  const bookingsByCafe = {};
  const paymentsByCafe = {};

  for (const bp of cafeBlueprints) {
    const codePrefix = bp.id
      .split('-')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const categories = createStarterCategoriesForCafe(bp.id);
    const seatingZones = createStarterSeatingZonesForCafe(bp.id);
    const menu = buildMenuForCafe(codePrefix, bp.menuOffset, bp.signature);
    const staffIds = bp.staff.map((s) => s.id);
    const tables = buildTables(bp.id, staffIds, bp.occupiedTables, bp.reservedTables);
    const orders = buildStarterOrders(bp.id, menu, tables, bp.staff);
    const payments = buildStarterPayments(bp.id, orders, bp.staff);
    const bookings = buildStarterBookings(bp.id, todayStr);

    cafes.push({
      id: bp.id,
      tenantId: bp.tenantId,
      name: bp.name,
      city: bp.city,
      address: bp.address,
      phone: bp.phone,
      tagline: bp.tagline,
      story: bp.story,
      openingHours: bp.openingHours,
      plan: bp.plan,
      status: bp.status,
      monthlyRevenueBase: bp.monthlyRevenueBase,
      adminName: bp.adminName,
      adminEmail: bp.adminEmail,
      adminPassword: bp.adminPassword,
      accentPrimary: bp.accentPrimary,
      accentGold: bp.accentGold,
      createdAt: '2026-10-01T09:00:00.000Z',
    });

    categoriesByCafe[bp.id] = categories;
    seatingZonesByCafe[bp.id] = seatingZones;
    menuByCafe[bp.id] = menu;
    tablesByCafe[bp.id] = tables;
    staffByCafe[bp.id] = bp.staff;
    ordersByCafe[bp.id] = orders;
    bookingsByCafe[bp.id] = bookings;
    paymentsByCafe[bp.id] = payments;
  }

  return {
    version: 1,
    superAdmin: {
      name: 'Aarav Mehta',
      email: 'superadmin@platform.com',
      password: 'admin123',
      role: 'SUPER_ADMIN',
    },
    cafes,
    categoriesByCafe,
    seatingZonesByCafe,
    menuByCafe,
    tablesByCafe,
    staffByCafe,
    ordersByCafe,
    bookingsByCafe,
    paymentsByCafe,
  };
}
