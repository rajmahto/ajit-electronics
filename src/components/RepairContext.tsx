import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';

export interface RepairHistoryEntry {
  id: string;
  timestamp: string;
  byUser: string;
  detail: string;
}

export interface SyncRepairTicket {
  id: string;
  repairId: string;
  source: 'Online' | 'Walk-in';
  customerName: string;
  phone: string;
  category: string;
  deviceModel: string;
  faultTags: string[];
  issueDesc: string;
  photoUri: string;
  photoName?: string;
  status: string;
  newPartName?: string;
  newPartNote?: string;
  newPartNotified?: boolean;
  rateAmount: number;
  estimateAmount: number;
  negotiatedRate?: number;
  proposedRate?: number;
  rateNegotiationNote?: string;
  estimateApproved?: boolean;
  rateConfirmed?: boolean;
  createdAt: string;
  updatedAt: string;
  history: RepairHistoryEntry[];
}

interface RepairContextValue {
  tickets: SyncRepairTicket[];
  isHydrated: boolean;
  addTicket: (
    input: Partial<SyncRepairTicket> & { id?: string }
  ) => Promise<SyncRepairTicket>;
  updateTicket: (id: string, patch: Partial<SyncRepairTicket>) => Promise<void>;
  updateTicketStatus: (id: string, status: string) => Promise<void>;
  addNewPartToTicket: (
    id: string,
    partName: string,
    updatedRate?: number,
    note?: string
  ) => Promise<void>;
  proposeRateNegotiation: (
    id: string,
    proposedRate: number,
    note?: string,
    byUser?: string
  ) => Promise<void>;
  approveEstimate: (id: string, finalRate?: number) => Promise<void>;
  getTicketByIdOrPhone: (query: string) => SyncRepairTicket[];
  resetDemoTickets: () => Promise<void>;
}

const STORAGE_KEY = '@ajit_enterprises_repair_tickets_v1';

const nowStamp = (): string =>
  new Date().toISOString().replace('T', ' ').slice(0, 16);

const loadOptionalModule = async (moduleName: string): Promise<any | null> => {
  try {
    const dynamicImport = new Function('m', 'return import(m)');
    return await dynamicImport(moduleName);
  } catch {
    return null;
  }
};

const readStorage = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      return null;
    }
    return null;
  }

  const mod = await loadOptionalModule(
    '@react-native-async-storage/async-storage'
  );
  const storage = mod?.default || mod;
  if (storage && typeof storage.getItem === 'function') {
    return await storage.getItem(key);
  }
  return null;
};

const writeStorage = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota/private mode errors
    }
    return;
  }

  const mod = await loadOptionalModule(
    '@react-native-async-storage/async-storage'
  );
  const storage = mod?.default || mod;
  if (storage && typeof storage.setItem === 'function') {
    await storage.setItem(key, value);
  }
};

const INITIAL_TICKETS: SyncRepairTicket[] = [
  {
    id: 'AE-4082',
    repairId: 'AE-4082',
    source: 'Online',
    customerName: 'Rajesh Kulkarni',
    phone: '9876543210',
    category: 'fan',
    deviceModel: 'Crompton HighSpeed 1200mm Ceiling Fan',
    faultTags: ['Slow Speed / Capacitor'],
    issueDesc: 'Slow speed and bearing noise during operation.',
    photoUri:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    photoName: 'ceiling_fan.jpg',
    status: 'RATE_NEGOTIATION',
    newPartName: '2.5 µF Capacitor + Bearing (6202)',
    newPartNote: 'New part added during inspection. Updated estimate is ₹480.',
    newPartNotified: true,
    rateAmount: 480,
    estimateAmount: 480,
    proposedRate: 420,
    negotiatedRate: 420,
    rateNegotiationNote: 'Can we settle around ₹420?',
    estimateApproved: false,
    rateConfirmed: false,
    createdAt: 'Today, 10:15 AM',
    updatedAt: nowStamp(),
    history: [
      {
        id: 'h-init-1',
        timestamp: nowStamp(),
        byUser: 'Shop Desk',
        detail: 'Ticket AE-4082 active · Shop Est ₹480 · Offer ₹420',
      },
    ],
  },
];

const RepairContext = createContext<RepairContextValue | undefined>(undefined);

