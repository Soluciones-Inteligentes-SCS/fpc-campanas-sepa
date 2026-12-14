import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Pantallas y piezas que comparten ayudantes con otras pantallas (filtros,
    // plantillas, embudo). Solo afecta la recarga en caliente durante el desarrollo.
    files: ['src/pages/**/*.tsx', 'src/components/{embudo,establecimiento-picker,filtros}.tsx'],
    rules: { 'react-refresh/only-export-components': 'warn' },
  },
])
