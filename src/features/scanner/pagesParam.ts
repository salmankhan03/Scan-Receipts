import { z } from 'zod';

// The pages, scanned or drawn from a PDF, travel to the review screen as one route param: a JSON
// list of image URIs.
const pageUrisSchema = z.array(z.string().min(1)).min(1);

export const encodePagesParam = (pageUris: string[]): string => JSON.stringify(pageUris);

/** The page URIs in the param; empty when it is missing or isn't a list of URIs. */
export const decodePagesParam = (param: string | undefined): string[] => {
    if (!param) {
        return [];
    }
    try {
        const parsed = pageUrisSchema.safeParse(JSON.parse(param));
        return parsed.success ? parsed.data : [];
    } catch {
        return [];
    }
};
