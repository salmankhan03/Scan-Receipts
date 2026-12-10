import { Directory, File, Paths } from 'expo-file-system';

import { documentRecordSchema } from '~/features/documents/documentSchema';
import type { DocumentRecord, SavedDocument } from '~/features/documents/documentSchema';
import type { DocumentType } from '~/features/documents/documentTypes';

// Each saved document is a folder in the app's document directory, which the system never clears.
// It holds the original page images, the original PDF for a document imported from one, and
// `document.json` with the document's type and the text read from them.
const DOCUMENTS_FOLDER = 'scanned-documents';
const RECORD_FILE_NAME = 'document.json';
const PDF_FILE_NAME = 'original.pdf';
const DEFAULT_PAGE_EXTENSION = '.jpg';
const ID_RADIX = 36;
const ID_RANDOM_LENGTH = 8;
const DOCUMENT_ID_PATTERN = /^[a-z0-9-]+$/;

const getDocumentsFolder = (): Directory => new Directory(Paths.document, DOCUMENTS_FOLDER);

const createDocumentId = (): string =>
    `${Date.now().toString(ID_RADIX)}-${Math.random()
        .toString(ID_RADIX)
        .slice(2, 2 + ID_RANDOM_LENGTH)}`;

// Pages are stored by file name, not URI: the app's folder path can change when the app is updated,
// so their URIs are rebuilt on every read.
const toSavedDocument = (folder: Directory, record: DocumentRecord): SavedDocument => ({
    ...record,
    pageUris: record.pageFileNames.map(fileName => new File(folder, fileName).uri),
    ...(record.pdfFileName ? { pdfUri: new File(folder, record.pdfFileName).uri } : {}),
});

// Null for a folder whose save was cut short before its record was written, or whose record can't
// be read.
const readDocument = async (folder: Directory): Promise<SavedDocument | null> => {
    const recordFile = new File(folder, RECORD_FILE_NAME);
    if (!recordFile.exists) {
        return null;
    }
    try {
        const parsed = documentRecordSchema.safeParse(JSON.parse(await recordFile.text()));
        return parsed.success ? toSavedDocument(folder, parsed.data) : null;
    } catch {
        return null;
    }
};

export interface NewDocument {
    documentType: DocumentType;
    /** The page images, copied into the document's folder. */
    pageUris: string[];
    ocrText: string;
    /** The PDF the pages were drawn from, copied into the document's folder. */
    pdfUri?: string;
}

/**
 * Saves the document's type, its pages, the PDF they came from, if any, and the text read from
 * them on this phone.
 */
export const saveDocument = async ({
    documentType,
    pageUris,
    ocrText,
    pdfUri,
}: NewDocument): Promise<SavedDocument> => {
    if (pageUris.length === 0) {
        throw new Error('A document needs at least one page');
    }
    const id = createDocumentId();
    const folder = new Directory(getDocumentsFolder(), id);
    folder.create({ intermediates: true });
    try {
        const pageFileNames = await Promise.all(
            pageUris.map(async (pageUri, index) => {
                const page = new File(pageUri);
                const fileName = `page-${String(index + 1)}${page.extension || DEFAULT_PAGE_EXTENSION}`;
                await page.copy(new File(folder, fileName));
                return fileName;
            }),
        );
        if (pdfUri) {
            await new File(pdfUri).copy(new File(folder, PDF_FILE_NAME));
        }
        const record: DocumentRecord = {
            id,
            scannedAt: new Date().toISOString(),
            documentType,
            pageFileNames,
            ...(pdfUri ? { pdfFileName: PDF_FILE_NAME } : {}),
            ocrText,
        };
        await new File(folder, RECORD_FILE_NAME).write(JSON.stringify(record));
        return toSavedDocument(folder, record);
    } catch (error) {
        // Nothing is left half-saved: without its record the folder would never be listed.
        folder.delete();
        throw error;
    }
};

/** Every document saved on this phone, newest first. */
export const listDocuments = async (): Promise<SavedDocument[]> => {
    const documentsFolder = getDocumentsFolder();
    if (!documentsFolder.exists) {
        return [];
    }
    const documents = await Promise.all(
        documentsFolder
            .list()
            .filter(entry => entry instanceof Directory)
            .map(folder => readDocument(folder)),
    );
    return documents
        .filter(document => document !== null)
        .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));
};

/** The saved document with this id, or null when there is none. */
export const getDocument = async (id: string): Promise<SavedDocument | null> =>
    DOCUMENT_ID_PATTERN.test(id) ? readDocument(new Directory(getDocumentsFolder(), id)) : null;
