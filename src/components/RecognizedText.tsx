import React from 'react';
import { StyleSheet, Text } from 'react-native';

import locales from '~/locales/en/translation.json';
import { Section } from '~/components/Section';
import { colors } from '~/theme/colors';
import { typography } from '~/theme/theme';

// The text read from a document's pages, which can be selected and copied.
interface RecognizedTextProps {
    text: string;
}

export const RecognizedText = ({ text }: RecognizedTextProps): React.JSX.Element => (
    <Section title={locales.recognizedText_title}>
        {text.trim() === '' ? (
            <Text style={styles.empty}>{locales.recognizedText_empty}</Text>
        ) : (
            <Text selectable style={styles.text}>
                {text}
            </Text>
        )}
    </Section>
);

const styles = StyleSheet.create({
    empty: {
        color: colors.textMuted,
        fontSize: typography.body,
        fontStyle: 'italic',
    },
    text: {
        color: colors.text,
        fontSize: typography.body,
        lineHeight: 22,
    },
});
