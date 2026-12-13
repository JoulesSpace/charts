import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = defineConfig([
  ...nextVitals,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    '.source/**',
    // the data grid from tablecn, kept as it ships (see NOTICE.md)
    'components/data-grid/**',
    'components/ui/faceted.tsx',
    'components/ui/sortable.tsx',
    'hooks/**',
    'lib/data-grid-*.ts',
  ]),
]);

export default eslintConfig;
