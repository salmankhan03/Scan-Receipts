import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';

import locales from '~/locales/en/translation.json';
import { colors } from '~/theme/colors';
import { spacing } from '~/theme/theme';

// A document's scanned pages side by side, scrolling sideways when there are several.
interface PagePreviewProps {
    pageUris: string[];
}

export const PagePreview = ({ pageUris }: PagePreviewProps): React.JSX.Element => (
    <ScrollView
        contentContainerStyle={styles.pages}
        horizontal
        showsHorizontalScrollIndicator={false}
    >
        {pageUris.map((pageUri, index) => (
            <Image
                accessibilityLabel={locales.pagePreview_a11y_page.replace('{page}', String(index + 1))}
                contentFit="contain"
                key={pageUri}
                source={{ uri: pageUri }}
                style={styles.page}
            />
        ))}
    </ScrollView>
);

const styles = StyleSheet.create({
    page: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: 8,
        borderWidth: StyleSheet.hairlineWidth,
        height: 280,
        width: 200,
    },
    pages: {
        gap: spacing.sm,
        padding: spacing.md,
    },
});
