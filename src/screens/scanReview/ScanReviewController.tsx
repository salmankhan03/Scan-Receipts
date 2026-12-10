import React, { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { decodePagesParam } from '~/features/scanner/pagesParam';
import { ScanReviewView } from '~/screens/scanReview/ScanReviewView';
import { useScanReview } from '~/screens/scanReview/useScanReview';

// Review scan, opened with the scanned pages, or with an imported PDF and its pages drawn as
// images: reads their text, then saves the chosen document type, the pages, the PDF and the text on
// the phone.
export const ScanReviewController = (): React.JSX.Element => {
    const { pages, pdf } = useLocalSearchParams<{ pages?: string; pdf?: string }>();
    const pageUris = useMemo(() => decodePagesParam(pages), [pages]);
    const review = useScanReview(pageUris, pdf);
    return (
        <ScanReviewView
            documentType={review.documentType}
            isSaving={review.isSaving}
            ocrText={review.ocrText}
            onDiscard={review.discard}
            onSave={review.save}
            onSelectDocumentType={review.selectDocumentType}
            pageUris={pageUris}
            status={review.status}
        />
    );
};
