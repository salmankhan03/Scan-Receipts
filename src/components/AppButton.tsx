import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { colors } from '~/theme/colors';
import { spacing, typography } from '~/theme/theme';

// The app's button. `variant` picks the palette; `isLoading` swaps the label for a spinner and
// blocks presses.
export type AppButtonVariant = 'primary' | 'secondary';

interface AppButtonProps {
    label: string;
    onPress: () => void;
    variant?: AppButtonVariant;
    isLoading?: boolean;
    isDisabled?: boolean;
}

interface VariantStyle {
    background: string;
    text: string;
}

const VARIANT_STYLES: Record<AppButtonVariant, VariantStyle> = {
    primary: { background: colors.primary, text: colors.white },
    secondary: { background: colors.surface, text: colors.primary },
};

const DISABLED_OPACITY = 0.5;

export const AppButton = ({
    label,
    onPress,
    variant = 'primary',
    isLoading = false,
    isDisabled = false,
}: AppButtonProps): React.JSX.Element => {
    const variantStyle = VARIANT_STYLES[variant];
    const isBlocked = isDisabled || isLoading;
    return (
        // The label stays the accessible name while a spinner replaces the text.
        <TouchableOpacity
            accessibilityLabel={label}
            accessibilityRole="button"
            accessibilityState={{ disabled: isBlocked, busy: isLoading }}
            activeOpacity={0.7}
            disabled={isBlocked}
            onPress={onPress}
            style={[
                styles.button,
                {
                    backgroundColor: variantStyle.background,
                    opacity: isBlocked ? DISABLED_OPACITY : 1,
                },
            ]}
        >
            {isLoading ? (
                <ActivityIndicator color={variantStyle.text} />
            ) : (
                <Text style={[styles.label, { color: variantStyle.text }]}>{label}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        alignItems: 'center',
        borderColor: colors.primary,
        borderRadius: 8,
        borderWidth: 1,
        justifyContent: 'center',
        minHeight: 48,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    label: {
        fontSize: typography.body,
        fontWeight: '600',
    },
});