function normalizeTicket(
  raw: Partial<SyncRepairTicket> & { id?: string },
  existing?: SyncRepairTicket
): SyncRepairTicket {
  const stamp = nowStamp();
  const cleanId = String(raw.id || raw.repairId || existing?.id || `AE-${Math.floor(4100 + Math.random() * 899)}`)
    .trim()
    .toUpperCase();

  const base: SyncRepairTicket = existing || {
    id: cleanId,
    repairId: cleanId,
    source: 'Walk-in',
    customerName: 'Walk-in Customer',
    phone: '',
    category: 'fan',
    deviceModel: 'Repair Item',
    faultTags: [],
    issueDesc: '',
    photoUri: '',
    photoName: '',
    status: 'TOKEN_ISSUED',
    newPartName: '',
    newPartNote: '',
    newPartNotified: false,
    rateAmount: 350,
    estimateAmount: 350,
    proposedRate: undefined,
    negotiatedRate: undefined,
    rateNegotiationNote: '',
    estimateApproved: false,
    rateConfirmed: false,
    createdAt: stamp,
    updatedAt: stamp,
    history: [
      {
        id: `h-${Date.now()}`,
        timestamp: stamp,
        byUser: 'Desk',
        detail: `Created (${cleanId})`,
      },
    ],
  };

  const mergedRate =
    typeof raw.rateAmount === 'number' && !Number.isNaN(raw.rateAmount)
      ? raw.rateAmount
      : typeof raw.estimateAmount === 'number' &&
        !Number.isNaN(raw.estimateAmount)
      ? raw.estimateAmount
      : base.rateAmount;

  const mergedOffer =
    typeof raw.negotiatedRate === 'number' && !Number.isNaN(raw.negotiatedRate)
      ? raw.negotiatedRate
      : typeof raw.proposedRate === 'number' && !Number.isNaN(raw.proposedRate)
      ? raw.proposedRate
      : base.negotiatedRate;

  const mergedApproved =
    typeof raw.estimateApproved === 'boolean'
      ? raw.estimateApproved
      : typeof raw.rateConfirmed === 'boolean'
      ? raw.rateConfirmed
      : base.estimateApproved;

  const nextHistory = Array.isArray(raw.history)
    ? raw.history
    : base.history;

  return {
    ...base,
    ...raw,
    id: cleanId,
    repairId: String(raw.repairId || base.repairId || cleanId),
    source: raw.source === 'Online' || raw.source === 'Walk-in' ? raw.source : base.source,
    faultTags: Array.isArray(raw.faultTags) ? raw.faultTags : base.faultTags,
    rateAmount: mergedRate,
    estimateAmount: mergedRate,
    negotiatedRate: mergedOffer,
    proposedRate: mergedOffer,
    rateNegotiationNote:
      raw.rateNegotiationNote !== undefined
        ? raw.rateNegotiationNote
        : base.rateNegotiationNote,
    estimateApproved: mergedApproved,
    rateConfirmed: mergedApproved,
    updatedAt: stamp,
    history: nextHistory,
  };
}

