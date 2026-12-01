import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Platform,
} from 'react-native';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  XCircle,
  Search,
  Eye,
  FilePlus2,
  Printer,
  FileSpreadsheet,
  X,
  Check,
} from 'lucide-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useInventory } from '../../context/InventoryContext';
import { getAutoProductPhoto } from '../../utils/catalogImages';

export interface WarrantyPalette {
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

type WarrantyFilter =
  | 'all'
  | 'active'
  | 'expiring_soon'
  | 'expired'
  | 'claim_in_progress'
  | 'claim_resolved';

type ClaimStatusType =
  | 'Claim Received'
  | 'Under Inspection'
  | 'Sent to Manufacturer / Service Centre'
  | 'Approved'
  | 'Rejected'
  | 'Repaired'
  | 'Replacement Given'
  | 'Completed';

const CLAIM_STATUSES: ClaimStatusType[] = [
  'Claim Received',
  'Under Inspection',
  'Sent to Manufacturer / Service Centre',
  'Approved',
  'Rejected',
  'Repaired',
  'Replacement Given',
  'Completed',
];

interface WarrantyClaimRecord {
  id: string;
  claimRef: string;
  warrantyId: string;
  claimDate: string;
  complaint: string;
  condition: string;
  serviceCentre: string;
  replacementNotes: string;
  notes: string;
  photoUri: string;
  docRef: string;
  status: ClaimStatusType;
  updatedAt: string;
}

interface WarrantyEntry {
  id: string;
  regId: string;
  productId?: string;
  productName: string;
  brand: string;
  category: string;
  modelNumber: string;
  serialNumber: string;
  qty: number;
  sellPricePaise: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  invoiceNo: string;
  invoiceDate: string;
  paymentStatus: string;
  warrantyMonths: number;
  provider: string;
  terms: string;
  startDate: string;
  expiryDate: string;
  daysLeft: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  rawBill: any;
}

const formatInr = (paise: number): string => {
  const rs = (Number.isFinite(paise) ? paise : 0) / 100;
  return `₹${rs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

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

const toIsoDay = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addMonthsIso = (startIso: string, months: number): string => {
  const base = parseDateSafe(startIso) || new Date();
  const exp = new Date(
    base.getFullYear(),
    base.getMonth() + Math.max(1, months),
    base.getDate()
  );
  return toIsoDay(exp);
};

const formatDurationLabel = (months: number): string => {
  if (months >= 12 && months % 12 === 0) {
    const yrs = months / 12;
    return `${yrs} ${yrs === 1 ? 'Year' : 'Years'}`;
  }
  return `${months} Months`;
};

export const DesktopWarrantyView: React.FC<{
  palette: WarrantyPalette;
}> = ({ palette }) => {
  const { t } = useLanguage();
  const invCtx = (typeof useInventory === 'function' ? useInventory() : {}) as any;
  const { items, bills, customers, isWarrantyExpired } = invCtx || {};

  const safeItems: any[] = Array.isArray(items) ? items : [];
  const safeBills: any[] = Array.isArray(bills) ? bills : [];
  const safeCustomers: any[] = Array.isArray(customers) ? customers : [];

  const now = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDay(now), [now]);

  const [searchText, setSearchText] = useState('');
  const [filterMode, setFilterMode] = useState<WarrantyFilter>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [notice, setNotice] = useState('');

  // Claims state
  const [claims, setClaims] = useState<WarrantyClaimRecord[]>([]);
  const [detailWarranty, setDetailWarranty] = useState<WarrantyEntry | null>(null);

  // Claim Modal state
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [selectedWarrantyId, setSelectedWarrantyId] = useState('');
  const [claimDate, setClaimDate] = useState(todayIso);
  const [complaintInput, setComplaintInput] = useState('');
  const [conditionInput, setConditionInput] = useState('Good');
  const [serviceCentreInput, setServiceCentreInput] = useState('');
  const [replacementNotesInput, setReplacementNotesInput] = useState('');
  const [claimNotesInput, setClaimNotesInput] = useState('');
  const [claimPhotoUri, setClaimPhotoUri] = useState('');
  const [claimDocRef, setClaimDocRef] = useState('');
  const [claimStatusInput, setClaimStatusInput] =
    useState<ClaimStatusType>('Claim Received');
  const [claimError, setClaimError] = useState('');

  useEffect(() => {
    if (!notice) return;
    const tm = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(tm);
  }, [notice]);

  const productById = useMemo(() => {
    const map: Record<string, any> = {};
    for (const it of safeItems) {
      if (it?.id) map[String(it.id)] = it;
    }
    return map;
  }, [safeItems]);

  const productByName = useMemo(() => {
    const map: Record<string, any> = {};
    for (const it of safeItems) {
      if (it?.name) map[String(it.name).trim().toLowerCase()] = it;
    }
    return map;
  }, [safeItems]);

  const customerByPhone = useMemo(() => {
    const map: Record<string, any> = {};
    for (const c of safeCustomers) {
      const ph = String(c?.phone || '').replace(/\D/g, '').slice(-10);
      if (ph) map[ph] = c;
    }
    return map;
  }, [safeCustomers]);

  // Automatic registration from bills where product/bill has warranty coverage
  const warrantyRecords = useMemo((): WarrantyEntry[] => {
    const seenIds = new Set<string>();
    const list: WarrantyEntry[] = [];

    for (let i = 0; i < safeBills.length; i++) {
      const b = safeBills[i];
      if (!b) continue;

      const statusLower = String(b.status || '').toLowerCase();
      if (
        statusLower === 'cancelled' ||
        statusLower === 'refunded' ||
        statusLower === 'returned'
      ) {
        continue;
      }

      const linkedProd =
        (b.productId && productById[String(b.productId)]) ||
        (b.productName &&
          productByName[String(b.productName).trim().toLowerCase()]) ||
        null;

      const months = Number(
        b.warrantyMonths ??
          linkedProd?.warrantyMonths ??
          (linkedProd?.warrantyAvailable ? 12 : 0)
      );
      if (!Number.isFinite(months) || months <= 0) continue;

      const uniqueKey = String(b.id || b.billNo || `w-row-${i}`);
      if (seenIds.has(uniqueKey)) continue;
      seenIds.add(uniqueKey);

      const saleDt = parseDateSafe(b.billDate || b.createdAt || b.date) || now;
      const startDate = toIsoDay(saleDt);
      const expiryDate = addMonthsIso(startDate, months);
      const expDt = parseDateSafe(expiryDate) || now;

      const diffMs = expDt.getTime() - now.getTime();
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      const expired =
        typeof isWarrantyExpired === 'function'
          ? Boolean(isWarrantyExpired(b))
          : daysLeft < 0;
      const expiringSoon = !expired && daysLeft >= 0 && daysLeft <= 30;

      const ph = String(b.customerPhone || '').replace(/\D/g, '').slice(-10);
      const linkedCust = ph ? customerByPhone[ph] : null;

      const totalP = Math.max(0, Number(b.totalPaise || 0));
      const paidP = Math.max(
        0,
        Number(b.paidPaise !== undefined ? b.paidPaise : totalP)
      );
      const payStatus =
        paidP >= totalP && totalP > 0
          ? t('Paid', 'चुकाया')
          : paidP > 0
          ? t('Partial', 'आंशिक')
          : t('Unpaid', 'बाकी');

      const pName = String(
        b.productName || linkedProd?.name || t('Electrical Item', 'सामान')
      );

      list.push({
        id: uniqueKey,
        regId: `WRN-${String(list.length + 1001)}`,
        productId: linkedProd?.id ? String(linkedProd.id) : undefined,
        productName: pName,
        brand: String(b.brand || linkedProd?.brand || 'Generic'),
        category: String(
          b.category || linkedProd?.customCategory || linkedProd?.category || 'Other'
        ),
        modelNumber: String(linkedProd?.modelNumber || b.modelNumber || '-'),
        serialNumber: String(b.serialNumber || b.imei || '-'),
        qty: Math.max(1, Number(b.qty || 1)),
        sellPricePaise: totalP,
        customerName: String(
          b.customerName || linkedCust?.name || t('Walk-in Customer', 'ग्राहक')
        ),
        customerPhone: ph || String(linkedCust?.phone || '-'),
        customerAddress: String(
          b.customerAddress || linkedCust?.address || ''
        ),
        invoiceNo: String(b.billNo || b.invoiceNo || b.id || '-'),
        invoiceDate: startDate,
        paymentStatus: payStatus,
        warrantyMonths: months,
        provider: String(
          linkedProd?.warrantyProvider || b.warrantyProvider || 'Manufacturer'
        ),
        terms: String(linkedProd?.warrantyTerms || b.warrantyTerms || ''),
        startDate,
        expiryDate,
        daysLeft,
        isExpired: expired,
        isExpiringSoon: expiringSoon,
        rawBill: b,
      });
    }

    return list;
  }, [safeBills, productById, productByName, customerByPhone, isWarrantyExpired, now, t]);

  const claimsByWarrantyId = useMemo(() => {
    const map: Record<string, WarrantyClaimRecord[]> = {};
    for (const cl of claims) {
      if (!map[cl.warrantyId]) map[cl.warrantyId] = [];
      map[cl.warrantyId].push(cl);
    }
    return map;
  }, [claims]);

  const getEffectiveStatus = (
    w: WarrantyEntry
  ): {
    key: Exclude<WarrantyFilter, 'all'>;
    label: string;
    color: string;
  } => {
    const wClaims = claimsByWarrantyId[w.id] || [];
    const latest = wClaims[0];
    if (latest) {
      if (
        latest.status === 'Completed' ||
        latest.status === 'Replacement Given' ||
        latest.status === 'Repaired'
      ) {
        return {
          key: 'claim_resolved',
          label: t('Claim Resolved', 'क्लेम हल'),
          color: palette.green,
        };
      }
      if (latest.status !== 'Rejected') {
        return {
          key: 'claim_in_progress',
          label: t('Claim In Progress', 'क्लेम जारी'),
          color: palette.blue,
        };
      }
    }

    if (w.isExpired) {
      return {
        key: 'expired',
        label: t('Expired', 'समाप्त'),
        color: palette.red,
      };
    }
    if (w.isExpiringSoon) {
      return {
        key: 'expiring_soon',
        label: t('Expiring Soon', 'जल्द समाप्त'),
        color: palette.orange,
      };
    }
    return {
      key: 'active',
      label: t('Active', 'चालू'),
      color: palette.green,
    };
  };

  // 4 Summary Cards from real records
  const overviewStats = useMemo(() => {
    const total = warrantyRecords.length;
    let activeCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    for (const w of warrantyRecords) {
      if (w.isExpired) expiredCount += 1;
      else activeCount += 1;
      if (w.isExpiringSoon) expiringSoonCount += 1;
    }

    return { total, activeCount, expiringSoonCount, expiredCount };
  }, [warrantyRecords]);

  // Search & Filter
  const filteredWarranties = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return warrantyRecords.filter((w) => {
      const st = getEffectiveStatus(w);
      if (filterMode !== 'all' && st.key !== filterMode) {
        return false;
      }
      if (q) {
        const hit =
          w.productName.toLowerCase().includes(q) ||
          w.brand.toLowerCase().includes(q) ||
          w.customerName.toLowerCase().includes(q) ||
          w.customerPhone.toLowerCase().includes(q) ||
          w.invoiceNo.toLowerCase().includes(q) ||
          w.serialNumber.toLowerCase().includes(q) ||
          w.regId.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [warrantyRecords, filterMode, searchText, claimsByWarrantyId]);

  const totalPages = Math.max(1, Math.ceil(filteredWarranties.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredWarranties.slice(start, start + pageSize);
  }, [filteredWarranties, safePage]);

  const openClaimModalFor = (w?: WarrantyEntry) => {
    const target = w || warrantyRecords[0] || null;
    setSelectedWarrantyId(target?.id || '');
    setClaimDate(todayIso);
    setComplaintInput('');
    setConditionInput('Good');
    setServiceCentreInput('');
    setReplacementNotesInput('');
    setClaimNotesInput('');
    setClaimPhotoUri('');
    setClaimDocRef('');
    setClaimStatusInput('Claim Received');
    setClaimError('');
    setClaimModalOpen(true);
  };

  const handleSaveClaim = () => {
    if (!selectedWarrantyId) {
      setClaimError(t('Select a warranty record.', 'वारंटी रिकॉर्ड चुनें।'));
      return;
    }
    if (!complaintInput.trim()) {
      setClaimError(
        t('Complaint / issue description is required.', 'समस्या / शिकायत लिखना ज़रूरी है।')
      );
      return;
    }

    const newClaim: WarrantyClaimRecord = {
      id: `clm-${Date.now()}`,
      claimRef: `CLM-${String(claims.length + 101).padStart(4, '0')}`,
      warrantyId: selectedWarrantyId,
      claimDate: claimDate || todayIso,
      complaint: complaintInput.trim(),
      condition: conditionInput.trim() || 'Good',
      serviceCentre: serviceCentreInput.trim(),
      replacementNotes: replacementNotesInput.trim(),
      notes: claimNotesInput.trim(),
      photoUri: claimPhotoUri.trim(),
      docRef: claimDocRef.trim(),
      status: claimStatusInput,
      updatedAt: todayIso,
    };

    setClaims((prev) => [newClaim, ...prev]);
    setClaimModalOpen(false);
    setNotice(t('Warranty claim registered.', 'वारंटी क्लेम दर्ज हो गया।'));
  };

  const handleUpdateClaimStatus = (
    claimId: string,
    nextStatus: ClaimStatusType
  ) => {
    setClaims((prev) =>
      prev.map((c) =>
        c.id === claimId
          ? { ...c, status: nextStatus, updatedAt: todayIso }
          : c
      )
    );
    setNotice(`${t('Claim updated:', 'क्लेम अपडेट:')} ${nextStatus}`);
  };

  const handleExportCsv = () => {
    const rows = [
      [
        'Reg ID',
        'Product',
        'Brand',
        'Customer',
        'Phone',
        'Invoice',
        'Sale Date',
        'Expiry Date',
        'Status',
      ],
      ...filteredWarranties.map((w) => [
        w.regId,
        `"${w.productName.replace(/"/g, '""')}"`,
        `"${w.brand.replace(/"/g, '""')}"`,
        `"${w.customerName.replace(/"/g, '""')}"`,
        w.customerPhone,
        w.invoiceNo,
        w.startDate,
        w.expiryDate,
        getEffectiveStatus(w).label,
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
      a.download = `ajit-enterprises-warranty-${todayIso}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setNotice(t('Warranty report exported.', 'वारंटी रिपोर्ट डाउनलोड हो गई।'));
  };

  const handlePrint = () => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.print === 'function'
    ) {
      window.print();
    }
    setNotice(t('Print view opened.', 'प्रिंट व्यू खोला गया।'));
  };

  const activeClaimWarranty = useMemo(
    () => warrantyRecords.find((w) => w.id === selectedWarrantyId) || null,
    [warrantyRecords, selectedWarrantyId]
  );

  return (
    <View style={styles.rootStack}>
      {!!notice && (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: palette.greenTint, borderColor: palette.green },
          ]}
        >
          <Check size={15} color={palette.green} />
          <Text style={{ color: palette.green, fontSize: 12.5, fontWeight: '700' }}>
            {notice}
          </Text>
        </View>
      )}

      {/* Top Toolbar: Search + Register Claim + Export/Print */}
      <View style={styles.topBar}>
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
              'Search product, brand, customer, phone, invoice or serial...',
              'प्रोडक्ट, ब्रांड, ग्राहक, फ़ोन, बिल या सीरियल खोजें...'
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
          <TouchableOpacity
            style={[
              styles.toolBtn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
            onPress={handleExportCsv}
          >
            <FileSpreadsheet size={14} color={palette.green} />
            <Text style={[styles.toolBtnTxt, { color: palette.text }]}>Excel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toolBtn,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
            onPress={handlePrint}
          >
            <Printer size={14} color={palette.blue} />
            <Text style={[styles.toolBtnTxt, { color: palette.text }]}>
              {t('Print', 'प्रिंट')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
            onPress={() => openClaimModalFor()}
          >
            <FilePlus2 size={15} color="#FFFFFF" />
            <Text style={styles.primaryBtnTxt}>
              {t('New Claim', 'नया क्लेम')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 4 Compact Summary Cards */}
      <View style={styles.fourCardsGrid}>
        <TouchableOpacity
          style={[
            styles.statCard,
            {
              backgroundColor: palette.card,
              borderColor: filterMode === 'all' ? palette.blue : palette.border,
            },
          ]}
          onPress={() => {
            setFilterMode('all');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.statLbl, { color: palette.muted }]}>
              {t('Total Registered Warranties', 'कुल दर्ज वारंटी')}
            </Text>
            <View style={[styles.iconBox, { backgroundColor: palette.blueTint }]}>
              <ShieldCheck size={16} color={palette.blue} />
            </View>
          </View>
          <Text style={[styles.statNum, { color: palette.text }]}>
            {overviewStats.total}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statCard,
            {
              backgroundColor: palette.card,
              borderColor: filterMode === 'active' ? palette.green : palette.border,
            },
          ]}
          onPress={() => {
            setFilterMode('active');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.statLbl, { color: palette.muted }]}>
              {t('Active Warranties', 'चालू वारंटी')}
            </Text>
            <View style={[styles.iconBox, { backgroundColor: palette.greenTint }]}>
              <ShieldCheck size={16} color={palette.green} />
            </View>
          </View>
          <Text style={[styles.statNum, { color: palette.green }]}>
            {overviewStats.activeCount}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statCard,
            {
              backgroundColor: palette.card,
              borderColor:
                filterMode === 'expiring_soon' ? palette.orange : palette.border,
            },
          ]}
          onPress={() => {
            setFilterMode('expiring_soon');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.statLbl, { color: palette.muted }]}>
              {t('Expiring Soon (30d)', '30 दिन में समाप्त')}
            </Text>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: 'rgba(217, 119, 6, 0.12)' },
              ]}
            >
              <AlertTriangle size={16} color={palette.orange} />
            </View>
          </View>
          <Text style={[styles.statNum, { color: palette.orange }]}>
            {overviewStats.expiringSoonCount}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statCard,
            {
              backgroundColor: palette.card,
              borderColor: filterMode === 'expired' ? palette.red : palette.border,
            },
          ]}
          onPress={() => {
            setFilterMode('expired');
            setPage(1);
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.statLbl, { color: palette.muted }]}>
              {t('Expired Warranties', 'समाप्त वारंटी')}
            </Text>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: 'rgba(220, 38, 38, 0.10)' },
              ]}
            >
              <XCircle size={16} color={palette.red} />
            </View>
          </View>
          <Text style={[styles.statNum, { color: palette.red }]}>
            {overviewStats.expiredCount}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {(
          [
            { id: 'all', label: t('All', 'सभी') },
            { id: 'active', label: t('Active', 'चालू') },
            { id: 'expiring_soon', label: t('Expiring Soon', 'जल्द समाप्त') },
            { id: 'expired', label: t('Expired', 'समाप्त') },
            { id: 'claim_in_progress', label: t('Claim In Progress', 'क्लेम जारी') },
            { id: 'claim_resolved', label: t('Claim Resolved', 'क्लेम हल') },
          ] as { id: WarrantyFilter; label: string }[]
        ).map((f) => {
          const active = filterMode === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? palette.blue : palette.card,
                  borderColor: active ? palette.blue : palette.border,
                },
              ]}
              onPress={() => {
                setFilterMode(f.id);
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
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* WARRANTY RECORDS TABLE */}
      {paginatedRows.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Clock size={30} color={palette.muted} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            {t('No warranty records found', 'कोई वारंटी रिकॉर्ड नहीं मिला')}
          </Text>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t(
              'Warranty-eligible items sold via Billing & POS are registered automatically.',
              'Billing & POS से वारंटी वाले सामान की बिक्री होने पर वारंटी अपने आप दर्ज होती है।'
            )}
          </Text>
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
              <Text style={[styles.thCell, { width: 220, color: palette.muted }]}>
                {t('Product', 'प्रोडक्ट')}
              </Text>
              <Text style={[styles.thCell, { width: 110, color: palette.muted }]}>
                {t('Brand', 'ब्रांड')}
              </Text>
              <Text style={[styles.thCell, { width: 165, color: palette.muted }]}>
                {t('Customer', 'ग्राहक')}
              </Text>
              <Text style={[styles.thCell, { width: 115, color: palette.muted }]}>
                {t('Invoice No', 'बिल नंबर')}
              </Text>
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                {t('Sale Date', 'बिक्री तारीख')}
              </Text>
              <Text style={[styles.thCell, { width: 100, color: palette.muted }]}>
                {t('Warranty', 'वारंटी')}
              </Text>
              <Text style={[styles.thCell, { width: 105, color: palette.muted }]}>
                {t('Expiry Date', 'समाप्ति')}
              </Text>
              <Text style={[styles.thCell, { width: 130, color: palette.muted }]}>
                {t('Status', 'स्थिति')}
              </Text>
              <Text
                style={[
                  styles.thCell,
                  { width: 130, color: palette.muted, textAlign: 'right' },
                ]}
              >
                {t('Actions', 'कार्रवाई')}
              </Text>
            </View>

            {paginatedRows.map((w, idx) => {
              const st = getEffectiveStatus(w);
              const prodObj =
                (w.productId && productById[w.productId]) ||
                productByName[w.productName.toLowerCase()] ||
                null;
              const thumbUri =
                prodObj?.imageUri ||
                getAutoProductPhoto(w.productName, 'other');
              const isLast = idx === paginatedRows.length - 1;

              return (
                <View
                  key={w.id}
                  style={[
                    styles.tableRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border,
                    },
                  ]}
                >
                  <View style={[styles.inlineGap8, { width: 220 }]}>
                    <Image
                      source={{ uri: thumbUri }}
                      style={[styles.thumbImg, { borderColor: palette.border }]}
                      resizeMode="cover"
                    />
                    <Text
                      numberOfLines={2}
                      style={[styles.semiTxt, { color: palette.text, flex: 1 }]}
                    >
                      {w.productName}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.tdTxt, { width: 110, color: palette.text }]}
                  >
                    {w.brand}
                  </Text>

                  <View style={{ width: 165, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.semiTxt, { color: palette.text }]}
                    >
                      {w.customerName}
                    </Text>
                    <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                      {w.customerPhone}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.tdTxt, { width: 115, color: palette.text }]}
                  >
                    {w.invoiceNo}
                  </Text>

                  <Text style={[styles.mutedTxt, { width: 105, color: palette.muted }]}>
                    {w.startDate}
                  </Text>

                  <Text style={[styles.tdTxt, { width: 100, color: palette.text }]}>
                    {formatDurationLabel(w.warrantyMonths)}
                  </Text>

                  <Text style={[styles.mutedTxt, { width: 105, color: palette.muted }]}>
                    {w.expiryDate}
                  </Text>

                  <View style={{ width: 130 }}>
                    <View style={[styles.statusBadge, { borderColor: st.color }]}>
                      <Text
                        style={{
                          color: st.color,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {st.label}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.rowActions, { width: 130 }]}>
                    <TouchableOpacity
                      style={[styles.miniBtn, { borderColor: palette.border }]}
                      onPress={() => setDetailWarranty(w)}
                      accessibilityLabel={t('View details', 'विवरण')}
                    >
                      <Eye size={14} color={palette.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.miniBtn, { borderColor: palette.blue }]}
                      onPress={() => openClaimModalFor(w)}
                      accessibilityLabel={t('Register claim', 'क्लेम दर्ज करें')}
                    >
                      <FilePlus2 size={14} color={palette.blue} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Pagination */}
      {filteredWarranties.length > 0 && (
        <View style={styles.paginationRow}>
          <Text style={[styles.mutedTxt, { color: palette.muted }]}>
            {t('Page', 'पेज')} {safePage}/{totalPages} • {filteredWarranties.length}{' '}
            {t('records', 'रिकॉर्ड')}
          </Text>
          <View style={styles.inlineWrap8}>
            <TouchableOpacity
              disabled={safePage <= 1}
              style={[
                styles.filterChip,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: safePage <= 1 ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
            >
              <Text style={[styles.toolBtnTxt, { color: palette.text }]}>
                {t('Prev', 'पिछला')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={safePage >= totalPages}
              style={[
                styles.filterChip,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: safePage >= totalPages ? 0.5 : 1,
                },
              ]}
              onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <Text style={[styles.toolBtnTxt, { color: palette.text }]}>
                {t('Next', 'अगला')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ================= WARRANTY DETAILS MODAL ================= */}
      <Modal
        visible={Boolean(detailWarranty)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailWarranty(null)}
      >
        <View style={styles.backdrop}>
          {detailWarranty && (
            <View
              style={[
                styles.detailModal,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.inlineGap8}>
                  <Image
                    source={{
                      uri:
                        (detailWarranty.productId &&
                          productById[detailWarranty.productId]?.imageUri) ||
                        getAutoProductPhoto(detailWarranty.productName, 'other'),
                    }}
                    style={[styles.thumbImg, { borderColor: palette.border }]}
                    resizeMode="cover"
                  />
                  <View>
                    <Text style={[styles.modalTitle, { color: palette.text }]}>
                      {detailWarranty.productName}
                    </Text>
                    <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                      {detailWarranty.regId} • {detailWarranty.brand}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity onPress={() => setDetailWarranty(null)}>
                  <X size={18} color={palette.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 470 }} contentContainerStyle={{ gap: 12 }}>
                <View
                  style={[
                    styles.infoBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Product & Sale Details', 'प्रोडक्ट व बिल विवरण')}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Category:', 'कैटेगरी:')} {detailWarranty.category} •{' '}
                    {t('Model:', 'मॉडल:')} {detailWarranty.modelNumber} •{' '}
                    {t('Serial:', 'सीरियल:')} {detailWarranty.serialNumber}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Qty:', 'मात्रा:')} {detailWarranty.qty} •{' '}
                    {t('Amount:', 'राशि:')} {formatInr(detailWarranty.sellPricePaise)} •{' '}
                    {detailWarranty.paymentStatus}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Invoice:', 'बिल:')} {detailWarranty.invoiceNo} ({detailWarranty.invoiceDate})
                  </Text>
                </View>

                <View
                  style={[
                    styles.infoBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.semiTxt, { color: palette.text }]}>
                    {t('Customer & Warranty Coverage', 'ग्राहक व वारंटी')}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {detailWarranty.customerName} • {detailWarranty.customerPhone}
                    {detailWarranty.customerAddress
                      ? ` • ${detailWarranty.customerAddress}`
                      : ''}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Provider:', 'प्रदाता:')} {detailWarranty.provider} •{' '}
                    {t('Duration:', 'अवधि:')}{' '}
                    {formatDurationLabel(detailWarranty.warrantyMonths)}
                  </Text>
                  <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                    {t('Start:', 'शुरू:')} {detailWarranty.startDate} •{' '}
                    {t('Expiry:', 'समाप्ति:')} {detailWarranty.expiryDate}
                  </Text>
                </View>

                <View
                  style={[
                    styles.infoBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.semiTxt, { color: palette.text }]}>
                      {t('Claim History', 'क्लेम हिस्ट्री')} (
                      {(claimsByWarrantyId[detailWarranty.id] || []).length})
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        { backgroundColor: palette.blueTint, borderColor: palette.blue },
                      ]}
                      onPress={() => {
                        const cur = detailWarranty;
                        setDetailWarranty(null);
                        openClaimModalFor(cur);
                      }}
                    >
                      <Text style={{ color: palette.blue, fontSize: 11.5, fontWeight: '700' }}>
                        + {t('Add Claim', 'क्लेम जोड़ें')}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {(claimsByWarrantyId[detailWarranty.id] || []).length === 0 ? (
                    <Text style={[styles.mutedTxt, { color: palette.muted }]}>
                      {t(
                        'No claims registered for this warranty.',
                        'इस वारंटी पर कोई क्लेम नहीं है।'
                      )}
                    </Text>
                  ) : (
                    (claimsByWarrantyId[detailWarranty.id] || []).map((cl) => (
                      <View
                        key={cl.id}
                        style={[
                          styles.claimRowCard,
                          { backgroundColor: palette.card, borderColor: palette.border },
                        ]}
                      >
                        <View style={styles.rowBetween}>
                          <Text style={[styles.semiTxt, { color: palette.text }]}>
                            {cl.claimRef} • {cl.claimDate}
                          </Text>
                          <Text style={{ color: palette.blue, fontSize: 12, fontWeight: '700' }}>
                            {cl.status}
                          </Text>
                        </View>
                        <Text style={[styles.mutedTxt, { color: palette.text }]}>
                          {cl.complaint}
                        </Text>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ gap: 6 }}
                        >
                          {CLAIM_STATUSES.map((stOpt) => (
                            <TouchableOpacity
                              key={stOpt}
                              style={[
                                styles.tinyStatusBtn,
                                {
                                  backgroundColor:
                                    cl.status === stOpt ? palette.blue : palette.cardSub,
                                  borderColor:
                                    cl.status === stOpt ? palette.blue : palette.border,
                                },
                              ]}
                              onPress={() => handleUpdateClaimStatus(cl.id, stOpt)}
                            >
                              <Text
                                style={{
                                  color: cl.status === stOpt ? '#FFFFFF' : palette.text,
                                  fontSize: 10.5,
                                  fontWeight: '600',
                                }}
                              >
                                {stOpt}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    ))
                  )}
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>

      {/* ================= REGISTER WARRANTY CLAIM MODAL ================= */}
      <Modal
        visible={claimModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setClaimModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.detailModal,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {t('Register Warranty Claim', 'वारंटी क्लेम दर्ज करें')}
              </Text>
              <TouchableOpacity onPress={() => setClaimModalOpen(false)}>
                <X size={18} color={palette.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 470 }} contentContainerStyle={{ gap: 12 }}>
              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.text }]}>
                  {t('Select Warranty Record *', 'वारंटी रिकॉर्ड चुनें *')}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {warrantyRecords.map((w) => {
                    const active = selectedWarrantyId === w.id;
                    return (
                      <TouchableOpacity
                        key={w.id}
                        style={[
                          styles.filterChip,
                          {
                            backgroundColor: active ? palette.blue : palette.cardSub,
                            borderColor: active ? palette.blue : palette.border,
                          },
                        ]}
                        onPress={() => setSelectedWarrantyId(w.id)}
                      >
                        <Text
                          style={{
                            color: active ? '#FFFFFF' : palette.text,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {w.productName} ({w.invoiceNo})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {activeClaimWarranty && (
                <View
                  style={[
                    styles.infoBox,
                    { backgroundColor: palette.cardSub, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.mutedTxt, { color: palette.text }]}>
                    {t('Customer:', 'ग्राहक:')} {activeClaimWarranty.customerName} (
                    {activeClaimWarranty.customerPhone}) • {t('Product:', 'सामान:')}{' '}
                    {activeClaimWarranty.productName}
                  </Text>
                </View>
              )}

              <View style={styles.twoCol}>
                <View style={styles.colField}>
                  <Text style={[styles.lbl, { color: palette.text }]}>
                    {t('Claim Date', 'क्लेम तारीख')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={claimDate}
                    onChangeText={setClaimDate}
                  />
                </View>

                <View style={styles.colField}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Product Condition', 'सामान की स्थिति')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={conditionInput}
                    onChangeText={setConditionInput}
                  />
                </View>
              </View>

              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.text }]}>
                  {t('Complaint / Issue Description *', 'समस्या / शिकायत *')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  placeholder={t('Describe issue...', 'समस्या लिखें...')}
                  placeholderTextColor={palette.muted}
                  value={complaintInput}
                  onChangeText={setComplaintInput}
                />
              </View>

              <View style={styles.twoCol}>
                <View style={styles.colField}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Service Centre', 'सर्विस सेंटर')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={serviceCentreInput}
                    onChangeText={setServiceCentreInput}
                  />
                </View>

                <View style={styles.colField}>
                  <Text style={[styles.lbl, { color: palette.muted }]}>
                    {t('Photo / Document Ref', 'फोटो / डॉक्यूमेंट')}
                  </Text>
                  <TextInput
                    style={[
                      styles.input42,
                      {
                        backgroundColor: palette.cardSub,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    placeholder="URL or receipt ref"
                    placeholderTextColor={palette.muted}
                    value={claimPhotoUri || claimDocRef}
                    onChangeText={(txt) => {
                      setClaimPhotoUri(txt);
                      setClaimDocRef(txt);
                    }}
                  />
                </View>
              </View>

              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Replacement / Notes', 'रिप्लेसमेंट / नोट्स')}
                </Text>
                <TextInput
                  style={[
                    styles.input42,
                    {
                      backgroundColor: palette.cardSub,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                  value={claimNotesInput || replacementNotesInput}
                  onChangeText={(txt) => {
                    setClaimNotesInput(txt);
                    setReplacementNotesInput(txt);
                  }}
                />
              </View>

              <View style={styles.fieldCol}>
                <Text style={[styles.lbl, { color: palette.muted }]}>
                  {t('Claim Status', 'क्लेम स्थिति')}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {CLAIM_STATUSES.map((stOpt) => (
                    <TouchableOpacity
                      key={stOpt}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor:
                            claimStatusInput === stOpt ? palette.blue : palette.cardSub,
                          borderColor:
                            claimStatusInput === stOpt ? palette.blue : palette.border,
                        },
                      ]}
                      onPress={() => setClaimStatusInput(stOpt)}
                    >
                      <Text
                        style={{
                          color: claimStatusInput === stOpt ? '#FFFFFF' : palette.text,
                          fontSize: 11.5,
                          fontWeight: '600',
                        }}
                      >
                        {stOpt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {!!claimError && (
                <Text style={{ color: palette.red, fontSize: 12, fontWeight: '600' }}>
                  {claimError}
                </Text>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: palette.cardSub, borderColor: palette.border },
                ]}
                onPress={() => setClaimModalOpen(false)}
              >
                <Text style={[styles.toolBtnTxt, { color: palette.text }]}>
                  {t('Cancel', 'रद्द करें')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.blue }]}
                onPress={handleSaveClaim}
              >
                <Check size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnTxt}>
                  {t('Save Claim', 'क्लेम सेव करें')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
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
  fieldCol: {
    flex: 1,
    minWidth: 160,
    gap: 5,
  },
  inlineGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inlineWrap8: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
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

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    minWidth: 260,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, height: '100%' },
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

  fourCardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  statCard: {
    flex: 1,
    minWidth: 205,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    gap: 8,
  },
  statLbl: { fontSize: 12.5, fontWeight: '500' },
  statNum: { fontSize: 22, fontWeight: '700' },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterChip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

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
    paddingVertical: 10,
    gap: 8,
  },
  thumbImg: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#E2E8F0',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 6 },
  miniBtn: {
    width: 32,
    height: 32,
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
  detailModal: {
    width: '100%',
    maxWidth: 640,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  infoBox: {
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
    gap: 6,
  },
  claimRowCard: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  tinyStatusBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colField: { flex: 1, minWidth: 160, gap: 5 },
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