import js from '@eslint/js';
import globals from 'globals';

// Los tres scripts se cargan como <script> clásicos en index.html y comparten el
// ámbito global, en este orden: script.js → editor.js → pr.js.
// ESLint analiza cada archivo por separado, así que aquí se declara qué nombres
// de nivel superior "exporta" cada script a los que vienen después.
const fromScript = [
    'DATA_KEY', 'QUOTE_CATEGORY_META', 'activeQuoteCategory', 'buildQuoteCategories',
    'checkedState', 'currentQuote', 'currentTab', 'currentRoutine', 'dataUpdatedAt',
    'GENDER_PALETTE', 'PALETTES', 'ROUTINE_IDS', 'ROUTINE_TEMPLATES', 'applyPalette',
    'migrateData', 'newRoutine', 'profile', 'toggleSidebar',
    'escapeHTML', 'getQuotesByCategory', 'loadUserState', 'quoteBags', 'quoteCategories',
    'quotes', 'renderQuote', 'renderTab', 'renderTabsNavigation', 'resetRoutine',
    'routines', 'saveUserState', 'splitAuthor', 'switchTab', 'syncQuoteCategoryUI',
    'updateProgress', 'updateSidebarUI',
];
const fromEditor = ['applySnap', 'dropRoutineExtras', 'persistAll', 'snap'];
const shared = names => Object.fromEntries(names.map(n => [n, 'writable']));

export default [
    { ignores: ['node_modules/', '.lighthouseci/'] },
    js.configs.recommended,
    {
        files: ['public/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: { ...globals.browser, google: 'readonly' },
        },
        rules: {
            // Las funciones de nivel superior se usan desde onclick="" o desde otros scripts.
            'no-unused-vars': ['error', { vars: 'local', caughtErrors: 'none' }],
            'no-redeclare': ['error', { builtinGlobals: false }],
        },
    },
    { files: ['public/editor.js'], languageOptions: { globals: shared(fromScript) } },
    { files: ['public/pr.js'], languageOptions: { globals: shared([...fromScript, ...fromEditor]) } },
    { files: ['eslint.config.js'], languageOptions: { sourceType: 'module', globals: globals.node } },
];
