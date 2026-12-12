import { expect, test } from 'bun:test';

import { decodeRepositoryMetadata } from './index.js';

test('decodes independently declared native and web build targets', () => {
  const document = {
    ...metadata(),
    build: {
      targets: {
        native: {
          builder: { script: 'build' },
          entry: '.',
          framework: 'react-native',
          language: 'typescript',
          outDir: 'dist',
          platforms: ['ios', 'android', 'web'],
          sources: { include: ['src/**/*.ts', 'src/**/*.tsx'] },
        },
        web: {
          builder: { script: 'build' },
          entry: './web/*',
          framework: 'react',
          language: 'typescript',
          outDir: 'web-dist',
          platforms: ['web'],
          sources: { include: ['src/features/**/public.ts', 'src/authoring.browser.ts'] },
        },
      },
    },
  };
  expect(decodeRepositoryMetadata(document)).toEqual({ document, ok: true });
});

test('decodes source compilation with a repository-owned source compiler reference', () => {
  const document = {
    ...metadata(),
    build: {
      targets: {
        web: {
          builder: { script: 'build:web' },
          compilation: 'source' as const,
          entry: './web',
          framework: 'react',
          language: 'typescript',
          outDir: 'web-dist',
          platforms: ['web'],
          sourceCompiler: { config: 'tsconfig.source.web.json' },
          sources: { entries: ['src/web.ts'] },
        },
      },
    },
  };
  expect(decodeRepositoryMetadata(document)).toEqual({ document, ok: true });
});

test('rejects invalid compilation and malformed source compiler references', () => {
  const target = {
    entry: './web',
    framework: 'react',
    language: 'typescript',
    outDir: 'web-dist',
    platforms: ['web'],
  };
  const result = decodeRepositoryMetadata({
    ...metadata(),
    build: {
      targets: {
        a: { ...target, compilation: 'watch' },
        b: { ...target, sourceCompiler: { config: 'x.json', extra: true } },
        c: { ...target, sourceCompiler: {} },
      },
    },
  });
  expect(result.ok).toBe(false);
  expect(result.ok ? [] : result.diagnostics.map((entry) => entry.path)).toEqual([
    '#/build/targets/a/compilation',
    '#/build/targets/b/sourceCompiler/extra',
    '#/build/targets/c/sourceCompiler/config',
  ]);
});

test('rejects unsupported build target members', () => {
  expect(
    decodeRepositoryMetadata({
      ...metadata(),
      build: {
        targets: {
          web: {
            entry: './web',
            framework: 'react',
            language: 'typescript',
            outDir: 'web-dist',
            platforms: ['web'],
            unsupported: true,
          },
        },
      },
    }),
  ).toEqual({
    diagnostics: [
      {
        code: 'unexpected-property',
        message: 'Property is not supported by RepositoryMetadata v1.',
        path: '#/build/targets/web/unsupported',
      },
    ],
    ok: false,
  });
});

function metadata() {
  return {
    kind: 'library' as const,
    purpose: 'Validate repository metadata.',
    schemaVersion: 1 as const,
    summary: 'Valid metadata.',
    title: 'Repository metadata',
  };
}
