import React from 'react';
import { ActivityIndicator, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import locales from '~/locales/en/translation.json';
import { AppButton } from '~/components/AppButton';
import type { SavedDocument } from '~/features/documents/documentSchema';
import type { DocumentType } from '~/features/documents/documentTypes';
import type { MonthSection } from '~/features/documents/groupByMonth';
import { DocumentRow } from '~/screens/documents/DocumentRow';
import { DocumentTypeFilter } from '~/screens/documents/DocumentTypeFilter';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// The documents saved on this phone under the month they were scanned in, with the type filter
// above them and the Import PDF and Scan buttons pinned below them.
interface DocumentsViewProps {
    months: MonthSection[];
    savedTypes: DocumentType[];
    selectedType: DocumentType | null;
    onSelectType: (type: DocumentType | null) => void;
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
    months,
    savedTypes,
    selectedType,
    onSelectType,
    isLoading,
    isScanning,
    isImporting,
    onScan,
    onImportPdf,
    onOpen,
}: DocumentsViewProps): React.JSX.Element => (
    <View style={styles.screen}>
        {savedTypes.length > 0 ? (
            <DocumentTypeFilter
                onSelect={onSelectType}
                selectedType={selectedType}
                types={savedTypes}
            />
        ) : null}
        {isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
            <SectionList<SavedDocument, MonthSection>
                ListEmptyComponent={EmptyList}
                contentContainerStyle={months.length === 0 ? styles.emptyContent : undefined}
                keyExtractor={document => document.id}
                renderItem={({ item }) => <DocumentRow document={item} onOpen={onOpen} />}
                renderSectionHeader={({ section }) => (
                    <Text accessibilityRole="header" style={styles.month}>
                        {section.title}
                    </Text>
                )}
                sections={months}
                stickySectionHeadersEnabled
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
    month: {
        backgroundColor: colors.background,
        color: colors.textMuted,
        fontSize: typography.caption,
        fontWeight: '600',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        textTransform: 'uppercase',
    },
    screen: {
        backgroundColor: colors.background,
        flex: 1,
    },
});
