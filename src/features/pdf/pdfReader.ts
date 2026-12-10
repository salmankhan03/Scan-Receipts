import { requireNativeModule } from 'expo';

/** A piece of text printed on a PDF page, with the box around it in points from its top-left. */
export interface PdfTextBox {
    text: string;
    left: number;
    top: number;
    right: number;
    bottom: number;
}

interface PdfReaderModule {
    /** Draws every page as a JPEG in the folder and resolves the images' URIs, in page order. */
    renderPages: (pdfUri: string, folderUri: string) => Promise<string[]>;
    /**
     * The text stored in every page, in page order: empty for a page with none, like a scanned page.
     */
    readTextBoxes: (pdfUri: string) => Promise<PdfTextBox[][]>;
}

/** The app's own native module, in `modules/pdf-reader`. Rejects a PDF it can't open. */
export const PdfReader = requireNativeModule<PdfReaderModule>('PdfReader');
