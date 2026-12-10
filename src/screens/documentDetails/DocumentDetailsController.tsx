import React from 'react';
import { useLocalSearchParams } from 'expo-router';

import { DocumentDetailsView } from '~/screens/documentDetails/DocumentDetailsView';
import { useDocumentDetails } from '~/screens/documentDetails/useDocumentDetails';

// A saved document, opened from the documents list.
export const DocumentDetailsController = (): React.JSX.Element => {
    const { id } = useLocalSearchParams<{ id: string }>();
    const details = useDocumentDetails(id);
    return <DocumentDetailsView document={details.document} isLoading={details.isLoading} />;
};
