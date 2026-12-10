import { Alert } from 'react-native';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { recognizeText } from '@infinitered/react-native-mlkit-text-recognition';
import type { Block, Text, TextLine } from '@infinitered/react-native-mlkit-text-recognition';
import { router, useLocalSearchParams } from 'expo-router';

import Review from '~/app/review';
import locales from '~/locales/en/translation.json';
import { listDocuments } from '~/features/documents/documentStorage';
import { PdfReader } from '~/features/pdf/pdfReader';
import type { PdfTextBox } from '~/features/pdf/pdfReader';
import type * as FakeExpoRouter from '~/tests/helpers/fakeExpoRouter';
import { FAKE_CACHE_URI, addFakeFile, resetFakeFileSystem } from '~/tests/helpers/fakeFileSystem';
import type * as FakeFileSystem from '~/tests/helpers/fakeFileSystem';

jest.mock('expo-file-system', () =>
    jest.requireActual<typeof FakeFileSystem>('~/tests/helpers/fakeFileSystem'),
);
jest.mock('expo-router', () =>
    jest.requireActual<typeof FakeExpoRouter>('~/tests/helpers/fakeExpoRouter'),
);
jest.mock('@infinitered/react-native-mlkit-text-recognition', () => ({
    recognizeText: jest.fn(),
}));
jest.mock('~/features/pdf/pdfReader', () => ({
    PdfReader: { renderPages: jest.fn(), readTextBoxes: jest.fn() },
}));

const mockRecognizeText = jest.mocked(recognizeText);
const mockReadTextBoxes = jest.mocked(PdfReader.readTextBoxes);

const SCANNED_PAGE_1 = `${FAKE_CACHE_URI}/scan-1.jpg`;
const SCANNED_PAGE_2 = `${FAKE_CACHE_URI}/scan-2.jpg`;

const ROW_SPACING = 30;
const LINE_HEIGHT = 20;

const textLine = (text: string, row: number, left: number): TextLine => ({
    text,
    frame: {
        left,
        top: row * ROW_SPACING,
        right: left + 200,
        bottom: row * ROW_SPACING + LINE_HEIGHT,
    },
    recognizedLanguages: [],
    elements: [],
});

const textBlock = (lines: TextLine[]): Block => ({
    text: lines.map(line => line.text).join('\n'),
    frame: { left: 0, top: 0, right: 0, bottom: 0 },
    recognizedLanguages: [],
    lines,
});

// What text recognition returns for a printed page. Like ML Kit, it gives the labels and the
// amounts on the right as separate blocks.
const recognizedPage = (rows: [label: string, amount?: string][]): Text => {
    const labels = rows.map(([label], row) => textLine(label, row, 10));
    const amounts = rows.flatMap(([, amount], row) => (amount ? [textLine(amount, row, 300)] : []));
    return {
        text: [...labels, ...amounts].map(line => line.text).join('\n'),
        blocks: [textBlock(labels), textBlock(amounts)],
    };
};

const RECEIPT_PAGE_1 = recognizedPage([
    ['FRESH VALLEY MARKET'],
    ['ORGANIC APPLES', '3.49'],
    ['GST 5%', '0.17'],
    ['TOTAL', '3.66'],
]);
const RECEIPT_PAGE_2 = recognizedPage([['THANK YOU FOR SHOPPING']]);

// Each page's rows, with the labels and amounts back on one line, and a blank line between pages.
const RECEIPT_TEXT = [
    'FRESH VALLEY MARKET',
    'ORGANIC APPLES 3.49',
    'GST 5% 0.17',
    'TOTAL 3.66',
    '',
    'THANK YOU FOR SHOPPING',
].join('\n');

type User = ReturnType<typeof userEvent.setup>;

const chooseType = async (user: User, label: string): Promise<void> => {
    await user.press(screen.getByRole('button', { name: label }));
};

const pressSave = async (user: User): Promise<void> => {
    await user.press(screen.getByRole('button', { name: locales.scanReview_save }));
};

