const API_BASE = "https://ccc-backend-43m1.onrender.com";
const WS_BASE = "wss://ccc-backend-43m1.onrender.com";

(() => {
  'use strict';

  const STORAGE_KEY = 'chilly_chills_cafe_demo_v1';
  const INVENTORY_STORAGE_KEY = 'chilly_chills_inventory_v1';
  const LAST_ORDER_STORAGE_KEY = 'chillyChillsLastOrder';
  const GROUP_STORAGE_PREFIX = 'chilly_chills_group_cart_';
  const GROUP_SESSION_KEY = 'chilly_chills_group_member_v1';
  const MAX_SLOT_CAPACITY = 15;
  const RESCHEDULE_MIN_MINS = 9 * 60 + 45;  // 09:45 AM
  const RESCHEDULE_MAX_MINS = 16 * 60 + 40; // 04:40 PM
  const RESCHEDULE_INVALID_MSG = 'Please pick a valid time later today between 9:45 AM and 4:40 PM. Next-day rescheduling is not allowed.';
  const MOOD_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'broke', label: '💸 Under ₹50' },
    { id: 'dash', label: '⚡ 5-Min' },
    { id: 'rainy', label: '🌧️ Comfort' },
    { id: 'study', label: '📚 Study' }
  ];
  const BREAK_SLOTS = [
    {
      id: 'break-1130',
      label: '11:30 AM',
      title: 'Break 1',
      hour: 11,
      minute: 30,
      windowStartHour: 11,
      windowStartMinute: 0,
      windowEndHour: 11,
      windowEndMinute: 25,
      opensLabel: '11:00 AM'
    },
    {
      id: 'break-1400',
      label: '2:00 PM',
      title: 'Break 2',
      hour: 14,
      minute: 0,
      windowStartHour: 13,
      windowStartMinute: 30,
      windowEndHour: 13,
      windowEndMinute: 55,
      opensLabel: '1:30 PM'
    }
  ];

  const TABLES = [
    'Table #01', 'Table #02', 'Table #03', 'Table #04',
    'Table #05', 'Table #06', 'Table #07', 'Table #08',
    'Table #09', 'Table #10', 'Table #11', 'Table #12',
    'Takeaway'
  ];

  const CATEGORIES = [
    'All',
    'Maggi',
    'Sandwiches',
    'Burgers',
    'Momos',
    'Fries & Snacks',
    'Tea & Coffee'
  ];

  const MENU_ITEMS = [
    // Maggi
    {
      id: 'maggi-classic',
      name: 'Classic Masala Maggi',
      category: 'Maggi',
      price: 45,
      prepTime: '6–8 min',
      image: 'images/maggi-classic.jpg',
      desc: 'Hot hostel-style masala noodles tossed with green peas & fresh coriander.',
      bestseller: false
    },
    {
      id: 'maggi-cheese',
      name: 'Double Cheese Maggi',
      category: 'Maggi',
      price: 65,
      prepTime: '8–10 min',
      image: 'images/maggi-cheese.jpg',
      desc: 'Rich melted cheddar & mozzarella folded into steaming masala Maggi.',
      bestseller: true
    },
    {
      id: 'maggi-tadka',
      name: 'Veg Tadka Maggi',
      category: 'Maggi',
      price: 60,
      prepTime: '8–10 min',
      image: 'images/maggi-tadka.jpg',
      desc: 'Sautéed onions, capsicum, tomatoes & roasted jeera tadka.',
      bestseller: false
    },
    {
      id: 'maggi-schezwan',
      name: 'Peri-Peri Schezwan Maggi',
      category: 'Maggi',
      price: 65,
      prepTime: '8–10 min',
      image: 'images/maggi-schezwan.jpg',
      desc: 'Fiery wok-tossed schezwan & peri-peri Maggi with spring onions.',
      bestseller: true
    },

    // Sandwiches
    {
      id: 'sandwich-grilled',
      name: 'Veg Grilled Sandwich',
      category: 'Sandwiches',
      price: 55,
      prepTime: '7–9 min',
      image: 'images/sandwich-grilled.jpg',
      desc: 'Crispy butter-grilled bread layered with fresh veggies & mint chutney.',
      bestseller: false
    },
    {
      id: 'sandwich-bombay',
      name: 'Bombay Masala Toast',
      category: 'Sandwiches',
      price: 50,
      prepTime: '6–8 min',
      image: 'images/sandwich-bombay.jpg',
      desc: 'Spiced aloo masala, green chutney, melted cheese & crunchy sev.',
      bestseller: true
    },
    {
      id: 'sandwich-cheese-corn',
      name: 'Cheese Corn Sandwich',
      category: 'Sandwiches',
      price: 75,
      prepTime: '8–10 min',
      image: 'images/sandwich-cheese-corn.jpg',
      desc: 'Creamy sweet corn, mozzarella melt & crushed black pepper.',
      bestseller: false
    },
    {
      id: 'sandwich-paneer',
      name: 'Paneer Tikka Sandwich',
      category: 'Sandwiches',
      price: 85,
      prepTime: '10–12 min',
      image: 'images/sandwich-paneer.jpg',
      desc: 'Smoky tandoori paneer cubes, capsicum, red onion & cheese grill.',
      bestseller: true
    },

    // Burgers
    {
      id: 'burger-aloo',
      name: 'Crispy Aloo Tikki Burger',
      category: 'Burgers',
      price: 50,
      prepTime: '7–9 min',
      image: 'images/burger-aloo.jpg',
      desc: 'Golden spiced potato patty with lettuce, tomato & tangy mint mayo.',
      bestseller: true
    },
    {
      id: 'burger-cheese',
      name: 'Double Cheese Burger',
      category: 'Burgers',
      price: 75,
      prepTime: '9–11 min',
      image: 'images/burger-cheese.jpg',
      desc: 'Twin crispy veg patties stacked with double cheddar & house sauce.',
      bestseller: false
    },
    {
      id: 'burger-paneer',
      name: 'Peri-Peri Paneer Burger',
      category: 'Burgers',
      price: 85,
      prepTime: '10–12 min',
      image: 'images/burger-paneer.jpg',
      desc: 'Thick peri-peri crusted paneer fillet, spicy mayo & crunchy slaw.',
      bestseller: true
    },

    // Momos
    {
      id: 'momos-steamed',
      name: 'Veg Steamed Momos',
      category: 'Momos',
      price: 60,
      prepTime: '8–10 min',
      image: 'images/momos-steamed.jpg',
      desc: '8 juicy steamed veg dumplings served with fiery red chili chutney.',
      bestseller: false
    },
    {
      id: 'momos-fried',
      name: 'Crispy Fried Momos',
      category: 'Momos',
      price: 70,
      prepTime: '9–11 min',
      image: 'images/momos-fried.jpg',
      desc: 'Crunchy golden-fried momos dusted with chaat masala & schezwan dip.',
      bestseller: false
    },
    {
      id: 'momos-tandoori',
      name: 'Schezwan Tandoori Momos',
      category: 'Momos',
      price: 85,
      prepTime: '10–12 min',
      image: 'images/momos-tandoori.jpg',
      desc: 'Char-glazed momos tossed in creamy tandoori schezwan sauce.',
      bestseller: true
    },

    // Fries & Snacks
    {
      id: 'fries-salted',
      name: 'Classic Salted Fries',
      category: 'Fries & Snacks',
      price: 60,
      prepTime: '6–8 min',
      image: 'images/fries-salted.jpg',
      desc: 'Crisp golden potato fries lightly salted, served with ketchup.',
      bestseller: false
    },
    {
      id: 'fries-periperi',
      name: 'Peri-Peri Masala Fries',
      category: 'Fries & Snacks',
      price: 75,
      prepTime: '7–9 min',
      image: 'images/fries-periperi.jpg',
      desc: 'Zesty peri-peri spiced fries paired with creamy garlic mayo.',
      bestseller: true
    },
    {
      id: 'fries-cheesy',
      name: 'Cheesy Loaded Fries',
      category: 'Fries & Snacks',
      price: 90,
      prepTime: '8–10 min',
      image: 'images/fries-cheesy.jpg',
      desc: 'Warm cheddar cheese drizzle, jalapeños, sweet corn & herbs.',
      bestseller: false
    },

    // Tea & Coffee
    {
      id: 'chai-kullad',
      name: 'Kullad Adrak Chai',
      category: 'Tea & Coffee',
      price: 20,
      prepTime: '3–5 min',
      image: 'images/chai-kullad.jpg',
      desc: 'Freshly brewed ginger tea served steaming hot in an earthy clay kullad.',
      bestseller: true
    },
    {
      id: 'chai-masala',
      name: 'Masala Chai',
      category: 'Tea & Coffee',
      price: 25,
      prepTime: '3–5 min',
      image: 'images/chai-masala.jpg',
      desc: 'Aromatic cardamom, cinnamon & clove kadak cutting chai.',
      bestseller: false
    },
    {
      id: 'coffee-hot',
      name: 'Hot Coffee',
      category: 'Tea & Coffee',
      price: 35,
      prepTime: '4–5 min',
      image: 'images/coffee-hot.jpg',
      desc: 'Classic whipped cafe-style frothy hot coffee dusted with cocoa.',
      bestseller: false
    },
    {
      id: 'coffee-cold',
      name: 'Thick Cold Coffee',
      category: 'Tea & Coffee',
      price: 60,
      prepTime: '4–6 min',
      image: 'images/coffee-cold.jpg',
      desc: 'Creamy blended iced coffee with rich chocolate swirl inside.',
      bestseller: true
    },
    {
      id: 'coffee-icecream',
      name: 'Cold Coffee with Ice Cream',
      category: 'Tea & Coffee',
      price: 80,
      prepTime: '5–6 min',
      image: 'images/coffee-icecream.jpg',
      desc: 'Thick cold coffee crowned with vanilla ice cream & choco drizzle.',
      bestseller: false
    }
  ];

  function createSeedOrders() {
    const now = Date.now();
    return [
      {
        id: 'CC-105',
        tokenNumber: '#CC-105',
        studentName: 'Riya Verma',
        table: 'Table #02',
        paymentMethod: 'upi',
        paymentLabel: 'PAID UPI',
        cashCode: null,
        cashCollected: true,
        status: 'ready',
        estTime: 'Ready Now',
        createdAt: now - 11 * 60000,
        items: [
          { id: 'maggi-cheese', name: 'Double Cheese Maggi', price: 65, qty: 1 },
          { id: 'coffee-cold', name: 'Thick Cold Coffee', price: 60, qty: 1 }
        ],
        total: 125
      },
      {
        id: 'CC-106',
        tokenNumber: '#CC-106',
        studentName: 'Kabir Mehta',
        table: 'Table #09',
        paymentMethod: 'upi',
        paymentLabel: 'PAID UPI',
        cashCode: null,
        cashCollected: true,
        status: 'preparing',
        estTime: '8–10 mins',
        createdAt: now - 5 * 60000,
        items: [
          { id: 'momos-tandoori', name: 'Schezwan Tandoori Momos', price: 85, qty: 1 },
          { id: 'chai-kullad', name: 'Kullad Adrak Chai', price: 20, qty: 2 }
        ],
        total: 125
      },
      {
        id: 'CC-107',
        tokenNumber: '#CC-107',
        studentName: 'Ananya Das',
        table: 'Takeaway',
        paymentMethod: 'cash',
        paymentLabel: 'CASH',
        cashCode: '3194',
        cashCollected: false,
        status: 'placed',
        estTime: '10–12 mins',
        createdAt: now - 2 * 60000,
        items: [
          { id: 'sandwich-bombay', name: 'Bombay Masala Toast', price: 50, qty: 2 },
          { id: 'fries-periperi', name: 'Peri-Peri Masala Fries', price: 75, qty: 1 }
        ],
        total: 175
      }
    ];
  }

  function createDefaultPersistedState() {
    return {
      nextTokenNum: 108,
      orders: createSeedOrders(),
      studentTokenIds: []
    };
  }

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultPersistedState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.orders)) {
        return createDefaultPersistedState();
      }
      return {
        nextTokenNum: Number(parsed.nextTokenNum) || 108,
        orders: parsed.orders,
        studentTokenIds: Array.isArray(parsed.studentTokenIds) ? parsed.studentTokenIds : []
      };
    } catch {
      return createDefaultPersistedState();
    }
  }

  function detectTableFromUrl() {
    try {
      const rawParam = new URLSearchParams(window.location.search).get('table');
      if (!rawParam) return null;
      const cleaned = rawParam.trim().toLowerCase();
      if (cleaned === 'takeaway') return 'Takeaway';
      if (/^\d+$/.test(cleaned)) {
        const num = Number(cleaned);
        if (num >= 1 && num <= 12) {
          return `Table #${String(num).padStart(2, '0')}`;
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  function detectGroupFromUrl() {
    try {
      const rawParam = new URLSearchParams(window.location.search).get('group');
      if (!rawParam) return null;
      const cleaned = rawParam.trim();
      return /^\d{4}$/.test(cleaned) ? cleaned : null;
    } catch {
      return null;
    }
  }

  function loadGroupCart(code) {
    if (!code) return null;
    try {
      const raw = localStorage.getItem(GROUP_STORAGE_PREFIX + code);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.code === code && Array.isArray(parsed.members) && Array.isArray(parsed.items)
        ? parsed
        : null;
    } catch {
      return null;
    }
  }

  function saveGroupCart(group) {
    if (!group || !group.code) return;
    try {
      localStorage.setItem(GROUP_STORAGE_PREFIX + group.code, JSON.stringify(group));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadGroupSession() {
    try {
      const raw = sessionStorage.getItem(GROUP_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.code && parsed.memberId && parsed.name ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveGroupSession(session) {
    try {
      if (!session) {
        sessionStorage.removeItem(GROUP_SESSION_KEY);
      } else {
        sessionStorage.setItem(GROUP_SESSION_KEY, JSON.stringify(session));
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }

  function createDefaultInventory() {
    return [
      {
        id: 'inv-maggi',
        name: 'Maggi Packets',
        icon: '🍜',
        currentStock: 6,
        unit: 'packets',
        maxCapacity: 40,
        lowThreshold: 8,
        usedToday: 18,
        linkedMenuIds: ['maggi-classic', 'maggi-cheese', 'maggi-tadka', 'maggi-schezwan']
      },
      {
        id: 'inv-bread',
        name: 'Bread Loaves',
        icon: '🍞',
        currentStock: 14,
        unit: 'packs',
        maxCapacity: 30,
        lowThreshold: 6,
        usedToday: 9,
        linkedMenuIds: ['sandwich-grilled', 'sandwich-bombay', 'sandwich-cheese-corn', 'sandwich-paneer']
      },
      {
        id: 'inv-cheese',
        name: 'Cheese Slices',
        icon: '🧀',
        currentStock: 5,
        unit: 'slices',
        maxCapacity: 40,
        lowThreshold: 8,
        usedToday: 15,
        linkedMenuIds: ['maggi-cheese', 'sandwich-cheese-corn', 'burger-cheese', 'fries-cheesy']
      },
      {
        id: 'inv-momos',
        name: 'Momos Plates',
        icon: '🥟',
        currentStock: 18,
        unit: 'plates',
        maxCapacity: 25,
        lowThreshold: 5,
        usedToday: 11,
        linkedMenuIds: ['momos-steamed', 'momos-fried', 'momos-tandoori']
      },
      {
        id: 'inv-fries',
        name: 'Fries Packs',
        icon: '🍟',
        currentStock: 11,
        unit: 'packs',
        maxCapacity: 25,
        lowThreshold: 5,
        usedToday: 5,
        linkedMenuIds: ['fries-salted', 'fries-periperi', 'fries-cheesy']
      },
      {
        id: 'inv-chai',
        name: 'Chai Patti / Milk',
        icon: '🍵',
        currentStock: 34,
        unit: 'cups',
        maxCapacity: 50,
        lowThreshold: 10,
        usedToday: 22,
        linkedMenuIds: ['chai-kullad', 'chai-masala']
      },
      {
        id: 'inv-coffee',
        name: 'Coffee Powder',
        icon: '☕',
        currentStock: 26,
        unit: 'cups',
        maxCapacity: 40,
        lowThreshold: 8,
        usedToday: 14,
        linkedMenuIds: ['coffee-hot', 'coffee-cold', 'coffee-icecream']
      },
      {
        id: 'inv-buns',
        name: 'Buns & Patties',
        icon: '🍔',
        currentStock: 16,
        unit: 'sets',
        maxCapacity: 24,
        lowThreshold: 6,
        usedToday: 3,
        linkedMenuIds: ['burger-aloo', 'burger-cheese', 'burger-paneer']
      }
    ];
  }

  function loadInventory() {
    try {
      const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
      if (!raw) return createDefaultInventory();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : createDefaultInventory();
    } catch {
      return createDefaultInventory();
    }
  }

  function saveInventory() {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(state.inventory));
    } catch {
      // Ignore storage quota errors
    }
  }

  const persisted = loadPersistedState();
  const urlTable = detectTableFromUrl();
  const urlGroupCode = detectGroupFromUrl();
  const initialSession = loadGroupSession();
  let initialGroupCart = initialSession ? loadGroupCart(initialSession.code) : null;
  if (initialGroupCart && !initialGroupCart.members.some((m) => m.id === initialSession.memberId)) {
    initialGroupCart = null;
  }
  const activeInitialSession = initialGroupCart ? initialSession : null;
  if (!activeInitialSession) saveGroupSession(null);

  const state = {
    view: 'student',
    selectedTable: (initialGroupCart && initialGroupCart.table) || urlTable || 'Table #04',
    selectedCategory: 'All',
    selectedMood: 'all',
    searchQuery: '',
    cart: {}, // { itemId: qty } (solo mode)
    paymentMethod: 'upi',
    pendingCashCode: generateFourDigitCode(),
    kitchenFilter: 'active',
    soundEnabled: true,
    splitPanelOpen: false,
    splitMode: 'equal', // 'equal' | 'exact'
    splitExactMemberIdx: 0,
    splitFriends: 2,
    splitUpiId: '',
    scheduleEnabled: false,
    selectedSlotId: 'break-1130',
    groupModalMode: 'create', // 'create' | 'join'
    groupShareOpen: true,
    groupCode: activeInitialSession ? activeInitialSession.code : null,
    groupMemberId: activeInitialSession ? activeInitialSession.memberId : null,
    groupMemberName: activeInitialSession ? activeInitialSession.name : '',
    groupCart: initialGroupCart,
    activeStudentTokenId: persisted.studentTokenIds[persisted.studentTokenIds.length - 1] || null,
    trackerExpanded: Boolean(persisted.studentTokenIds.length),
    nextTokenNum: persisted.nextTokenNum,
    orders: persisted.orders,
    studentTokenIds: persisted.studentTokenIds,
    inventory: loadInventory()
  };

  let hourlyDemandChartInstance = null;

  // Simulated campus rush baseline orders (combined with live state.orders)
  const SIMULATED_ITEM_BASELINE = {
    'Double Cheese Maggi': 46,
    'Thick Cold Coffee': 39,
    'Kullad Adrak Chai': 35,
    'Bombay Masala Toast': 28,
    'Schezwan Tandoori Momos': 24,
    'Peri-Peri Masala Fries': 21,
    'Crispy Aloo Tikki Burger': 19
  };

  // DOM References
  const el = {
    tabStudentView: document.getElementById('tabStudentView'),
    tabKitchenView: document.getElementById('tabKitchenView'),
    tabAnalyticsView: document.getElementById('tabAnalyticsView'),
    tabStockView: document.getElementById('tabStockView'),
    kitchenActiveBadge: document.getElementById('kitchenActiveBadge'),
    stockLowBadge: document.getElementById('stockLowBadge'),
    studentView: document.getElementById('studentView'),
    kitchenView: document.getElementById('kitchenView'),
    analyticsView: document.getElementById('analyticsView'),
    stockView: document.getElementById('stockView'),
    toastContainer: document.getElementById('toastContainer'),

    tableBadgeBtn: document.getElementById('tableBadgeBtn'),
    tableBadgeValue: document.getElementById('tableBadgeValue'),
    tableModalOverlay: document.getElementById('tableModalOverlay'),
    closeTableModalBtn: document.getElementById('closeTableModalBtn'),
    tableGrid: document.getElementById('tableGrid'),

    activeTokenMiniBar: document.getElementById('activeTokenMiniBar'),
    openActiveTokenBtn: document.getElementById('openActiveTokenBtn'),
    miniTokenText: document.getElementById('miniTokenText'),

    groupIdleBar: document.getElementById('groupIdleBar'),
    startGroupCartBtn: document.getElementById('startGroupCartBtn'),
    openJoinGroupBtn: document.getElementById('openJoinGroupBtn'),
    groupActivePanel: document.getElementById('groupActivePanel'),
    groupPanelTitle: document.getElementById('groupPanelTitle'),
    groupCodeBadge: document.getElementById('groupCodeBadge'),
    toggleGroupShareBtn: document.getElementById('toggleGroupShareBtn'),
    leaveGroupBtn: document.getElementById('leaveGroupBtn'),
    groupShareBox: document.getElementById('groupShareBox'),
    groupShareQrImg: document.getElementById('groupShareQrImg'),
    groupShareCodeBig: document.getElementById('groupShareCodeBig'),
    groupShareLinkInput: document.getElementById('groupShareLinkInput'),
    copyGroupLinkBtn: document.getElementById('copyGroupLinkBtn'),
    groupMembersStrip: document.getElementById('groupMembersStrip'),
    groupReadyToggleBtn: document.getElementById('groupReadyToggleBtn'),
    hostLockOrderBtn: document.getElementById('hostLockOrderBtn'),
    groupMemberWaitNote: document.getElementById('groupMemberWaitNote'),
    groupLockedBar: document.getElementById('groupLockedBar'),
    hostUnlockCartBtn: document.getElementById('hostUnlockCartBtn'),

    groupModalOverlay: document.getElementById('groupModalOverlay'),
    groupModalTitle: document.getElementById('groupModalTitle'),
    groupModalSub: document.getElementById('groupModalSub'),
    closeGroupModalBtn: document.getElementById('closeGroupModalBtn'),
    groupModalForm: document.getElementById('groupModalForm'),
    groupCodeFieldWrap: document.getElementById('groupCodeFieldWrap'),
    groupJoinCodeInput: document.getElementById('groupJoinCodeInput'),
    groupMemberNameInput: document.getElementById('groupMemberNameInput'),
    groupModalError: document.getElementById('groupModalError'),
    groupModalSubmitBtn: document.getElementById('groupModalSubmitBtn'),

    liveTokenSection: document.getElementById('liveTokenSection'),
    liveTokenCard: document.getElementById('liveTokenCard'),
    tokenNumberDisplay: document.getElementById('tokenNumberDisplay'),
    tokenPaymentBadge: document.getElementById('tokenPaymentBadge'),
    tokenGroupBadge: document.getElementById('tokenGroupBadge'),
    tokenTableDisplay: document.getElementById('tokenTableDisplay'),
    tokenTimeDisplay: document.getElementById('tokenTimeDisplay'),
    tokenReadyAlert: document.getElementById('tokenReadyAlert'),
    readyAlertSub: document.getElementById('readyAlertSub'),
    tokenCashAlert: document.getElementById('tokenCashAlert'),
    tokenCashCode: document.getElementById('tokenCashCode'),
    tokenCancelledBanner: document.getElementById('tokenCancelledBanner'),
    tokenCancelledTitle: document.getElementById('tokenCancelledTitle'),
    tokenCancelledSub: document.getElementById('tokenCancelledSub'),
    tokenSwapBanner: document.getElementById('tokenSwapBanner'),
    tokenSwapMessage: document.getElementById('tokenSwapMessage'),
    acceptSwapBtn: document.getElementById('acceptSwapBtn'),
    cancelRefundBtn: document.getElementById('cancelRefundBtn'),
    tokenScheduleBanner: document.getElementById('tokenScheduleBanner'),
    tokenScheduleHeadline: document.getElementById('tokenScheduleHeadline'),
    tokenScheduleCountdown: document.getElementById('tokenScheduleCountdown'),
    tokenRescheduleNoteDisplay: document.getElementById('tokenRescheduleNoteDisplay'),
    step1: document.getElementById('step1'),
    step2: document.getElementById('step2'),
    step2Sub: document.getElementById('step2Sub'),
    step3: document.getElementById('step3'),
    step3Title: document.getElementById('step3Title'),
    step3Sub: document.getElementById('step3Sub'),
    receiptStudentName: document.getElementById('receiptStudentName'),
    receiptTotalAmount: document.getElementById('receiptTotalAmount'),
    receiptItemsList: document.getElementById('receiptItemsList'),
    orderMoreBtn: document.getElementById('orderMoreBtn'),
    splitBillToggleBtn: document.getElementById('splitBillToggleBtn'),
    rescheduleTokenBtn: document.getElementById('rescheduleTokenBtn'),
    cancelTokenBtn: document.getElementById('cancelTokenBtn'),
    pitchKitchenJumpBtn: document.getElementById('pitchKitchenJumpBtn'),
    rescheduleModalOverlay: document.getElementById('rescheduleModalOverlay'),
    rescheduleModalSub: document.getElementById('rescheduleModalSub'),
    closeRescheduleModalBtn: document.getElementById('closeRescheduleModalBtn'),
    rescheduleClosedBanner: document.getElementById('rescheduleClosedBanner'),
    rescheduleForm: document.getElementById('rescheduleForm'),
    rescheduleTimeInput: document.getElementById('rescheduleTimeInput'),
    rescheduleNoteInput: document.getElementById('rescheduleNoteInput'),
    rescheduleErrorMsg: document.getElementById('rescheduleErrorMsg'),
    reschedulePreviewBox: document.getElementById('reschedulePreviewBox'),
    confirmRescheduleBtn: document.getElementById('confirmRescheduleBtn'),
    swapOfferModalOverlay: document.getElementById('swapOfferModalOverlay'),
    swapModalSub: document.getElementById('swapModalSub'),
    closeSwapModalBtn: document.getElementById('closeSwapModalBtn'),
    swapOfferForm: document.getElementById('swapOfferForm'),
    swapMessageInput: document.getElementById('swapMessageInput'),
    confirmSwapOfferBtn: document.getElementById('confirmSwapOfferBtn'),
    splitBillPanel: document.getElementById('splitBillPanel'),
    splitTotalRef: document.getElementById('splitTotalRef'),
    splitModeToggle: document.getElementById('splitModeToggle'),
    splitModeEqualBtn: document.getElementById('splitModeEqualBtn'),
    splitModeExactBtn: document.getElementById('splitModeExactBtn'),
    splitFriendsField: document.getElementById('splitFriendsField'),
    splitFriendsDecBtn: document.getElementById('splitFriendsDecBtn'),
    splitFriendsCount: document.getElementById('splitFriendsCount'),
    splitFriendsIncBtn: document.getElementById('splitFriendsIncBtn'),
    splitUpiInput: document.getElementById('splitUpiInput'),
    splitExactMembersList: document.getElementById('splitExactMembersList'),
    splitPerPersonLabel: document.getElementById('splitPerPersonLabel'),
    splitPerPersonText: document.getElementById('splitPerPersonText'),
    splitQrHint: document.getElementById('splitQrHint'),
    splitQrImg: document.getElementById('splitQrImg'),
    studentTokenSwitcher: document.getElementById('studentTokenSwitcher'),

    menuSearchInput: document.getElementById('menuSearchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    reorderUsualCard: document.getElementById('reorderUsualCard'),
    reorderUsualTotal: document.getElementById('reorderUsualTotal'),
    reorderUsualSummary: document.getElementById('reorderUsualSummary'),
    reorderUsualBtn: document.getElementById('reorderUsualBtn'),
    timeSuggestionPill: document.getElementById('timeSuggestionPill'),
    moodFilterTabs: document.getElementById('moodFilterTabs'),
    categoryTabs: document.getElementById('categoryTabs'),
    menuListContainer: document.getElementById('menuListContainer'),

    stickyCartBar: document.getElementById('stickyCartBar'),
    stickyGroupNamesStrip: document.getElementById('stickyGroupNamesStrip'),
    cartCountLabel: document.getElementById('cartCountLabel'),
    cartTotalLabel: document.getElementById('cartTotalLabel'),
    openCheckoutBtn: document.getElementById('openCheckoutBtn'),
    openCheckoutBtnText: document.getElementById('openCheckoutBtnText'),

    checkoutModalOverlay: document.getElementById('checkoutModalOverlay'),
    closeCheckoutModalBtn: document.getElementById('closeCheckoutModalBtn'),
    checkoutSectionTitle: document.getElementById('checkoutSectionTitle'),
    clearCartBtn: document.getElementById('clearCartBtn'),
    checkoutCartItems: document.getElementById('checkoutCartItems'),
    checkoutMemberSubtotals: document.getElementById('checkoutMemberSubtotals'),
    checkoutTotalLabel: document.getElementById('checkoutTotalLabel'),
    checkoutTotalAmount: document.getElementById('checkoutTotalAmount'),
    studentNameInput: document.getElementById('studentNameInput'),
    checkoutTableSelect: document.getElementById('checkoutTableSelect'),
    checkoutStockError: document.getElementById('checkoutStockError'),
    scheduleBreakToggle: document.getElementById('scheduleBreakToggle'),
    breakSlotsPanel: document.getElementById('breakSlotsPanel'),
    breakSlotsGrid: document.getElementById('breakSlotsGrid'),
    reverseTimingBox: document.getElementById('reverseTimingBox'),
    groupNonHostCheckoutNote: document.getElementById('groupNonHostCheckoutNote'),
    payOptUpi: document.getElementById('payOptUpi'),
    payOptCash: document.getElementById('payOptCash'),
    upiPayPanel: document.getElementById('upiPayPanel'),
    cashPayPanel: document.getElementById('cashPayPanel'),
    upiQrSvgWrap: document.getElementById('upiQrSvgWrap'),
    upiAmountText: document.getElementById('upiAmountText'),
    previewCashCode: document.getElementById('previewCashCode'),
    previewCashCodeInline: document.getElementById('previewCashCodeInline'),
    cashAmountText: document.getElementById('cashAmountText'),
    confirmUpiOrderBtn: document.getElementById('confirmUpiOrderBtn'),
    confirmCashOrderBtn: document.getElementById('confirmCashOrderBtn'),

    nowServingTokens: document.getElementById('nowServingTokens'),
    openQrGeneratorBtn: document.getElementById('openQrGeneratorBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    resetDemoBtn: document.getElementById('resetDemoBtn'),
    qrModalOverlay: document.getElementById('qrModalOverlay'),
    printQrCardsBtn: document.getElementById('printQrCardsBtn'),
    closeQrModalBtn: document.getElementById('closeQrModalBtn'),
    printableQrGrid: document.getElementById('printableQrGrid'),
    statActiveCount: document.getElementById('statActiveCount'),
    statPlacedCount: document.getElementById('statPlacedCount'),
    statPreparingCount: document.getElementById('statPreparingCount'),
    statReadyCount: document.getElementById('statReadyCount'),
    statCollectedCount: document.getElementById('statCollectedCount'),
    statCancelledCount: document.getElementById('statCancelledCount'),
    kitchenLowStockBanner: document.getElementById('kitchenLowStockBanner'),
    kitchenBatchAlert: document.getElementById('kitchenBatchAlert'),
    kitchenOrdersGrid: document.getElementById('kitchenOrdersGrid'),
    hourlyDemandChart: document.getElementById('hourlyDemandChart'),
    chartFallbackMsg: document.getElementById('chartFallbackMsg'),
    topItemsList: document.getElementById('topItemsList'),
    stockSummaryPills: document.getElementById('stockSummaryPills'),
    inventoryGrid: document.getElementById('inventoryGrid')
  };

  // ============================================
  // UTILITIES
  // ============================================
  function savePersistedState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          nextTokenNum: state.nextTokenNum,
          orders: state.orders,
          studentTokenIds: state.studentTokenIds
        })
      );
    } catch {
      // Ignore storage quota errors in private mode
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateFourDigitCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatClock12(ts) {
    return new Date(ts).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  function getSlotActiveCount(slotId) {
    return state.orders.filter(
      (o) => o.status !== 'collected' && o.status !== 'cancelled' && o.scheduledSlotId === slotId
    ).length;
  }

  function getBreakSlotWindowStatus(slot) {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = slot.windowStartHour * 60 + slot.windowStartMinute;
    const endMins = slot.windowEndHour * 60 + slot.windowEndMinute;
    if (nowMins < startMins) return 'before';
    if (nowMins > endMins) return 'closed';
    return 'open';
  }

  function getSlotScheduledTimestamp(slot) {
    const now = new Date();
    const target = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      slot.hour,
      slot.minute,
      0,
      0
    );
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target.getTime();
  }

  function isSameCalendarDay(tsA, tsB) {
    const a = new Date(tsA);
    const b = new Date(tsB);
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function minsToHHMM(totalMins) {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMins));
    const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
    const mm = String(clamped % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function getSameDayCustomTimestamp(order, timeStr) {
    if (!order || !timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
    const [hh, mm] = timeStr.split(':').map(Number);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    // Strictly bind to the order's calendar date (never roll over to next day)
    const orderDate = new Date(order.createdAt);
    const target = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate(), hh, mm, 0, 0);
    return { timestamp: target.getTime(), totalMins: hh * 60 + mm };
  }

  function getRescheduleWindowState(order) {
    const now = new Date();
    const sameDay = Boolean(order && isSameCalendarDay(order.createdAt, now.getTime()));
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nowMinsCeil = nowMins + (now.getSeconds() > 0 ? 1 : 0);
    const pastCutoff = nowMins > RESCHEDULE_MAX_MINS || (nowMins === RESCHEDULE_MAX_MINS && now.getSeconds() > 0);
    const closed = !sameDay || pastCutoff;
    const minAllowedMins = Math.max(RESCHEDULE_MIN_MINS, nowMinsCeil);
    return { sameDay, closed, now, nowMins, nowMinsCeil, minAllowedMins };
  }

  function getMaxPrepMinutesFromItems(items) {
    let maxMins = 8;
    if (Array.isArray(items) && items.length > 0) {
      maxMins = 0;
      for (const entry of items) {
        const menuItem = getMenuItem(entry.itemId || entry.id);
        const match = menuItem && menuItem.prepTime ? menuItem.prepTime.match(/(\d+)/) : null;
        const mins = match ? Number(match[1]) : 8;
        if (mins > maxMins) maxMins = mins;
      }
      if (maxMins <= 0) maxMins = 8;
    }
    return maxMins;
  }

  function getMaxCartPrepMinutes() {
    const { entries } = getCartTotals();
    return getMaxPrepMinutesFromItems(entries);
  }

  function formatCountdown(ms) {
    const totalSecs = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (hrs > 0) {
      return `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
    }
    return `${pad(mins)}m ${pad(secs)}s`;
  }

  function updateTokenScheduleCountdown(order) {
    if (!order || order.status === 'cancelled' || (!order.scheduledSlotId && !order.rescheduledAt)) {
      el.tokenScheduleBanner.hidden = true;
      return;
    }
    el.tokenScheduleBanner.hidden = false;
    el.tokenScheduleHeadline.textContent = order.rescheduledAt
      ? `🔁 Rescheduled to ${order.scheduledLabel}`
      : `Scheduled for ${order.scheduledLabel} (${order.scheduledTitle})`;

    if (order.rescheduleNote) {
      el.tokenRescheduleNoteDisplay.textContent = `"${order.rescheduleNote}"`;
      el.tokenRescheduleNoteDisplay.hidden = false;
    } else {
      el.tokenRescheduleNoteDisplay.hidden = true;
    }

    const startTimeStr = formatClock12(order.kitchenStartAt);
    const msLeft = order.kitchenStartAt - Date.now();

    if (order.status === 'collected') {
      el.tokenScheduleCountdown.textContent = `Picked up • ${order.scheduledLabel}`;
    } else if (order.status === 'ready') {
      el.tokenScheduleCountdown.textContent = `Ready right on time for ${order.scheduledLabel}!`;
    } else if (msLeft > 0) {
      el.tokenScheduleCountdown.textContent = `Kitchen starts in ${formatCountdown(msLeft)} at ${startTimeStr}`;
    } else {
      el.tokenScheduleCountdown.textContent = 'Kitchen is preparing your scheduled order now!';
    }
  }

  function formatRelativeTime(ts) {
    const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (mins === 0) return 'Just now';
    if (mins === 1) return '1m ago';
    return `${mins}m ago`;
  }

  function getMenuItem(id) {
    return MENU_ITEMS.find((item) => item.id === id);
  }

  function getCartEntries() {
    return Object.entries(state.cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = getMenuItem(id);
        return item ? { ...item, qty } : null;
      })
      .filter(Boolean);
  }

  function isInGroupCart() {
    return Boolean(state.groupCart && state.groupCode && state.groupMemberId);
  }

  function getCurrentGroupMember() {
    if (!isInGroupCart()) return null;
    return state.groupCart.members.find((m) => m.id === state.groupMemberId) || null;
  }

  function isGroupHost() {
    return Boolean(isInGroupCart() && state.groupCart.hostMemberId === state.groupMemberId);
  }

  function getBasePageUrl() {
    return window.location.origin && window.location.origin !== 'null'
      ? window.location.origin + window.location.pathname
      : window.location.href.split('?')[0].split('#')[0];
  }

  function getTableQueryValue(tableLabel) {
    return tableLabel === 'Takeaway'
      ? 'takeaway'
      : String(parseInt(String(tableLabel).replace(/\D/g, ''), 10) || 4);
  }

  function getGroupMemberSubtotals(group) {
    if (!group) return [];
    const byMember = new Map();
    for (const member of group.members) {
      byMember.set(member.id, {
        memberId: member.id,
        name: member.name,
        subtotal: 0,
        items: []
      });
    }
    for (const entry of group.items) {
      if (!byMember.has(entry.memberId)) {
        byMember.set(entry.memberId, {
          memberId: entry.memberId,
          name: entry.addedBy || 'Friend',
          subtotal: 0,
          items: []
        });
      }
      const bucket = byMember.get(entry.memberId);
      bucket.subtotal += entry.price * entry.qty;
      bucket.items.push(entry);
    }
    return Array.from(byMember.values());
  }

  function getCartTotals() {
    if (isInGroupCart()) {
      const entries = state.groupCart.items;
      let count = 0;
      let total = 0;
      for (const entry of entries) {
        count += entry.qty;
        total += entry.price * entry.qty;
      }
      return { entries, count, total };
    }
    const entries = getCartEntries();
    let count = 0;
    let total = 0;
    for (const entry of entries) {
      count += entry.qty;
      total += entry.price * entry.qty;
    }
    return { entries, count, total };
  }

  function playReadyChime() {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 880]; // D5 -> A5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.32);
      });
    } catch {
      // Audio playback blocked before interaction
    }
  }

  function showToast(message, variant = 'default') {
    const node = document.createElement('div');
    node.className = `toast ${variant === 'ready' ? 'toast-ready' : variant === 'error' ? 'toast-error' : ''}`;
    node.textContent = message;
    el.toastContainer.appendChild(node);
    setTimeout(() => {
      node.remove();
    }, 3200);
  }

  function buildUpiQrSvg(amount) {
    // Deterministic crisp QR-like vector matrix for visual UPI preview
    const size = 21;
    const seed = Number(amount) || 100;
    let cells = '';

    function drawFinder(ox, oy) {
      cells += `<rect x="${ox}" y="${oy}" width="7" height="7" rx="1" fill="#1A1D21"/>`;
      cells += `<rect x="${ox + 1}" y="${oy + 1}" width="5" height="5" fill="#FFFFFF"/>`;
      cells += `<rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" fill="#D32F2F"/>`;
    }

    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= size - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= size - 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        const hash = ((x * 37 + y * 53 + seed * 13 + x * y * 7) % 11);
        if (hash < 5 || (x === 6 && y % 2 === 0) || (y === 6 && x % 2 === 0)) {
          cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="#1A1D21"/>`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${cells}</svg>`;
  }

  // ============================================
  // RENDER: VIEW SWITCHER & HEADER
  // ============================================
  function switchView(viewName) {
    state.view = viewName;
    const isStudent = viewName === 'student';
    const isKitchen = viewName === 'kitchen';
    const isAnalytics = viewName === 'analytics';
    const isStock = viewName === 'stock';

    el.tabStudentView.classList.toggle('active', isStudent);
    el.tabStudentView.setAttribute('aria-selected', String(isStudent));
    el.tabKitchenView.classList.toggle('active', isKitchen);
    el.tabKitchenView.setAttribute('aria-selected', String(isKitchen));
    el.tabAnalyticsView.classList.toggle('active', isAnalytics);
    el.tabAnalyticsView.setAttribute('aria-selected', String(isAnalytics));
    el.tabStockView.classList.toggle('active', isStock);
    el.tabStockView.setAttribute('aria-selected', String(isStock));

    el.studentView.hidden = !isStudent;
    el.kitchenView.hidden = !isKitchen;
    el.analyticsView.hidden = !isAnalytics;
    el.stockView.hidden = !isStock;

    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderAll();
  }

  function isMenuItemSoldOut(menuItemId) {
    return state.inventory.some(
      (inv) => inv.linkedMenuIds.includes(menuItemId) && inv.currentStock <= 0
    );
  }

  function getStockTier(inv) {
    if (inv.currentStock <= inv.lowThreshold) {
      return { key: 'low', label: 'Restock Now!' };
    }
    const ratio = inv.maxCapacity > 0 ? inv.currentStock / inv.maxCapacity : 1;
    if (ratio <= 0.6) {
      return { key: 'mid', label: 'Watch Stock' };
    }
    return { key: 'good', label: 'Sufficient' };
  }

  function getDemandRecommendation(inv) {
    if (inv.usedToday >= 14) {
      const bulkQty = Math.max(15, Math.round(inv.maxCapacity * 0.6));
      return {
        key: 'high',
        badge: '🔥 High Demand • Buy in Bulk',
        note: `High orders today — stock +${bulkQty} ${inv.unit}`
      };
    }
    if (inv.usedToday >= 7) {
      const normQty = Math.round(inv.maxCapacity * 0.5);
      return {
        key: 'steady',
        badge: '⚖️ Steady • Normal Restock',
        note: `Keep ~${normQty} ${inv.unit} ready`
      };
    }
    return {
      key: 'low',
      badge: '❄️ Low Demand • Keep Low Stock',
      note: 'Low orders — avoid wastage'
    };
  }

  function deductInventoryForOrder(orderItems) {
    const newlySoldOut = [];
    for (const ordItem of orderItems) {
      const menuId = ordItem.id || ordItem.itemId;
      for (const inv of state.inventory) {
        if (inv.linkedMenuIds.includes(menuId)) {
          const prev = inv.currentStock;
          inv.currentStock = Math.max(0, inv.currentStock - ordItem.qty);
          inv.usedToday = (inv.usedToday || 0) + ordItem.qty;
          if (prev > 0 && inv.currentStock === 0) {
            newlySoldOut.push(inv.name);
          }
        }
      }
    }
    saveInventory();
    if (newlySoldOut.length > 0) {
      showToast(`⚠️ Sold out: ${newlySoldOut.join(', ')}`, 'error');
    }
  }

  function restockInventoryItem(invId, mode, customVal = null) {
    const inv = state.inventory.find((i) => i.id === invId);
    if (!inv) return;
    if (mode === 'add10') {
      inv.currentStock = Math.min(inv.maxCapacity, inv.currentStock + 10);
    } else if (mode === 'full') {
      inv.currentStock = inv.maxCapacity;
    } else if (mode === 'addCustom') {
      const qty = parseInt(customVal, 10);
      if (!Number.isFinite(qty) || qty <= 0) {
        showToast('Enter a valid quantity (1 or more)', 'error');
        return;
      }
      inv.currentStock = inv.currentStock + qty;
    } else if (mode === 'dec1') {
      inv.currentStock = Math.max(0, inv.currentStock - 1);
    } else if (mode === 'setExact') {
      const raw = window.prompt(`Set exact stock for ${inv.name} (${inv.unit}):`, String(inv.currentStock));
      if (raw === null) return;
      const parsed = parseInt(raw.trim(), 10);
      if (!Number.isFinite(parsed) || parsed < 0) {
        showToast('Please enter 0 or a positive whole number', 'error');
        return;
      }
      inv.currentStock = parsed;
    }
    saveInventory();
    renderAll();
    showToast(`✓ ${inv.name} updated: ${inv.currentStock} ${inv.unit}`, 'ready');
  }

  function validateLiveInventoryForOrder(orderItems) {
    const freshInv = loadInventory();
    state.inventory = freshInv;
    const neededMap = new Map();
    for (const item of orderItems) {
      const menuId = item.id || item.itemId;
      for (const inv of freshInv) {
        if (inv.linkedMenuIds.includes(menuId)) {
          const prev = neededMap.get(inv.id) || { inv, qty: 0, sampleName: item.name };
          prev.qty += item.qty;
          neededMap.set(inv.id, prev);
        }
      }
    }
    for (const { inv, qty, sampleName } of neededMap.values()) {
      if (qty > inv.currentStock) {
        const left = Math.max(0, inv.currentStock);
        return {
          ok: false,
          message: `Sorry! ${sampleName} just sold out (only ${left} left). Please remove or adjust it to continue.`
        };
      }
    }
    return { ok: true, message: '' };
  }

  function renderTableControls() {
    el.tableBadgeValue.textContent = `${state.selectedTable} ▾`;

    el.tableGrid.innerHTML = TABLES.map((table) => {
      const isTakeaway = table === 'Takeaway';
      const isSelected = table === state.selectedTable;
      return `
        <button
          type="button"
          class="table-opt-btn ${isTakeaway ? 'takeaway-opt' : ''} ${isSelected ? 'selected' : ''}"
          data-table="${escapeHtml(table)}"
        >
          ${isTakeaway ? '🛍️ Takeaway (Counter Pickup)' : table}
        </button>
      `;
    }).join('');

    el.checkoutTableSelect.innerHTML = TABLES.map((table) => {
      const selected = table === state.selectedTable ? 'selected' : '';
      return `<option value="${escapeHtml(table)}" ${selected}>${escapeHtml(table)}</option>`;
    }).join('');
  }

  function loadLastOrder() {
    try {
      const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveLastOrder(items, total, tokenNumber) {
    if (!Array.isArray(items) || items.length === 0) return;
    try {
      const normalized = items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        qty: item.qty
      }));
      localStorage.setItem(
        LAST_ORDER_STORAGE_KEY,
        JSON.stringify({
          items: normalized,
          total,
          tokenNumber: tokenNumber || null,
          savedAt: Date.now()
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function matchesMoodFilter(item, moodId) {
    if (!moodId || moodId === 'all') return true;
    if (moodId === 'broke') {
      return item.price <= 50;
    }
    if (moodId === 'dash') {
      const match = item.prepTime ? item.prepTime.match(/(\d+)/) : null;
      const minPrep = match ? Number(match[1]) : 10;
      return minPrep <= 6 || ['chai-kullad', 'chai-masala', 'coffee-hot', 'coffee-cold', 'coffee-icecream', 'fries-salted'].includes(item.id);
    }
    if (moodId === 'rainy') {
      return ['Maggi', 'Momos'].includes(item.category) || ['chai-kullad', 'chai-masala', 'coffee-hot'].includes(item.id);
    }
    if (moodId === 'study') {
      return ['Burgers', 'Sandwiches'].includes(item.category) || ['coffee-cold', 'coffee-icecream', 'fries-cheesy'].includes(item.id);
    }
    return true;
  }

  function renderTimeSuggestionBanner() {
    const now = new Date();
    const totalMins = now.getHours() * 60 + now.getMinutes();
    let msg = '';
    if (totalMins < 11 * 60 + 30) {
      msg = '☀️ Morning • Try Chai & Sandwich';
    } else if (totalMins >= 12 * 60 && totalMins <= 14 * 60 + 30) {
      msg = '🍽️ Rush Hour • Pick 5-Min Dash';
    } else if (totalMins >= 16 * 60 + 30) {
      msg = '☕ Evening • Hot Coffee & Momos';
    }
    if (msg) {
      el.timeSuggestionPill.textContent = msg;
      el.timeSuggestionPill.hidden = false;
    } else {
      el.timeSuggestionPill.hidden = true;
    }
  }

  function renderReorderUsualCard() {
    const last = loadLastOrder();
    if (!last) {
      el.reorderUsualCard.hidden = true;
      return;
    }
    const validItems = last.items.filter((i) => Boolean(getMenuItem(i.id)));
    if (validItems.length === 0) {
      el.reorderUsualCard.hidden = true;
      return;
    }
    const total = validItems.reduce((sum, i) => {
      const m = getMenuItem(i.id);
      return sum + (m ? m.price * i.qty : 0);
    }, 0);
    const summary = validItems.map((i) => `${i.qty}× ${i.name}`).join(', ');
    el.reorderUsualTotal.textContent = `₹${total}`;
    el.reorderUsualSummary.textContent = summary;
    el.reorderUsualCard.hidden = false;
  }

  function renderMoodFilterTabs() {
    el.moodFilterTabs.innerHTML = MOOD_FILTERS.map((mood) => {
      const active = mood.id === state.selectedMood ? 'active' : '';
      return `
        <button
          type="button"
          class="mood-tab ${active}"
          role="tab"
          aria-selected="${mood.id === state.selectedMood}"
          data-mood="${mood.id}"
        >
          ${escapeHtml(mood.label)}
        </button>
      `;
    }).join('');
  }

  // ============================================
  // RENDER: CATEGORY TABS & MENU
  // ============================================
  function renderCategoryTabs() {
    el.categoryTabs.innerHTML = CATEGORIES.map((cat) => {
      const active = cat === state.selectedCategory ? 'active' : '';
      return `
        <button
          type="button"
          class="cat-tab ${active}"
          role="tab"
          aria-selected="${cat === state.selectedCategory}"
          data-category="${escapeHtml(cat)}"
        >
          ${escapeHtml(cat)}
        </button>
      `;
    }).join('');
  }

  function renderGroupCartBanner() {
    if (!isInGroupCart()) {
      el.groupIdleBar.hidden = false;
      el.groupActivePanel.hidden = true;
      return;
    }

    const group = state.groupCart;
    const me = getCurrentGroupMember();
    const host = group.members.find((m) => m.id === group.hostMemberId);
    const isHost = isGroupHost();
    const totalCount = group.items.reduce((sum, item) => sum + item.qty, 0);
    const allReady = group.members.length > 0 && group.members.every((m) => m.ready);

    el.groupIdleBar.hidden = true;
    el.groupActivePanel.hidden = false;

    el.groupPanelTitle.textContent = isHost ? 'Buddy Run (Host)' : 'Buddy Run';
    el.groupCodeBadge.textContent = `CODE ${group.code}`;

    // Share Box (Code + Link + QR)
    el.toggleGroupShareBtn.setAttribute('aria-expanded', String(state.groupShareOpen));
    el.groupShareBox.hidden = !state.groupShareOpen;
    if (state.groupShareOpen) {
      const shareLink = `${getBasePageUrl()}?table=${getTableQueryValue(group.table)}&group=${group.code}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(shareLink)}`;
      el.groupShareCodeBig.textContent = group.code;
      el.groupShareLinkInput.value = shareLink;
      if (el.groupShareQrImg.getAttribute('src') !== qrUrl) {
        el.groupShareQrImg.setAttribute('src', qrUrl);
      }
    }

    // Members Strip
    el.groupMembersStrip.innerHTML = group.members.map((m) => {
      const isMe = m.id === state.groupMemberId;
      const roleTag = m.id === group.hostMemberId ? ' (Host)' : '';
      const statusText = m.ready ? '✓ Ready' : 'Selecting...';
      return `
        <span class="group-member-chip ${m.ready ? 'is-ready' : ''} ${isMe ? 'is-me' : ''}">
          <span>${escapeHtml(m.name)}${roleTag}</span>
          <span class="group-member-status">• ${statusText}</span>
        </span>
      `;
    }).join('');

    // Ready & Host Lock/Place Controls
    const myReady = Boolean(me && me.ready);
    el.groupReadyToggleBtn.classList.toggle('is-ready', myReady);
    el.groupReadyToggleBtn.textContent = myReady ? '✓ Ready (Tap to Edit)' : "I'm Done / Ready";
    el.groupReadyToggleBtn.disabled = Boolean(group.locked);

    if (isHost) {
      el.hostLockOrderBtn.hidden = false;
      el.hostLockOrderBtn.disabled = totalCount === 0;
      el.hostLockOrderBtn.classList.toggle('all-ready', allReady && totalCount > 0);
      el.hostLockOrderBtn.textContent = allReady && totalCount > 0
        ? '✓ Lock & Place Group Order'
        : '🔒 Lock & Place Group Order';
      el.groupMemberWaitNote.hidden = true;
    } else {
      el.hostLockOrderBtn.hidden = true;
      el.groupMemberWaitNote.hidden = false;
      el.groupMemberWaitNote.textContent = group.locked
        ? `${host ? host.name : 'Host'} is placing the order…`
        : `Waiting for ${host ? host.name : 'host'} to finalize.`;
    }

    el.groupLockedBar.hidden = !group.locked;
    el.hostUnlockCartBtn.hidden = !isHost || !group.locked;
  }

  function renderMenuCard(item) {
    let controlHtml = '';
    let othersTagHtml = '';
    const soldOut = isMenuItemSoldOut(item.id);

    if (soldOut) {
      controlHtml = `<button type="button" class="btn-sold-out" disabled>Sold Out</button>`;
    } else if (isInGroupCart()) {
      const group = state.groupCart;
      const me = getCurrentGroupMember();
      const myEntry = group.items.find((e) => e.itemId === item.id && e.memberId === state.groupMemberId);
      const myQty = myEntry ? myEntry.qty : 0;
      const othersEntries = group.items.filter((e) => e.itemId === item.id && e.memberId !== state.groupMemberId);
      const lockedForMe = Boolean(group.locked || (me && me.ready));

      if (othersEntries.length > 0) {
        const names = othersEntries.map((e) => `${escapeHtml(e.addedBy)} (${e.qty}×)`).join(', ');
        othersTagHtml = `<span class="menu-group-others-tag">Added by ${names}</span>`;
      }

      if (lockedForMe) {
        controlHtml = myQty > 0
          ? `<span class="menu-locked-pill">You: ${myQty}× 🔒</span>`
          : `<span class="menu-locked-pill">${group.locked ? 'Locked' : 'Ready ✓'}</span>`;
      } else if (myQty === 0) {
        controlHtml = `<button type="button" class="btn-add-item" data-action="add" data-id="${item.id}">+ ADD</button>`;
      } else {
        controlHtml = `
          <div class="qty-stepper" aria-label="Your quantity for ${escapeHtml(item.name)}">
            <button type="button" class="qty-btn" data-action="dec" data-id="${item.id}" aria-label="Decrease">−</button>
            <span class="qty-val">${myQty}</span>
            <button type="button" class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="Increase">+</button>
          </div>
        `;
      }
    } else {
      const qty = state.cart[item.id] || 0;
      controlHtml = qty === 0
        ? `<button type="button" class="btn-add-item" data-action="add" data-id="${item.id}">+ ADD</button>`
        : `
          <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(item.name)}">
            <button type="button" class="qty-btn" data-action="dec" data-id="${item.id}" aria-label="Decrease">−</button>
            <span class="qty-val">${qty}</span>
            <button type="button" class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="Increase">+</button>
          </div>
        `;
    }

    const shortPrepMatch = item.prepTime ? item.prepTime.match(/(\d+)/) : null;
    const prepBadgeLabel = shortPrepMatch ? `${shortPrepMatch[1]}m` : '8m';

    return `
      <article class="menu-card ${soldOut ? 'is-sold-out' : ''}">
        <div class="menu-img-wrap">
          <img class="menu-img" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />
          ${soldOut
        ? '<span class="img-soldout-badge">Sold Out</span>'
        : `<span class="img-prep-badge">⏱ ${escapeHtml(prepBadgeLabel)}</span>`}
          ${!soldOut && item.bestseller ? '<span class="bestseller-tag">★ Top</span>' : ''}
        </div>
        <div class="menu-info">
          <div class="menu-title-row">
            <span class="veg-mark" title="Vegetarian"></span>
            <h4 class="menu-item-name">${escapeHtml(item.name)}</h4>
          </div>
          ${othersTagHtml}
          <div class="menu-bottom-row">
            <span class="menu-price">₹${item.price}</span>
            ${controlHtml}
          </div>
        </div>
      </article>
    `;
  }

  function renderMenu() {
    const query = state.searchQuery.trim().toLowerCase();
    el.clearSearchBtn.hidden = query.length === 0;

    const filtered = MENU_ITEMS.filter((item) => {
      const matchCat = state.selectedCategory === 'All' || item.category === state.selectedCategory;
      const matchMood = matchesMoodFilter(item, state.selectedMood);
      const matchQuery = !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.desc.toLowerCase().includes(query);
      return matchCat && matchMood && matchQuery;
    });

    if (filtered.length === 0) {
      el.menuListContainer.innerHTML = `
        <div class="empty-menu-state">
          <p><strong>No dishes matched your current filter</strong></p>
          <p>Try switching mood/category filters or searching for Maggi, Momos, Sandwich, Fries, or Chai.</p>
        </div>
      `;
      return;
    }

    const categoriesToRender = state.selectedCategory === 'All'
      ? CATEGORIES.slice(1)
      : [state.selectedCategory];

    el.menuListContainer.innerHTML = categoriesToRender.map((cat) => {
      const catItems = filtered.filter((item) => item.category === cat);
      if (catItems.length === 0) return '';
      return `
        <div class="menu-group">
          <div class="menu-group-header">
            <h3 class="menu-group-title">${escapeHtml(cat)}</h3>
            <span class="menu-group-count">${catItems.length} ${catItems.length === 1 ? 'item' : 'items'}</span>
          </div>
          <div class="menu-cards-stack">
            ${catItems.map(renderMenuCard).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderStickyCart() {
    const { entries, count, total } = getCartTotals();
    if (count === 0) {
      el.stickyCartBar.hidden = true;
      el.stickyGroupNamesStrip.hidden = true;
      return;
    }
    el.stickyCartBar.hidden = false;

    if (isInGroupCart()) {
      el.stickyGroupNamesStrip.hidden = false;
      el.stickyGroupNamesStrip.innerHTML = entries
        .map((e) => `${escapeHtml(e.addedBy)} added ${e.qty}× ${escapeHtml(e.name)}`)
        .join('  •  ');
      el.cartCountLabel.textContent = `👥 Buddy Run • ${count} ${count === 1 ? 'Item' : 'Items'}`;
      el.cartTotalLabel.textContent = `₹${total}`;
      el.openCheckoutBtnText.textContent = isGroupHost() ? 'Review & Place' : 'View Group Cart';
    } else {
      el.stickyGroupNamesStrip.hidden = true;
      el.cartCountLabel.textContent = `${count} ${count === 1 ? 'Item' : 'Items'} Added`;
      el.cartTotalLabel.textContent = `₹${total}`;
      el.openCheckoutBtnText.textContent = 'Checkout';
    }
  }

  // ============================================
  // RENDER: STUDENT LIVE DIGITAL TOKEN TRACKER
  // ============================================
  function getActiveStudentOrder() {
    if (!state.activeStudentTokenId) return null;
    return state.orders.find((o) => o.id === state.activeStudentTokenId) || null;
  }

  function renderStudentTokenTracker() {
    const order = getActiveStudentOrder();
    if (!order) {
      el.liveTokenSection.hidden = true;
      el.activeTokenMiniBar.hidden = true;
      return;
    }

    const statusLabelMap = {
      placed: 'Sent to Kitchen',
      preparing: 'Preparing Now',
      ready: 'READY FOR PICKUP!',
      collected: 'Collected',
      cancelled: order.refundEligible ? 'Cancelled (Refund Eligible)' : 'Cancelled (Non-Refundable)'
    };

    // Mini pill bar when collapsed
    if (!state.trackerExpanded) {
      el.liveTokenSection.hidden = true;
      el.activeTokenMiniBar.hidden = false;
      el.openActiveTokenBtn.classList.toggle('is-ready', order.status === 'ready');
      el.miniTokenText.textContent = `Token ${order.tokenNumber} • ${statusLabelMap[order.status] || 'Active'}`;
      return;
    }

    el.activeTokenMiniBar.hidden = true;
    el.liveTokenSection.hidden = false;

    el.liveTokenCard.className = `live-token-card status-${order.status}`;
    el.tokenNumberDisplay.textContent = order.tokenNumber;

    el.tokenPaymentBadge.className = `payment-status-pill ${order.paymentMethod === 'upi' ? 'paid' : 'cash'}`;
    el.tokenPaymentBadge.textContent = order.paymentMethod === 'upi'
      ? 'PAID UPI'
      : (order.cashCollected ? 'CASH PAID' : `CASH • CODE ${order.cashCode}`);

    if (order.isGroupOrder && Array.isArray(order.memberSubtotals) && order.memberSubtotals.length > 0) {
      el.tokenGroupBadge.hidden = false;
      el.tokenGroupBadge.textContent = `GROUP ORDER (${order.memberSubtotals.length} Members)`;
    } else {
      el.tokenGroupBadge.hidden = true;
    }

    el.tokenTableDisplay.textContent = order.table;
    el.tokenTimeDisplay.textContent = formatTime(order.createdAt);

    const isCancelled = order.status === 'cancelled';

    // Cancelled, Swap Offer, Ready & Cash alerts
    el.tokenCancelledBanner.hidden = !isCancelled;
    if (isCancelled) {
      el.tokenCancelledTitle.textContent = order.refundEligible
        ? 'Order Cancelled (Refund Eligible)'
        : 'Order Cancelled (Non-Refundable)';
      const refundTag = order.refundEligible ? 'Refund eligible (stockout)' : 'Non-refundable';
      el.tokenCancelledSub.textContent = order.cancelledAt
        ? `Cancelled at ${formatClock12(order.cancelledAt)} • ${refundTag}`
        : refundTag;
    }

    const showSwapOffer = !isCancelled && order.swapOffer && order.swapOffer.status === 'pending';
    el.tokenSwapBanner.hidden = !showSwapOffer;
    if (showSwapOffer) {
      el.tokenSwapMessage.textContent = order.swapOffer.message;
    }

    el.tokenReadyAlert.hidden = isCancelled || order.status !== 'ready';
    el.readyAlertSub.textContent = `Collect Token ${order.tokenNumber} at Counter`;

    el.tokenCashAlert.hidden = isCancelled || !(order.paymentMethod === 'cash' && !order.cashCollected && order.status !== 'collected');
    el.tokenCashCode.textContent = order.cashCode || '----';

    // Show/hide Reschedule & Cancel actions (available anytime until cancelled)
    el.rescheduleTokenBtn.hidden = isCancelled;
    el.cancelTokenBtn.hidden = isCancelled;

    updateTokenScheduleCountdown(order);

    // 3-Step Progress Bar
    const trackerNode = el.step1.closest('.progress-tracker');
    if (trackerNode) trackerNode.hidden = isCancelled;

    el.step1.className = 'progress-step completed';
    el.step2.className = 'progress-step';
    el.step3.className = 'progress-step';

    if (order.status === 'placed') {
      el.step2Sub.textContent = `Est. ${order.estTime} • Queued directly on kitchen screen`;
    } else if (order.status === 'preparing') {
      el.step2.classList.add('active-preparing');
      el.step2Sub.textContent = `Est. ${order.estTime} • Chef is preparing your order now`;
    } else if (order.status === 'ready') {
      el.step2.classList.add('completed');
      el.step2Sub.textContent = 'Freshly prepared & packed!';
      el.step3.classList.add('active-ready');
    } else if (order.status === 'collected') {
      el.step2.classList.add('completed');
      el.step3.classList.add('completed');
    }

    el.step3Title.textContent = `READY FOR PICKUP! Collect Token ${order.tokenNumber} at Counter`;
    el.step3Sub.textContent = order.status === 'ready'
      ? `Show digital token ${order.tokenNumber} at pickup counter — no paper slip needed!`
      : order.status === 'collected'
        ? 'Order handed over. Enjoy your food!'
        : 'Turns bright green automatically when marked ready in Kitchen View';

    // Receipt details
    el.receiptStudentName.textContent = order.studentName;
    el.receiptTotalAmount.textContent = `₹${order.total}`;
    if (order.isGroupOrder && Array.isArray(order.memberSubtotals) && order.memberSubtotals.length > 0) {
      el.receiptItemsList.innerHTML = order.memberSubtotals.map((m) => `
        <div class="receipt-member-group">
          <div class="receipt-member-head">
            <span>${escapeHtml(m.name)}</span>
            <span>₹${m.subtotal}</span>
          </div>
          ${m.items.map((item) => `
            <div class="receipt-line">
              <span>${item.qty} × ${escapeHtml(item.name)}</span>
              <span>₹${item.price * item.qty}</span>
            </div>
          `).join('')}
        </div>
      `).join('');
    } else {
      el.receiptItemsList.innerHTML = order.items.map((item) => `
        <div class="receipt-line">
          <span>${item.qty} × ${escapeHtml(item.name)}</span>
          <span>₹${item.price * item.qty}</span>
        </div>
      `).join('');
    }

    renderSplitBillPanel(order);

    // Multi-token switcher if student placed multiple orders
    const studentOrders = state.studentTokenIds
      .map((id) => state.orders.find((o) => o.id === id))
      .filter(Boolean);

    if (studentOrders.length > 1) {
      el.studentTokenSwitcher.hidden = false;
      el.studentTokenSwitcher.innerHTML = studentOrders.map((ord) => `
        <button
          type="button"
          class="token-chip-btn ${ord.id === order.id ? 'active' : ''}"
          data-switch-token="${escapeHtml(ord.id)}"
        >
          ${escapeHtml(ord.tokenNumber)} (${ord.status === 'ready' ? '🔔 Ready' : ord.status})
        </button>
      `).join('');
    } else {
      el.studentTokenSwitcher.hidden = true;
    }
  }

  function renderSplitBillPanel(order) {
    if (!order) {
      el.splitBillPanel.hidden = true;
      el.splitBillToggleBtn.setAttribute('aria-expanded', 'false');
      return;
    }

    el.splitBillToggleBtn.setAttribute('aria-expanded', String(state.splitPanelOpen));
    el.splitBillPanel.hidden = !state.splitPanelOpen;
    if (!state.splitPanelOpen) return;

    const memberSubs = Array.isArray(order.memberSubtotals)
      ? order.memberSubtotals.filter((m) => m.subtotal > 0)
      : [];
    const hasExactSplit = memberSubs.length > 0;

    if (!hasExactSplit && state.splitMode === 'exact') {
      state.splitMode = 'equal';
    }

    el.splitModeToggle.hidden = !hasExactSplit;
    el.splitModeEqualBtn.classList.toggle('active', state.splitMode === 'equal');
    el.splitModeExactBtn.classList.toggle('active', state.splitMode === 'exact');

    el.splitTotalRef.textContent = `Total ₹${order.total}`;
    if (el.splitUpiInput.value !== state.splitUpiId) {
      el.splitUpiInput.value = state.splitUpiId;
    }

    let payAmount = '0.00';
    let noteSuffix = 'Split';

    if (hasExactSplit && state.splitMode === 'exact') {
      el.splitFriendsField.hidden = true;
      el.splitExactMembersList.hidden = false;
      const safeIdx = Math.min(state.splitExactMemberIdx, memberSubs.length - 1);
      state.splitExactMemberIdx = safeIdx;
      const selectedMember = memberSubs[safeIdx];
      payAmount = Number(selectedMember.subtotal).toFixed(2);
      noteSuffix = String(selectedMember.name).replace(/[^a-zA-Z0-9]/g, '') || 'Member';

      el.splitExactMembersList.innerHTML = memberSubs.map((m, idx) => `
        <button
          type="button"
          class="split-exact-chip ${idx === safeIdx ? 'active' : ''}"
          data-exact-member-idx="${idx}"
        >
          <span>${escapeHtml(m.name)}</span>
          <strong>₹${Number(m.subtotal).toFixed(2)}</strong>
        </button>
      `).join('');

      el.splitPerPersonLabel.innerHTML = `${escapeHtml(selectedMember.name)} pays: <strong>₹${payAmount}</strong>`;
    } else {
      el.splitFriendsField.hidden = false;
      el.splitExactMembersList.hidden = true;
      const friends = Math.max(2, state.splitFriends);
      payAmount = (order.total / friends).toFixed(2);
      el.splitFriendsCount.textContent = String(friends);
      el.splitPerPersonLabel.innerHTML = `Each friend pays: <strong>₹${payAmount}</strong>`;
    }

    const upiId = state.splitUpiId.trim();
    if (upiId && upiId.includes('@')) {
      const tokenSlug = String(order.id || order.tokenNumber).replace(/^#/, '');
      const upiUri = `upi://pay?pa=${upiId}&pn=ChillyChillsSplit&am=${payAmount}&cu=INR&tn=Token_${tokenSlug}_${noteSuffix}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(upiUri)}`;
      if (el.splitQrImg.getAttribute('src') !== qrUrl) {
        el.splitQrImg.setAttribute('src', qrUrl);
      }
      el.splitQrImg.hidden = false;
      el.splitQrHint.hidden = true;
    } else {
      el.splitQrImg.hidden = true;
      el.splitQrHint.hidden = false;
    }
  }

  // ============================================
  // RENDER: CHECKOUT DRAWER
  // ============================================
  function renderCheckoutDrawer() {
    const { entries, count, total } = getCartTotals();
    const inGroup = isInGroupCart();
    const isHost = isGroupHost();
    const me = getCurrentGroupMember();

    el.checkoutSectionTitle.textContent = inGroup
      ? `Group Cart • Code ${state.groupCart.code}`
      : 'Your Order';
    el.clearCartBtn.hidden = inGroup;

    if (entries.length === 0) {
      el.checkoutCartItems.innerHTML = '<p style="margin:0;color:#5F6672;font-size:0.85rem;">Your cart is empty.</p>';
    } else if (inGroup) {
      const group = state.groupCart;
      el.checkoutCartItems.innerHTML = entries.map((entry) => {
        const isMine = entry.memberId === state.groupMemberId;
        const canEdit = isMine && !group.locked && !(me && me.ready);
        const ownerLabel = `${escapeHtml(entry.addedBy)} added ${entry.qty}×`;

        return `
          <div class="checkout-cart-row is-group-entry">
            <div class="checkout-item-left">
              <span class="veg-mark"></span>
              <div class="checkout-entry-meta">
                <span class="checkout-added-tag ${isMine ? '' : 'is-other'}">${ownerLabel}</span>
                <span class="checkout-item-name">${escapeHtml(entry.name)}</span>
              </div>
            </div>
            <div class="checkout-item-right">
              ${canEdit ? `
                <div class="mini-stepper">
                  <button type="button" data-checkout-dec-entry="${escapeHtml(entry.entryId)}" aria-label="Decrease">−</button>
                  <span>${entry.qty}</span>
                  <button type="button" data-checkout-inc-entry="${escapeHtml(entry.entryId)}" aria-label="Increase">+</button>
                </div>
                <button type="button" class="btn-remove-entry" data-checkout-remove-entry="${escapeHtml(entry.entryId)}" aria-label="Remove item">✕</button>
              ` : `
                <span class="checkout-readonly-tag">${isMine ? 'Locked' : `Added by ${escapeHtml(entry.addedBy)}`}</span>
              `}
              <strong>₹${entry.price * entry.qty}</strong>
            </div>
          </div>
        `;
      }).join('');
    } else {
      el.checkoutCartItems.innerHTML = entries.map((item) => `
        <div class="checkout-cart-row">
          <div class="checkout-item-left">
            <span class="veg-mark"></span>
            <span class="checkout-item-name">${escapeHtml(item.name)}</span>
          </div>
          <div class="checkout-item-right">
            <div class="mini-stepper">
              <button type="button" data-checkout-dec="${item.id}" aria-label="Decrease">−</button>
              <span>${item.qty}</span>
              <button type="button" data-checkout-inc="${item.id}" aria-label="Increase">+</button>
            </div>
            <strong>₹${item.price * item.qty}</strong>
          </div>
        </div>
      `).join('');
    }

    if (inGroup) {
      const subtotals = getGroupMemberSubtotals(state.groupCart);
      el.checkoutMemberSubtotals.hidden = false;
      el.checkoutMemberSubtotals.innerHTML = `
        <span class="subtotal-strip-title">Person-wise Subtotals</span>
        <div class="member-subtotal-chips">
          ${subtotals.map((m) => `
            <span class="member-subtotal-chip">${escapeHtml(m.name)}: <span>₹${m.subtotal}</span></span>
          `).join('')}
        </div>
      `;
      el.checkoutTotalLabel.textContent = `Total: ${count} ${count === 1 ? 'Item' : 'Items'}`;
      const hostMember = state.groupCart.members.find((m) => m.id === state.groupCart.hostMemberId);
      const hostName = hostMember ? hostMember.name : 'Host';
      if (!el.studentNameInput.value.trim()) {
        el.studentNameInput.value = `${hostName}'s Group`;
      }
      el.groupNonHostCheckoutNote.hidden = isHost;
      el.groupNonHostCheckoutNote.textContent = `Only host (${hostName}) can finalize and place this combined group order.`;
      el.confirmUpiOrderBtn.disabled = !isHost || count === 0;
      el.confirmCashOrderBtn.disabled = !isHost || count === 0;
    } else {
      el.checkoutMemberSubtotals.hidden = true;
      el.checkoutTotalLabel.textContent = 'Total Payable';
      el.groupNonHostCheckoutNote.hidden = true;
      el.confirmUpiOrderBtn.disabled = false;
      el.confirmCashOrderBtn.disabled = false;
    }

    el.checkoutTotalAmount.textContent = `₹${total}`;
    el.upiAmountText.textContent = `₹${total}`;
    el.cashAmountText.textContent = `₹${total}`;
    el.previewCashCode.textContent = state.pendingCashCode;
    el.previewCashCodeInline.textContent = state.pendingCashCode;
    el.upiQrSvgWrap.innerHTML = buildUpiQrSvg(total);

    renderBreakSlotsSection();

    const isUpi = state.paymentMethod === 'upi';
    el.payOptUpi.classList.toggle('active', isUpi);
    el.payOptCash.classList.toggle('active', !isUpi);
    el.upiPayPanel.hidden = !isUpi;
    el.cashPayPanel.hidden = isUpi;
  }

  function renderBreakSlotsSection() {
    el.scheduleBreakToggle.checked = state.scheduleEnabled;
    el.breakSlotsPanel.hidden = !state.scheduleEnabled;
    if (!state.scheduleEnabled) return;

    const slotStates = BREAK_SLOTS.map((slot) => {
      const used = getSlotActiveCount(slot.id);
      const left = Math.max(0, MAX_SLOT_CAPACITY - used);
      const windowStatus = getBreakSlotWindowStatus(slot);
      const isFull = left === 0;
      const isOpen = windowStatus === 'open';
      const disabled = !isOpen || isFull;
      return { slot, left, windowStatus, isFull, isOpen, disabled };
    });

    // Ensure selected slot is open & available if one exists
    const currentState = slotStates.find((s) => s.slot.id === state.selectedSlotId);
    if (!currentState || currentState.disabled) {
      const firstOpen = slotStates.find((s) => !s.disabled);
      if (firstOpen) state.selectedSlotId = firstOpen.slot.id;
    }

    el.breakSlotsGrid.innerHTML = slotStates.map(({ slot, left, windowStatus, isFull, disabled }) => {
      const isLow = !disabled && left <= 4;
      const isActive = state.selectedSlotId === slot.id && !disabled;
      let statusClass = '';
      let statusText = `${left} of ${MAX_SLOT_CAPACITY} spots left`;

      if (windowStatus === 'before') {
        statusClass = 'is-upcoming';
        statusText = `Opens at ${slot.opensLabel}`;
      } else if (windowStatus === 'closed') {
        statusClass = 'is-closed';
        statusText = 'Closed';
      } else if (isFull) {
        statusClass = 'is-full';
        statusText = `Full (0 of ${MAX_SLOT_CAPACITY} left)`;
      } else if (isLow) {
        statusClass = 'is-low';
      }

      return `
        <button
          type="button"
          class="break-slot-btn ${isActive ? 'active' : ''}"
          data-break-slot="${slot.id}"
          ${disabled ? 'disabled' : ''}
        >
          <span class="break-slot-time">${escapeHtml(slot.label)}</span>
          <span class="break-slot-title">${escapeHtml(slot.title)}</span>
          <span class="break-slot-spots ${statusClass}">${escapeHtml(statusText)}</span>
        </button>
      `;
    }).join('');

    const activeSlotObj = slotStates.find((s) => s.slot.id === state.selectedSlotId && !s.disabled);
    if (!activeSlotObj) {
      el.reverseTimingBox.hidden = false;
      el.reverseTimingBox.textContent = 'No break window open right now (11:00–11:25 AM • 1:30–1:55 PM). Turn off to order now.';
      return;
    }

    const prepMins = getMaxCartPrepMinutes();
    const scheduledFor = getSlotScheduledTimestamp(activeSlotObj.slot);
    const kitchenStartAt = scheduledFor - prepMins * 60000;
    el.reverseTimingBox.hidden = false;
    el.reverseTimingBox.textContent = `Kitchen starts at ${formatClock12(kitchenStartAt)} (${prepMins} min prep) — Ready at ${activeSlotObj.slot.label}`;
  }

  // ============================================
  // RENDER: KITCHEN & COUNTER LIVE BOARD (VIEW 2)
  // ============================================
  function renderKitchenBoard() {
    const placedOrders = state.orders.filter((o) => o.status === 'placed');
    const preparingOrders = state.orders.filter((o) => o.status === 'preparing');
    const readyOrders = state.orders.filter((o) => o.status === 'ready');
    const collectedOrders = state.orders.filter((o) => o.status === 'collected');
    const cancelledOrders = state.orders.filter((o) => o.status === 'cancelled');
    const activeOrders = state.orders.filter((o) => o.status !== 'collected' && o.status !== 'cancelled');

    // Update top pill badge & filter counts
    el.kitchenActiveBadge.hidden = activeOrders.length === 0;
    el.kitchenActiveBadge.textContent = String(activeOrders.length);

    el.statActiveCount.textContent = String(activeOrders.length);
    el.statPlacedCount.textContent = String(placedOrders.length);
    el.statPreparingCount.textContent = String(preparingOrders.length);
    el.statReadyCount.textContent = String(readyOrders.length);
    el.statCollectedCount.textContent = String(collectedOrders.length);
    el.statCancelledCount.textContent = String(cancelledOrders.length);

    // Live Pickup Display Strip
    if (readyOrders.length === 0) {
      el.nowServingTokens.innerHTML = '<span class="no-serving-text">No ready tokens right now</span>';
    } else {
      el.nowServingTokens.innerHTML = readyOrders
        .map((o) => `<span class="serving-token-chip">${escapeHtml(o.tokenNumber)}</span>`)
        .join('');
    }

    // Low Stock Alert Banner on Kitchen Board
    const lowItems = state.inventory.filter((inv) => inv.currentStock <= inv.lowThreshold);
    el.stockLowBadge.hidden = lowItems.length === 0;
    el.stockLowBadge.textContent = String(lowItems.length);

    if (lowItems.length === 0) {
      el.kitchenLowStockBanner.hidden = true;
      el.kitchenLowStockBanner.innerHTML = '';
    } else {
      const previewList = lowItems.slice(0, 3).map((i) => `${escapeHtml(i.name)} (${i.currentStock} left)`).join(', ');
      const extra = lowItems.length > 3 ? ` +${lowItems.length - 3} more` : '';
      el.kitchenLowStockBanner.hidden = false;
      el.kitchenLowStockBanner.innerHTML = `
        <span>⚠️ ${lowItems.length} ${lowItems.length === 1 ? 'item' : 'items'} running low — ${previewList}${extra}</span>
        <button type="button" class="btn-banner-stock" data-open-stock="true">Open Stock →</button>
      `;
    }

    // Smart Kitchen Batching Alert (active orders: status !== 'collected')
    const batchMap = new Map();
    const sortedActive = [...activeOrders].sort((a, b) => a.createdAt - b.createdAt);
    for (const ord of sortedActive) {
      for (const item of ord.items) {
        if (!batchMap.has(item.name)) {
          batchMap.set(item.name, { name: item.name, totalQty: 0, tokens: [] });
        }
        const entry = batchMap.get(item.name);
        entry.totalQty += item.qty;
        if (!entry.tokens.includes(ord.tokenNumber)) {
          entry.tokens.push(ord.tokenNumber);
        }
      }
    }
    const batchEntries = Array.from(batchMap.values())
      .filter((entry) => entry.totalQty >= 2)
      .sort((a, b) => b.totalQty - a.totalQty);

    if (batchEntries.length === 0) {
      el.kitchenBatchAlert.hidden = true;
      el.kitchenBatchAlert.innerHTML = '';
    } else {
      el.kitchenBatchAlert.hidden = false;
      el.kitchenBatchAlert.innerHTML = `
        <div class="batch-alert-header">
          <span class="batch-alert-title">⚡ Smart Batching Alert</span>
          <span class="batch-alert-count">${batchEntries.length} ${batchEntries.length === 1 ? 'Batch' : 'Batches'}</span>
        </div>
        <div class="batch-cards-list">
          ${batchEntries.map((entry) => {
        const tokenWord = entry.tokens.length === 1 ? 'Token' : 'Tokens';
        return `
              <div class="batch-item-card">
                Batch Alert: Make <strong>${entry.totalQty}x ${escapeHtml(entry.name)}</strong> together (${tokenWord} ${escapeHtml(entry.tokens.join(', '))})
              </div>
            `;
      }).join('')}
        </div>
      `;
    }

    // Oldest waiting order gets the Priority badge
    const waitingOrders = sortedActive.filter((o) => o.status === 'placed' || o.status === 'preparing');
    const priorityOrderId = waitingOrders.length > 0 ? waitingOrders[0].id : null;

    // Filter cards (oldest-first Priority Queue for active/waiting orders)
    let visibleOrders = sortedActive;
    if (state.kitchenFilter !== 'active') {
      visibleOrders = state.orders
        .filter((o) => o.status === state.kitchenFilter)
        .sort((a, b) => (state.kitchenFilter === 'collected' || state.kitchenFilter === 'cancelled'
          ? b.createdAt - a.createdAt
          : a.createdAt - b.createdAt));
    }

    // Update filter pill active state
    document.querySelectorAll('.kitchen-filter-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === state.kitchenFilter);
    });

    if (visibleOrders.length === 0) {
      el.kitchenOrdersGrid.innerHTML = `
        <div class="k-empty">
          <strong>No orders in this queue</strong>
          <p style="margin:6px 0 0;font-size:0.85rem;">Place a new order in Student View to see it appear here instantly.</p>
        </div>
      `;
      return;
    }

    el.kitchenOrdersGrid.innerHTML = visibleOrders.map((order) => {
      const payBadge = order.paymentMethod === 'upi'
        ? '<span class="payment-status-pill paid">PAID UPI</span>'
        : `<span class="payment-status-pill cash">${order.cashCollected ? 'CASH PAID' : `CASH • ${escapeHtml(order.cashCode)}`}</span>`;

      let actionButtons = '';
      if (order.status === 'placed') {
        actionButtons = `
          <div class="k-pending-actions">
            <button type="button" class="k-action-btn k-btn-prepare" data-kitchen-action="preparing" data-order-id="${escapeHtml(order.id)}">
              👨‍🍳 Start Preparing
            </button>
            <button type="button" class="k-action-btn k-btn-oos" data-open-swap="${escapeHtml(order.id)}">
              ⚠️ Out of Stock
            </button>
          </div>
        `;
      } else if (order.status === 'preparing') {
        actionButtons = `
          <button type="button" class="k-action-btn k-btn-ready" data-kitchen-action="ready" data-order-id="${escapeHtml(order.id)}">
            🔔 Mark Ready (Notify Student)
          </button>
        `;
      } else if (order.status === 'ready') {
        actionButtons = `
          <button type="button" class="k-action-btn k-btn-collect" data-kitchen-action="collected" data-order-id="${escapeHtml(order.id)}">
            ✓ Order Collected at Counter
          </button>
        `;
      } else if (order.status === 'cancelled') {
        actionButtons = `<span style="font-size:0.8rem;color:#B71C1C;font-weight:700;text-align:center;">${order.refundEligible ? 'Cancelled (Stockout • Refund Eligible)' : 'Cancelled by student • Non-refundable'}</span>`;
      } else {
        actionButtons = `<span style="font-size:0.8rem;color:#5F6672;font-weight:600;text-align:center;">Completed & Picked Up</span>`;
      }

      const swapPillHtml = order.swapOffer && order.status !== 'cancelled'
        ? (order.swapOffer.status === 'accepted'
          ? '<span class="k-swap-status-pill is-accepted">✓ Swap Accepted • Meet at Counter</span>'
          : (order.swapOffer.status === 'pending'
            ? `<span class="k-swap-status-pill">⚠️ Swap Offered: "${escapeHtml(order.swapOffer.message)}"</span>`
            : ''))
        : '';

      const scheduleBadgeHtml = order.rescheduledAt
        ? `<span class="k-reschedule-badge">🔁 Rescheduled to ${escapeHtml(order.scheduledLabel)}${order.rescheduleNote ? `<span class="k-reschedule-note">"${escapeHtml(order.rescheduleNote)}"</span>` : ''}</span>`
        : (order.scheduledSlotId
          ? `<span class="k-schedule-badge">⏰ ${escapeHtml(order.scheduledLabel)} • Start ${escapeHtml(formatClock12(order.kitchenStartAt))}</span>`
          : '');

      return `
        <article class="kitchen-card k-${order.status}">
          <div>
            <div class="kitchen-card-top">
              <div>
                <div class="k-token-row">
                  <div class="k-token-num">${escapeHtml(order.tokenNumber)}</div>
                  ${order.id === priorityOrderId ? '<span class="k-priority-badge">Priority</span>' : ''}
                  ${order.status === 'cancelled' ? '<span class="k-cancelled-badge">Cancelled</span>' : ''}
                </div>
                <span class="k-table-tag">${escapeHtml(order.table)}</span>
                ${scheduleBadgeHtml}
                ${swapPillHtml}
                ${order.isGroupOrder && Array.isArray(order.memberSubtotals) && order.memberSubtotals.length > 0
          ? `<span class="k-group-badge">GROUP ORDER (${order.memberSubtotals.length} Members)</span>`
          : ''}
              </div>
              <div class="k-badges-right">
                ${payBadge}
                <span style="font-size:0.74rem;color:#5F6672;">${formatRelativeTime(order.createdAt)}</span>
              </div>
            </div>

            <div class="k-student-meta" style="margin-top:10px;">
              <span>${order.isGroupOrder ? 'Group' : 'Student'}: <strong>${escapeHtml(order.studentName)}</strong></span>
              <span>${formatTime(order.createdAt)}</span>
            </div>

            <div class="k-items-list">
              ${order.isGroupOrder && Array.isArray(order.memberSubtotals) && order.memberSubtotals.length > 0
          ? order.memberSubtotals.map((m) => `
                  <div class="k-member-group">
                    <div class="k-member-head">
                      <span>${escapeHtml(m.name)}</span>
                      <span>₹${m.subtotal}</span>
                    </div>
                    ${m.items.map((item) => `
                      <div class="k-item-line">
                        <span><span class="k-item-qty">${item.qty}×</span> ${escapeHtml(item.name)}</span>
                        <span style="font-size:0.82rem;color:#5F6672;">₹${item.price * item.qty}</span>
                      </div>
                    `).join('')}
                  </div>
                `).join('')
          : order.items.map((item) => `
                  <div class="k-item-line">
                    <span><span class="k-item-qty">${item.qty}×</span> ${escapeHtml(item.name)}</span>
                    <span style="font-size:0.82rem;color:#5F6672;">₹${item.price * item.qty}</span>
                  </div>
                `).join('')}
            </div>
          </div>

          <div class="k-card-footer">
            <div class="k-total-line">
              <span>${order.paymentMethod === 'upi' ? 'Paid via UPI' : 'Express Cash Counter'}</span>
              <strong>₹${order.total}</strong>
            </div>
            ${actionButtons}
          </div>
        </article>
      `;
    }).join('');
  }

  // ============================================
  // RENDER: ANALYTICS & DEMAND FORECASTING (VIEW 3)
  // ============================================
  function renderAnalyticsView() {
    // Top 5 Fast-Moving Items (dynamic state.orders + simulated campus baseline)
    const itemCounts = { ...SIMULATED_ITEM_BASELINE };
    for (const order of state.orders) {
      for (const item of order.items) {
        itemCounts[item.name] = (itemCounts[item.name] || 0) + item.qty;
      }
    }
    const topFive = Object.entries(itemCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxCount = topFive.length > 0 ? topFive[0][1] : 1;

    el.topItemsList.innerHTML = topFive.map(([name, qty], idx) => {
      const pct = Math.max(12, Math.round((qty / maxCount) * 100));
      return `
        <li class="top-item-row">
          <div class="top-item-meta">
            <span><span class="top-item-rank">${idx + 1}</span>${escapeHtml(name)}</span>
            <span class="top-item-qty">${qty} sold</span>
          </div>
          <div class="top-item-bar-track">
            <div class="top-item-bar-fill" style="width:${pct}%"></div>
          </div>
        </li>
      `;
    }).join('');

    // Hourly Demand Bar Chart (only create/update when Analytics tab is visible)
    if (state.view !== 'analytics') return;

    if (typeof window.Chart === 'undefined') {
      el.hourlyDemandChart.hidden = true;
      el.chartFallbackMsg.hidden = false;
      return;
    }

    el.hourlyDemandChart.hidden = false;
    el.chartFallbackMsg.hidden = true;

    const labels = [
      '9 AM', '10 AM', '11 AM', '12 PM',
      '1 PM', '1:30 PM', '2 PM', '2:30 PM',
      '3 PM', '4 PM', '5 PM', '6 PM'
    ];
    const extraLive = state.orders.length;
    const data = [14, 22, 28, 36, 62 + extraLive, 74 + extraLive, 68, 52, 34, 41, 32, 18];
    const peakIndices = new Set([4, 5, 6, 7]); // 1:00 PM – 2:30 PM lunch peak
    const bgColors = data.map((_, i) => (peakIndices.has(i) ? '#D32F2F' : 'rgba(211, 47, 47, 0.28)'));
    const borderColors = data.map((_, i) => (peakIndices.has(i) ? '#B71C1C' : 'rgba(211, 47, 47, 0.45)'));

    if (hourlyDemandChartInstance) {
      hourlyDemandChartInstance.data.datasets[0].data = data;
      hourlyDemandChartInstance.update();
      return;
    }

    const ctx = el.hourlyDemandChart.getContext('2d');
    hourlyDemandChartInstance = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Expected Orders',
            data,
            backgroundColor: bgColors,
            borderColor: borderColors,
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label(context) {
                const suffix = peakIndices.has(context.dataIndex) ? ' orders (Lunch Peak)' : ' orders';
                return `${context.parsed.y}${suffix}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#5F6672', font: { size: 11 } },
            grid: { color: '#E6E8EC' }
          },
          x: {
            ticks: { color: '#5F6672', font: { size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderStockView() {
    let lowCount = 0;
    let midCount = 0;
    let goodCount = 0;

    el.inventoryGrid.innerHTML = state.inventory.map((inv) => {
      const tier = getStockTier(inv);
      if (tier.key === 'low') lowCount += 1;
      else if (tier.key === 'mid') midCount += 1;
      else goodCount += 1;

      const pct = Math.max(0, Math.min(100, Math.round((inv.currentStock / inv.maxCapacity) * 100)));
      const demand = getDemandRecommendation(inv);
      const atMax = inv.currentStock >= inv.maxCapacity;

      return `
        <article class="inv-card tier-${tier.key}">
          <div class="inv-card-top">
            <div class="inv-name-wrap">
              <span class="inv-icon">${inv.icon}</span>
              <h3 class="inv-name">${escapeHtml(inv.name)}</h3>
            </div>
            <span class="inv-status-pill tier-${tier.key}">${escapeHtml(tier.label)}</span>
          </div>

          <div class="inv-qty-row">
            <span>
              <button type="button" class="inv-qty-edit-btn" data-restock-action="setExact" data-inv-id="${escapeHtml(inv.id)}" title="Click to set exact count">
                <strong>${inv.currentStock}</strong>
                <span class="inv-edit-hint">✎</span>
              </button>
              / ${inv.maxCapacity} ${escapeHtml(inv.unit)}
            </span>
            <span>Used: ${inv.usedToday || 0}</span>
          </div>

          <div class="inv-progress-track">
            <div class="inv-progress-fill tier-${tier.key}" style="width:${pct}%"></div>
          </div>

          <div class="inv-demand-box">
            <span class="inv-demand-badge demand-${demand.key}">${escapeHtml(demand.badge)}</span>
            <span class="inv-demand-note">${escapeHtml(demand.note)}</span>
          </div>

          <div class="inv-custom-row">
            <button type="button" class="btn-inv-dec" data-restock-action="dec1" data-inv-id="${escapeHtml(inv.id)}" ${inv.currentStock <= 0 ? 'disabled' : ''} aria-label="Remove 1">
              −1
            </button>
            <input type="number" min="1" step="1" class="inv-custom-input" placeholder="Qty" data-custom-qty-for="${escapeHtml(inv.id)}" aria-label="Custom restock quantity for ${escapeHtml(inv.name)}" />
            <button type="button" class="btn-inv-custom-add" data-restock-action="addCustom" data-inv-id="${escapeHtml(inv.id)}">
              + Add
            </button>
          </div>

          <div class="inv-actions">
            <button type="button" class="btn-inv-add10" data-restock-action="add10" data-inv-id="${escapeHtml(inv.id)}" ${atMax ? 'disabled' : ''}>
              +10
            </button>
            <button type="button" class="btn-inv-full" data-restock-action="full" data-inv-id="${escapeHtml(inv.id)}" ${atMax ? 'disabled' : ''}>
              Full Restock
            </button>
          </div>
        </article>
      `;
    }).join('');

    el.stockSummaryPills.innerHTML = `
      <span class="stock-summary-pill tier-low">🔴 ${lowCount} Low</span>
      <span class="stock-summary-pill tier-mid">🟡 ${midCount} Mid</span>
      <span class="stock-summary-pill tier-good">🟢 ${goodCount} Good</span>
    `;
  }

  function renderAll() {
    renderTableControls();
    renderGroupCartBanner();
    renderReorderUsualCard();
    renderTimeSuggestionBanner();
    renderMoodFilterTabs();
    renderCategoryTabs();
    renderMenu();
    renderStickyCart();
    renderStudentTokenTracker();
    renderKitchenBoard();
    renderAnalyticsView();
    renderStockView();
    if (!el.checkoutModalOverlay.hidden) {
      renderCheckoutDrawer();
    }
  }

  // ============================================
  // MUTATIONS & ACTIONS
  // ============================================
  function openGroupModal(mode, prefillCode = '') {
    state.groupModalMode = mode;
    el.groupModalError.hidden = true;
    el.groupMemberNameInput.value = state.groupMemberName || '';
    if (mode === 'create') {
      el.groupModalTitle.textContent = 'Start Group Cart (Buddy Run)';
      el.groupModalSub.textContent = `Friends at ${state.selectedTable} add items into 1 combined token`;
      el.groupCodeFieldWrap.hidden = true;
      el.groupJoinCodeInput.required = false;
      el.groupModalSubmitBtn.textContent = 'Create Group Cart & Get Join Code';
    } else {
      el.groupModalTitle.textContent = 'Join Group Cart';
      el.groupModalSub.textContent = 'Enter the 4-digit code & your name to add your dishes';
      el.groupCodeFieldWrap.hidden = false;
      el.groupJoinCodeInput.required = true;
      el.groupJoinCodeInput.value = prefillCode;
      el.groupModalSubmitBtn.textContent = 'Join Live Group Cart';
    }
    el.groupModalOverlay.hidden = false;
    setTimeout(() => {
      if (mode === 'join' && !prefillCode) {
        el.groupJoinCodeInput.focus();
      } else {
        el.groupMemberNameInput.focus();
      }
    }, 80);
  }

  function handleGroupModalSubmit(e) {
    e.preventDefault();
    const name = el.groupMemberNameInput.value.trim();
    if (!name) {
      el.groupModalError.hidden = false;
      el.groupModalError.textContent = 'Please enter your name.';
      return;
    }

    if (state.groupModalMode === 'create') {
      let code = generateFourDigitCode();
      while (loadGroupCart(code)) {
        code = generateFourDigitCode();
      }
      const memberId = `m_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      // Pull any existing solo cart items into the host's group cart
      const seededItems = getCartEntries().map((entry) => ({
        entryId: `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        itemId: entry.id,
        name: entry.name,
        price: entry.price,
        qty: entry.qty,
        addedBy: name,
        memberId
      }));
      state.cart = {};

      const group = {
        code,
        table: state.selectedTable,
        hostMemberId: memberId,
        locked: false,
        placedTokenId: null,
        createdAt: Date.now(),
        members: [{ id: memberId, name, isHost: true, ready: false, joinedAt: Date.now() }],
        items: seededItems
      };

      saveGroupCart(group);
      saveGroupSession({ code, memberId, name });
      state.groupCode = code;
      state.groupMemberId = memberId;
      state.groupMemberName = name;
      state.groupCart = group;
      state.groupShareOpen = true;
      el.groupModalOverlay.hidden = true;
      renderAll();
      showToast(`Group Cart started! Code: ${code}`, 'ready');
      return;
    }

    // Join mode
    const code = el.groupJoinCodeInput.value.trim();
    if (!/^\d{4}$/.test(code)) {
      el.groupModalError.hidden = false;
      el.groupModalError.textContent = 'Please enter a valid 4-digit Join Code.';
      return;
    }
    const existing = loadGroupCart(code);
    if (!existing) {
      el.groupModalError.hidden = false;
      el.groupModalError.textContent = `Group code ${code} not found on this browser/device. Start a new Buddy Run or check the code.`;
      return;
    }
    if (existing.placedTokenId) {
      el.groupModalError.hidden = false;
      el.groupModalError.textContent = `Group cart ${code} has already been ordered (Token #${existing.placedTokenId}).`;
      return;
    }

    const memberId = `m_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    existing.members.push({ id: memberId, name, isHost: false, ready: false, joinedAt: Date.now() });
    saveGroupCart(existing);
    saveGroupSession({ code, memberId, name });

    state.groupCode = code;
    state.groupMemberId = memberId;
    state.groupMemberName = name;
    state.groupCart = existing;
    state.selectedTable = existing.table;
    state.groupShareOpen = false;
    el.groupModalOverlay.hidden = true;
    renderAll();
    showToast(`Joined Buddy Run ${code} as ${name}!`, 'ready');
  }

  function updateGroupItemEntry(itemId, delta) {
    if (!isInGroupCart()) return;
    const latest = loadGroupCart(state.groupCode) || state.groupCart;
    const me = latest.members.find((m) => m.id === state.groupMemberId);
    if (latest.locked) {
      showToast('Cart is locked by the host for checkout', 'error');
      return;
    }
    if (me && me.ready) {
      showToast('Tap "Ready (Tap to Edit)" before changing items', 'error');
      return;
    }

    const idx = latest.items.findIndex((e) => e.itemId === itemId && e.memberId === state.groupMemberId);
    if (idx >= 0) {
      const nextQty = Math.max(0, latest.items[idx].qty + delta);
      if (nextQty === 0) {
        latest.items.splice(idx, 1);
      } else {
        latest.items[idx].qty = nextQty;
      }
    } else if (delta > 0) {
      const menuItem = getMenuItem(itemId);
      if (!menuItem) return;
      latest.items.push({
        entryId: `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        itemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        qty: delta,
        addedBy: state.groupMemberName,
        memberId: state.groupMemberId
      });
    }

    state.groupCart = latest;
    saveGroupCart(latest);
    renderGroupCartBanner();
    renderMenu();
    renderStickyCart();
    if (!el.checkoutModalOverlay.hidden) {
      renderCheckoutDrawer();
    }
  }

  function updateGroupEntryById(entryId, delta, removeAll = false) {
    if (!isInGroupCart()) return;
    const latest = loadGroupCart(state.groupCode) || state.groupCart;
    const idx = latest.items.findIndex((e) => e.entryId === entryId);
    if (idx === -1) return;
    const entry = latest.items[idx];
    if (entry.memberId !== state.groupMemberId) {
      showToast(`Only ${entry.addedBy} can edit this item`, 'error');
      return;
    }
    const me = latest.members.find((m) => m.id === state.groupMemberId);
    if (latest.locked || (me && me.ready)) {
      showToast('Cannot edit while locked or marked Ready', 'error');
      return;
    }

    if (removeAll || entry.qty + delta <= 0) {
      latest.items.splice(idx, 1);
    } else {
      entry.qty += delta;
    }

    state.groupCart = latest;
    saveGroupCart(latest);
    renderGroupCartBanner();
    renderMenu();
    renderStickyCart();
    if (!el.checkoutModalOverlay.hidden) {
      renderCheckoutDrawer();
    }
  }

  function leaveGroupCart() {
    saveGroupSession(null);
    state.groupCode = null;
    state.groupMemberId = null;
    state.groupCart = null;
    renderAll();
    showToast('Left group cart');
  }

  function updateCartItem(itemId, delta) {
    if (delta > 0 && isMenuItemSoldOut(itemId)) {
      const m = getMenuItem(itemId);
      showToast(`${m ? m.name : 'Item'} is currently Sold Out`, 'error');
      return;
    }
    if (isInGroupCart()) {
      updateGroupItemEntry(itemId, delta);
      return;
    }
    const current = state.cart[itemId] || 0;
    const next = Math.max(0, current + delta);
    if (next === 0) {
      delete state.cart[itemId];
    } else {
      state.cart[itemId] = next;
    }
    renderMenu();
    renderStickyCart();
    if (!el.checkoutModalOverlay.hidden) {
      if (getCartTotals().count === 0) {
        el.checkoutModalOverlay.hidden = true;
      } else {
        renderCheckoutDrawer();
      }
    }
  }

  function openCheckout() {
    if (getCartTotals().count === 0) return;
    el.checkoutStockError.hidden = true;
    state.pendingCashCode = generateFourDigitCode();
    if (isInGroupCart()) {
      const host = state.groupCart.members.find((m) => m.id === state.groupCart.hostMemberId);
      el.studentNameInput.value = `${host ? host.name : 'Group'}'s Group`;
    }
    renderTableControls();
    renderCheckoutDrawer();
    el.checkoutModalOverlay.hidden = false;
    if (!isInGroupCart()) {
      setTimeout(() => el.studentNameInput.focus(), 80);
    }
  }

  function placeOrder(paymentMethod) {
    const inGroup = isInGroupCart();
    if (inGroup && !isGroupHost()) {
      showToast('Only the group host can place the combined order', 'error');
      return;
    }

    const name = el.studentNameInput.value.trim();
    if (!name) {
      showToast('Please enter your Student Name first', 'error');
      el.studentNameInput.focus();
      return;
    }

    const { entries, total } = getCartTotals();
    if (entries.length === 0) return;

    const chosenTable = el.checkoutTableSelect.value || state.selectedTable;
    state.selectedTable = chosenTable;

    const tokenNum = state.nextTokenNum;
    state.nextTokenNum += 1;
    const tokenId = `CC-${tokenNum}`;

    let orderItems;
    let memberSubtotals = null;
    if (inGroup) {
      const latestGroup = loadGroupCart(state.groupCode) || state.groupCart;
      orderItems = latestGroup.items.map((e) => ({
        id: e.itemId,
        name: e.name,
        price: e.price,
        qty: e.qty,
        addedBy: e.addedBy,
        memberId: e.memberId
      }));
      memberSubtotals = getGroupMemberSubtotals(latestGroup).map((m) => ({
        memberId: m.memberId,
        name: m.name,
        subtotal: m.subtotal,
        items: m.items.map((i) => ({
          id: i.itemId,
          name: i.name,
          price: i.price,
          qty: i.qty
        }))
      })).filter((m) => m.items.length > 0);
    } else {
      orderItems = entries.map((e) => ({
        id: e.id,
        name: e.name,
        price: e.price,
        qty: e.qty
      }));
    }

    // Live zero-overselling inventory check right before creating token
    const stockCheck = validateLiveInventoryForOrder(orderItems);
    if (!stockCheck.ok) {
      el.checkoutStockError.textContent = stockCheck.message;
      el.checkoutStockError.hidden = false;
      showToast(stockCheck.message, 'error');
      renderMenu();
      renderStockView();
      renderKitchenBoard();
      return;
    }
    el.checkoutStockError.hidden = true;

    let scheduleMeta = {};
    if (state.scheduleEnabled) {
      const slot = BREAK_SLOTS.find((s) => s.id === state.selectedSlotId);
      const winStatus = slot ? getBreakSlotWindowStatus(slot) : 'closed';
      if (!slot || winStatus !== 'open' || getSlotActiveCount(slot.id) >= MAX_SLOT_CAPACITY) {
        showToast(
          winStatus === 'before'
            ? `Slot opens at ${slot.opensLabel}`
            : winStatus === 'closed'
              ? 'Break pre-order window is closed'
              : 'Selected break slot is full',
          'error'
        );
        return;
      }
      const prepMins = getMaxCartPrepMinutes();
      const scheduledFor = getSlotScheduledTimestamp(slot);
      const kitchenStartAt = scheduledFor - prepMins * 60000;
      scheduleMeta = {
        scheduledSlotId: slot.id,
        scheduledLabel: slot.label,
        scheduledTitle: slot.title,
        scheduledFor,
        kitchenStartAt,
        prepMins
      };
    }

    const newOrder = {
      id: tokenId,
      tokenNumber: `#${tokenId}`,
      studentName: name,
      table: chosenTable,
      paymentMethod,
      paymentLabel: paymentMethod === 'upi' ? 'PAID UPI' : 'CASH',
      cashCode: paymentMethod === 'cash' ? state.pendingCashCode : null,
      cashCollected: paymentMethod === 'upi',
      status: 'placed',
      estTime: scheduleMeta.scheduledLabel ? `Ready by ${scheduleMeta.scheduledLabel}` : '10–12 mins',
      createdAt: Date.now(),
      isGroupOrder: inGroup,
      groupCode: inGroup ? state.groupCart.code : null,
      memberSubtotals,
      ...scheduleMeta,
      items: orderItems,
      total
    };

    state.orders.unshift(newOrder);
    state.studentTokenIds.push(tokenId);
    state.activeStudentTokenId = tokenId;
    state.trackerExpanded = true;
    state.splitMode = inGroup ? 'exact' : 'equal';
    state.splitExactMemberIdx = 0;
    state.scheduleEnabled = false;
    state.cart = {};
    el.checkoutModalOverlay.hidden = true;

    savePersistedState();
    deductInventoryForOrder(orderItems);

    // Save last order for One-Tap "Reorder My Usual"
    if (inGroup) {
      const myGroupItems = orderItems.filter((i) => i.memberId === state.groupMemberId);
      const repeatItems = myGroupItems.length > 0 ? myGroupItems : orderItems;
      const repeatTotal = repeatItems.reduce((sum, i) => sum + i.price * i.qty, 0);
      saveLastOrder(repeatItems, repeatTotal, newOrder.tokenNumber);
    } else {
      saveLastOrder(orderItems, total, newOrder.tokenNumber);
    }

    if (inGroup) {
      const latestGroup = loadGroupCart(state.groupCode) || state.groupCart;
      latestGroup.locked = true;
      latestGroup.placedTokenId = tokenId;
      saveGroupCart(latestGroup);
      saveGroupSession(null);
      state.groupCode = null;
      state.groupMemberId = null;
      state.groupCart = null;
    }

    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    showToast(
      inGroup
        ? `Combined Group Token ${newOrder.tokenNumber} sent to Kitchen!`
        : (paymentMethod === 'upi'
          ? `Token ${newOrder.tokenNumber} sent directly to Kitchen!`
          : `Token ${newOrder.tokenNumber} generated! Express Code: ${newOrder.cashCode}`),
      'ready'
    );
  }

  function advanceOrderStatus(orderId, nextStatus) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    order.status = nextStatus;
    if (nextStatus === 'preparing' && order.paymentMethod === 'cash') {
      order.cashCollected = true;
    }
    if (nextStatus === 'ready') {
      playReadyChime();
      showToast(`🔔 ${order.tokenNumber} marked READY for pickup!`, 'ready');
    } else if (nextStatus === 'preparing') {
      showToast(`👨‍🍳 Started preparing ${order.tokenNumber}`);
    } else if (nextStatus === 'collected') {
      if (state.studentTokenIds.includes(order.id)) {
        saveLastOrder(order.items, order.total, order.tokenNumber);
      }
      showToast(`✓ ${order.tokenNumber} marked collected`);
    }

    savePersistedState();
    renderAll();
  }

  function renderTableQrGenerator() {
    const baseUrl = window.location.origin && window.location.origin !== 'null'
      ? window.location.origin + window.location.pathname
      : window.location.href.split('?')[0].split('#')[0];

    el.printableQrGrid.innerHTML = TABLES.map((table) => {
      const isTakeaway = table === 'Takeaway';
      const queryVal = isTakeaway
        ? 'takeaway'
        : String(parseInt(table.replace(/\D/g, ''), 10));
      const targetUrl = `${baseUrl}?table=${queryVal}`;
      const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(targetUrl)}`;
      const boldLabel = isTakeaway ? 'TAKEAWAY' : table.toUpperCase();

      return `
        <article class="qr-table-card">
          <div class="qr-card-brand">🌶️ CHILLY CHILLS CAFE</div>
          <div class="qr-card-table">${escapeHtml(boldLabel)}</div>
          <div class="qr-card-img-box">
            <img src="${qrImgUrl}" alt="QR Code for ${escapeHtml(table)}" width="160" height="160" />
          </div>
          <p class="qr-card-caption">Scan to Order from Your Seat</p>
          <span class="qr-card-url">?table=${escapeHtml(queryVal)}</span>
        </article>
      `;
    }).join('');
  }

  function resetDemo() {
    const fresh = createDefaultPersistedState();
    state.nextTokenNum = fresh.nextTokenNum;
    state.orders = fresh.orders;
    state.studentTokenIds = [];
    state.activeStudentTokenId = null;
    state.trackerExpanded = false;
    state.cart = {};
    state.scheduleEnabled = false;
    state.kitchenFilter = 'active';
    state.inventory = createDefaultInventory();
    savePersistedState();
    saveInventory();
    renderAll();
    showToast('Demo reset to fresh rush-hour state');
  }

  // ============================================
  // EVENT LISTENERS
  // ============================================
  el.tabStudentView.addEventListener('click', () => switchView('student'));
  el.tabKitchenView.addEventListener('click', () => switchView('kitchen'));
  el.tabAnalyticsView.addEventListener('click', () => switchView('analytics'));
  el.tabStockView.addEventListener('click', () => switchView('stock'));
  el.pitchKitchenJumpBtn.addEventListener('click', () => switchView('kitchen'));

  el.kitchenLowStockBanner.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-stock]')) {
      switchView('stock');
    }
  });

  el.inventoryGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-restock-action]');
    if (!btn || btn.disabled) return;
    const { restockAction, invId } = btn.dataset;
    if (restockAction === 'addCustom') {
      const input = el.inventoryGrid.querySelector(`[data-custom-qty-for="${invId}"]`);
      const val = input ? input.value : '';
      restockInventoryItem(invId, 'addCustom', val);
      return;
    }
    restockInventoryItem(invId, restockAction);
  });

  el.inventoryGrid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const input = e.target.closest('[data-custom-qty-for]');
    if (!input) return;
    e.preventDefault();
    restockInventoryItem(input.dataset.customQtyFor, 'addCustom', input.value);
  });

  el.splitBillToggleBtn.addEventListener('click', () => {
    state.splitPanelOpen = !state.splitPanelOpen;
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.splitModeEqualBtn.addEventListener('click', () => {
    state.splitMode = 'equal';
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.splitModeExactBtn.addEventListener('click', () => {
    state.splitMode = 'exact';
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.splitExactMembersList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-exact-member-idx]');
    if (!btn) return;
    state.splitExactMemberIdx = Number(btn.dataset.exactMemberIdx) || 0;
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.startGroupCartBtn.addEventListener('click', () => openGroupModal('create'));
  el.openJoinGroupBtn.addEventListener('click', () => openGroupModal('join'));
  el.closeGroupModalBtn.addEventListener('click', () => {
    el.groupModalOverlay.hidden = true;
  });
  el.groupModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.groupModalOverlay) {
      el.groupModalOverlay.hidden = true;
    }
  });
  el.groupModalForm.addEventListener('submit', handleGroupModalSubmit);

  el.toggleGroupShareBtn.addEventListener('click', () => {
    state.groupShareOpen = !state.groupShareOpen;
    renderGroupCartBanner();
  });

  el.copyGroupLinkBtn.addEventListener('click', () => {
    const text = el.groupShareLinkInput.value;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showToast('Group Cart link copied!', 'ready');
      }).catch(() => {
        el.groupShareLinkInput.select();
        document.execCommand('copy');
        showToast('Group Cart link copied!', 'ready');
      });
    } else {
      el.groupShareLinkInput.select();
      document.execCommand('copy');
      showToast('Group Cart link copied!', 'ready');
    }
  });

  el.leaveGroupBtn.addEventListener('click', leaveGroupCart);

  el.groupReadyToggleBtn.addEventListener('click', () => {
    if (!isInGroupCart()) return;
    const latest = loadGroupCart(state.groupCode) || state.groupCart;
    if (latest.locked) return;
    const me = latest.members.find((m) => m.id === state.groupMemberId);
    if (!me) return;
    me.ready = !me.ready;
    state.groupCart = latest;
    saveGroupCart(latest);
    renderAll();
    showToast(me.ready ? 'You are marked Ready ✓' : 'Editing unlocked');
  });

  el.hostLockOrderBtn.addEventListener('click', () => {
    if (!isGroupHost()) return;
    const latest = loadGroupCart(state.groupCode) || state.groupCart;
    latest.locked = true;
    state.groupCart = latest;
    saveGroupCart(latest);
    renderAll();
    openCheckout();
  });

  el.hostUnlockCartBtn.addEventListener('click', () => {
    if (!isGroupHost()) return;
    const latest = loadGroupCart(state.groupCode) || state.groupCart;
    latest.locked = false;
    state.groupCart = latest;
    saveGroupCart(latest);
    renderAll();
    showToast('Group cart unlocked for editing');
  });

  el.splitFriendsDecBtn.addEventListener('click', () => {
    state.splitFriends = Math.max(2, state.splitFriends - 1);
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.splitFriendsIncBtn.addEventListener('click', () => {
    state.splitFriends = Math.min(20, state.splitFriends + 1);
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.splitUpiInput.addEventListener('input', (e) => {
    state.splitUpiId = e.target.value;
    renderSplitBillPanel(getActiveStudentOrder());
  });

  el.tableBadgeBtn.addEventListener('click', () => {
    el.tableModalOverlay.hidden = false;
  });

  el.closeTableModalBtn.addEventListener('click', () => {
    el.tableModalOverlay.hidden = true;
  });

  el.tableModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.tableModalOverlay) {
      el.tableModalOverlay.hidden = true;
    }
  });

  el.tableGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-table]');
    if (!btn) return;
    state.selectedTable = btn.dataset.table;
    el.tableModalOverlay.hidden = true;
    renderTableControls();
    showToast(`Seat updated to ${state.selectedTable}`);
  });

  function reorderLastUsual() {
    const last = loadLastOrder();
    if (!last) return;
    let addedCount = 0;

    if (isInGroupCart()) {
      const latest = loadGroupCart(state.groupCode) || state.groupCart;
      const me = latest.members.find((m) => m.id === state.groupMemberId);
      if (latest.locked || (me && me.ready)) {
        showToast('Unlock cart or unmark Ready before reordering', 'error');
        return;
      }
      for (const saved of last.items) {
        if (getMenuItem(saved.id) && !isMenuItemSoldOut(saved.id)) {
          updateGroupItemEntry(saved.id, saved.qty);
          addedCount += saved.qty;
        }
      }
    } else {
      for (const saved of last.items) {
        if (getMenuItem(saved.id) && !isMenuItemSoldOut(saved.id)) {
          state.cart[saved.id] = (state.cart[saved.id] || 0) + saved.qty;
          addedCount += saved.qty;
        }
      }
    }

    if (addedCount > 0) {
      renderMenu();
      renderStickyCart();
      openCheckout();
      showToast(`Added ${addedCount} ${addedCount === 1 ? 'item' : 'items'} from your usual!`, 'ready');
    }
  }

  el.reorderUsualBtn.addEventListener('click', reorderLastUsual);

  el.moodFilterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mood]');
    if (!btn) return;
    state.selectedMood = btn.dataset.mood;
    renderMoodFilterTabs();
    renderMenu();
  });

  el.categoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    state.selectedCategory = btn.dataset.category;
    renderCategoryTabs();
    renderMenu();
  });

  el.menuSearchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderMenu();
  });

  el.clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    el.menuSearchInput.value = '';
    renderMenu();
    el.menuSearchInput.focus();
  });

  el.menuListContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'add' || action === 'inc') {
      updateCartItem(id, 1);
    } else if (action === 'dec') {
      updateCartItem(id, -1);
    }
  });

  el.openCheckoutBtn.addEventListener('click', openCheckout);

  el.closeCheckoutModalBtn.addEventListener('click', () => {
    el.checkoutModalOverlay.hidden = true;
  });

  el.checkoutModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.checkoutModalOverlay) {
      el.checkoutModalOverlay.hidden = true;
    }
  });

  el.clearCartBtn.addEventListener('click', () => {
    state.cart = {};
    el.checkoutModalOverlay.hidden = true;
    renderMenu();
    renderStickyCart();
  });

  el.checkoutCartItems.addEventListener('click', (e) => {
    const incEntry = e.target.closest('[data-checkout-inc-entry]');
    const decEntry = e.target.closest('[data-checkout-dec-entry]');
    const remEntry = e.target.closest('[data-checkout-remove-entry]');
    if (incEntry) {
      updateGroupEntryById(incEntry.dataset.checkoutIncEntry, 1);
      return;
    }
    if (decEntry) {
      updateGroupEntryById(decEntry.dataset.checkoutDecEntry, -1);
      return;
    }
    if (remEntry) {
      updateGroupEntryById(remEntry.dataset.checkoutRemoveEntry, 0, true);
      return;
    }
    const inc = e.target.closest('[data-checkout-inc]');
    const dec = e.target.closest('[data-checkout-dec]');
    if (inc) updateCartItem(inc.dataset.checkoutInc, 1);
    if (dec) updateCartItem(dec.dataset.checkoutDec, -1);
  });

  el.scheduleBreakToggle.addEventListener('change', (e) => {
    state.scheduleEnabled = Boolean(e.target.checked);
    renderBreakSlotsSection();
  });

  el.breakSlotsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-break-slot]');
    if (!btn || btn.disabled) return;
    state.selectedSlotId = btn.dataset.breakSlot;
    renderBreakSlotsSection();
  });

  [el.payOptUpi, el.payOptCash].forEach((btn) => {
    btn.addEventListener('click', () => {
      state.paymentMethod = btn.dataset.pay;
      renderCheckoutDrawer();
    });
  });

  el.confirmUpiOrderBtn.addEventListener('click', () => placeOrder('upi'));
  el.confirmCashOrderBtn.addEventListener('click', () => placeOrder('cash'));

  function openRescheduleModal() {
    const order = getActiveStudentOrder();
    if (!order || order.status === 'cancelled') return;

    el.rescheduleModalSub.textContent = `Token ${order.tokenNumber} • Pick custom time`;
    el.rescheduleErrorMsg.hidden = true;
    el.rescheduleNoteInput.value = order.rescheduleNote || '';

    const win = getRescheduleWindowState(order);
    el.rescheduleTimeInput.min = minsToHHMM(Math.min(win.minAllowedMins, RESCHEDULE_MAX_MINS));
    el.rescheduleTimeInput.max = '16:40';

    if (win.closed) {
      el.rescheduleClosedBanner.hidden = false;
      el.rescheduleTimeInput.disabled = true;
      el.rescheduleNoteInput.disabled = true;
      el.confirmRescheduleBtn.disabled = true;
      el.reschedulePreviewBox.hidden = true;
      el.rescheduleTimeInput.value = '';
    } else {
      el.rescheduleClosedBanner.hidden = true;
      el.rescheduleTimeInput.disabled = false;
      el.rescheduleNoteInput.disabled = false;
      el.confirmRescheduleBtn.disabled = false;

      let preferredMins = win.minAllowedMins + 20;
      if (order.scheduledFor && isSameCalendarDay(order.createdAt, order.scheduledFor)) {
        const d = new Date(order.scheduledFor);
        preferredMins = d.getHours() * 60 + d.getMinutes();
      }
      const clampedMins = Math.min(RESCHEDULE_MAX_MINS, Math.max(win.minAllowedMins, preferredMins));
      el.rescheduleTimeInput.value = minsToHHMM(clampedMins);
      updateReschedulePreview();
    }

    el.rescheduleModalOverlay.hidden = false;
  }

  function validateRescheduleChoice(order, timeStr) {
    const win = getRescheduleWindowState(order);
    if (win.closed) {
      return { valid: false, closed: true, parsed: null };
    }
    const parsed = getSameDayCustomTimestamp(order, timeStr);
    if (!parsed) {
      return { valid: false, closed: false, parsed: null };
    }
    const inRange = parsed.totalMins >= RESCHEDULE_MIN_MINS && parsed.totalMins <= RESCHEDULE_MAX_MINS;
    const sameDay = isSameCalendarDay(order.createdAt, parsed.timestamp);
    const notPast = parsed.timestamp >= win.now.getTime();
    return {
      valid: inRange && sameDay && notPast,
      closed: false,
      parsed
    };
  }

  function updateReschedulePreview() {
    const order = getActiveStudentOrder();
    if (!order || order.status === 'cancelled') return;

    const check = validateRescheduleChoice(order, el.rescheduleTimeInput.value);
    if (check.closed) {
      el.rescheduleClosedBanner.hidden = false;
      el.confirmRescheduleBtn.disabled = true;
      el.reschedulePreviewBox.hidden = true;
      el.rescheduleErrorMsg.hidden = true;
      return;
    }

    if (!el.rescheduleTimeInput.value || !check.valid) {
      el.reschedulePreviewBox.hidden = true;
      if (el.rescheduleTimeInput.value) {
        el.rescheduleErrorMsg.textContent = RESCHEDULE_INVALID_MSG;
        el.rescheduleErrorMsg.hidden = false;
      } else {
        el.rescheduleErrorMsg.hidden = true;
      }
      return;
    }

    el.rescheduleErrorMsg.hidden = true;
    const prepMins = order.prepMins || getMaxPrepMinutesFromItems(order.items);
    const startMs = check.parsed.timestamp - prepMins * 60000;
    el.reschedulePreviewBox.hidden = false;
    el.reschedulePreviewBox.textContent = `Kitchen starts at ${formatClock12(startMs)} (${prepMins} min prep) — Pickup at ${formatClock12(check.parsed.timestamp)}`;
  }

  function handleRescheduleSubmit(e) {
    e.preventDefault();
    const order = getActiveStudentOrder();
    if (!order || order.status === 'cancelled') return;

    const check = validateRescheduleChoice(order, el.rescheduleTimeInput.value);
    if (check.closed) {
      el.rescheduleClosedBanner.hidden = false;
      el.confirmRescheduleBtn.disabled = true;
      el.reschedulePreviewBox.hidden = true;
      return;
    }

    if (!check.valid || !check.parsed) {
      el.rescheduleErrorMsg.textContent = RESCHEDULE_INVALID_MSG;
      el.rescheduleErrorMsg.hidden = false;
      el.reschedulePreviewBox.hidden = true;
      return;
    }

    const targetMs = check.parsed.timestamp;
    const prepMins = order.prepMins || getMaxPrepMinutesFromItems(order.items);
    const kitchenStartAt = targetMs - prepMins * 60000;
    const newLabel = formatClock12(targetMs);
    const note = el.rescheduleNoteInput.value.trim();

    order.rescheduledFromLabel = order.scheduledLabel || 'ASAP';
    order.scheduledSlotId = 'custom';
    order.scheduledLabel = newLabel;
    order.scheduledTitle = 'Rescheduled';
    order.scheduledFor = targetMs;
    order.kitchenStartAt = kitchenStartAt;
    order.prepMins = prepMins;
    order.rescheduleNote = note || null;
    order.rescheduledAt = Date.now();
    order.estTime = `Ready by ${newLabel}`;

    savePersistedState();
    el.rescheduleModalOverlay.hidden = true;
    renderAll();
    showToast(`🔁 ${order.tokenNumber} rescheduled to ${newLabel}${note ? ` • ${note}` : ''}`, 'default');
  }

  function handleCancelActiveOrder() {
    const order = getActiveStudentOrder();
    if (!order || order.status === 'cancelled') return;

    const confirmed = window.confirm('Cancel this order? Please note: Payment is non-refundable.');
    if (!confirmed) return;

    order.status = 'cancelled';
    order.cancelledAt = Date.now();

    savePersistedState();
    renderAll();
    showToast(`Token ${order.tokenNumber} cancelled by student`, 'error');
  }

  el.rescheduleTokenBtn.addEventListener('click', openRescheduleModal);
  el.cancelTokenBtn.addEventListener('click', handleCancelActiveOrder);
  el.closeRescheduleModalBtn.addEventListener('click', () => {
    el.rescheduleModalOverlay.hidden = true;
  });
  el.rescheduleModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.rescheduleModalOverlay) {
      el.rescheduleModalOverlay.hidden = true;
    }
  });
  el.rescheduleTimeInput.addEventListener('input', updateReschedulePreview);
  el.rescheduleForm.addEventListener('submit', handleRescheduleSubmit);

  el.orderMoreBtn.addEventListener('click', () => {
    state.trackerExpanded = false;
    renderStudentTokenTracker();
    el.menuSearchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  el.openActiveTokenBtn.addEventListener('click', () => {
    state.trackerExpanded = true;
    renderStudentTokenTracker();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.studentTokenSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-switch-token]');
    if (!btn) return;
    state.activeStudentTokenId = btn.dataset.switchToken;
    renderStudentTokenTracker();
  });

  // Kitchen view interactions
  document.querySelectorAll('.kitchen-filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.kitchenFilter = pill.dataset.filter;
      renderKitchenBoard();
    });
  });

  let activeSwapOrderId = null;

  function openSwapOfferModal(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'placed') return;
    activeSwapOrderId = orderId;
    el.swapModalSub.textContent = `Token ${order.tokenNumber} • ${order.studentName}`;
    el.swapMessageInput.value = order.swapOffer && order.swapOffer.message ? order.swapOffer.message : '';
    el.swapOfferModalOverlay.hidden = false;
    setTimeout(() => el.swapMessageInput.focus(), 60);
  }

  function handleSwapOfferSubmit(e) {
    e.preventDefault();
    if (!activeSwapOrderId) return;
    const order = state.orders.find((o) => o.id === activeSwapOrderId);
    const msg = el.swapMessageInput.value.trim();
    if (!order || !msg) return;

    order.swapOffer = {
      message: msg,
      offeredAt: Date.now(),
      status: 'pending'
    };
    savePersistedState();
    el.swapOfferModalOverlay.hidden = true;
    activeSwapOrderId = null;
    renderAll();
    showToast(`⚠️ Swap offer sent for ${order.tokenNumber}`);
  }

  el.acceptSwapBtn.addEventListener('click', () => {
    const order = getActiveStudentOrder();
    if (!order || !order.swapOffer) return;
    order.swapOffer.status = 'accepted';
    order.swapOffer.respondedAt = Date.now();
    savePersistedState();
    renderAll();
    showToast('✓ Swap accepted! Meet at counter.', 'ready');
  });

  el.cancelRefundBtn.addEventListener('click', () => {
    const order = getActiveStudentOrder();
    if (!order || order.status === 'cancelled') return;
    const ok = window.confirm('Cancel this order? Since this item is out of stock, you are eligible for a full refund.');
    if (!ok) return;
    order.status = 'cancelled';
    order.cancelledAt = Date.now();
    order.refundEligible = true;
    if (order.swapOffer) {
      order.swapOffer.status = 'cancelled';
      order.swapOffer.respondedAt = Date.now();
    }
    savePersistedState();
    renderAll();
    showToast(`Token ${order.tokenNumber} cancelled (Refund Eligible)`, 'error');
  });

  el.closeSwapModalBtn.addEventListener('click', () => {
    el.swapOfferModalOverlay.hidden = true;
    activeSwapOrderId = null;
  });
  el.swapOfferModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.swapOfferModalOverlay) {
      el.swapOfferModalOverlay.hidden = true;
      activeSwapOrderId = null;
    }
  });
  el.swapOfferForm.addEventListener('submit', handleSwapOfferSubmit);

  el.kitchenOrdersGrid.addEventListener('click', (e) => {
    const swapBtn = e.target.closest('[data-open-swap]');
    if (swapBtn) {
      openSwapOfferModal(swapBtn.dataset.openSwap);
      return;
    }
    const btn = e.target.closest('[data-kitchen-action]');
    if (!btn) return;
    advanceOrderStatus(btn.dataset.orderId, btn.dataset.kitchenAction);
  });

  el.openQrGeneratorBtn.addEventListener('click', () => {
    renderTableQrGenerator();
    el.qrModalOverlay.hidden = false;
  });

  el.closeQrModalBtn.addEventListener('click', () => {
    el.qrModalOverlay.hidden = true;
  });

  el.qrModalOverlay.addEventListener('click', (e) => {
    if (e.target === el.qrModalOverlay) {
      el.qrModalOverlay.hidden = true;
    }
  });

  el.printQrCardsBtn.addEventListener('click', () => {
    window.print();
  });

  el.soundToggleBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    el.soundToggleBtn.textContent = state.soundEnabled ? '🔔 Sound On' : '🔕 Sound Off';
    el.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  });

  el.resetDemoBtn.addEventListener('click', resetDemo);

  // Real-time sync across multiple browser tabs/windows
  window.addEventListener('storage', (e) => {
    // Sync Stock & Inventory across tabs
    if (e.key === INVENTORY_STORAGE_KEY && e.newValue) {
      try {
        const updatedInv = JSON.parse(e.newValue);
        if (Array.isArray(updatedInv)) {
          state.inventory = updatedInv;
          renderAll();
        }
      } catch {
        // Ignore malformed inventory data
      }
      return;
    }

    // Sync active Group Cart ("Buddy Run")
    if (state.groupCode && e.key === GROUP_STORAGE_PREFIX + state.groupCode && e.newValue) {
      try {
        const updatedGroup = JSON.parse(e.newValue);
        if (updatedGroup && updatedGroup.code === state.groupCode) {
          state.groupCart = updatedGroup;
          if (updatedGroup.placedTokenId) {
            const placedId = updatedGroup.placedTokenId;
            const freshPersisted = loadPersistedState();
            state.nextTokenNum = freshPersisted.nextTokenNum;
            state.orders = freshPersisted.orders;
            if (!state.studentTokenIds.includes(placedId)) {
              state.studentTokenIds.push(placedId);
            }
            state.activeStudentTokenId = placedId;
            state.trackerExpanded = true;
            state.splitMode = 'exact';
            state.splitExactMemberIdx = 0;
            el.checkoutModalOverlay.hidden = true;
            saveGroupSession(null);
            state.groupCode = null;
            state.groupMemberId = null;
            state.groupCart = null;
            showToast(`🎉 Group Order #${placedId} placed! Tracking live token.`, 'ready');
          }
          renderAll();
        }
      } catch {
        // Ignore malformed group cart data
      }
      return;
    }

    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const updated = JSON.parse(e.newValue);
      const prevOrdersMap = new Map(state.orders.map((o) => [o.id, o]));
      const prevOrder = getActiveStudentOrder();
      const prevStatus = prevOrder ? prevOrder.status : null;

      state.nextTokenNum = updated.nextTokenNum;
      state.orders = updated.orders;
      state.studentTokenIds = updated.studentTokenIds || [];

      // Notify Kitchen Board / Student on cancel, reschedule, or swap offer updates
      for (const ord of state.orders) {
        const prev = prevOrdersMap.get(ord.id);
        if (!prev) continue;
        if (prev.status !== 'cancelled' && ord.status === 'cancelled') {
          showToast(
            ord.refundEligible
              ? `Token ${ord.tokenNumber} cancelled (Refund Eligible)`
              : `Token ${ord.tokenNumber} cancelled by student`,
            'error'
          );
        } else if (ord.rescheduledAt && ord.rescheduledAt !== prev.rescheduledAt) {
          showToast(`🔁 ${ord.tokenNumber} rescheduled to ${ord.scheduledLabel}${ord.rescheduleNote ? ` • ${ord.rescheduleNote}` : ''}`);
        } else if (ord.swapOffer && ord.swapOffer.status === 'pending' && (!prev.swapOffer || prev.swapOffer.offeredAt !== ord.swapOffer.offeredAt)) {
          showToast(`⚠️ Swap offer for ${ord.tokenNumber}: ${ord.swapOffer.message}`);
        } else if (ord.swapOffer && ord.swapOffer.status === 'accepted' && (!prev.swapOffer || prev.swapOffer.status !== 'accepted')) {
          showToast(`✓ Swap accepted for ${ord.tokenNumber} — Meet at counter`, 'ready');
        }
      }

      const newOrder = getActiveStudentOrder();
      if (newOrder && prevStatus !== 'ready' && newOrder.status === 'ready') {
        playReadyChime();
        showToast(`🔔 Token ${newOrder.tokenNumber} is READY FOR PICKUP!`, 'ready');
      }

      renderAll();
    } catch {
      // Ignore malformed cross-tab data
    }
  });

  // Tick live countdown every second for scheduled/rescheduled student tokens
  setInterval(() => {
    if (state.view === 'student' && state.trackerExpanded) {
      const activeOrder = getActiveStudentOrder();
      if (activeOrder && (activeOrder.scheduledSlotId || activeOrder.rescheduledAt)) {
        updateTokenScheduleCountdown(activeOrder);
      }
    }
  }, 1000);

  // Refresh relative timestamps once a minute
  setInterval(() => {
    if (state.view === 'kitchen') {
      renderKitchenBoard();
    }
  }, 60000);

  // Initial Boot
  renderAll();
  if (urlTable && !isInGroupCart()) {
    showToast(`Seat auto-selected from QR: ${urlTable}`, 'ready');
  }
  if (urlGroupCode && !isInGroupCart()) {
    openGroupModal('join', urlGroupCode);
  }
})();
