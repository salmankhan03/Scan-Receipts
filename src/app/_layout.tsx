import React from 'react';
import { Stack } from 'expo-router';

import locales from '~/locales/en/translation.json';

const RootLayout = (): React.JSX.Element => (
    <Stack>
        <Stack.Screen name="index" options={{ title: locales.documents_title }} />
        <Stack.Screen name="review" options={{ title: locales.scanReview_title }} />
        <Stack.Screen name="documents/[id]" options={{ title: locales.documentDetails_title }} />
    </Stack>
);

export default RootLayout;
