import { Alert } from 'react-native';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { router } from 'expo-router';
import DocumentScanner, { ScanDocumentResponseStatus } from 'react-native-document-scanner-plugin';

import Index from '~/app/index';
import locales from '~/locales/en/translation.json';
import { saveDocument } from '~/features/documents/documentStorage';
import { PdfReader } from '~/features/pdf/pdfReader';
import type * as FakeExpoRouter from '~/tests/helpers/fakeExpoRouter';
import { FAKE_CACHE_URI, addFakeFile, resetFakeFileSystem } from '~/tests/helpers/fakeFileSystem';
import type * as FakeFileSystem from '~/tests/helpers/fakeFileSystem';

jest.mock('expo-file-system', () =>
    jest.requireActual<typeof FakeFileSystem>('~/tests/helpers/fakeFileSystem'),
);
jest.mock('expo-router', () =>
    jest.requireActual<typeof FakeExpoRouter>('~/tests/helpers/fakeExpoRouter'),
);
jest.mock('react-native-document-scanner-plugin', () => ({
    __esModule: true,
    default: { scanDocument: jest.fn() },
    ResponseType: { Base64: 'base64', ImageFilePath: 'imageFilePath' },
    ScanDocumentResponseStatus: { Success: 'success', Cancel: 'cancel' },
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('~/features/pdf/pdfReader', () => ({
    PdfReader: { renderPages: jest.fn(), readTextBoxes: jest.fn() },
}));

const scanDocument = jest.mocked(DocumentScanner.scanDocument);
const pickDocument = jest.mocked(getDocumentAsync);
const renderPdfPages = jest.mocked(PdfReader.renderPages);

const SCANNED_PAGE_1 = `${FAKE_CACHE_URI}/scan-1.jpg`;
const SCANNED_PAGE_2 = `${FAKE_CACHE_URI}/scan-2.jpg`;
const PICKED_PDF = `${FAKE_CACHE_URI}/DocumentPicker/4f9d2c1b.pdf`;

const pickPdf = (): void => {
    pickDocument.mockResolvedValue({
        canceled: false,
        assets: [
            { uri: PICKED_PDF, name: 'invoice.pdf', mimeType: 'application/pdf', lastModified: 0 },
        ],
    });
};

beforeEach(() => {
    jest.clearAllMocks();
    resetFakeFileSystem();
    addFakeFile(SCANNED_PAGE_1, 'page one');
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('Documents', () => {
    it('says when nothing has been saved yet', async () => {
        await render(<Index />);

        expect(await screen.findByText(locales.documents_emptyTitle)).toBeOnTheScreen();
        expect(
            screen.queryByRole('button', { name: locales.documents_allTypes }),
        ).not.toBeOnTheScreen();
    });

    it('lists the saved documents by the first line of their text, their type and the day they were scanned', async () => {
        const receipt = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: '\n  FRESH VALLEY MARKET  \n1234 Main St\nTOTAL 3.66',
        });
        const invoice = await saveDocument({
            documentType: 'supplierInvoice',
            pageUris: [SCANNED_PAGE_1],
            ocrText: '',
        });

        await render(<Index />);

        expect(await screen.findByText('FRESH VALLEY MARKET')).toBeOnTheScreen();
        expect(
            screen.getByText(
                `${locales.documentType_purchaseReceipt} · ${new Date(receipt.scannedAt).toLocaleDateString()}`,
            ),
        ).toBeOnTheScreen();
        expect(screen.getByText(locales.documents_untitled)).toBeOnTheScreen();
        expect(
            screen.getByText(
                `${locales.documentType_supplierInvoice} · ${new Date(invoice.scannedAt).toLocaleDateString()}`,
            ),
        ).toBeOnTheScreen();
    });

    it('lists the saved documents under the month they were scanned in', async () => {
        jest.useFakeTimers({ now: new Date(2026, 10, 20, 12, 0) });
        await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'FRESH VALLEY MARKET',
        });
        jest.setSystemTime(new Date(2026, 11, 3, 12, 0));
        await saveDocument({
            documentType: 'supplierInvoice',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'NORTHSIDE SUPPLY',
        });
        jest.useRealTimers();

        await render(<Index />);

        expect(await screen.findByRole('header', { name: 'December 2026' })).toBeOnTheScreen();
        expect(screen.getByRole('header', { name: 'November 2026' })).toBeOnTheScreen();
        expect(screen.getByText('NORTHSIDE SUPPLY')).toBeOnTheScreen();
        expect(screen.getByText('FRESH VALLEY MARKET')).toBeOnTheScreen();
    });

    it('lists only the documents of the type picked', async () => {
        await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'FRESH VALLEY MARKET',
        });
        await saveDocument({
            documentType: 'supplierInvoice',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'NORTHSIDE SUPPLY',
        });
        const user = userEvent.setup();
        await render(<Index />);
        await screen.findByText('FRESH VALLEY MARKET');
        // Only the types there are saved documents of are offered.
        expect(
            screen.queryByRole('button', { name: locales.documentType_utilityBill }),
        ).not.toBeOnTheScreen();

        await user.press(
            screen.getByRole('button', { name: locales.documentType_supplierInvoice }),
        );

        expect(
            screen.getByRole('button', { name: locales.documentType_supplierInvoice }),
        ).toBeSelected();
        expect(screen.getByText('NORTHSIDE SUPPLY')).toBeOnTheScreen();
        expect(screen.queryByText('FRESH VALLEY MARKET')).not.toBeOnTheScreen();

        await user.press(screen.getByRole('button', { name: locales.documents_allTypes }));

        expect(screen.getByText('NORTHSIDE SUPPLY')).toBeOnTheScreen();
        expect(screen.getByText('FRESH VALLEY MARKET')).toBeOnTheScreen();
    });

    it('opens the scanner and takes the scanned pages to be reviewed', async () => {
        scanDocument.mockResolvedValue({
            status: ScanDocumentResponseStatus.Success,
            scannedImages: [SCANNED_PAGE_1, SCANNED_PAGE_2],
        });
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_scan }));

        await waitFor(() => {
            expect(router.push).toHaveBeenCalledWith({
                pathname: '/review',
                params: { pages: JSON.stringify([SCANNED_PAGE_1, SCANNED_PAGE_2]) },
            });
        });
        expect(scanDocument).toHaveBeenCalledWith({ responseType: 'imageFilePath' });
    });

    it('stays on the list when the scanner is closed without scanning', async () => {
        scanDocument.mockResolvedValue({ status: ScanDocumentResponseStatus.Cancel });
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_scan }));

        await waitFor(() => {
            expect(screen.getByRole('button', { name: locales.documents_scan })).not.toBeBusy();
        });
        expect(scanDocument).toHaveBeenCalledTimes(1);
        expect(router.push).not.toHaveBeenCalled();
    });

    it('says so when the scanner cannot open', async () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        scanDocument.mockRejectedValue(new Error('Camera unavailable'));
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_scan }));

        await waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                locales.documents_scanFailedTitle,
                locales.documents_scanFailedMessage,
            );
        });
        expect(router.push).not.toHaveBeenCalled();
    });

    it('opens the file picker for a PDF and takes its pages to be reviewed', async () => {
        pickPdf();
        renderPdfPages.mockImplementation((_pdfUri, folderUri) =>
            Promise.resolve([`${folderUri}page-1.jpg`, `${folderUri}page-2.jpg`]),
        );
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_importPdf }));

        await waitFor(() => {
            expect(router.push).toHaveBeenCalledTimes(1);
        });
        expect(pickDocument).toHaveBeenCalledWith({
            type: 'application/pdf',
            copyToCacheDirectory: true,
        });
        // The pages are drawn into a new folder in the app's cache.
        const [pdfUri, folderUri] = renderPdfPages.mock.calls[0];
        expect(pdfUri).toBe(PICKED_PDF);
        expect(folderUri).toMatch(new RegExp(`^${FAKE_CACHE_URI}/pdf-pages/[a-z0-9]+/$`));
        expect(router.push).toHaveBeenCalledWith({
            pathname: '/review',
            params: {
                pages: JSON.stringify([`${folderUri}page-1.jpg`, `${folderUri}page-2.jpg`]),
                pdf: PICKED_PDF,
            },
        });
    });

    it('stays on the list when the file picker is closed without picking a PDF', async () => {
        pickDocument.mockResolvedValue({ canceled: true, assets: null });
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_importPdf }));

        await waitFor(() => {
            expect(
                screen.getByRole('button', { name: locales.documents_importPdf }),
            ).not.toBeBusy();
        });
        expect(renderPdfPages).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
    });

    it('says so when the PDF cannot be opened', async () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        pickPdf();
        renderPdfPages.mockRejectedValue(new Error('The PDF is protected by a password'));
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_importPdf }));

        await waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                locales.documents_importFailedTitle,
                locales.documents_importFailedMessage,
            );
        });
        expect(router.push).not.toHaveBeenCalled();
    });

    it('says so when the PDF has no pages', async () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        pickPdf();
        renderPdfPages.mockResolvedValue([]);
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(screen.getByRole('button', { name: locales.documents_importPdf }));

        await waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                locales.documents_importFailedTitle,
                locales.documents_importFailedMessage,
            );
        });
        expect(router.push).not.toHaveBeenCalled();
    });

    it('opens a saved document', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE_1],
            ocrText: 'FRESH VALLEY MARKET\nTOTAL 3.66',
        });
        const user = userEvent.setup();
        await render(<Index />);

        await user.press(await screen.findByRole('button', { name: /^FRESH VALLEY MARKET,/ }));

        expect(router.push).toHaveBeenCalledWith({
            pathname: '/documents/[id]',
            params: { id: saved.id },
        });
    });
});
