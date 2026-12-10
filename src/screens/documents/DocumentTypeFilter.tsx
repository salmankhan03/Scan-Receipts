import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import locales from '~/locales/en/translation.json';
import { Chip } from '~/components/Chip';
import { DOCUMENT_TYPE_LABELS } from '~/features/documents/documentTypes';
import type { DocumentType } from '~/features/documents/documentTypes';
import { colors } from '~/theme/colors';
import { spacing } from '~/theme/theme';

// All, then each type there are saved documents of, scrolling sideways when they don't fit.
interface DocumentTypeFilterProps {
    types: DocumentType[];
    /** Null for All. */
    selectedType: DocumentType | null;
    onSelect: (type: DocumentType | null) => void;
}

export const DocumentTypeFilter = ({
    types,
    selectedType,
    onSelect,
}: DocumentTypeFilterProps): React.JSX.Element => (
    <ScrollView
        contentContainerStyle={styles.types}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filter}
    >
        <Chip
            isSelected={selectedType === null}
            label={locales.documents_allTypes}
            onPress={() => {
                onSelect(null);
            }}
        />
        {types.map(type => (
            <Chip
                isSelected={type === selectedType}
                key={type}
                label={DOCUMENT_TYPE_LABELS[type]}
                onPress={() => {
                    onSelect(type);
                }}
            />
        ))}
    </ScrollView>
);

const styles = StyleSheet.create({
    filter: {
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexGrow: 0,
    },
    types: {
        gap: spacing.sm,
        padding: spacing.md,
    },
});
