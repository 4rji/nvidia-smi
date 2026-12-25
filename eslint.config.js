import js from '@eslint/js'
import globals from 'globals'

export default [
  { ignores: ['dist', 'release', 'src-tauri', '.claude'] },
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['test/**/*.js'], languageOptions: { globals: globals.node } },
]