beforeEach(() => {
    jest.clearAllMocks();
    resetFakeFileSystem();
    addFakeFile(SCANNED_PAGE_1, 'page one');
    addFakeFile(SCANNED_PAGE_2, 'page two');
    jest.mocked(useLocalSearchParams).mockReturnValue({
        pages: JSON.stringify([SCANNED_PAGE_1, SCANNED_PAGE_2]),
    });
    mockRecognizeText.mockImplementation(uri =>
        Promise.resolve(uri === SCANNED_PAGE_1 ? RECEIPT_PAGE_1 : RECEIPT_PAGE_2),
    );
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('Review scan', () => {
    it('shows the scanned pages and the text read from them', async () => {
        await render(<Review />);

        expect(await screen.findByText(RECEIPT_TEXT)).toBeOnTheScreen();
        expect(screen.getByLabelText('Page 1')).toBeOnTheScreen();
        expect(screen.getByLabelText('Page 2')).toBeOnTheScreen();
    });

    it('waits for a document type before it can be saved', async () => {
        const user = userEvent.setup();
        await render(<Review />);
        await screen.findByText(RECEIPT_TEXT);

        expect(screen.getByRole('button', { name: locales.scanReview_save })).toBeDisabled();
        expect(screen.getByText(locales.scanReview_chooseType)).toBeOnTheScreen();

        await chooseType(user, locales.documentType_purchaseReceipt);

        expect(
            screen.getByRole('button', { name: locales.documentType_purchaseReceipt }),
        ).toBeSelected();
        expect(screen.getByRole('button', { name: locales.scanReview_save })).toBeEnabled();
        expect(screen.queryByText(locales.scanReview_chooseType)).not.toBeOnTheScreen();
    });

    it('saves the chosen type, the pages and their text on the phone', async () => {
        const user = userEvent.setup();
        await render(<Review />);
        await screen.findByText(RECEIPT_TEXT);

        await chooseType(user, locales.documentType_purchaseReceipt);
        await pressSave(user);

        await waitFor(() => {
            expect(router.back).toHaveBeenCalledTimes(1);
        });
        const documents = await listDocuments();
        expect(documents).toHaveLength(1);
        const [saved] = documents;
        expect(saved.documentType).toBe('purchaseReceipt');
        expect(saved.pageFileNames).toEqual(['page-1.jpg', 'page-2.jpg']);
        expect(saved.ocrText).toBe(RECEIPT_TEXT);
    });

    it('says when no text was found on the pages', async () => {
        mockRecognizeText.mockResolvedValue({ text: '', blocks: [] });
        await render(<Review />);

        expect(await screen.findByText(locales.recognizedText_empty)).toBeOnTheScreen();
    });

    it('still saves the pages when their text cannot be read', async () => {
        mockRecognizeText.mockRejectedValue(new Error('Recognition failed'));
        const user = userEvent.setup();
        await render(<Review />);

        expect(await screen.findByText(locales.scanReview_readFailed)).toBeOnTheScreen();

        await chooseType(user, locales.documentType_other);
        await pressSave(user);

        await waitFor(() => {
            expect(router.back).toHaveBeenCalledTimes(1);
        });
        const documents = await listDocuments();
        expect(documents).toHaveLength(1);
        expect(documents[0].pageFileNames).toEqual(['page-1.jpg', 'page-2.jpg']);
        expect(documents[0].ocrText).toBe('');
    });

    it('says so and stays on the scan when it cannot be saved', async () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        resetFakeFileSystem();
        addFakeFile(SCANNED_PAGE_1, 'page one');
        const user = userEvent.setup();
        await render(<Review />);
        await screen.findByText(RECEIPT_TEXT);

        await chooseType(user, locales.documentType_purchaseReceipt);
        await pressSave(user);

        await waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                locales.scanReview_saveFailedTitle,
                locales.scanReview_saveFailedMessage,
            );
        });
        expect(router.back).not.toHaveBeenCalled();
        await expect(listDocuments()).resolves.toEqual([]);
    });

    it('saves nothing when the scan is discarded', async () => {
        const user = userEvent.setup();
        await render(<Review />);
        await screen.findByText(RECEIPT_TEXT);

        await user.press(screen.getByRole('button', { name: locales.scanReview_discard }));

        expect(router.back).toHaveBeenCalledTimes(1);
        await expect(listDocuments()).resolves.toEqual([]);
    });
});

