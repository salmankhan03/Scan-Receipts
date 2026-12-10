# Smart Expense Manager

An [Expo](https://expo.dev) app for Android and iOS that scans receipts and invoices, or imports
them as PDFs, reads their text on the phone and saves the pages and text on the phone, listed by
the month they were scanned in and filtered by document type.

## Get started

1. Install dependencies

   ```bash
   bun install
   ```

2. Build and run the app on an Android emulator or device (or `bun run ios`)

   ```bash
   bun run android
   ```

   The app uses native code (the document scanner, on-device text recognition and the PDF reader
   in `modules/pdf-reader`), so it runs in a
   [development build](https://docs.expo.dev/develop/development-builds/introduction/), not in
   Expo Go. Rebuild after changing native dependencies or config plugins; for JavaScript changes,
   `bun start` and reopen the installed app.

Screens live in `src/app`, which uses [file-based routing](https://docs.expo.dev/router/introduction).

## Checks

```bash
bun run typecheck     # TypeScript
bun run lintCheck     # ESLint, zero warnings allowed
bun run test          # Jest + React Native Testing Library (tests live in src/tests)
bun run export:check  # bundles iOS + Android to catch dependencies that fail to bundle natively
```
