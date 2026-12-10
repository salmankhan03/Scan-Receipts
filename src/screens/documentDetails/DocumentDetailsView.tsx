import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import locales from '~/locales/en/translation.json';
import { PagePreview } from '~/components/PagePreview';
import { RecognizedText } from '~/components/RecognizedText';
import type { SavedDocument } from '~/features/documents/documentSchema';
import { DOCUMENT_TYPE_LABELS } from '~/features/documents/documentTypes';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// A document saved on this phone: its original pages, its type, when it was scanned and the text
// read from it.
interface DocumentDetailsViewProps {
    document: SavedDocument | null;
    isLoading: boolean;
}

export const DocumentDetailsView = ({
    document,
    isLoading,
}: DocumentDetailsViewProps): React.JSX.Element => {
    if (isLoading) {
        return <ActivityIndicator color={colors.primary} style={styles.screen} />;
    }
    if (!document) {
        return (
            <View style={styles.screen}>
                <Text style={styles.notice}>{locales.documentDetails_notFound}</Text>
            </View>
        );
    }
    return (
        <ScrollView style={styles.screen}>
            <PagePreview pageUris={document.pageUris} />
            <Text style={styles.documentType}>{DOCUMENT_TYPE_LABELS[document.documentType]}</Text>
            <Text style={styles.scannedAt}>
                {locales.documentDetails_scannedAt.replace(
                    '{date}',
                    new Date(document.scannedAt).toLocaleString(),
                )}
            </Text>
            <RecognizedText text={document.ocrText} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    documentType: {
        color: colors.text,
        fontSize: typography.body,
        fontWeight: '600',
        marginHorizontal: spacing.md,
    },
    notice: {
        color: colors.textMuted,
        fontSize: typography.body,
        padding: spacing.xl,
        textAlign: 'center',
    },
    scannedAt: {
        color: colors.textMuted,
        fontSize: typography.caption,
        marginBottom: spacing.md,
        marginHorizontal: spacing.md,
    },
    screen: {
        backgroundColor: colors.background,
        flex: 1,
    },
});
