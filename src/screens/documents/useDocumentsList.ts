import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import locales from '~/locales/en/translation.json';
import { listDocuments } from '~/features/documents/documentStorage';
import type { SavedDocument } from '~/features/documents/documentSchema';
import { importPdf } from '~/features/pdf/importPdf';
import { encodePagesParam } from '~/features/scanner/pagesParam';
import { scanDocumentPages } from '~/features/scanner/scanDocumentPages';

interface DocumentsListApi {
    /** The documents saved on this phone, newest first; null until they have loaded. */
    documents: SavedDocument[] | null;
    isScanning: boolean;
    isImporting: boolean;
    scan: () => void;
    importPdf: () => void;
    open: (id: string) => void;
}

const openDocument = (id: string): void => {
    router.push({ pathname: '/documents/[id]', params: { id } });
};

// The saved documents, reloaded each time the screen comes back into view so a document saved on
// the review screen shows straight away. Scanning opens the phone's scanner, and importing a PDF
// opens its file picker; either takes the pages to the review screen.
export const useDocumentsList = (): DocumentsListApi => {
    const [documents, setDocuments] = useState<SavedDocument[] | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    useFocusEffect(
        useCallback(() => {
            const controller = new AbortController();
            void (async (): Promise<void> => {
                try {
                    const saved = await listDocuments();
                    if (!controller.signal.aborted) {
                        setDocuments(saved);
                    }
                } catch {
                    if (!controller.signal.aborted) {
                        setDocuments([]);
                        Alert.alert(
                            locales.documents_loadFailedTitle,
                            locales.documents_loadFailedMessage,
                        );
                    }
                }
            })();
            return (): void => {
                controller.abort();
            };
        }, []),
    );

    const scan = (): void => {
        void (async (): Promise<void> => {
            setIsScanning(true);
            try {
                const pageUris = await scanDocumentPages();
                if (pageUris) {
                    router.push({ pathname: '/review', params: { pages: encodePagesParam(pageUris) } });
                }
            } catch {
                Alert.alert(locales.documents_scanFailedTitle, locales.documents_scanFailedMessage);
            } finally {
                setIsScanning(false);
            }
        })();
    };

    const importPdfDocument = (): void => {
        void (async (): Promise<void> => {
            setIsImporting(true);
            try {
                const pdf = await importPdf();
                if (pdf) {
                    router.push({
                        pathname: '/review',
                        params: { pages: encodePagesParam(pdf.pageUris), pdf: pdf.pdfUri },
                    });
                }
            } catch {
                Alert.alert(
                    locales.documents_importFailedTitle,
                    locales.documents_importFailedMessage,
                );
            } finally {
                setIsImporting(false);
            }
        })();
    };

    return {
        documents,
        isScanning,
        isImporting,
        scan,
        importPdf: importPdfDocument,
        open: openDocument,
    };
};
