import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';

import locales from '~/locales/en/translation.json';
import type { SavedDocument } from '~/features/documents/documentSchema';
import { DOCUMENT_TYPE_LABELS } from '~/features/documents/documentTypes';
import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// One saved document: its first page, the first line of text read from it (usually the store's
// name), its type and the day it was scanned.
interface DocumentRowProps {
    document: SavedDocument;
    onOpen: (id: string) => void;
}

const titleOf = (document: SavedDocument): string =>
    document.ocrText
        .split('\n')
        .map(line => line.trim())
        .find(line => line !== '') ?? locales.documents_untitled;

export const DocumentRow = ({ document, onOpen }: DocumentRowProps): React.JSX.Element => {
    const title = titleOf(document);
    const type = DOCUMENT_TYPE_LABELS[document.documentType];
    const date = new Date(document.scannedAt).toLocaleDateString();
    return (
        <TouchableOpacity
            accessibilityLabel={`${title}, ${type}, ${date}`}
            accessibilityRole="button"
            onPress={() => {
                onOpen(document.id);
            }}
            style={styles.row}
        >
            <Image
                contentFit="cover"
                source={{ uri: document.pageUris[0] }}
                style={styles.thumbnail}
            />
            <View style={styles.text}>
                <Text numberOfLines={1} style={styles.title}>
                    {title}
                </Text>
                <Text style={styles.details}>{`${type} · ${date}`}</Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    details: {
        color: colors.textMuted,
        fontSize: typography.caption,
        marginTop: 2,
    },
    row: {
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        gap: spacing.md,
        padding: spacing.md,
    },
    text: {
        flex: 1,
    },
    thumbnail: {
        backgroundColor: colors.background,
        borderRadius: 4,
        height: 56,
        width: 44,
    },
    title: {
        color: colors.text,
        fontSize: typography.body,
        fontWeight: '600',
    },
});
