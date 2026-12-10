import type { SavedDocument } from '~/features/documents/documentSchema';
import { groupByMonth } from '~/features/documents/groupByMonth';

const scannedAt = (id: string, date: Date): SavedDocument => ({
    id,
    scannedAt: date.toISOString(),
    documentType: 'purchaseReceipt',
    pageFileNames: ['page-1.jpg'],
    ocrText: '',
    pageUris: [`file:///data/documents/scanned-documents/${id}/page-1.jpg`],
});

const titlesAndIds = (documents: SavedDocument[]): [string, string[]][] =>
    groupByMonth(documents).map(month => [month.title, month.data.map(document => document.id)]);

describe('groupByMonth', () => {
    it('groups documents by the month they were scanned in, newest month first', () => {
        const documents = [
            scannedAt('december-9', new Date(2026, 11, 9, 14, 0)),
            scannedAt('december-1', new Date(2026, 11, 1, 9, 0)),
            scannedAt('november-20', new Date(2026, 10, 20, 12, 0)),
            scannedAt('december-2025', new Date(2025, 11, 15, 12, 0)),
        ];

        expect(titlesAndIds(documents)).toEqual([
            ['December 2026', ['december-9', 'december-1']],
            ['November 2026', ['november-20']],
            ['December 2025', ['december-2025']],
        ]);
    });

    // Scan times are stored in UTC. East of UTC, half past midnight on 1 January is still December
    // in UTC; west of it, half past eleven on 31 December is already January.
    it("uses the month on the phone's clock, not in UTC", () => {
        const documents = [
            scannedAt('new-year', new Date(2027, 0, 1, 0, 30)),
            scannedAt('new-years-eve', new Date(2026, 11, 31, 23, 30)),
        ];

        expect(titlesAndIds(documents)).toEqual([
            ['January 2027', ['new-year']],
            ['December 2026', ['new-years-eve']],
        ]);
    });

    it('has no months when there are no documents', () => {
        expect(groupByMonth([])).toEqual([]);
    });
});
