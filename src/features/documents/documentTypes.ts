import locales from '~/locales/en/translation.json';

// The kinds of document the app keeps. Each document's type is picked when it is saved.
export const DOCUMENT_TYPES = [
    'purchaseReceipt',
    'supplierInvoice',
    'utilityBill',
    'rentInvoice',
    'creditNote',
    'refundReceipt',
    'other',
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
    purchaseReceipt: locales.documentType_purchaseReceipt,
    supplierInvoice: locales.documentType_supplierInvoice,
    utilityBill: locales.documentType_utilityBill,
    rentInvoice: locales.documentType_rentInvoice,
    creditNote: locales.documentType_creditNote,
    refundReceipt: locales.documentType_refundReceipt,
    other: locales.documentType_other,
};
