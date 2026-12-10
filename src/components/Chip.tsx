import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// One choice in a row of choices; the chosen one is filled in.
interface ChipProps {
    label: string;
    isSelected: boolean;
    onPress: () => void;
}

export const Chip = ({ label, isSelected, onPress }: ChipProps): React.JSX.Element => (
    <TouchableOpacity
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        activeOpacity={0.7}
        onPress={onPress}
        style={[styles.chip, isSelected ? styles.chipSelected : null]}
    >
        <Text style={[styles.label, isSelected ? styles.labelSelected : null]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    chip: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: 16,
        borderWidth: 1,
        justifyContent: 'center',
        minHeight: 32,
        paddingHorizontal: spacing.md,
    },
    chipSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    label: {
        color: colors.text,
        fontSize: typography.caption,
        fontWeight: '600',
    },
    labelSelected: {
        color: colors.white,
    },
});
