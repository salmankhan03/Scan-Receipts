import React from 'react';

import { DocumentsView } from '~/screens/documents/DocumentsView';
import { useDocumentsList } from '~/screens/documents/useDocumentsList';

// Home: the documents saved on this phone by month and type, and the Scan and Import PDF buttons.
export const DocumentsController = (): React.JSX.Element => {
    const list = useDocumentsList();
    return (
        <DocumentsView
            isImporting={list.isImporting}
            isLoading={list.months === null}
            isScanning={list.isScanning}
            months={list.months ?? []}
            onImportPdf={list.importPdf}
            onOpen={list.open}
            onScan={list.scan}
            onSelectType={list.selectType}
            savedTypes={list.savedTypes}
            selectedType={list.selectedType}
        />
    );
};
