import { z } from 'zod';

import { DOCUMENT_TYPES } from '~/features/documents/documentTypes';

// The shape of a scanned or imported document as it is stored on the phone: its type, its page
// images, the PDF it was imported from, if any, and the text read from them.

/** `document.json`: the text read from the pages, plus the page images' and the PDF's file names. */
export const documentRecordSchema = z.object({
    id: z.string().min(1),
    scannedAt: z.iso.datetime(),
    /** Documents saved before types were added have none, and are filed as Other. */
    documentType: z.enum(DOCUMENT_TYPES).default('other'),
    pageFileNames: z.array(z.string().min(1)).min(1),
    /** The original PDF, kept with the document when it was imported from one. */
    pdfFileName: z.string().min(1).optional(),
    /** Every page's text; empty when none could be read. */
    ocrText: z.string(),
});

export type DocumentRecord = z.infer<typeof documentRecordSchema>;

/** A stored document with the URIs of its page images, and of its PDF, on this phone. */
export interface SavedDocument extends DocumentRecord {
    pageUris: string[];
    pdfUri?: string;
}
