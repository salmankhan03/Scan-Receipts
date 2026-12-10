import { useEffect, useState } from 'react';

import { getDocument } from '~/features/documents/documentStorage';
import type { SavedDocument } from '~/features/documents/documentSchema';

interface DocumentDetailsApi {
    /** Null while loading, and when the document isn't on this phone. */
    document: SavedDocument | null;
    isLoading: boolean;
}

// A saved document, read from the phone's storage.
export const useDocumentDetails = (id: string): DocumentDetailsApi => {
    const [loaded, setLoaded] = useState<{ id: string; document: SavedDocument | null } | null>(
        null,
    );

    useEffect(() => {
        const controller = new AbortController();
        void (async (): Promise<void> => {
            const document = await getDocument(id);
            if (!controller.signal.aborted) {
                setLoaded({ id, document });
            }
        })();
        return (): void => {
            controller.abort();
        };
    }, [id]);

    const isLoaded = loaded?.id === id;
    return { document: isLoaded ? loaded.document : null, isLoading: !isLoaded };
};
