import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { CheckCircle2, FileText, PlusCircle } from 'lucide-react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { formatRupees, type MobileThemeTokens } from '../../theme/mobileTheme';
import { DashboardCard } from '../../components/common/DashboardCard';
import { BUSINESS_CONFIG } from '../../../config/business.config';
import type { GeneratedInvoiceSummary } from './types';

interface Props {
  tokens: MobileThemeTokens;
  invoice: GeneratedInvoiceSummary;
  onCreateNewBill: () => void;
}

const escapeHtml = (str: string): string =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const InvoiceSuccessStep: React.FC<Props> = ({
  tokens,
  invoice,
  onCreateNewBill,
}) => {
  const { t } = useLanguage();
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const shopName = BUSINESS_CONFIG?.name || 'AJIT ENTERPRISES';
  const shopLocation = BUSINESS_CONFIG?.location || 'Bokaro, Jharkhand';
  const shopPhone = BUSINESS_CONFIG?.primaryPhone || '';

  const buildInvoiceHtml = (): string => {
    const rowsHtml = invoice.items
      .map(
        (it, i) => `
          <tr>
            <td style="padding:8px;border-bottom:1px solid #E2E8F0;">${i + 1}</td>
            <td style="padding:8px;border-bottom:1px solid #E2E8F0;"><b>${escapeHtml(it.name)}</b><br/><span style="color:#64748B;font-size:11px;">${escapeHtml(it.brand || 'Generic')}</span></td>
            <td style="padding:8px;border-bottom:1px solid #E2E8F0;text-align:center;">${it.qty}</td>
            <td style="padding:8px;border-bottom:1px solid #E2E8F0;text-align:right;">${formatRupees(it.sellPricePaise, true)}</td>
            <td style="padding:8px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:bold;">${formatRupees(it.totalPaise, true)}</td>
          </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.billNo)}</title>
</head>
<body style="font-family:Helvetica,Arial,sans-serif;color:#0F172A;padding:24px;margin:0;">
  <table style="width:100%;border-collapse:collapse;border-bottom:2px solid #0F172A;padding-bottom:12px;">
    <tr>
      <td style="vertical-align:top;">
        <div style="font-size:20px;font-weight:bold;">${escapeHtml(shopName)}</div>
        <div style="font-size:12px;color:#475569;margin-top:4px;">${escapeHtml(shopLocation)}</div>
        ${shopPhone ? `<div style="font-size:12px;color:#475569;">Phone: ${escapeHtml(shopPhone)}</div>` : ''}
      </td>
      <td style="vertical-align:top;text-align:right;">
        <div style="font-size:15px;font-weight:bold;color:#2563EB;">#${escapeHtml(invoice.billNo)}</div>
        <div style="font-size:12px;color:#475569;margin-top:4px;">Date: ${escapeHtml(invoice.dateLabel)}</div>
        <div style="font-size:12px;color:#475569;">Payment: ${escapeHtml(invoice.paymentMode)}</div>
      </td>
    </tr>
  </table>

  <div style="margin-top:14px;margin-bottom:14px;font-size:12.5px;">
    <b>Customer:</b> ${escapeHtml(invoice.customerName)}
    ${invoice.customerPhone ? ` (${escapeHtml(invoice.customerPhone)})` : ''}
  </div>

  <table style="width:100%;border-collapse:collapse;">
    <thead>
      <tr style="background:#F8FAFC;">
        <th style="padding:8px;text-align:left;font-size:12px;border-bottom:1px solid #CBD5E1;">#</th>
        <th style="padding:8px;text-align:left;font-size:12px;border-bottom:1px solid #CBD5E1;">Item</th>
        <th style="padding:8px;text-align:center;font-size:12px;border-bottom:1px solid #CBD5E1;">Qty</th>
        <th style="padding:8px;text-align:right;font-size:12px;border-bottom:1px solid #CBD5E1;">Rate</th>
        <th style="padding:8px;text-align:right;font-size:12px;border-bottom:1px solid #CBD5E1;">Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <table style="width:260px;margin-left:auto;margin-top:16px;border-collapse:collapse;">
    <tr>
      <td style="padding:5px 0;font-size:13px;color:#475569;">Subtotal</td>
      <td style="padding:5px 0;font-size:13px;text-align:right;font-weight:bold;">${formatRupees(invoice.subtotalPaise, true)}</td>
    </tr>
    ${
      invoice.gstPaise > 0
        ? `<tr>
      <td style="padding:5px 0;font-size:13px;color:#475569;">GST</td>
      <td style="padding:5px 0;font-size:13px;text-align:right;font-weight:bold;">${formatRupees(invoice.gstPaise, true)}</td>
    </tr>`
        : ''
    }
    <tr>
      <td style="padding:8px 0;font-size:15px;font-weight:bold;border-top:1.5px solid #0F172A;">Grand Total</td>
      <td style="padding:8px 0;font-size:16px;font-weight:bold;text-align:right;color:#2563EB;border-top:1.5px solid #0F172A;">${formatRupees(invoice.grandTotalPaise, true)}</td>
    </tr>
  </table>

  <div style="margin-top:24px;padding-top:10px;border-top:1px solid #E2E8F0;font-size:11.5px;color:#64748B;">
    ${invoice.warrantyMonths > 0 ? `<div style="margin-bottom:4px;"><b>Warranty:</b> ${invoice.warrantyMonths} Months</div>` : ''}
    <div>Thank you for shopping with ${escapeHtml(shopName)}.</div>
  </div>
</body>
</html>`;
  };

  const handleGenerateAndSharePdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);

    try {
      const html = buildInvoiceHtml();

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        return;
      }

      const fileResult = await Print.printToFileAsync({
        html,
        base64: false,
      });

      if (!fileResult?.uri) {
        throw new Error('PDF file was not created');
      }

      const shareUri = fileResult.uri.startsWith('file://')
        ? fileResult.uri
        : `file://${fileResult.uri}`;

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(shareUri, {
          mimeType: 'application/pdf',
          dialogTitle: `Invoice-${invoice.billNo}.pdf`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      try {
        await Print.printAsync({ html: buildInvoiceHtml() });
      } catch (err: any) {
        Alert.alert(
          t('PDF Error', 'PDF त्रुटि'),
          err?.message ||
            t(
              'PDF could not be shared on this build.',
              'इस बिल्ड में PDF शेयर नहीं हो सका।'
            )
        );
      }
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.successHead}>
        <CheckCircle2 size={46} color="#059669" />
        <Text style={[styles.successTitle, { color: tokens.textPrimary }]}>
          {t('Invoice Generated Successfully', 'बिल सफलतापूर्वक बन गया')}
        </Text>
        <Text style={[styles.successBillNo, { color: tokens.accent }]}>
          #{invoice.billNo}
        </Text>
      </View>

      <DashboardCard tokens={tokens} style={styles.invoicePreviewCard}>
        <View style={styles.shopInfo}>
          <Text style={[styles.shopName, { color: tokens.textPrimary }]}>
            {shopName}
          </Text>
          <Text style={[styles.shopContact, { color: tokens.textMuted }]}>
            {shopLocation}
            {shopPhone ? ` • ${shopPhone}` : ''}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: tokens.textSecondary }]}>
            {t('Customer', 'ग्राहक')}: {invoice.customerName}
          </Text>
          <Text style={[styles.metaText, { color: tokens.textSecondary }]}>
            {invoice.dateLabel}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: tokens.textSecondary }]}>
            {t('Payment Mode', 'माध्यम')}: {invoice.paymentMode}
          </Text>
          {invoice.warrantyMonths > 0 && (
            <Text style={[styles.metaText, { color: '#059669', fontWeight: '700' }]}>
              {invoice.warrantyMonths} {t('Months Warranty', 'माह वारंटी')}
            </Text>
          )}
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

        <View style={{ gap: 6 }}>
          {invoice.items.map((it, idx) => (
            <View key={idx} style={styles.lineItemRow}>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[styles.itemTitle, { color: tokens.textPrimary }]}
                >
                  {it.name}
                </Text>
                <Text style={[styles.itemSub, { color: tokens.textMuted }]}>
                  {it.qty} x {formatRupees(it.sellPricePaise, true)}
                </Text>
              </View>
              <Text style={[styles.itemTotal, { color: tokens.textPrimary }]}>
                {formatRupees(it.totalPaise, true)}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.cardBorder }]} />

        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: tokens.textPrimary }]}>
            {t('Total Paid', 'कुल भुगतान')}
          </Text>
          <Text style={[styles.totalVal, { color: tokens.accent }]}>
            {formatRupees(invoice.grandTotalPaise, true)}
          </Text>
        </View>
      </DashboardCard>

      <View style={styles.actionsBox}>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={isExportingPdf}
          onPress={handleGenerateAndSharePdf}
          style={[
            styles.shareBtn,
            { backgroundColor: tokens.accent },
            isExportingPdf && { opacity: 0.65 },
          ]}
        >
          <FileText size={16} color="#FFFFFF" />
          <Text style={styles.shareBtnText}>
            {isExportingPdf
              ? t('Generating PDF...', 'PDF बन रहा है...')
              : t('Generate & Share PDF', 'PDF बनाएं और शेयर करें')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onCreateNewBill}
          style={[
            styles.newBillBtn,
            {
              backgroundColor: tokens.cardBg,
              borderColor: tokens.cardBorder,
              borderWidth: tokens.hairlineWidth,
            },
          ]}
        >
          <PlusCircle size={16} color={tokens.textPrimary} />
          <Text style={[styles.newBillBtnText, { color: tokens.textPrimary }]}>
            {t('Create Another Bill', 'नया बिल बनाएं')}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 130,
    gap: 16,
  },
  successHead: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  successBillNo: {
    fontSize: 15,
    fontWeight: '700',
  },
  invoicePreviewCard: {
    padding: 16,
    gap: 10,
  },
  shopInfo: {
    alignItems: 'center',
    gap: 2,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  shopContact: {
    fontSize: 11.5,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  lineItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemSub: {
    fontSize: 11,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalVal: {
    fontSize: 19,
    fontWeight: '800',
  },
  actionsBox: {
    gap: 10,
  },
  shareBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  newBillBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newBillBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});