const PICKED_PDF = `${FAKE_CACHE_URI}/DocumentPicker/4f9d2c1b.pdf`;
const PDF_PAGE_1 = `${FAKE_CACHE_URI}/pdf-pages/m3k9/page-1.jpg`;
const PDF_PAGE_2 = `${FAKE_CACHE_URI}/pdf-pages/m3k9/page-2.jpg`;

// The words stored in a PDF page, each with its own box, as the PDF reader returns them.
const storedWords = (rows: string[][]): PdfTextBox[] =>
    rows.flatMap((words, row) =>
        words.map((text, column) => ({
            text,
            left: 10 + column * 120,
            top: row * ROW_SPACING,
            right: 100 + column * 120,
            bottom: row * ROW_SPACING + LINE_HEIGHT,
        })),
    );

const INVOICE_PAGE = storedWords([
    ['NORTHSIDE', 'SUPPLY'],
    ['Subtotal', '120.00'],
    ['GST', '6.00'],
    ['TOTAL', '126.00'],
]);

// The first page from the text stored in the PDF; the second page has none, like a scanned page,
// so it is read from its image.
const PDF_TEXT = [
    'NORTHSIDE SUPPLY',
    'Subtotal 120.00',
    'GST 6.00',
    'TOTAL 126.00',
    '',
    'THANK YOU FOR SHOPPING',
].join('\n');

describe('Review an imported PDF', () => {
    beforeEach(() => {
        addFakeFile(PICKED_PDF, 'the pdf');
        addFakeFile(PDF_PAGE_1, 'page one');
        addFakeFile(PDF_PAGE_2, 'page two');
        jest.mocked(useLocalSearchParams).mockReturnValue({
            pages: JSON.stringify([PDF_PAGE_1, PDF_PAGE_2]),
            pdf: PICKED_PDF,
        });
        mockReadTextBoxes.mockResolvedValue([INVOICE_PAGE, []]);
        mockRecognizeText.mockResolvedValue(RECEIPT_PAGE_2);
    });

    it('reads the text stored in the PDF, and a page with none from its image', async () => {
        await render(<Review />);

        expect(await screen.findByText(PDF_TEXT)).toBeOnTheScreen();
        expect(screen.getByLabelText('Page 1')).toBeOnTheScreen();
        expect(screen.getByLabelText('Page 2')).toBeOnTheScreen();
        expect(mockReadTextBoxes).toHaveBeenCalledWith(PICKED_PDF);
        expect(mockRecognizeText).toHaveBeenCalledTimes(1);
        expect(mockRecognizeText).toHaveBeenCalledWith(PDF_PAGE_2);
    });

    it('reads every page from its image when the PDF text cannot be read', async () => {
        mockReadTextBoxes.mockRejectedValue(new Error('Unreadable PDF'));
        mockRecognizeText.mockImplementation(uri =>
            Promise.resolve(uri === PDF_PAGE_1 ? RECEIPT_PAGE_1 : RECEIPT_PAGE_2),
        );
        await render(<Review />);

        expect(await screen.findByText(RECEIPT_TEXT)).toBeOnTheScreen();
        expect(mockRecognizeText).toHaveBeenCalledTimes(2);
    });

    it('saves the PDF with its type, its pages and their text on the phone', async () => {
        const user = userEvent.setup();
        await render(<Review />);
        await screen.findByText(PDF_TEXT);

        await chooseType(user, locales.documentType_supplierInvoice);
        await pressSave(user);

        await waitFor(() => {
            expect(router.back).toHaveBeenCalledTimes(1);
        });
        const documents = await listDocuments();
        expect(documents).toHaveLength(1);
        const [saved] = documents;
        expect(saved.documentType).toBe('supplierInvoice');
        expect(saved.pageFileNames).toEqual(['page-1.jpg', 'page-2.jpg']);
        expect(saved.pdfFileName).toBe('original.pdf');
        expect(saved.ocrText).toBe(PDF_TEXT);
    });
});
