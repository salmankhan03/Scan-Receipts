import { getDocumentAsync } from 'expo-document-picker';
import { Directory, Paths } from 'expo-file-system';

import { PdfReader } from '~/features/pdf/pdfReader';

// Each import draws its pages into a new folder in the app's cache, where the document scanner
// leaves its page images too.
const PAGES_FOLDER = 'pdf-pages';
const ID_RADIX = 36;

export interface ImportedPdf {
    /** The picked PDF, copied into the app's cache. */
    pdfUri: string;
    /** Its pages drawn as images, in page order. */
    pageUris: string[];
}

/**
 * Opens the phone's file picker for a PDF and draws its pages as images. Resolves null when the
 * user closes the picker, and rejects a PDF that can't be opened.
 */
export const importPdf = async (): Promise<ImportedPdf | null> => {
    const picked = await getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (picked.canceled) {
        return null;
    }
    const [pdf] = picked.assets;
    const folder = new Directory(Paths.cache, PAGES_FOLDER, Date.now().toString(ID_RADIX));
    const pageUris = await PdfReader.renderPages(pdf.uri, folder.uri);
    if (pageUris.length === 0) {
        throw new Error('The PDF has no pages');
    }
    return { pdfUri: pdf.uri, pageUris };
};
