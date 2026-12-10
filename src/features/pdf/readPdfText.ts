import type { TextLineBox } from '~/features/ocr/textRows';
import { PdfReader } from '~/features/pdf/pdfReader';

/**
 * The text stored in each page of the PDF, in page order: empty for a page with none, like a
 * scanned page. Every page is empty when the PDF's text can't be read, so its pages are read from
 * their images instead.
 */
export const readPdfText = async (pdfUri: string): Promise<TextLineBox[][]> => {
    try {
        const pages = await PdfReader.readTextBoxes(pdfUri);
        return pages.map(boxes =>
            boxes.map(({ text, left, top, right, bottom }) => ({
                text,
                frame: { left, top, right, bottom },
            })),
        );
    } catch {
        return [];
    }
};
