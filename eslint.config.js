const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier');
const tseslint = require('@typescript-eslint/eslint-plugin');
const legacyFilenamesPlugin = require('eslint-plugin-filenames');
const promisePlugin = require('eslint-plugin-promise');
const unicornPlugin = require('eslint-plugin-unicorn');

const TS_FILES = ['**/*.ts', '**/*.tsx'];
const TEST_FILES = ['**/*.test.ts', '**/*.test.tsx'];
const HOOK_FILES = ['**/use[A-Z]*.ts', '**/use[A-Z]*.tsx'];
// Expo Router fixes these file names (index, _layout, [id], +not-found), so naming rules skip them.
const ROUTE_FILES = ['src/app/**'];

// Exported functions in hook files must be hooks (useX) or components (PascalCase).
const HOOK_EXPORT_NAMING = { regex: '^(use[A-Z]|[A-Z])', match: true };

// airbnb's restricted globals (confusing-browser-globals). DOM globals are left to tsc:
// tsconfig.json drops the DOM lib.
const CONFUSING_BROWSER_GLOBALS = [
    'addEventListener',
    'blur',
    'close',
    'closed',
    'confirm',
    'defaultStatus',
    'defaultstatus',
    'event',
    'external',
    'find',
    'focus',
    'frameElement',
    'frames',
    'history',
    'innerHeight',
    'innerWidth',
    'length',
    'location',
    'locationbar',
    'menubar',
    'moveBy',
    'moveTo',
    'name',
    'onblur',
    'onerror',
    'onfocus',
    'onload',
    'onresize',
    'onunload',
    'open',
    'opener',
    'opera',
    'outerHeight',
    'outerWidth',
    'pageXOffset',
    'pageYOffset',
    'parent',
    'print',
    'removeEventListener',
    'resizeBy',
    'resizeTo',
    'screen',
    'screenLeft',
    'screenTop',
    'screenX',
    'screenY',
    'scroll',
    'scrollbars',
    'scrollBy',
    'scrollTo',
    'scrollX',
    'scrollY',
    'self',
    'status',
    'statusbar',
    'stop',
    'toolbar',
    'top',
];

// eslint-plugin-filenames predates ESLint 9: its rules are bare functions, which ESLint 9 treats
// as taking no options. Wrap each with validation off so the options below are accepted. It calls
// context.getFilename(), which ESLint 10 removes; move to eslint-plugin-check-file then.
const filenamesPlugin = {
    rules: Object.fromEntries(
        Object.entries(legacyFilenamesPlugin.rules).map(([name, create]) => [
            name,
            { meta: { schema: false }, create },
        ]),
    ),
};

