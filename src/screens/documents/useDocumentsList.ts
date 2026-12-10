import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import locales from '~/locales/en/translation.json';
import { listDocuments } from '~/features/documents/documentStorage';
import type { SavedDocument } from '~/features/documents/documentSchema';
import { DOCUMENT_TYPES } from '~/features/documents/documentTypes';
import type { DocumentType } from '~/features/documents/documentTypes';
import { groupByMonth } from '~/features/documents/groupByMonth';
import type { MonthSection } from '~/features/documents/groupByMonth';
import { importPdf } from '~/features/pdf/importPdf';
import { encodePagesParam } from '~/features/scanner/pagesParam';
import { scanDocumentPages } from '~/features/scanner/scanDocumentPages';

interface DocumentsListApi {
    /** The saved documents of the selected type, by month, newest first; null until loaded. */
    months: MonthSection[] | null;
    /** The types there are saved documents of, to filter by. */
    savedTypes: DocumentType[];
    /** Null when documents of every type are listed. */
    selectedType: DocumentType | null;
    selectType: (type: DocumentType | null) => void;
    isScanning: boolean;
    isImporting: boolean;
    scan: () => void;
    importPdf: () => void;
    open: (id: string) => void;
}

const openDocument = (id: string): void => {
    router.push({ pathname: '/documents/[id]', params: { id } });
};

// The saved documents by month, of every type or of the selected one, reloaded each time the screen
// comes back into view so a document saved on the review screen shows straight away. Scanning
// opens the phone's scanner, and importing a PDF opens its file picker; either takes the pages to
// the review screen.
export const useDocumentsList = (): DocumentsListApi => {
    const [documents, setDocuments] = useState<SavedDocument[] | null>(null);
    const [selectedType, setSelectedType] = useState<DocumentType | null>(null);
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

    const savedTypes = DOCUMENT_TYPES.filter(type =>
        documents?.some(document => document.documentType === type),
    );
    const months = documents
        ? groupByMonth(
              selectedType
                  ? documents.filter(document => document.documentType === selectedType)
                  : documents,
          )
        : null;

    return {
        months,
        savedTypes,
        selectedType,
        selectType: setSelectedType,
        isScanning,
        isImporting,
        scan,
        importPdf: importPdfDocument,
        open: openDocument,
    };
};
