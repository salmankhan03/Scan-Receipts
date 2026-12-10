import React from 'react';

import { DocumentsView } from '~/screens/documents/DocumentsView';
import { useDocumentsList } from '~/screens/documents/useDocumentsList';

// Home: the documents saved on this phone, and the Scan and Import PDF buttons.
export const DocumentsController = (): React.JSX.Element => {
    const list = useDocumentsList();
    return (
        <DocumentsView
            documents={list.documents ?? []}
            isImporting={list.isImporting}
            isLoading={list.documents === null}
            isScanning={list.isScanning}
            onImportPdf={list.importPdf}
            onOpen={list.open}
            onScan={list.scan}
        />
    );
};
