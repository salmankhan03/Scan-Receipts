import { render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import DocumentDetails from '~/app/documents/[id]';
import locales from '~/locales/en/translation.json';
import { saveDocument } from '~/features/documents/documentStorage';
import type * as FakeExpoRouter from '~/tests/helpers/fakeExpoRouter';
import { FAKE_CACHE_URI, addFakeFile, resetFakeFileSystem } from '~/tests/helpers/fakeFileSystem';
import type * as FakeFileSystem from '~/tests/helpers/fakeFileSystem';

jest.mock('expo-file-system', () =>
    jest.requireActual<typeof FakeFileSystem>('~/tests/helpers/fakeFileSystem'),
);
jest.mock('expo-router', () =>
    jest.requireActual<typeof FakeExpoRouter>('~/tests/helpers/fakeExpoRouter'),
);

const SCANNED_PAGE = `${FAKE_CACHE_URI}/scan-1.jpg`;

beforeEach(() => {
    jest.clearAllMocks();
    resetFakeFileSystem();
    addFakeFile(SCANNED_PAGE, 'page one');
});

describe('Document', () => {
    it('shows the saved pages, the type, when they were scanned and the text read from them', async () => {
        const saved = await saveDocument({
            documentType: 'supplierInvoice',
            pageUris: [SCANNED_PAGE],
            ocrText: 'FRESH VALLEY MARKET\nTOTAL 3.66',
        });
        jest.mocked(useLocalSearchParams).mockReturnValue({ id: saved.id });

        await render(<DocumentDetails />);

        expect(await screen.findByText('FRESH VALLEY MARKET\nTOTAL 3.66')).toBeOnTheScreen();
        expect(screen.getByText(locales.documentType_supplierInvoice)).toBeOnTheScreen();
        expect(screen.getByLabelText('Page 1')).toBeOnTheScreen();
        expect(
            screen.getByText(
                locales.documentDetails_scannedAt.replace(
                    '{date}',
                    new Date(saved.scannedAt).toLocaleString(),
                ),
            ),
        ).toBeOnTheScreen();
    });

    it('says when no text was found on the document', async () => {
        const saved = await saveDocument({
            documentType: 'purchaseReceipt',
            pageUris: [SCANNED_PAGE],
            ocrText: '',
        });
        jest.mocked(useLocalSearchParams).mockReturnValue({ id: saved.id });

        await render(<DocumentDetails />);

        expect(await screen.findByText(locales.recognizedText_empty)).toBeOnTheScreen();
    });

    it('says so when the document is not on the phone', async () => {
        jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'lq2x8k3a-4f9d2c1b' });

        await render(<DocumentDetails />);

        expect(await screen.findByText(locales.documentDetails_notFound)).toBeOnTheScreen();
    });
});