export const RepairProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [tickets, setTickets] = useState<SyncRepairTicket[]>(INITIAL_TICKETS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await readStorage(STORAGE_KEY);
        if (active && stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTickets(parsed);
          }
        }
      } catch {
        // Keep defaults on error
      } finally {
        if (active) setIsHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void writeStorage(STORAGE_KEY, JSON.stringify(tickets));
  }, [tickets, isHydrated]);

  const addTicket = useCallback(
    async (input: Partial<SyncRepairTicket> & { id?: string }) => {
      const created = normalizeTicket(input);
      setTickets((prev) => [
        created,
        ...prev.filter((item) => item.id !== created.id),
      ]);
      return created;
    },
    []
  );

  const updateTicket = useCallback(
    async (id: string, patch: Partial<SyncRepairTicket>) => {
      const cleanId = String(id).trim().toUpperCase();
      setTickets((prev) =>
        prev.map((item) =>
          item.id === cleanId
            ? normalizeTicket({ ...patch, id: cleanId }, item)
            : item
        )
      );
    },
    []
  );

  const updateTicketStatus = useCallback(
    async (id: string, status: string) => {
      const cleanId = String(id).trim().toUpperCase();
      const stamp = nowStamp();
      setTickets((prev) =>
        prev.map((item) => {
          if (item.id !== cleanId) return item;
          return normalizeTicket(
            {
              status,
              history: [
                {
                  id: `h-st-${Date.now()}`,
                  timestamp: stamp,
                  byUser: 'Desk',
                  detail: `Status -> ${status}`,
                },
                ...item.history,
              ],
            },
            item
          );
        })
      );
    },
    []
  );

  const addNewPartToTicket = useCallback(
    async (
      id: string,
      partName: string,
      updatedRate?: number,
      note?: string
    ) => {
      const cleanId = String(id).trim().toUpperCase();
      const stamp = nowStamp();
      setTickets((prev) =>
        prev.map((item) => {
          if (item.id !== cleanId) return item;
          const nextRate =
            typeof updatedRate === 'number' && updatedRate > 0
              ? updatedRate
              : item.rateAmount;
          return normalizeTicket(
            {
              newPartName: partName,
              newPartNote:
                note || `New part added: ${partName} (₹${nextRate})`,
              newPartNotified: true,
              rateAmount: nextRate,
              estimateAmount: nextRate,
              status: 'NEW_PART_ADDED',
              history: [
                {
                  id: `h-pt-${Date.now()}`,
                  timestamp: stamp,
                  byUser: 'Owner Desk',
                  detail: `Part added: ${partName} · Rate ₹${nextRate}`,
                },
                ...item.history,
              ],
            },
            item
          );
        })
      );
    },
    []
  );

  const proposeRateNegotiation = useCallback(
    async (
      id: string,
      proposedRate: number,
      note?: string,
      byUser = 'Desk'
    ) => {
      const cleanId = String(id).trim().toUpperCase();
      const stamp = nowStamp();
      setTickets((prev) =>
        prev.map((item) => {
          if (item.id !== cleanId) return item;
          return normalizeTicket(
            {
              negotiatedRate: proposedRate,
              proposedRate,
              rateNegotiationNote:
                note !== undefined ? note : item.rateNegotiationNote,
              status: 'RATE_NEGOTIATION',
              history: [
                {
                  id: `h-neg-${Date.now()}`,
                  timestamp: stamp,
                  byUser,
                  detail: `Rate offer ₹${proposedRate}${
                    note ? ` (${note})` : ''
                  }`,
                },
                ...item.history,
              ],
            },
            item
          );
        })
      );
    },
    []
  );

  const approveEstimate = useCallback(
    async (id: string, finalRate?: number) => {
      const cleanId = String(id).trim().toUpperCase();
      const stamp = nowStamp();
      setTickets((prev) =>
        prev.map((item) => {
          if (item.id !== cleanId) return item;
          const locked =
            typeof finalRate === 'number' && finalRate > 0
              ? finalRate
              : item.rateAmount || item.negotiatedRate || 350;
          return normalizeTicket(
            {
              rateAmount: locked,
              estimateAmount: locked,
              negotiatedRate: locked,
              proposedRate: locked,
              estimateApproved: true,
              rateConfirmed: true,
              status: 'IN_REPAIR',
              history: [
                {
                  id: `h-ok-${Date.now()}`,
                  timestamp: stamp,
                  byUser: 'Desk',
                  detail: `Agreed rate locked at ₹${locked} · In Repair`,
                },
                ...item.history,
              ],
            },
            item
          );
        })
      );
    },
    []
  );

  const getTicketByIdOrPhone = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q) return tickets;
      return tickets.filter(
        (tk) =>
          tk.id.toLowerCase().includes(q) ||
          tk.repairId.toLowerCase().includes(q) ||
          tk.phone.toLowerCase().includes(q) ||
          tk.deviceModel.toLowerCase().includes(q) ||
          tk.customerName.toLowerCase().includes(q)
      );
    },
    [tickets]
  );

  const resetDemoTickets = useCallback(async () => {
    setTickets(INITIAL_TICKETS);
    await writeStorage(STORAGE_KEY, JSON.stringify(INITIAL_TICKETS));
  }, []);

  const value = useMemo(
    () => ({
      tickets,
      isHydrated,
      addTicket,
      updateTicket,
      updateTicketStatus,
      addNewPartToTicket,
      proposeRateNegotiation,
      approveEstimate,
      getTicketByIdOrPhone,
      resetDemoTickets,
    }),
    [
      tickets,
      isHydrated,
      addTicket,
      updateTicket,
      updateTicketStatus,
      addNewPartToTicket,
      proposeRateNegotiation,
      approveEstimate,
      getTicketByIdOrPhone,
      resetDemoTickets,
    ]
  );

  return (
    <RepairContext.Provider value={value}>{children}</RepairContext.Provider>
  );
};

export const useRepair = () => {
  const ctx = useContext(RepairContext);
  if (!ctx) {
    throw new Error('useRepair must be used inside RepairProvider');
  }
  return ctx;
};