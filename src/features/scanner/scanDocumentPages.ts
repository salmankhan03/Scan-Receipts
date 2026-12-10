import DocumentScanner, {
    ResponseType,
    ScanDocumentResponseStatus,
} from 'react-native-document-scanner-plugin';

/**
 * Opens the phone's document scanner (VisionKit on iOS, ML Kit on Android), which finds the
 * document's edges, crops it, corrects its perspective and can capture several pages. Resolves
 * the scanned page images' URIs, or null when the user closes the scanner.
 */
export const scanDocumentPages = async (): Promise<string[] | null> => {
    const { status, scannedImages } = await DocumentScanner.scanDocument({
        responseType: ResponseType.ImageFilePath,
    });
    if (status !== ScanDocumentResponseStatus.Success || !scannedImages?.length) {
        return null;
    }
    return scannedImages;
};
