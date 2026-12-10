import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// A titled card on a white background.
interface SectionProps {
    title: string;
    children: React.ReactNode;
}

export const Section = ({ title, children }: SectionProps): React.JSX.Element => (
    <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
            {title}
        </Text>
        {children}
    </View>
);

const styles = StyleSheet.create({
    section: {
        backgroundColor: colors.surface,
        borderRadius: 8,
        marginBottom: spacing.md,
        marginHorizontal: spacing.md,
        padding: spacing.md,
    },
    title: {
        color: colors.text,
        fontSize: typography.title,
        fontWeight: '600',
        marginBottom: spacing.md,
    },
});
