import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import locales from '~/locales/en/translation.json';
import { AppButton } from '~/components/AppButton';
import { PagePreview } from '~/components/PagePreview';
import { RecognizedText } from '~/components/RecognizedText';
import type { DocumentType } from '~/features/documents/documentTypes';
import { DocumentTypePicker } from '~/screens/scanReview/DocumentTypePicker';
import type { ReviewStatus } from '~/screens/scanReview/useScanReview';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// The scanned pages, their document type to choose and the text read from them, with Save to phone
// and Discard.
interface ScanReviewViewProps {
    pageUris: string[];
    status: ReviewStatus;
    ocrText: string;
    documentType: DocumentType | null;
    isSaving: boolean;
    onSelectDocumentType: (type: DocumentType) => void;
    onSave: () => void;
    onDiscard: () => void;
}

const ReadingText = (): React.JSX.Element => (
    <View style={styles.reading}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.muted}>{locales.scanReview_reading}</Text>
    </View>
);

export const ScanReviewView = ({
    pageUris,
    status,
    ocrText,
    documentType,
    isSaving,
    onSelectDocumentType,
    onSave,
    onDiscard,
}: ScanReviewViewProps): React.JSX.Element => {
    if (pageUris.length === 0) {
        return (
            <View style={styles.screen}>
                <Text style={styles.notice}>{locales.scanReview_noPages}</Text>
            </View>
        );
    }

    return (
        <View style={styles.screen}>
            <ScrollView>
                <PagePreview pageUris={pageUris} />
                <DocumentTypePicker onSelect={onSelectDocumentType} selectedType={documentType} />
                {status === 'reading' ? <ReadingText /> : null}
                {status === 'readFailed' ? (
                    <Text style={styles.notice}>{locales.scanReview_readFailed}</Text>
                ) : null}
                {status === 'ready' ? <RecognizedText text={ocrText} /> : null}
            </ScrollView>
            <SafeAreaView edges={['bottom']} style={styles.actions}>
                <View style={styles.action}>
                    <AppButton
                        isDisabled={isSaving}
                        label={locales.scanReview_discard}
                        onPress={onDiscard}
                        variant="secondary"
                    />
                </View>
                <View style={styles.action}>
                    <AppButton
                        isDisabled={status === 'reading' || documentType === null}
                        isLoading={isSaving}
                        label={locales.scanReview_save}
                        onPress={onSave}
                    />
                </View>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    action: {
        flex: 1,
    },
    actions: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingTop: spacing.md,
    },
    muted: {
        color: colors.textMuted,
        fontSize: typography.body,
    },
    notice: {
        backgroundColor: colors.warningBackground,
        borderRadius: 8,
        color: colors.warning,
        fontSize: typography.body,
        margin: spacing.md,
        marginTop: 0,
        padding: spacing.md,
    },
    reading: {
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.xl,
    },
    screen: {
        backgroundColor: colors.background,
        flex: 1,
    },
});
