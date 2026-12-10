import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import locales from '~/locales/en/translation.json';
import { Chip } from '~/components/Chip';
import { Section } from '~/components/Section';
import { DOCUMENT_TYPES, DOCUMENT_TYPE_LABELS } from '~/features/documents/documentTypes';
import type { DocumentType } from '~/features/documents/documentTypes';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// Every document type to choose from; the document can't be saved until one is chosen.
interface DocumentTypePickerProps {
    selectedType: DocumentType | null;
    onSelect: (type: DocumentType) => void;
}

export const DocumentTypePicker = ({
    selectedType,
    onSelect,
}: DocumentTypePickerProps): React.JSX.Element => (
    <Section title={locales.scanReview_documentType}>
        <View style={styles.types}>
            {DOCUMENT_TYPES.map(type => (
                <Chip
                    isSelected={type === selectedType}
                    key={type}
                    label={DOCUMENT_TYPE_LABELS[type]}
                    onPress={() => {
                        onSelect(type);
                    }}
                />
            ))}
        </View>
        {selectedType === null ? (
            <Text style={styles.hint}>{locales.scanReview_chooseType}</Text>
        ) : null}
    </Section>
);

const styles = StyleSheet.create({
    hint: {
        color: colors.textMuted,
        fontSize: typography.caption,
        marginTop: spacing.md,
    },
    types: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
});
