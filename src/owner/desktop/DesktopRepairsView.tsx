import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Linking,
  Platform,
} from 'react-native';
import {
  Inbox,
  CheckCircle2,
  Clock,
  PackageCheck,
  Wrench,
  Package,
  BadgeCheck,
  Plus,
  Search,
  Eye,
  MessageCircle,
  FileSpreadsheet,
  X,
  Check,
  Phone,
  Trash2,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import { useRepair } from '../../context/RepairContext';

export interface RepairsPalette {
  bg: string;
  card: string;
  cardSub: string;
  border: string;
  text: string;
  muted: string;
  blue: string;
  blueTint: string;
  blueSoft: string;
  green: string;
  greenTint: string;
  orange: string;
  red: string;
  purple: string;
}

export type RepairStatusType =
  | 'New Request'
  | 'Under Review'
  | 'Accepted'
  | 'Waiting for Item'
  | 'Item Received'
  | 'Diagnosing'
  | 'Awaiting Customer Approval'
  | 'In Progress'
  | 'Ready for Pickup'
  | 'Delivered'
  | 'Completed'
  | 'Rejected'
  | 'On Hold'
  | 'Cancelled';

const ALL_STATUSES: RepairStatusType[] = [
  'New Request',
  'Under Review',
  'Accepted',
  'Waiting for Item',
  'Item Received',
  'Diagnosing',
  'Awaiting Customer Approval',
  'In Progress',
  'Ready for Pickup',
  'Delivered',
  'Completed',
  'Rejected',
  'On Hold',
  'Cancelled',
];

const DEVICE_CATEGORIES = [
  'Fan',
  'Light / LED',
  'Switch / Wire',
  'Appliance',
  'Inverter / UPS',
  'Other',
] as const;

type RepairTabKey =
  | 'all'
  | 'new_requests'
  | 'active'
  | 'waiting_item'
  | 'in_progress'
  | 'ready_pickup'
  | 'completed'
  | 'rejected_cancelled';

type SortMode = 'newest' | 'oldest' | 'expected_completion';
type DateRangeFilter = 'all' | 'today' | '7d' | 'month';
type PaymentStatusType = 'Unpaid' | 'Partial' | 'Paid' | 'Refunded';
type PayMethodType = 'Cash' | 'UPI' | 'Other';

const NOTIFY_TEMPLATES = [
  'Request accepted',
  'Request rejected',
  'Please bring your item to the shop',
  'Item received',
  'Estimate ready',
  'Repair started',
  'Repair delayed',
  'Ready for pickup',
  'Repair completed',
] as const;

type NotifyTemplateType = (typeof NOTIFY_TEMPLATES)[number];

interface AuditEntry {
  id: string;
  timestamp: string;
  byUser: string;
  detail: string;
}

interface NotificationLogEntry {
  id: string;
  timestamp: string;
  template: NotifyTemplateType;
  channel: 'WhatsApp' | 'Customer Desk';
  message: string;
}

interface SparePartUsageEntry {
  id: string;
  productId?: string;
  partName: string;
  qtyUsed: number;
  unitCostPaise: number;
}

interface RepairPaymentEntry {
  id: string;
  date: string;
  amountPaise: number;
  method: PayMethodType;
  type: 'Advance' | 'Payment' | 'Refund';
}

interface RepairTicket {
  id: string;
  repairId: string;
  source: 'Online' | 'Walk-in';
  customerName: string;
  phone: string;
  altPhone: string;
  category: string;
  productName: string;
  brand: string;
  modelNumber: string;
  serialNumber: string;
  photos: string[];
  problem: string;
  inspectionNotes: string;
  physicalCondition: string;
  accessoriesReceived: string;
  estimatedCostPaise: number;
  finalCostPaise: number;
  negotiatedRatePaise?: number;
  negotiationNote?: string;
  expectedCompletionDate: string;
  internalNotes: string;
  status: RepairStatusType;
  createdAt: string;
  updatedAt: string;
  payments: RepairPaymentEntry[];
  paymentStatus: PaymentStatusType;
  spareParts: SparePartUsageEntry[];
  history: AuditEntry[];
  notifications: NotificationLogEntry[];
  repairWarrantyMonths: number;
}

const formatInr = (paise: number): string => {
  const rs = (Number.isFinite(paise) ? paise : 0) / 100;
  return `₹${rs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const toIsoDay = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const nowStamp = (): string =>
  new Date().toISOString().replace('T', ' ').slice(0, 16);

const parseDateSafe = (raw: any): Date | null => {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  const s = String(raw).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) {
    const dt = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const ts = Date.parse(s);
  return Number.isNaN(ts) ? null : new Date(ts);
};

const cleanPhone = (raw: any): string =>
  String(raw || '').replace(/\D/g, '').slice(-10);

const mapContextStatusToRepairStatus = (rawStatus: any): RepairStatusType => {
  const s = String(rawStatus || '').trim();
  if (ALL_STATUSES.includes(s as RepairStatusType)) {
    return s as RepairStatusType;
  }
  const upper = s.toUpperCase();
  if (upper === 'TOKEN_ISSUED') return 'New Request';
  if (upper === 'NEW_PART_ADDED' || upper === 'RATE_NEGOTIATION') {
    return 'Awaiting Customer Approval';
  }
  if (upper === 'IN_REPAIR') return 'In Progress';
  if (upper === 'READY_FOR_PICKUP') return 'Ready for Pickup';
  if (upper === 'DELIVERED' || upper === 'COMPLETED') return 'Completed';
  return 'New Request';
};

const computePaymentSummary = (tk: RepairTicket) => {
  const payablePaise = Math.max(
    0,
    tk.finalCostPaise > 0
      ? tk.finalCostPaise
      : tk.negotiatedRatePaise && tk.negotiatedRatePaise > 0
      ? tk.negotiatedRatePaise
      : tk.estimatedCostPaise
  );
  let collectedPaise = 0;
  let refundedPaise = 0;
  for (const pay of tk.payments || []) {
    if (pay.type === 'Refund') refundedPaise += Math.max(0, pay.amountPaise);
    else collectedPaise += Math.max(0, pay.amountPaise);
  }
  const netPaidPaise = Math.max(0, collectedPaise - refundedPaise);
  const remainingPaise = Math.max(0, payablePaise - netPaidPaise);

  let derivedStatus: PaymentStatusType = tk.paymentStatus || 'Unpaid';
  if (refundedPaise > 0 && netPaidPaise === 0) {
    derivedStatus = 'Refunded';
  } else if (payablePaise > 0 && remainingPaise === 0) {
    derivedStatus = 'Paid';
  } else if (netPaidPaise > 0) {
    derivedStatus = 'Partial';
  } else {
    derivedStatus = 'Unpaid';
  }

  return { payablePaise, netPaidPaise, remainingPaise, derivedStatus };
};

export const DesktopRepairsView: React.FC<{
  palette: RepairsPalette;
  shopName?: string;
}> = ({ palette, shopName = 'AJIT ENTERPRISES' }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function'
    ? useInventory()
    : {}) as any;
  const { repairs: contextRepairs, items, bills, adjustStock } = invCtx || {};

  const repairCtx = (typeof useRepair === 'function'
    ? useRepair()
    : {}) as any;
  const {
    tickets: sharedRepairTickets,
    addTicket: addSharedTicket,
    updateTicket: updateSharedTicket,
    updateTicketStatus: updateSharedStatus,
    addNewPartToTicket: addSharedNewPart,
    proposeRateNegotiation: proposeSharedNegotiation,
    approveEstimate: approveSharedEstimate,
  } = repairCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const now = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDay(now), [now]);

  const mergedInitialTickets = useMemo((): RepairTicket[] => {
    const combined: any[] = [
      ...(Array.isArray(sharedRepairTickets) ? sharedRepairTickets : []),
      ...(Array.isArray(contextRepairs) ? contextRepairs : []),
    ];

    if (combined.length === 0) {
      return [];
    }

    const seen = new Set<string>();
    const list: RepairTicket[] = [];

    combined.forEach((r: any, idx: number) => {
      const repId = String(r?.ticketNo || r?.repairId || r?.id || `REP-${1001 + idx}`).trim();
      const key = repId.toUpperCase();
      if (!key || seen.has(key)) return;
      seen.add(key);

      const estP = Math.max(
        0,
        Number(
          r.estimatedCostPaise ??
            r.chargePaise ??
            (typeof r.estimateAmount === 'number'
              ? r.estimateAmount * 100
              : typeof r.rateAmount === 'number'
              ? r.rateAmount * 100
              : Number(r.estimatedCost || r.chargeRupees || 0) * 100)
        )
      );
      const finP = Math.max(
        0,
        Number(
          r.finalCostPaise ??
            (r.estimateApproved || r.rateConfirmed
              ? Number(r.rateAmount || r.estimateAmount || 0) * 100
              : estP)
        )
      );
      const negP =
        typeof r.negotiatedRate === 'number' && r.negotiatedRate > 0
          ? Math.round(r.negotiatedRate * 100)
          : typeof r.proposedRate === 'number' && r.proposedRate > 0
          ? Math.round(r.proposedRate * 100)
          : typeof r.negotiatedRatePaise === 'number'
          ? r.negotiatedRatePaise
          : undefined;

      const paidP = Math.max(
        0,
        Number(
          r.paidPaise ?? Number(r.paidRupees || r.advancePaid || 0) * 100
        )
      );

      const st = mapContextStatusToRepairStatus(r.status);
      const created = String(
        r.receivedDate || r.date || r.createdAt || todayIso
      ).slice(0, 10);

      const partList: SparePartUsageEntry[] = Array.isArray(r.spareParts)
        ? r.spareParts
        : r.newPartName
        ? [
            {
              id: `shared-part-${key}`,
              partName: String(r.newPartName),
              qtyUsed: 1,
              unitCostPaise: 0,
            },
          ]
        : [];

      list.push({
        id: String(r.id || `rep-${idx + 1}`),
        repairId: repId,
        source: r.source === 'Online' ? 'Online' : 'Walk-in',
        customerName: String(
          r.customerName || r.name || t('Customer', 'ग्राहक')
        ),
        phone: cleanPhone(r.customerPhone || r.phone || ''),
        altPhone: cleanPhone(r.altPhone || ''),
        category: String(r.category || r.deviceCategory || 'Other'),
        productName: String(
          r.productName || r.deviceModel || r.deviceName || r.model || 'Device'
        ),
        brand: String(r.brand || ''),
        modelNumber: String(r.modelNumber || r.model || ''),
        serialNumber: String(r.serialNumber || r.imei || ''),
        photos: Array.isArray(r.photos)
          ? r.photos
          : r.photoUri
          ? [String(r.photoUri)]
          : [],
        problem: String(r.issue || r.problem || r.issueDesc || ''),
        inspectionNotes: String(r.inspectionNotes || ''),
        physicalCondition: String(
          r.physicalCondition || r.deviceCondition || 'Normal'
        ),
        accessoriesReceived: String(r.accessoriesReceived || ''),
        estimatedCostPaise: estP,
        finalCostPaise: finP,
        negotiatedRatePaise: negP,
        negotiationNote: String(
          r.rateNegotiationNote || r.negotiationNote || ''
        ),
        expectedCompletionDate: String(r.expectedCompletionDate || ''),
        internalNotes: String(r.internalNotes || ''),
        status: st,
        createdAt: created,
        updatedAt: created,
        payments:
          paidP > 0
            ? [
                {
                  id: `init-pay-${r.id || idx}`,
                  date: created,
                  amountPaise: paidP,
                  method:
                    String(r.paymentMode || '').toUpperCase() === 'CASH'
                      ? 'Cash'
                      : 'UPI',
                  type: 'Payment',
                },
              ]
            : [],
        paymentStatus:
          paidP >= finP && finP > 0
            ? 'Paid'
            : paidP > 0
            ? 'Partial'
            : 'Unpaid',
        spareParts: partList,
        history: Array.isArray(r.history)
          ? r.history
          : [
              {
                id: `h-${idx}`,
                timestamp: created,
                byUser: r.source === 'Online' ? 'Customer Desk' : 'Owner Desk',
                detail: `Status: ${st}`,
              },
            ],
        notifications: Array.isArray(r.notifications) ? r.notifications : [],
        repairWarrantyMonths: Math.max(
          0,
          Number(r.repairWarrantyMonths || 0)
        ),
      });
    });

    return list;
  }, [sharedRepairTickets, contextRepairs, todayIso, t]);

  const [tickets, setTickets] = useState<RepairTicket[]>(mergedInitialTickets);
  const [activeTab, setActiveTab] = useState<RepairTabKey>('all');
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RepairStatusType>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [notice, setNotice] = useState('');

  // Merge any new online/shared tickets without wiping local edits
  useEffect(() => {
    if (mergedInitialTickets.length === 0) return;
    setTickets((prev) => {
      const existingKeys = new Set(
        prev.map((x) => String(x.repairId || x.id).toUpperCase())
      );
      const fresh = mergedInitialTickets.filter(
        (m) => !existingKeys.has(String(m.repairId || m.id).toUpperCase())
      );
      if (fresh.length === 0) return prev;
      return [...fresh, ...prev];
    });
  }, [mergedInitialTickets]);

  // Create Repair Modal (Walk-in first for shop counter)
  const [createOpen, setCreateOpen] = useState(false);
  const [createErr, setCreateErr] = useState('');
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAltPhone, setCAltPhone] = useState('');
  const [cCategory, setCCategory] = useState<string>('Fan');
  const [cProductName, setCProductName] = useState('');
  const [cBrand, setCBrand] = useState('');
  const [cModel, setCModel] = useState('');
  const [cSerial, setCSerial] = useState('');
  const [cPhotoDraft, setCPhotoDraft] = useState('');
  const [cPhotos, setCPhotos] = useState<string[]>([]);
  const [cProblem, setCProblem] = useState('');
  const [cInspection, setCInspection] = useState('');
  const [cCondition, setCCondition] = useState('Good');
  const [cAccessories, setCAccessories] = useState('');
  const [cEstRs, setCEstRs] = useState('');
  const [cFinalRs, setCFinalRs] = useState('');
  const [cExpectedDate, setCExpectedDate] = useState('');
  const [cInternalNotes, setCInternalNotes] = useState('');
  const [cStartAtReceived, setCStartAtReceived] = useState(true);

  // Repair Detail Modal + Rate Negotiation state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTpl, setSelectedTpl] =
    useState<NotifyTemplateType>('Request accepted');
  const [partQuery, setPartQuery] = useState('');
  const [partQtyDraft, setPartQtyDraft] = useState('1');
  const [payAmtDraftRs, setPayAmtDraftRs] = useState('');
  const [payMethodDraft, setPayMethodDraft] = useState<PayMethodType>('UPI');
  const [payKindDraft, setPayKindDraft] = useState<
    'Advance' | 'Payment' | 'Refund'
  >('Payment');
  const [negQuoteRs, setNegQuoteRs] = useState('');
  const [negNoteDraft, setNegNoteDraft] = useState('');

  useEffect(() => {
    if (!notice) return;
    const tm = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(tm);
  }, [notice]);

  const activeTicket = useMemo(
    () => tickets.find((tk) => tk.id === selectedId) || null,
    [tickets, selectedId]
  );

  useEffect(() => {
    if (activeTicket) {
      const baseRs =
        activeTicket.negotiatedRatePaise && activeTicket.negotiatedRatePaise > 0
          ? Math.round(activeTicket.negotiatedRatePaise / 100)
          : activeTicket.finalCostPaise > 0
          ? Math.round(activeTicket.finalCostPaise / 100)
          : Math.round(activeTicket.estimatedCostPaise / 100);
      setNegQuoteRs(baseRs > 0 ? String(baseRs) : '');
      setNegNoteDraft(activeTicket.negotiationNote || '');
    }
  }, [activeTicket?.id]);

  // 7 Summary Cards
  const summaryStats = useMemo(() => {
    let newRequests = 0;
    let accepted = 0;
    let waitingForItem = 0;
    let itemsReceived = 0;
    let inProgress = 0;
    let readyForPickup = 0;
    let completed = 0;

    for (const tk of tickets) {
      if (tk.status === 'New Request' || tk.status === 'Under Review') {
        newRequests += 1;
      } else if (tk.status === 'Accepted') {
        accepted += 1;
      } else if (tk.status === 'Waiting for Item') {
        waitingForItem += 1;
      } else if (tk.status === 'Item Received') {
        itemsReceived += 1;
      } else if (
        tk.status === 'Diagnosing' ||
        tk.status === 'Awaiting Customer Approval' ||
        tk.status === 'In Progress' ||
        tk.status === 'On Hold'
      ) {
        inProgress += 1;
      } else if (tk.status === 'Ready for Pickup') {
        readyForPickup += 1;
      } else if (tk.status === 'Completed' || tk.status === 'Delivered') {
        completed += 1;
      }
    }

    return {
      newRequests,
      accepted,
      waitingForItem,
      itemsReceived,
      inProgress,
      readyForPickup,
      completed,
    };
  }, [tickets]);

  const matchesTab = (tk: RepairTicket, tb: RepairTabKey): boolean => {
    if (tb === 'all') return true;
    if (tb === 'new_requests') {
      return tk.status === 'New Request' || tk.status === 'Under Review';
    }
    if (tb === 'active') {
      return (
        tk.status !== 'Completed' &&
        tk.status !== 'Delivered' &&
        tk.status !== 'Rejected' &&
        tk.status !== 'Cancelled'
      );
    }
    if (tb === 'waiting_item') return tk.status === 'Waiting for Item';
    if (tb === 'in_progress') {
      return (
        tk.status === 'Item Received' ||
        tk.status === 'Diagnosing' ||
        tk.status === 'Awaiting Customer Approval' ||
        tk.status === 'In Progress' ||
        tk.status === 'On Hold'
      );
    }
    if (tb === 'ready_pickup') return tk.status === 'Ready for Pickup';
    if (tb === 'completed') {
      return tk.status === 'Completed' || tk.status === 'Delivered';
    }
    if (tb === 'rejected_cancelled') {
      return tk.status === 'Rejected' || tk.status === 'Cancelled';
    }
    return true;
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const qDig = q.replace(/\D/g, '');

    const startToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const start7d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 7
    );
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const rows = tickets.filter((tk) => {
      if (!matchesTab(tk, activeTab)) return false;
      if (statusFilter !== 'all' && tk.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && tk.category !== categoryFilter)
        return false;

      if (dateFilter !== 'all') {
        const dt = parseDateSafe(tk.createdAt);
        if (!dt) return false;
        if (dateFilter === 'today' && dt < startToday) return false;
        if (dateFilter === '7d' && dt < start7d) return false;
        if (dateFilter === 'month' && dt < startMonth) return false;
      }

      if (q) {
        const idMatch = tk.repairId.toLowerCase().includes(q);
        const nameMatch = tk.customerName.toLowerCase().includes(q);
        const prodMatch =
          tk.productName.toLowerCase().includes(q) ||
          tk.brand.toLowerCase().includes(q) ||
          tk.problem.toLowerCase().includes(q);
        const phMatch =
          tk.phone.includes(q) ||
          tk.altPhone.includes(q) ||
          (qDig.length > 0 &&
            (tk.phone.includes(qDig) || tk.altPhone.includes(qDig)));
        if (!idMatch && !nameMatch && !prodMatch && !phMatch) return false;
      }

      return true;
    });

    return [...rows].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'expected_completion') {
        const ea = a.expectedCompletionDate || '9999-12-31';
        const eb = b.expectedCompletionDate || '9999-12-31';
        return ea.localeCompare(eb);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    tickets,
    activeTab,
    statusFilter,
    categoryFilter,
    dateFilter,
    searchText,
    sortBy,
    now,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const s = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(s, s + pageSize);
  }, [filteredAndSorted, safePage]);

  const mutateTicket = (
    id: string,
    updater: (tk: RepairTicket) => RepairTicket
  ) => {
    setTickets((prev) => prev.map((tk) => (tk.id === id ? updater(tk) : tk)));
  };

  const handleCreateRepair = () => {
    setCreateErr('');
    const cleanName = cName.trim();
    const digits = cleanPhone(cPhone);
    if (!cleanName) {
      setCreateErr(t('Customer name is required.', 'ग्राहक नाम ज़रूरी है।'));
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setCreateErr(
        t(
          'Valid 10-digit mobile number is required.',
          'सही 10-अंकों का मोबाइल नंबर ज़रूरी है।'
        )
      );
      return;
    }
    if (!cCategory.trim()) {
      setCreateErr(t('Category is required.', 'कैटेगरी ज़रूरी है।'));
      return;
    }
    if (!cProductName.trim()) {
      setCreateErr(t('Product name is required.', 'प्रोडक्ट नाम ज़रूरी है।'));
      return;
    }

    const startStatus: RepairStatusType = cStartAtReceived
      ? 'Item Received'
      : 'New Request';
    const estPaise = Math.round(Math.max(0, Number(cEstRs || 0)) * 100);
    const finPaise = Math.round(Math.max(0, Number(cFinalRs || 0)) * 100);
    const repId = `REP-${String(tickets.length + 1001)}`;

    const nextTicket: RepairTicket = {
      id: `rep-${Date.now()}`,
      repairId: repId,
      source: 'Walk-in',
      customerName: cleanName,
      phone: digits,
      altPhone: cleanPhone(cAltPhone),
      category: cCategory.trim(),
      productName: cProductName.trim(),
      brand: cBrand.trim(),
      modelNumber: cModel.trim(),
      serialNumber: cSerial.trim(),
      photos: cPhotos,
      problem: cProblem.trim(),
      inspectionNotes: cInspection.trim(),
      physicalCondition: cCondition.trim() || 'Good',
      accessoriesReceived: cAccessories.trim(),
      estimatedCostPaise: estPaise,
      finalCostPaise: finPaise,
      expectedCompletionDate: cExpectedDate.trim(),
      internalNotes: cInternalNotes.trim(),
      status: startStatus,
      createdAt: todayIso,
      updatedAt: todayIso,
      payments: [],
      paymentStatus: 'Unpaid',
      spareParts: [],
      history: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowStamp(),
          byUser: 'Owner Desk',
          detail: `Walk-in Created (${startStatus})${
            estPaise > 0 ? ` · Est: ${formatInr(estPaise)}` : ''
          }`,
        },
      ],
      notifications: [],
      repairWarrantyMonths: 0,
    };

    setTickets((prev) => [nextTicket, ...prev]);

    if (typeof addSharedTicket === 'function') {
      const displayRate = Math.round(
        (finPaise > 0 ? finPaise : estPaise > 0 ? estPaise : 35000) / 100
      );
      void addSharedTicket({
        id: repId,
        repairId: repId,
        source: 'Walk-in',
        customerName: cleanName,
        phone: digits,
        category: cCategory.trim().toLowerCase(),
        deviceModel: `${cProductName.trim()}${
          cBrand.trim() ? ` (${cBrand.trim()})` : ''
        }`,
        faultTags: [],
        issueDesc: cProblem.trim() || 'Walk-in repair',
        photoUri: cPhotos[0] || '',
        status: startStatus,
        rateAmount: displayRate,
        estimateAmount: Math.round((estPaise > 0 ? estPaise : 35000) / 100),
        createdAt: todayIso,
      });
    }

    setCreateOpen(false);
    setCName('');
    setCPhone('');
    setCAltPhone('');
    setCProductName('');
    setCBrand('');
    setCModel('');
    setCSerial('');
    setCPhotoDraft('');
    setCPhotos([]);
    setCProblem('');
    setCInspection('');
    setCAccessories('');
    setCEstRs('');
    setCFinalRs('');
    setCExpectedDate('');
    setCInternalNotes('');
    setNotice(t('Repair ticket created.', 'रिपेयर टिकट बन गया।'));
  };

  const handleChangeStatus = (nextStatus: RepairStatusType) => {
    if (!activeTicket) return;
    mutateTicket(activeTicket.id, (tk) => ({
      ...tk,
      status: nextStatus,
      updatedAt: todayIso,
      history: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowStamp(),
          byUser: 'Owner Desk',
          detail: `Status -> ${nextStatus}`,
        },
        ...tk.history,
      ],
    }));

    if (typeof updateSharedStatus === 'function') {
      void updateSharedStatus(activeTicket.repairId, nextStatus);
    }

    setNotice(`${t('Status:', 'स्थिति:')} ${nextStatus}`);
  };

  const handleRecordNegotiationOffer = () => {
    if (!activeTicket) return;
    const rs = Number(negQuoteRs);
    if (!Number.isFinite(rs) || rs <= 0) return;
    const offerPaise = Math.round(rs * 100);
    const noteTrim = negNoteDraft.trim();

    mutateTicket(activeTicket.id, (tk) => ({
      ...tk,
      negotiatedRatePaise: offerPaise,
      negotiationNote: noteTrim,
      status: 'Awaiting Customer Approval',
      updatedAt: todayIso,
      history: [
        {
          id: `neg-${Date.now()}`,
          timestamp: nowStamp(),
          byUser: 'Owner Desk',
          detail: `Negotiation quote ${formatInr(offerPaise)}${
            noteTrim ? ` (${noteTrim})` : ''
          }`,
        },
        ...tk.history,
      ],
    }));

    if (typeof proposeSharedNegotiation === 'function') {
      void proposeSharedNegotiation(
        activeTicket.repairId,
        rs,
        noteTrim || undefined,
        'Owner Desk'
      );
    }

    setNotice(
      t(
        `Negotiation quote ${formatInr(offerPaise)} recorded.`,
        `नेगोशिएशन रेट ${formatInr(offerPaise)} रिकॉर्ड हो गया।`
      )
    );
  };

  const handleLockAgreedRate = () => {
    if (!activeTicket) return;
    const rs = Number(negQuoteRs);
    const agreedPaise =
      Number.isFinite(rs) && rs > 0
        ? Math.round(rs * 100)
        : activeTicket.negotiatedRatePaise ||
          activeTicket.finalCostPaise ||
          activeTicket.estimatedCostPaise;

    if (!agreedPaise || agreedPaise <= 0) return;
    const noteTrim = negNoteDraft.trim();

    mutateTicket(activeTicket.id, (tk) => {
      const updated: RepairTicket = {
        ...tk,
        finalCostPaise: agreedPaise,
        negotiatedRatePaise: agreedPaise,
        negotiationNote: noteTrim || tk.negotiationNote,
        status:
          tk.status === 'New Request' ||
          tk.status === 'Under Review' ||
          tk.status === 'Awaiting Customer Approval'
            ? 'In Progress'
            : tk.status,
        updatedAt: todayIso,
        history: [
          {
            id: `lock-${Date.now()}`,
            timestamp: nowStamp(),
            byUser: 'Owner Desk',
            detail: `Agreed rate locked at ${formatInr(agreedPaise)}${
              noteTrim ? ` (${noteTrim})` : ''
            }`,
          },
          ...tk.history,
        ],
      };
      const sum = computePaymentSummary(updated);
      return { ...updated, paymentStatus: sum.derivedStatus };
    });

    if (typeof approveSharedEstimate === 'function') {
      void approveSharedEstimate(
        activeTicket.repairId,
        Math.round(agreedPaise / 100)
      );
    }

    setNotice(
      t(
        `Agreed rate locked: ${formatInr(agreedPaise)}`,
        `तय रेट लॉक हो गया: ${formatInr(agreedPaise)}`
      )
    );
  };

  const handleUseSparePart = (prod: any) => {
    if (!activeTicket) return;
    const qty = Math.max(1, Number(partQtyDraft || 1));
    const currentStock = Number(prod?.currentStock ?? 0);
    if (currentStock > 0 && qty > currentStock) {
      setNotice(
        t(
          `Only ${currentStock} available in stock.`,
          `स्टॉक में केवल ${currentStock} उपलब्ध हैं।`
        )
      );
      return;
    }

    if (typeof adjustStock === 'function') {
      adjustStock(
        prod.id || prod.name,
        -qty,
        `Repair ${activeTicket.repairId}`
      );
    }

    const partEntry: SparePartUsageEntry = {
      id: `sp-${Date.now()}`,
      productId: String(prod.id || ''),
      partName: String(prod.name || 'Part'),
      qtyUsed: qty,
      unitCostPaise: Math.max(0, Number(prod.costPricePaise || 0)),
    };

    mutateTicket(activeTicket.id, (tk) => ({
      ...tk,
      updatedAt: todayIso,
      spareParts: [partEntry, ...tk.spareParts],
      history: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowStamp(),
          byUser: 'Owner Desk',
          detail: `Used ${qty} x ${prod.name}`,
        },
        ...tk.history,
      ],
    }));

    if (typeof addSharedNewPart === 'function') {
      void addSharedNewPart(
        activeTicket.repairId,
        `${prod.name} (×${qty})`,
        undefined,
        `Used ${qty} × ${prod.name}`
      );
    }

    setPartQuery('');
    setPartQtyDraft('1');
    setNotice(
      t(
        'Spare part deducted from stock.',
        'स्पेयर पार्ट स्टॉक से घट गया।'
      )
    );
  };

  const handleAddRepairPayment = () => {
    if (!activeTicket) return;
    const rs = Number(payAmtDraftRs);
    if (!Number.isFinite(rs) || rs <= 0) return;
    const amtPaise = Math.round(rs * 100);

    mutateTicket(activeTicket.id, (tk) => {
      const nextPayments: RepairPaymentEntry[] = [
        {
          id: `rpay-${Date.now()}`,
          date: todayIso,
          amountPaise: amtPaise,
          method: payMethodDraft,
          type: payKindDraft,
        },
        ...tk.payments,
      ];
      const draft: RepairTicket = {
        ...tk,
        payments: nextPayments,
        updatedAt: todayIso,
      };
      const sum = computePaymentSummary(draft);
      return {
        ...draft,
        paymentStatus: sum.derivedStatus,
        history: [
          {
            id: `aud-${Date.now()}`,
            timestamp: nowStamp(),
            byUser: 'Owner Desk',
            detail: `${payKindDraft} ${formatInr(amtPaise)} (${payMethodDraft})`,
          },
          ...tk.history,
        ],
      };
    });

    if (typeof updateSharedTicket === 'function') {
      void updateSharedTicket(activeTicket.repairId, {
        updatedAt: nowStamp(),
      });
    }

    setPayAmtDraftRs('');
    setNotice(t('Payment recorded.', 'भुगतान दर्ज हो गया।'));
  };

  const buildNotificationText = (
    tk: RepairTicket,
    tpl: NotifyTemplateType
  ) => {
    const sum = computePaymentSummary(tk);
    return [
      `*${shopName}*`,
      `Repair ID: ${tk.repairId}`,
      `Item: ${tk.productName}${tk.brand ? ` (${tk.brand})` : ''}`,
      `Update: ${tpl}`,
      `Status: ${tk.status}`,
      sum.payablePaise > 0 ? `Rate: ${formatInr(sum.payablePaise)}` : '',
      sum.remainingPaise > 0
        ? `Balance Due: ${formatInr(sum.remainingPaise)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleSendNotification = (channel: 'WhatsApp' | 'Customer Desk') => {
    if (!activeTicket) return;
    const msg = buildNotificationText(activeTicket, selectedTpl);

    mutateTicket(activeTicket.id, (tk) => ({
      ...tk,
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          timestamp: nowStamp(),
          template: selectedTpl,
          channel,
          message: msg,
        },
        ...tk.notifications,
      ],
    }));

    if (channel === 'WhatsApp' && activeTicket.phone) {
      Linking.openURL(
        `https://wa.me/91${activeTicket.phone}?text=${encodeURIComponent(msg)}`
      );
    }
    setNotice(
      channel === 'WhatsApp'
        ? t('WhatsApp share opened.', 'व्हाट्सएप शेयर खोला गया।')
        : t('Customer notification logged.', 'ग्राहक सूचना दर्ज की गई।')
    );
  };

  const handleExportCsv = () => {
    const rows = [
      [
        'Repair ID',
        'Source',
        'Customer',
        'Phone',
        'Category',
        'Product',
        'Problem',
        'Status',
        'Expected Date',
      ],
      ...filteredAndSorted.map((tk) => [
        tk.repairId,
        tk.source,
        `"${tk.customerName.replace(/"/g, '""')}"`,
        tk.phone,
        `"${tk.category.replace(/"/g, '""')}"`,
        `"${tk.productName.replace(/"/g, '""')}"`,
        `"${tk.problem.replace(/"/g, '""')}"`,
        tk.status,
        tk.expectedCompletionDate || '-',
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof document !== 'undefined'
    ) {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ajit-enterprises-repairs-${todayIso}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setNotice(t('Repairs exported.', 'रिपेयर रिकॉर्ड डाउनलोड हो गए।'));
  };

  const statusBadgeColor = (st: RepairStatusType) => {
    if (st === 'Completed' || st === 'Delivered') return palette.green;
    if (st === 'Ready for Pickup') return palette.blue;
    if (st === 'Rejected' || st === 'Cancelled') return palette.red;
    if (
      st === 'Waiting for Item' ||
      st === 'On Hold' ||
      st === 'Awaiting Customer Approval'
    ) {
      return palette.orange;
    }
    return palette.blue;
  };

  return (
    <View style={styles.rootStack}>
      {!!notice && (
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: palette.greenTint,
              borderColor: palette.green,
            },
          ]}
        >
          <Check size={15} color={palette.green} />
          <Text
            style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}
          >
            {notice}
          </Text>
        </View>
      )}

      {/* Search + Date + Sort + Export + New Repair */}
      <View style={styles.topToolbar}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Search size={16} color={palette.muted} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder={t(
              'Search customer name, phone or repair ID...',
              'ग्राहक नाम, फ़ोन या रिपेयर ID खोजें...'
            )}
            placeholderTextColor={palette.muted}
            value={searchText}
            onChangeText={(txt) => {
              setSearchText(txt);
              setPage(1);
            }}
          />
          {!!searchText && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <X size={14} color={palette.muted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.inlineWrap8}>
          {(
            [
              { id: 'all', label: t('All Dates', 'सभी') },
              { id: 'today', label: t('Today', 'आज') },
              { id: '7d', label: t('7 Days', '7 दिन') },
              { id: 'month', label: t('This Month', 'इस महीना') },
            ] as { id: DateRangeFilter; label: string }[]
          ).map((df) => (
            <TouchableOpacity
              key={df.id}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    dateFilter === df.id ? palette.blueTint : palette.card,
                  borderColor:
                    dateFilter === df.id ? palette.blue : palette.border,
                },
              ]}
              onPress={() => {
                setDateFilter(df.id);
                setPage(1);
              }}
            >
              <Text
                style={{
                  color: dateFilter === df.id ? palette.blue : palette.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {df.label}
              </Text>
            </TouchableOpacity>
          ))}

          {(
            [
              { id: 'newest', label: t('Newest', 'नया') },
              { id: 'oldest', label: t('Oldest', 'पुराना') },
              {
                id: 'expected_completion',
                label: t('Due Date', 'डिलीवरी तारीख'),
              },
            ] as { id: SortMode; label: string }[]
          ).map((sm) => (
            <TouchableOpacity
              key={sm.id}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    sortBy === sm.id ? palette.blue : palette.card,
                  borderColor: sortBy === sm.id ? palette.blue : palette.border,
                },
              ]}
              onPress={() => setSortBy(sm.id)}
            >
              <Text
                style={{
                  color: sortBy === sm.id ? '#FFFFFF' : palette.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {sm.label}
              </Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={[
              styles.toolBtn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
            onPress={handleExportCsv}
          >
            <FileSpreadsheet size={14} color={palette.green} />
            <Text style={[styles.toolBtnTxt, { color: palette.text }]}>
              Export
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
            onPress={() => {
              setCreateErr('');
              setCreateOpen(true);
            }}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.primaryBtnTxt}>
              {t('New Repair', 'नई रिपेयर')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 7 Summary Cards */}
      <View style={styles.sevenCardsGrid}>
        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setActiveTab('new_requests');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('New Requests', 'नए अनुरोध')}
            </Text>
            <Inbox size={15} color={palette.blue} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {summaryStats.newRequests}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setStatusFilter('Accepted');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('Accepted', 'स्वीकृत')}
            </Text>
            <CheckCircle2 size={15} color={palette.blue} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {summaryStats.accepted}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setActiveTab('waiting_item');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('Waiting for Item', 'आइटम बाकी')}
            </Text>
            <Clock size={15} color={palette.orange} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.orange }]}>
            {summaryStats.waitingForItem}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setStatusFilter('Item Received');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('Items Received', 'आइटम प्राप्त')}
            </Text>
            <Package size={15} color={palette.blue} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.text }]}>
            {summaryStats.itemsReceived}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setActiveTab('in_progress');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('In Progress', 'प्रगति पर')}
            </Text>
            <Wrench size={15} color={palette.orange} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.orange }]}>
            {summaryStats.inProgress}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setActiveTab('ready_pickup');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('Ready for Pickup', 'पिकअप तैयार')}
            </Text>
            <PackageCheck size={15} color={palette.blue} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.blue }]}>
            {summaryStats.readyForPickup}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.miniKpiCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
          onPress={() => {
            setActiveTab('completed');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.kpiLbl, { color: palette.muted }]}>
              {t('Completed', 'पूर्ण')}
            </Text>
            <BadgeCheck size={15} color={palette.green} />
          </View>
          <Text style={[styles.kpiVal, { color: palette.green }]}>
            {summaryStats.completed}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 8 Workflow Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7 }}
      >
        {(
          [
            { id: 'all', label: t('All Repairs', 'सभी रिपेयर') },
            { id: 'new_requests', label: t('New Requests', 'नए अनुरोध') },
            { id: 'active', label: t('Active Repairs', 'सक्रिय रिपेयर') },
            {
              id: 'waiting_item',
              label: t('Waiting for Item', 'आइटम प्रतीक्षा'),
            },
            { id: 'in_progress', label: t('In Progress', 'प्रगति पर') },
            {
              id: 'ready_pickup',
              label: t('Ready for Pickup', 'पिकअप तैयार'),
            },
            { id: 'completed', label: t('Completed', 'पूर्ण') },
            {
              id: 'rejected_cancelled',
              label: t('Rejected / Cancelled', 'अस्वीकृत / रद्द'),
            },
          ] as { id: RepairTabKey; label: string }[]
        ).map((tb) => {
          const active = activeTab === tb.id;
          return (
            <TouchableOpacity
              key={tb.id}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.blue : palette.card,
                  borderColor: active ? palette.blue : palette.border,
                },
              ]}
              onPress={() => {
                setActiveTab(tb.id);
                setPage(1);
              }}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {tb.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Category & Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        <TouchableOpacity
          style={[
            styles.tinyFilter,
            {
              backgroundColor:
                categoryFilter === 'all' ? palette.blueTint : palette.cardSub,
              borderColor:
                categoryFilter === 'all' ? palette.blue : palette.border,
            },
          ]}
          onPress={() => {
            setCategoryFilter('all');
            setPage(1);
          }}
        >
          <Text
            style={{
              color: categoryFilter === 'all' ? palette.blue : palette.muted,
              fontSize: 11.5,
              fontWeight: '600',
            }}
          >
            {t('All Categories', 'सभी कैटेगरी')}
          </Text>
        </TouchableOpacity>
        {DEVICE_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.tinyFilter,
              {
                backgroundColor:
                  categoryFilter === cat ? palette.blueTint : palette.cardSub,
                borderColor:
                  categoryFilter === cat ? palette.blue : palette.border,
              },
            ]}
            onPress={() => {
              setCategoryFilter(cat);
              setPage(1);
            }}
          >
            <Text
              style={{
                color: categoryFilter === cat ? palette.blue : palette.muted,
                fontSize: 11.5,
                fontWeight: '600',
              }}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[
            styles.tinyFilter,
            {
              backgroundColor:
                statusFilter === 'all' ? palette.cardSub : palette.blueTint,
              borderColor:
                statusFilter === 'all' ? palette.border : palette.blue,
            },
          ]}
          onPress={() => {
            setStatusFilter('all');
            setPage(1);
          }}
        >
          <Text
            style={{
              color: statusFilter === 'all' ? palette.muted : palette.blue,
              fontSize: 11.5,
              fontWeight: '600',
            }}
          >
            {statusFilter === 'all'
              ? t('Any Status', 'कोई भी स्थिति')
              : statusFilter}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* EMPTY STATE vs TABLE */}
      {paginatedRows.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Wrench size={30} color={palette.muted} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            {t('No repair requests yet', 'अभी कोई रिपेयर अनुरोध नहीं है')}
          </Text>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t(
              'Customer repair requests and walk-in service jobs will appear here.',
              'ग्राहक रिपेयर अनुरोध और वॉक-इन सर्विस जॉब यहाँ दिखेंगे।'
            )}
          </Text>
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: palette.blue, marginTop: 6 },
            ]}
            onPress={() => {
              setCreateErr('');
              setCreateOpen(true);
            }}
          >
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.primaryBtnTxt}>
              {t('New Repair', 'नई रिपेयर')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View
            style={[
              styles.tableCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.tableHead,
                {
                  backgroundColor: palette.cardSub,
                  borderBottomColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                {t('Ticket ID', 'टिकट ID')}
              </Text>
              <Text style={[styles.thCell, { width: 155, color: palette.muted }]}>
                {t('Customer', 'ग्राहक')}
              </Text>
              <Text style={[styles.thCell, { width: 115, color: palette.muted }]}>
                {t('Mobile', 'मोबाइल')}
              </Text>
              <Text style={[styles.thCell, { width: 165, color: palette.muted }]}>
                {t('Device', 'उपकरण')}
              </Text>
              <Text style={[styles.thCell, { width: 190, color: palette.muted }]}>
                {t('Reported Problem', 'समस्या')}
              </Text>
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                {t('Request Date', 'तारीख')}
              </Text>
              <Text style={[styles.thCell, { width: 145, color: palette.muted }]}>
                {t('Status', 'स्थिति')}
              </Text>
              <Text
                style={[
                  styles.thCell,
                  { width: 70, color: palette.muted, textAlign: 'right' },
                ]}
              >
                {t('Actions', 'कार्रवाई')}
              </Text>
            </View>

            {paginatedRows.map((tk, idx) => {
              const badgeClr = statusBadgeColor(tk.status);
              const isLast = idx === paginatedRows.length - 1;
              return (
                <TouchableOpacity
                  key={tk.id}
                  style={[
                    styles.tableRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border,
                    },
                  ]}
                  onPress={() => setSelectedId(tk.id)}
                >
                  <Text
                    style={{
                      width: 105,
                      color: palette.blue,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {tk.repairId}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.semiTxt,
                      { width: 155, color: palette.text },
                    ]}
                  >
                    {tk.customerName}
                  </Text>
                  <Text
                    style={[styles.tdTxt, { width: 115, color: palette.text }]}
                  >
                    {tk.phone || '-'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.tdTxt, { width: 165, color: palette.text }]}
                  >
                    {tk.productName} {tk.brand ? `(${tk.brand})` : ''}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.mutedTxt,
                      { width: 190, color: palette.muted },
                    ]}
                  >
                    {tk.problem || '-'}
                  </Text>
                  <Text
                    style={[
                      styles.mutedTxt,
                      { width: 105, color: palette.muted },
                    ]}
                  >
                    {tk.createdAt}
                  </Text>
                  <View style={{ width: 145 }}>
                    <View
                      style={[styles.statusBadge, { borderColor: badgeClr }]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          color: badgeClr,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {tk.status}
                      </Text>
                    </View>
                  </View>
                  <View style={{ width: 70, alignItems: 'flex-end' }}>
                    <View
                      style={[styles.iconBoxSm, { borderColor: palette.border }]}
                    >
                      <Eye size={14} color={palette.text} />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Pagination */}
      {filteredAndSorted.length > 0 && (
        <View style={styles.paginationRow}>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t('Page', 'पेज')} {safePage}/{totalPages} • {filteredAndSorted.length}{' '}
            {t('repairs', 'रिपेयर')}
          </Text>
          <View style={styles.inlineWrap8}>
            <TouchableOpacity
              disabled={safePage <= 1}
              style={[
                styles.chip,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: safePage <= 1 ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
            >
              <Text
                style={{
                  color: palette.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {t('Prev', 'पिछला')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={safePage >= totalPages}
              style={[
                styles.chip,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: safePage >= totalPages ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <Text
                style={{
                  color: palette.text,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {t('Next', 'अगला')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ================= CREATE MANUAL REPAIR MODAL ================= */}
      <Modal
        visible={createOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateOpen(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {t('Create Repair Ticket', 'नया रिपेयर टिकट बनाएं')}
              </Text>
              <TouchableOpacity onPress={() => setCreateOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 500 }}
              contentContainerStyle={{ gap: 12 }}
            >
              {/* Customer Details */}
              <View
                style={[
                  styles.secBox,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {t('Customer Details', 'ग्राहक विवरण')}
                </Text>
                <View style={styles.threeCol}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.text }]}>
                      {t('Name *', 'नाम *')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={cName}
                      onChangeText={setCName}
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.text }]}>
                      {t('Mobile *', 'मोबाइल *')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={cPhone}
                      onChangeText={(txt) => setCPhone(cleanPhone(txt))}
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>
                      {t('Alt Mobile', 'वैकल्पिक नंबर')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={cAltPhone}
                      onChangeText={(txt) => setCAltPhone(cleanPhone(txt))}
                    />
                  </View>
                </View>
              </View>

              {/* Product Details & Category */}
              <View
                style={[
                  styles.secBox,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {t('Product Details *', 'प्रोडक्ट विवरण *')}
                </Text>
                <View style={styles.inlineWrap8}>
                  {DEVICE_CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            cCategory === cat ? palette.blue : palette.card,
                          borderColor:
                            cCategory === cat ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setCCategory(cat)}
                    >
                      <Text
                        style={{
                          color: cCategory === cat ? '#FFFFFF' : palette.text,
                          fontSize: 11.5,
                          fontWeight: '600',
                        }}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.twoCol}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.text }]}>
                      {t('Product Name *', 'प्रोडक्ट नाम *')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={cProductName}
                      onChangeText={setCProductName}
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>
                      {t('Brand', 'ब्रांड')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={cBrand}
                      onChangeText={setCBrand}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>
                      {t('Model No.', 'मॉडल नंबर')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={cModel}
                      onChangeText={setCModel}
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={[styles.lbl, { color: palette.muted }]}>
                      {t('Serial / IMEI', 'सीरियल / IMEI')}
                    </Text>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      value={cSerial}
                      onChangeText={setCSerial}
                    />
                  </View>
                </View>

                {/* Photos list */}
                <View style={styles.fieldCol}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Product Photos (URL / Gallery)', 'प्रोडक्ट फोटो')}
                  </Text>
                  <View style={styles.inlineGap8}>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          flex: 1,
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="https://... or image path"
                      placeholderTextColor={palette.muted}
                      value={cPhotoDraft}
                      onChangeText={setCPhotoDraft}
                    />
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        {
                          backgroundColor: palette.blue,
                          borderColor: palette.blue,
                        },
                      ]}
                      onPress={() => {
                        if (!cPhotoDraft.trim()) return;
                        setCPhotos((p) => [...p, cPhotoDraft.trim()]);
                        setCPhotoDraft('');
                      }}
                    >
                      <Text
                        style={{
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {t('Add Photo', 'फोटो जोड़ें')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {cPhotos.map((ph, i) => (
                    <View key={`${ph}-${i}`} style={styles.rowBetween}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.mutedTxt,
                          { color: palette.text, flex: 1 },
                        ]}
                      >
                        {ph}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setCPhotos((p) => p.filter((_, idx) => idx !== i))
                        }
                      >
                        <Trash2 size={14} color={palette.red} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>

              {/* Problem & Intake */}
              <View
                style={[
                  styles.secBox,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {t('Problem & Condition', 'समस्या व स्थिति')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder={t('Reported problem...', 'ग्राहक की समस्या...')}
                  placeholderTextColor={palette.muted}
                  value={cProblem}
                  onChangeText={setCProblem}
                />
                <View style={styles.threeCol}>
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Physical condition', 'फिजिकल स्थिति')}
                    placeholderTextColor={palette.muted}
                    value={cCondition}
                    onChangeText={setCCondition}
                  />
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Accessories', 'साथ का सामान')}
                    placeholderTextColor={palette.muted}
                    value={cAccessories}
                    onChangeText={setCAccessories}
                  />
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Inspection notes', 'जांच नोट')}
                    placeholderTextColor={palette.muted}
                    value={cInspection}
                    onChangeText={setCInspection}
                  />
                </View>
              </View>

              {/* Optional Estimate & Schedule */}
              <View
                style={[
                  styles.secBox,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.semiTxt, { color: palette.text }]}>
                  {t(
                    'Estimate & Notes (Optional)',
                    'अनुमान व नोट (वैकल्पिक)'
                  )}
                </Text>
                <View style={styles.threeCol}>
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Est. Cost ₹', 'अनुमानित ₹')}
                    placeholderTextColor={palette.muted}
                    keyboardType="numeric"
                    value={cEstRs}
                    onChangeText={setCEstRs}
                  />
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder={t('Final Cost ₹', 'अंतिम ₹')}
                    placeholderTextColor={palette.muted}
                    keyboardType="numeric"
                    value={cFinalRs}
                    onChangeText={setCFinalRs}
                  />
                  <TextInput
                    style={[
                      styles.input42,
                      styles.fieldCol,
                      {
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={palette.muted}
                    value={cExpectedDate}
                    onChangeText={setCExpectedDate}
                  />
                </View>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder={t('Internal notes...', 'आंतरिक नोट्स...')}
                  placeholderTextColor={palette.muted}
                  value={cInternalNotes}
                  onChangeText={setCInternalNotes}
                />

                <TouchableOpacity
                  style={styles.inlineGap8}
                  onPress={() => setCStartAtReceived((s) => !s)}
                >
                  <Text
                    style={{
                      color: palette.blue,
                      fontSize: 12.5,
                      fontWeight: '700',
                    }}
                  >
                    {cStartAtReceived
                      ? t(
                          '✓ Start at Item Received (Walk-in)',
                          '✓ Item Received से शुरू करें (दुकान पर आया)'
                        )
                      : t(
                          '○ Start at New Request',
                          '○ New Request से शुरू करें'
                        )}
                  </Text>
                </TouchableOpacity>
              </View>

              {!!createErr && (
                <Text
                  style={{
                    color: palette.red,
                    fontSize: 12.5,
                    fontWeight: '600',
                  }}
                >
                  {createErr}
                </Text>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: palette.cardSub,
                    borderColor: palette.border,
                  },
                ]}
                onPress={() => setCreateOpen(false)}
              >
                <Text
                  style={{
                    color: palette.text,
                    fontSize: 12.5,
                    fontWeight: '600',
                  }}
                >
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                onPress={handleCreateRepair}
              >
                <Check size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnTxt}>
                  {t('Save Repair', 'टिकट सेव करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= REPAIR DETAILS + NEGOTIATION + HISTORY MODAL ================= */}
      <Modal
        visible={Boolean(activeTicket)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedId(null)}
      >
        <View style={styles.backdrop}>
          {activeTicket && (
            <View
              style={[
                styles.modalBox,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.modalTitle, { color: palette.text }]}>
                    {activeTicket.repairId} • {activeTicket.productName}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {activeTicket.source} • {t('Created:', 'बनाया:')}{' '}
                    {activeTicket.createdAt} • {activeTicket.status}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedId(null)}>
                  <X size={18} color={palette.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ maxHeight: 540 }}
                contentContainerStyle={{ gap: 12 }}
              >
                {/* Customer & History */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>
                      {activeTicket.customerName} • {activeTicket.phone}
                    </Text>
                    {!!activeTicket.phone && (
                      <View style={styles.inlineGap8}>
                        <TouchableOpacity
                          style={[
                            styles.miniPill,
                            {
                              backgroundColor: palette.card,
                              borderColor: palette.border,
                            },
                          ]}
                          onPress={() =>
                            Linking.openURL(`tel:${activeTicket.phone}`)
                          }
                        >
                          <Phone size={12} color={palette.blue} />
                          <Text
                            style={{
                              color: palette.text,
                              fontSize: 11.5,
                              fontWeight: '600',
                            }}
                          >
                            {t('Call', 'कॉल')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.miniPill,
                            {
                              backgroundColor: palette.greenTint,
                              borderColor: palette.green,
                            },
                          ]}
                          onPress={() => handleSendNotification('WhatsApp')}
                        >
                          <MessageCircle size={12} color={palette.green} />
                          <Text
                            style={{
                              color: palette.green,
                              fontSize: 11.5,
                              fontWeight: '700',
                            }}
                          >
                            WhatsApp
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Bills:', 'बिल:')}{' '}
                    {
                      safeBills.filter(
                        (b) => cleanPhone(b.customerPhone) === activeTicket.phone
                      ).length
                    }{' '}
                    • {t('Past Repairs:', 'पिछली रिपेयर:')}{' '}
                    {
                      tickets.filter((x) => x.phone === activeTicket.phone)
                        .length
                    }
                  </Text>
                </View>

                {/* Rate Negotiation Box */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>
                      {t('Rate Negotiation', 'रेट नेगोशिएशन')}
                    </Text>
                    <Text
                      style={{
                        color: palette.blue,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {t('Est:', 'अनुमान:')}{' '}
                      {formatInr(activeTicket.estimatedCostPaise)}
                      {activeTicket.finalCostPaise > 0
                        ? ` • ${t('Final:', 'तय:')} ${formatInr(
                            activeTicket.finalCostPaise
                          )}`
                        : ''}
                    </Text>
                  </View>

                  <View style={styles.inlineWrap8}>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          width: 130,
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t('Rate ₹', 'रेट ₹')}
                      placeholderTextColor={palette.muted}
                      keyboardType="numeric"
                      value={negQuoteRs}
                      onChangeText={setNegQuoteRs}
                    />
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          flex: 1,
                          minWidth: 160,
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t(
                        'Negotiation note (e.g., customer offered ₹400)...',
                        'बातचीत का नोट (जैसे: ग्राहक ने ₹400 बोला)...'
                      )}
                      placeholderTextColor={palette.muted}
                      value={negNoteDraft}
                      onChangeText={setNegNoteDraft}
                    />
                  </View>

                  <View style={styles.inlineGap8}>
                    <TouchableOpacity
                      style={[
                        styles.miniPill,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.orange,
                        },
                      ]}
                      onPress={handleRecordNegotiationOffer}
                    >
                      <Text
                        style={{
                          color: palette.orange,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {t('Record Quote', 'रेट रिकॉर्ड करें')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.miniPill,
                        {
                          backgroundColor: palette.greenTint,
                          borderColor: palette.green,
                        },
                      ]}
                      onPress={handleLockAgreedRate}
                    >
                      <Check size={12} color={palette.green} />
                      <Text
                        style={{
                          color: palette.green,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {t('Lock Agreed Rate', 'तय रेट पक्का करें')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Status Workflow */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Workflow Status', 'स्थिति बदलें')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {ALL_STATUSES.map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.chip,
                          {
                            backgroundColor:
                              activeTicket.status === st
                                ? palette.blue
                                : palette.card,
                            borderColor:
                              activeTicket.status === st
                                ? palette.blue
                                : palette.border,
                          },
                        ]}
                        onPress={() => handleChangeStatus(st)}
                      >
                        <Text
                          style={{
                            color:
                              activeTicket.status === st
                                ? '#FFFFFF'
                                : palette.text,
                            fontSize: 11.5,
                            fontWeight: '600',
                          }}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Spare Parts Deduction */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Spare Parts Used', 'स्पेयर पार्ट्स')}
                  </Text>
                  <View style={styles.inlineGap8}>
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          flex: 1,
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder={t(
                        'Search inventory part...',
                        'स्टॉक पार्ट खोजें...'
                      )}
                      placeholderTextColor={palette.muted}
                      value={partQuery}
                      onChangeText={setPartQuery}
                    />
                    <TextInput
                      style={[
                        styles.input42,
                        {
                          width: 75,
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      keyboardType="numeric"
                      value={partQtyDraft}
                      onChangeText={setPartQtyDraft}
                    />
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {safeItems
                      .filter(
                        (it) =>
                          !partQuery.trim() ||
                          String(it.name || '')
                            .toLowerCase()
                            .includes(partQuery.trim().toLowerCase())
                      )
                      .slice(0, 6)
                      .map((it) => (
                        <TouchableOpacity
                          key={it.id}
                          style={[
                            styles.miniPill,
                            {
                              backgroundColor: palette.card,
                              borderColor: palette.border,
                            },
                          ]}
                          onPress={() => handleUseSparePart(it)}
                        >
                          <Text
                            style={{
                              color: palette.text,
                              fontSize: 11,
                              fontWeight: '600',
                            }}
                          >
                            + {it.name} ({Number(it.currentStock || 0)})
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </ScrollView>
                  {activeTicket.spareParts.map((sp) => (
                    <Text
                      key={sp.id}
                      style={[styles.mutedTxt, { color: palette.text }]}
                    >
                      • {sp.partName} × {sp.qtyUsed} (
                      {formatInr(sp.unitCostPaise * sp.qtyUsed)})
                    </Text>
                  ))}
                </View>

                {/* Optional Payments */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  {(() => {
                    const sum = computePaymentSummary(activeTicket);
                    return (
                      <>
                        <Text style={[styles.semiTxt, { color: palette.text }]}>
                          {t('Payment', 'भुगतान')} ({sum.derivedStatus}) •{' '}
                          {t('Paid:', 'जमा:')} {formatInr(sum.netPaidPaise)} •{' '}
                          {t('Due:', 'बाकी:')} {formatInr(sum.remainingPaise)}
                        </Text>
                        <View style={styles.inlineWrap8}>
                          <TextInput
                            style={[
                              styles.input42,
                              {
                                width: 120,
                                backgroundColor: palette.card,
                                borderColor: palette.border,
                                color: palette.text,
                              },
                            ]}
                            placeholder="₹"
                            placeholderTextColor={palette.muted}
                            keyboardType="numeric"
                            value={payAmtDraftRs}
                            onChangeText={setPayAmtDraftRs}
                          />
                          {(['Cash', 'UPI', 'Other'] as PayMethodType[]).map(
                            (m) => (
                              <TouchableOpacity
                                key={m}
                                style={[
                                  styles.miniPill,
                                  {
                                    backgroundColor:
                                      payMethodDraft === m
                                        ? palette.blue
                                        : palette.card,
                                    borderColor:
                                      payMethodDraft === m
                                        ? palette.blue
                                        : palette.border,
                                  },
                                ]}
                                onPress={() => setPayMethodDraft(m)}
                              >
                                <Text
                                  style={{
                                    color:
                                      payMethodDraft === m
                                        ? '#FFFFFF'
                                        : palette.text,
                                    fontSize: 11.5,
                                    fontWeight: '600',
                                  }}
                                >
                                  {m}
                                </Text>
                              </TouchableOpacity>
                            )
                          )}
                          {(['Advance', 'Payment', 'Refund'] as const).map(
                            (k) => (
                              <TouchableOpacity
                                key={k}
                                style={[
                                  styles.miniPill,
                                  {
                                    backgroundColor:
                                      payKindDraft === k
                                        ? palette.blueTint
                                        : palette.card,
                                    borderColor:
                                      payKindDraft === k
                                        ? palette.blue
                                        : palette.border,
                                  },
                                ]}
                                onPress={() => setPayKindDraft(k)}
                              >
                                <Text
                                  style={{
                                    color:
                                      payKindDraft === k
                                        ? palette.blue
                                        : palette.text,
                                    fontSize: 11.5,
                                    fontWeight: '600',
                                  }}
                                >
                                  {k}
                                </Text>
                              </TouchableOpacity>
                            )
                          )}
                          <TouchableOpacity
                            style={[
                              styles.chip,
                              {
                                backgroundColor: palette.green,
                                borderColor: palette.green,
                              },
                            ]}
                            onPress={handleAddRepairPayment}
                          >
                            <Text
                              style={{
                                color: '#FFFFFF',
                                fontSize: 11.5,
                                fontWeight: '700',
                              }}
                            >
                              {t('Add', 'जोड़ें')}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    );
                  })()}
                </View>

                {/* Notify Customer & Full History */}
                <View
                  style={[
                    styles.secBox,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Notify Customer & History', 'ग्राहक सूचना व इतिहास')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {NOTIFY_TEMPLATES.map((tpl) => (
                      <TouchableOpacity
                        key={tpl}
                        style={[
                          styles.miniPill,
                          {
                            backgroundColor:
                              selectedTpl === tpl ? palette.blue : palette.card,
                            borderColor:
                              selectedTpl === tpl
                                ? palette.blue
                                : palette.border,
                          },
                        ]}
                        onPress={() => setSelectedTpl(tpl)}
                      >
                        <Text
                          style={{
                            color:
                              selectedTpl === tpl ? '#FFFFFF' : palette.text,
                            fontSize: 11,
                            fontWeight: '600',
                          }}
                        >
                          {tpl}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {buildNotificationText(activeTicket, selectedTpl)}
                  </Text>
                  <View style={styles.inlineGap8}>
                    <TouchableOpacity
                      style={[
                        styles.miniPill,
                        {
                          backgroundColor: palette.card,
                          borderColor: palette.border,
                        },
                      ]}
                      onPress={() => handleSendNotification('Customer Desk')}
                    >
                      <Text
                        style={{
                          color: palette.text,
                          fontSize: 11.5,
                          fontWeight: '600',
                        }}
                      >
                        {t('Log Notice', 'नोटिस दर्ज')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.miniPill,
                        {
                          backgroundColor: palette.greenTint,
                          borderColor: palette.green,
                        },
                      ]}
                      onPress={() => handleSendNotification('WhatsApp')}
                    >
                      <Text
                        style={{
                          color: palette.green,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        Share WhatsApp
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {activeTicket.history.map((h) => (
                    <Text
                      key={h.id}
                      style={[styles.mutedTxt, { color: palette.muted }]}
                    >
                      [{h.timestamp}] {h.detail}
                    </Text>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                  onPress={() => setSelectedId(null)}
                >
                  <Check size={15} color="#FFFFFF" />
                  <Text style={styles.primaryBtnTxt}>
                    {t('Close', 'बंद करें')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rootStack: { gap: 16 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  inlineGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inlineWrap8: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  semiTxt: { fontSize: 13.5, fontWeight: '700' },
  tdTxt: { fontSize: 13, fontWeight: '500' },
  mutedTxt: { fontSize: 12.5, fontWeight: '500' },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  topToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    minWidth: 240,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, height: '100%' },
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tinyFilter: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolBtnTxt: { fontSize: 12.5, fontWeight: '600' },
  primaryBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnTxt: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },

  sevenCardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  miniKpiCard: {
    flex: 1,
    minWidth: 145,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    gap: 5,
  },
  kpiLbl: { fontSize: 11.5, fontWeight: '500' },
  kpiVal: { fontSize: 20, fontWeight: '700' },

  tableCard: { borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 8,
  },
  thCell: { fontSize: 11.5, fontWeight: '700' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  iconBoxSm: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  emptyCard: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700' },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    width: '100%',
    maxWidth: 740,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  secBox: { padding: 12, borderRadius: 11, borderWidth: 1, gap: 8 },
  miniPill: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  threeCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fieldCol: { flex: 1, minWidth: 155, gap: 5 },
  lbl: { fontSize: 12, fontWeight: '600' },
  input42: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 4,
  },
});