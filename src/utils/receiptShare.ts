import { Alert, Linking, Platform } from 'react-native';
import { BillingRecord } from '../context/InventoryContext';
import { BUSINESS_CONFIG } from '../config/business.config';

const formatINR = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const sanitizeFilePart = (value: string, fallback: string): string => {
  const cleaned = (value || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
};

export const getReceiptPdfFileName = (bill: BillingRecord): string => {
  const customerPart = sanitizeFilePart(bill.customerName, 'Customer');
  const productPart = sanitizeFilePart(bill.productName, 'Product');
  return `${customerPart}_${productPart}.pdf`;
};

const loadOptionalModule = async (moduleName: string): Promise<any | null> => {
  try {
    const dynamicImport = new Function('m', 'return import(m)');
    return await dynamicImport(moduleName);
  } catch {
    return null;
  }
};

const buildReceiptHtml = (
  bill: BillingRecord,
  warrantyStatusLabel: string
): string => `
  <html>
    <head>
      <title>${getReceiptPdfFileName(bill)}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #090D16; }
        h2 { margin: 0 0 4px 0; }
        p { margin: 6px 0; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; margin-top: 14px; }
        th, td { padding: 8px; border: 1px solid #CBD5E1; text-align: left; font-size: 13px; }
        th { background: #F1F5F9; }
      </style>
    </head>
    <body>
      <h2>${BUSINESS_CONFIG.name}</h2>
      <p>${BUSINESS_CONFIG.location} • ${BUSINESS_CONFIG.primaryPhone}</p>
      <hr />
      <p><b>Bill No:</b> ${bill.billNo} &nbsp;|&nbsp; <b>Date:</b> ${bill.purchasedDateLabel}</p>
      <p><b>Customer:</b> ${bill.customerName}${bill.customerPhone ? ` (${bill.customerPhone})` : ''}</p>
      <p><b>Payment Mode:</b> ${bill.paymentMode}</p>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Company / Quality</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${bill.productName}</td>
            <td>${bill.brand} • ${bill.quality}</td>
            <td>${bill.qty}</td>
            <td>${formatINR(bill.sellRatePaise)}</td>
            <td><b>${formatINR(bill.totalPaise)}</b></td>
          </tr>
        </tbody>
      </table>
      <p style="margin-top: 14px;">
        <b>Warranty:</b> ${
          bill.warrantyMonths > 0
            ? `${bill.warrantyMonths} Months — Expires on <b>${bill.warrantyExpiryLabel}</b> (${warrantyStatusLabel})`
            : 'No Warranty'
        }
      </p>
      <p style="margin-top: 18px;">Thank you for shopping with ${BUSINESS_CONFIG.name}!</p>
    </body>
  </html>
`;

const buildWhatsAppDetailsWithThankYou = (
  bill: BillingRecord,
  warrantyStatusLabel: string,
  fileName: string
): string => {
  const lines = [
    `*${BUSINESS_CONFIG.name}*`,
    `${BUSINESS_CONFIG.location} | ${BUSINESS_CONFIG.primaryPhone}`,
    `--------------------------------`,
    `Receipt PDF: *${fileName}*`,
    `Bill No: *${bill.billNo}*`,
    `Date: ${bill.purchasedDateLabel}`,
    `Customer: *${bill.customerName}*${bill.customerPhone ? ` (${bill.customerPhone})` : ''}`,
    `Company: *${bill.brand}*`,
    `Product: *${bill.productName}*`,
    `Quality: ${bill.quality}`,
    `Qty: ${bill.qty} x ${formatINR(bill.sellRatePaise)} = *${formatINR(bill.totalPaise)}*`,
    `Payment Mode: *${bill.paymentMode}*`,
    bill.warrantyMonths > 0
      ? `Warranty: ${bill.warrantyMonths} Months (${warrantyStatusLabel}) | Valid till: *${bill.warrantyExpiryLabel}*`
      : `Warranty: No Warranty`,
    `--------------------------------`,
    `Thank you for your purchase! Please visit us again.`,
  ];
  return lines.join('\n');
};

export const generateReceiptPdfFile = async (
  bill: BillingRecord,
  warrantyStatusLabel: string
): Promise<{ uri?: string; fileName: string }> => {
  const fileName = getReceiptPdfFileName(bill);
  const html = buildReceiptHtml(bill, warrantyStatusLabel);

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      const prevTitle = document.title;
      document.title = fileName.replace(/\.pdf$/i, '');
      const printWin =
        typeof window !== 'undefined' && typeof window.open === 'function'
          ? window.open('', '_blank', 'width=820,height=680')
          : null;

      if (printWin) {
        printWin.document.write(html);
        printWin.document.title = fileName.replace(/\.pdf$/i, '');
        printWin.document.close();
        printWin.focus();
        printWin.print();
        document.title = prevTitle;
        return { fileName };
      }

      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        window.print();
      }
      document.title = prevTitle;
    }
    return { fileName };
  }

  const PrintModule = await loadOptionalModule('expo-print');
  if (PrintModule && typeof PrintModule.printToFileAsync === 'function') {
    const result = await PrintModule.printToFileAsync({ html });
    return { uri: result?.uri, fileName };
  }

  return { fileName };
};

export const openReceiptPdfOrPrint = async (
  bill: BillingRecord,
  warrantyStatusLabel: string
): Promise<void> => {
  await generateReceiptPdfFile(bill, warrantyStatusLabel);
};

export const sendReceiptToCustomerWhatsApp = async (
  bill: BillingRecord,
  warrantyStatusLabel: string
): Promise<void> => {
  const fileName = getReceiptPdfFileName(bill);
  const messageText = buildWhatsAppDetailsWithThankYou(
    bill,
    warrantyStatusLabel,
    fileName
  );
  const encodedText = encodeURIComponent(messageText);

  if (Platform.OS !== 'web') {
    const html = buildReceiptHtml(bill, warrantyStatusLabel);
    const PrintModule = await loadOptionalModule('expo-print');
    if (PrintModule && typeof PrintModule.printToFileAsync === 'function') {
      const result = await PrintModule.printToFileAsync({ html });
      if (result?.uri) {
        const SharingModule = await loadOptionalModule('expo-sharing');
        if (SharingModule && typeof SharingModule.isAvailableAsync === 'function') {
          const canShare = await SharingModule.isAvailableAsync();
          if (canShare && typeof SharingModule.shareAsync === 'function') {
            await SharingModule.shareAsync(result.uri, {
              mimeType: 'application/pdf',
              dialogTitle: fileName,
              UTI: 'com.adobe.pdf',
            });
            return;
          }
        }
      }
    }
  }

  const digits = (bill.customerPhone || '').replace(/\D/g, '');
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
  const waUrl = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;

  try {
    await Linking.openURL(waUrl);
  } catch {
    Alert.alert('WhatsApp Unavailable', 'Could not open WhatsApp.');
  }
};