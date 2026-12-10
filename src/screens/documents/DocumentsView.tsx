import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import locales from '~/locales/en/translation.json';
import { AppButton } from '~/components/AppButton';
import type { SavedDocument } from '~/features/documents/documentSchema';
import { DocumentRow } from '~/screens/documents/DocumentRow';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// The documents saved on this phone, with the Import PDF and Scan buttons pinned below them.
interface DocumentsViewProps {
    documents: SavedDocument[];
    isLoading: boolean;
    isScanning: boolean;
    isImporting: boolean;
    onScan: () => void;
    onImportPdf: () => void;
    onOpen: (id: string) => void;
}

const EmptyList = (): React.JSX.Element => (
    <View style={styles.empty}>
        <Text style={styles.emptyTitle}>{locales.documents_emptyTitle}</Text>
        <Text style={styles.emptyText}>{locales.documents_emptyText}</Text>
    </View>
);

export const DocumentsView = ({
    documents,
    isLoading,
    isScanning,
    isImporting,
    onScan,
    onImportPdf,
    onOpen,
}: DocumentsViewProps): React.JSX.Element => (
    <View style={styles.screen}>
        {isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
            <FlatList
                ListEmptyComponent={EmptyList}
                contentContainerStyle={documents.length === 0 ? styles.emptyContent : undefined}
                data={documents}
                keyExtractor={document => document.id}
                renderItem={({ item }) => <DocumentRow document={item} onOpen={onOpen} />}
            />
        )}
        <SafeAreaView edges={['bottom']} style={styles.actions}>
            <View style={styles.action}>
                <AppButton
                    isDisabled={isScanning}
                    isLoading={isImporting}
                    label={locales.documents_importPdf}
                    onPress={onImportPdf}
                    variant="secondary"
                />
            </View>
            <View style={styles.action}>
                <AppButton
                    isDisabled={isImporting}
                    isLoading={isScanning}
                    label={locales.documents_scan}
                    onPress={onScan}
                />
            </View>
        </SafeAreaView>
    </View>
);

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
    empty: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
    },
    emptyContent: {
        flexGrow: 1,
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: typography.body,
        marginTop: spacing.sm,
        textAlign: 'center',
    },
    emptyTitle: {
        color: colors.text,
        fontSize: typography.title,
        fontWeight: '600',
        textAlign: 'center',
    },
    loading: {
        flex: 1,
    },
    screen: {
        backgroundColor: colors.background,
        flex: 1,
    },
});
