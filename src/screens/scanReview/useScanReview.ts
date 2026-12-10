import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import locales from '~/locales/en/translation.json';
import { saveDocument } from '~/features/documents/documentStorage';
import type { DocumentType } from '~/features/documents/documentTypes';
import { readDocumentPages } from '~/features/ocr/readDocumentPages';

export type ReviewStatus = 'reading' | 'ready' | 'readFailed';

interface ScanReviewApi {
    status: ReviewStatus;
    /** Every page's recognised text; empty until read, or when none could be read. */
    ocrText: string;
    /** Null until one is chosen; the document can't be saved without it. */
    documentType: DocumentType | null;
    selectDocumentType: (type: DocumentType) => void;
    isSaving: boolean;
    save: () => void;
    discard: () => void;
}

const closeReview = (): void => {
    router.back();
};

// Reads the pages' text on the phone, from the PDF they were drawn from when there is one, then
// saves the chosen document type, the pages, the PDF and their text on the phone. When the text
// can't be read, the pages can still be saved.
export const useScanReview = (pageUris: string[], pdfUri?: string): ScanReviewApi => {
    const [status, setStatus] = useState<ReviewStatus>('reading');
    const [ocrText, setOcrText] = useState('');
    const [documentType, setDocumentType] = useState<DocumentType | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        void (async (): Promise<void> => {
            try {
                const pages = await readDocumentPages(pageUris, pdfUri);
                if (controller.signal.aborted) {
                    return;
                }
                setOcrText(pages.map(rows => rows.join('\n')).join('\n\n'));
                setStatus('ready');
            } catch {
                if (!controller.signal.aborted) {
                    setStatus('readFailed');
                }
            }
        })();
        return (): void => {
            controller.abort();
        };
    }, [pageUris, pdfUri]);

    const save = (): void => {
        if (!documentType) {
            return;
        }
        setIsSaving(true);
        void (async (): Promise<void> => {
            try {
                await saveDocument({ documentType, pageUris, ocrText, pdfUri });
                router.back();
            } catch {
                setIsSaving(false);
                Alert.alert(
                    locales.scanReview_saveFailedTitle,
                    locales.scanReview_saveFailedMessage,
                );
            }
        })();
    };

    return {
        status,
        ocrText,
        documentType,
        selectDocumentType: setDocumentType,
        isSaving,
        save,
        discard: closeReview,
    };
};
