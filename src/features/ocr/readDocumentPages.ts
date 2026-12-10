import { recognizeText } from '@infinitered/react-native-mlkit-text-recognition';

import { buildTextRows } from '~/features/ocr/textRows';
import { readPdfText } from '~/features/pdf/readPdfText';

/**
 * Reads every page's text as printed rows. A page of a PDF is read from the text stored in it,
 * which is exact. Every other page (a scanned page, or a PDF page with no stored text, like a
 * scanned PDF) is read from its image with on-device text recognition, one page at a time:
 * recognition holds the full-size image in memory.
 */
export const readDocumentPages = async (
    pageUris: string[],
    pdfUri?: string,
): Promise<string[][]> => {
    const pdfText = pdfUri ? await readPdfText(pdfUri) : [];
    const pages: string[][] = [];
    for (const [index, pageUri] of pageUris.entries()) {
        const storedRows = buildTextRows(pdfText.at(index) ?? []);
        if (storedRows.length > 0) {
            pages.push(storedRows);
        } else {
            const result = await recognizeText(pageUri);
            pages.push(buildTextRows(result.blocks.flatMap(block => block.lines)));
        }
    }
    return pages;
};
