import { getDocument, listDocuments, saveDocument } from '~/features/documents/documentStorage';
import {
    FAKE_CACHE_URI,
    FAKE_DOCUMENT_URI,
    addFakeFile,
    fakeFileUris,
    readFakeFile,
    resetFakeFileSystem,
} from '~/tests/helpers/fakeFileSystem';
import type * as FakeFileSystem from '~/tests/helpers/fakeFileSystem';

jest.mock('expo-file-system', () =>
    jest.requireActual<typeof FakeFileSystem>('~/tests/helpers/fakeFileSystem'),
);

const SCANNED_PAGE_1 = `${FAKE_CACHE_URI}/scan-1.jpg`;
const SCANNED_PAGE_2 = `${FAKE_CACHE_URI}/scan-2.png`;
const SAVED_FOLDER_URI = `${FAKE_DOCUMENT_URI}/scanned-documents`;

const savedFileUris = (): string[] =>
    fakeFileUris().filter(uri => uri.startsWith(`${SAVED_FOLDER_URI}/`));

beforeEach(() => {
    resetFakeFileSystem();
    addFakeFile(SCANNED_PAGE_1, 'page one');
    addFakeFile(SCANNED_PAGE_2, 'page two');
});

afterEach(() => {
    jest.useRealTimers();
});

describe('saveDocument', () => {
    it('keeps the type, a copy of every page and the text read from them', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1, SCANNED_PAGE_2],
            ocrText: 'FRESH VALLEY MARKET\nTOTAL 12.60',
        });

        expect(saved.documentType).toBe('purchaseReceipt');
        expect(saved.pageFileNames).toEqual(['page-1.jpg', 'page-2.png']);
        expect(saved.pageUris).toEqual([
            `${SAVED_FOLDER_URI}/${saved.id}/page-1.jpg`,
            `${SAVED_FOLDER_URI}/${saved.id}/page-2.png`,
        ]);
        expect(saved.pageUris.map(uri => readFakeFile(uri))).toEqual(['page one', 'page two']);
        expect(saved.ocrText).toBe('FRESH VALLEY MARKET\nTOTAL 12.60');
        // The scanner's own images are left where they were.
        expect(readFakeFile(SCANNED_PAGE_1)).toBe('page one');
        await expect(getDocument(saved.id)).resolves.toEqual(saved);
    });

    it('keeps the PDF a document was imported from with its pages', async () => {
        const pickedPdf = `${FAKE_CACHE_URI}/DocumentPicker/invoice.pdf`;
        addFakeFile(pickedPdf, 'the pdf');

        const saved = await saveDocument({
            documentType: 'supplierInvoice',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'NORTHSIDE SUPPLY',
            pdfUri: pickedPdf,
        });

        expect(saved.pdfFileName).toBe('original.pdf');
        expect(saved.pdfUri).toBe(`${SAVED_FOLDER_URI}/${saved.id}/original.pdf`);
        expect(readFakeFile(`${SAVED_FOLDER_URI}/${saved.id}/original.pdf`)).toBe('the pdf');
        expect(saved.pageFileNames).toEqual(['page-1.jpg']);
        await expect(getDocument(saved.id)).resolves.toEqual(saved);
    });

    it('keeps no PDF for a scanned document', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: '',
        });

        expect(saved).not.toHaveProperty('pdfFileName');
        expect(saved).not.toHaveProperty('pdfUri');
    });

    it('leaves nothing behind when the PDF cannot be copied', async () => {
        await expect(
            saveDocument({
                documentType: 'purchaseReceipt',
                pageUris: [SCANNED_PAGE_1],
                ocrText: '',
                pdfUri: `${FAKE_CACHE_URI}/missing.pdf`,
            }),
        ).rejects.toThrow();

        expect(savedFileUris()).toEqual([]);
    });

    it('saves a page image with no file extension as a JPEG', async () => {
        addFakeFile(`${FAKE_CACHE_URI}/scan-3`, 'page three');

        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [`${FAKE_CACHE_URI}/scan-3`],
            ocrText: '',
        });

        expect(saved.pageFileNames).toEqual(['page-1.jpg']);
    });

    it('refuses a document with no pages', async () => {
        await expect(
            saveDocument({ documentType: 'purchaseReceipt', pageUris: [], ocrText: '' }),
        ).rejects.toThrow();

        expect(savedFileUris()).toEqual([]);
    });

    it('leaves nothing behind when a page cannot be copied', async () => {
        await expect(
            saveDocument({
                documentType: 'purchaseReceipt',
                pageUris: [SCANNED_PAGE_1, `${FAKE_CACHE_URI}/missing.jpg`],
                ocrText: '',
            }),
        ).rejects.toThrow();

        expect(savedFileUris()).toEqual([]);
        await expect(listDocuments()).resolves.toEqual([]);
    });
});

describe('listDocuments', () => {
    it('is empty before anything is saved', async () => {
        await expect(listDocuments()).resolves.toEqual([]);
    });

    it('lists the saved documents, newest first', async () => {
        jest.useFakeTimers({ now: new Date('2026-03-14T10:00:00.000Z') });
        const older = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'FRESH VALLEY',
        });
        jest.setSystemTime(new Date('2026-03-15T09:30:00.000Z'));
        const newer = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_2],
            ocrText: 'NORTHSIDE',
        });

        await expect(listDocuments()).resolves.toEqual([newer, older]);
    });

    it('skips a folder whose save was cut short or whose record cannot be read', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: '',
        });
        addFakeFile(`${SAVED_FOLDER_URI}/cut-short/page-1.jpg`, 'page one');
        addFakeFile(`${SAVED_FOLDER_URI}/not-json/document.json`, 'not json');
        addFakeFile(`${SAVED_FOLDER_URI}/wrong-shape/document.json`, '{"id":"wrong-shape"}');

        await expect(listDocuments()).resolves.toEqual([saved]);
    });

    it('still lists a document saved by an older app, which kept read values and no type, as Other', async () => {
        addFakeFile(`${SAVED_FOLDER_URI}/older-app/page-1.jpg`, 'page one');
        addFakeFile(
            `${SAVED_FOLDER_URI}/older-app/document.json`,
            JSON.stringify({
                id: 'older-app',
                scannedAt: '2026-03-14T10:00:00.000Z',
                pageFileNames: ['page-1.jpg'],
                ocrText: 'FRESH VALLEY MARKET',
                fields: { vendorName: 'FRESH VALLEY MARKET', total: 3.66 },
            }),
        );

        await expect(listDocuments()).resolves.toEqual([
            {
                id: 'older-app',
                scannedAt: '2026-03-14T10:00:00.000Z',
                documentType: 'other',
                pageFileNames: ['page-1.jpg'],
                ocrText: 'FRESH VALLEY MARKET',
                pageUris: [`${SAVED_FOLDER_URI}/older-app/page-1.jpg`],
            },
        ]);
    });
});

describe('getDocument', () => {
    it('is null for a document that is not saved', async () => {
        await expect(getDocument('lq2x8k3a-4f9d2c1b')).resolves.toBeNull();
    });

    it('only opens documents in the saved documents folder', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: '',
        });
        addFakeFile(
            `${FAKE_DOCUMENT_URI}/elsewhere/document.json`,
            readFakeFile(`${SAVED_FOLDER_URI}/${saved.id}/document.json`),
        );

        await expect(getDocument('../elsewhere')).resolves.toBeNull();
    });
});
