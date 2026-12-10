import type { SavedDocument } from '~/features/documents/documentSchema';

export interface MonthSection {
    /** Unique to the month and year. */
    key: string;
    /** The month and year in the phone's language, like "December 2026". */
    title: string;
    /** The month's documents, newest first. */
    data: SavedDocument[];
}

// Months follow the phone's clock, not UTC: a document scanned late on 31 December belongs to
// December even when it is already January in UTC.
const monthKeyOf = (date: Date): string =>
    `${String(date.getFullYear())}-${String(date.getMonth() + 1)}`;

const monthTitleOf = (date: Date): string =>
    date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** Groups documents, given newest first, by the month they were scanned in, newest month first. */
export const groupByMonth = (documents: SavedDocument[]): MonthSection[] => {
    const months = new Map<string, MonthSection>();
    for (const document of documents) {
        const scannedAt = new Date(document.scannedAt);
        const key = monthKeyOf(scannedAt);
        const month = months.get(key);
        if (month) {
            month.data.push(document);
        } else {
            months.set(key, { key, title: monthTitleOf(scannedAt), data: [document] });
        }
    }
    return [...months.values()];
};