module.exports = defineConfig([
    expoConfig,
    // Before prettier, which turns off unicorn's formatting rules (no-nested-ternary).
    unicornPlugin.configs['flat/recommended'],
    eslintConfigPrettier,
    {
        ignores: ['dist', '.expo', '.export-check', '.claude/worktrees'],
    },
    promisePlugin.configs['flat/recommended'],
    {
        rules: {
            'no-console': 'error',
            camelcase: [
                'error',
                {
                    properties: 'never',
                    ignoreDestructuring: true,
                    ignoreImports: true,
                    allow: ['^[a-zA-Z]+(_[a-zA-Z]+)+$'],
                },
            ],
            'no-underscore-dangle': ['error', { allow: ['_id', '_type', '__typename'] }],
            'no-void': ['error', { allowAsStatement: true }],
            'react/jsx-filename-extension': ['error', { extensions: ['.jsx', '.tsx'] }],
            'import/extensions': [
                'error',
                'ignorePackages',
                { js: 'never', jsx: 'never', ts: 'never', tsx: 'never' },
            ],
            // devDependencies are fine only in tests and tooling.
            'import/no-extraneous-dependencies': [
                'error',
                {
                    devDependencies: [...TEST_FILES, 'src/tests/**', '**/*.config.js'],
                    optionalDependencies: false,
                },
            ],
            'no-restricted-globals': [
                'error',
                {
                    name: 'isFinite',
                    message:
                        'Use Number.isFinite instead https://github.com/airbnb/javascript#standard-library--isfinite',
                },
                {
                    name: 'isNaN',
                    message:
                        'Use Number.isNaN instead https://github.com/airbnb/javascript#standard-library--isnan',
                },
                ...CONFUSING_BROWSER_GLOBALS,
            ],
            'promise/always-return': 'warn',
            'promise/catch-or-return': 'warn',
            'unicorn/filename-case': 'off',
            'unicorn/prevent-abbreviations': 'off',
            'unicorn/no-null': 'off',
            'unicorn/no-array-reduce': 'off',
            'unicorn/no-array-for-each': 'off',
            'unicorn/prefer-query-selector': 'off',
            'unicorn/prefer-dom-node-text-content': 'off',
            'unicorn/prefer-dom-node-append': 'off',
            'unicorn/prefer-dom-node-remove': 'off',
            'unicorn/no-useless-undefined': 'off',
            'unicorn/prefer-module': 'off',
            'unicorn/prefer-top-level-await': 'off',
            'unicorn/prefer-global-this': 'off',
            'unicorn/prefer-add-event-listener': 'off',
            'unicorn/prefer-ternary': 'off',
            'unicorn/prefer-export-from': 'off',
            // Hermes has no structuredClone.
            'unicorn/prefer-structured-clone': 'off',
        },
    },
    ...tseslint.configs['flat/strict-type-checked'].map(config => ({ ...config, files: TS_FILES })),
    {
        files: TS_FILES,
        languageOptions: { parserOptions: { projectService: true } },
        rules: {
            // Explicit type arguments are preferred for readability.
            '@typescript-eslint/no-unnecessary-type-arguments': 'off',
            '@typescript-eslint/no-use-before-define': ['error', { variables: false }],
            // The preset turns these off for TS, but tsc doesn't fail on unreachable code here.
            'no-unreachable': 'error',
            '@typescript-eslint/no-unused-expressions': [
                'error',
                {
                    allowShortCircuit: false,
                    allowTaggedTemplates: false,
                    allowTernary: false,
                    enforceForJSX: true,
                },
            ],
            'react/jsx-no-leaked-render': ['error', { validStrategies: ['coerce', 'ternary'] }],
            '@typescript-eslint/no-unnecessary-type-conversion': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-non-null-assertion': 'error',
            '@typescript-eslint/no-unnecessary-type-assertion': 'error',
            '@typescript-eslint/explicit-function-return-type': 'error',
            '@typescript-eslint/explicit-module-boundary-types': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/no-unsafe-assignment': 'error',
            '@typescript-eslint/no-unsafe-member-access': 'error',
            '@typescript-eslint/unbound-method': 'error',
            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
            ],
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'TSTypeAnnotation > TSUnknownKeyword',
                    message:
                        "Avoid 'unknown' type. Use specific types, generics, or union types instead.",
                },
            ],
        },
    },
    // File naming: PascalCase components, camelCase modules, useX hooks.
    { plugins: { filenames: filenamesPlugin } },
    {
        files: ['**/*.tsx'],
        ignores: [...TEST_FILES, ...ROUTE_FILES],
        rules: {
            'filenames/match-regex': ['error', '^[A-Z][A-Za-z0-9]+$', true],
            'filenames/match-exported': ['error', 'PascalCase', true],
        },
    },
    {
        files: ['**/*.js', '**/*.ts'],
        ignores: [
            '**/*.types.ts',
            '**/*.d.ts',
            '**/*.config.js',
            '**/*.config.ts',
            ...TEST_FILES,
            ...ROUTE_FILES,
        ],
        rules: { 'filenames/match-regex': ['error', '^[a-z][A-Za-z0-9]+$', true] },
    },
    {
        files: HOOK_FILES,
        ignores: TEST_FILES,
        rules: {
            'filenames/match-regex': ['error', '^use[A-Z][A-Za-z0-9]+$', true],
            'filenames/match-exported': ['error', 'camelCase', true],
        },
    },
    {
        files: ['**/hooks/**/*.ts', '**/hooks/**/*.tsx', ...HOOK_FILES],
        ignores: TEST_FILES,
        rules: {
            '@typescript-eslint/naming-convention': [
                'error',
                {
                    selector: 'variable',
                    modifiers: ['exported', 'const'],
                    types: ['function'],
                    format: ['camelCase', 'PascalCase'],
                    custom: HOOK_EXPORT_NAMING,
                },
                {
                    selector: 'function',
                    modifiers: ['exported'],
                    format: ['camelCase', 'PascalCase'],
                    custom: HOOK_EXPORT_NAMING,
                },
            ],
        },
    },
    {
        // Mocked functions don't rely on `this`.
        files: ['src/tests/**'],
        rules: { '@typescript-eslint/unbound-method': 'off' },
    },
]);
