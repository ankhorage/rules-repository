import { describe, expect, test } from 'bun:test';

import { evaluateRepository, REPOSITORY_RULE_METADATA } from './index.js';
import type { RepositoryRuleContext } from './types/repository.js';

describe('repository rules', () => {
  test('publishes the canonical runtime and tooling contract', assertRuntimeContract);

  test(
    'publishes the canonical Devtools Changesets script contract',
    assertChangesetsScriptContract,
  );

  test('publishes the canonical Devtools required-script contract', assertRequiredScriptContract);

  test('publishes the Atlas cyclic-dependency audit contract', assertAtlasAuditContract);

  test('accepts a canonical public package repository', () => {
    const result = evaluateRepository(createCanonicalContext());
    expect(result.diagnostics).toEqual([]);
    expect(result.findings).toEqual([]);
    expect(result.results.every(({ status }) => status === 'PASS')).toBe(true);
  });

  test('accepts compatible non-downgraded Bun types declarations', assertCompatibleBunTypes);

  test('rejects unsupported Bun types declarations', assertUnsupportedBunTypes);

  test('reports incomplete results when repository facts are unavailable', assertMissingFacts);

  test('reports escaped relative imports through the repository-boundary rule', () => {
    const context = createCanonicalContext();
    const result = evaluateRepository({
      ...context,
      imports: [
        {
          escapesRepositoryRoot: true,
          path: 'src/domain/value.ts',
          specifier: '../../../sibling/value',
        },
      ],
    });
    expect(result.findings.map(({ ruleId }) => ruleId)).toContain(
      'package.imports.outside-root.disallowed',
    );
  });

  test('reports repository and package violations as generic Rules findings', () => {
    const context = createCanonicalContext();
    const result = evaluateRepository({
      ...context,
      imports: [{ path: 'src/index.ts', specifier: '@ankh/legacy' }],
      packageJson: {
        ...context.packageJson,
        packageManager: 'npm@11',
      },
    });
    const ids = result.findings.map(({ ruleId }) => ruleId);
    expect(ids).toContain('package.json.package-manager.policy');
    expect(ids).toContain('package.imports.ankh-workspace-alias.disallowed');
  });
});

/*** Verify the exact canonical Bun types range remains compatible. */
function assertCompatibleBunTypes(): void {
  for (const typesRange of ['^1.4.5']) {
    const result = evaluateRepository(contextWithBunTypesRange(typesRange));
    expect(result.findings.map(({ ruleId }) => ruleId)).not.toContain(
      'package.dependencies.types-bun.policy',
    );
  }
}

/*** Verify the published runtime facts remain self-consistent. */
function assertRuntimeContract(): void {
  const { packageManager, typesRange, version } = REPOSITORY_RULE_METADATA.runtime.bun;
  expect(packageManager).toBe(`bun@${version}`);
  expect(typesRange).toMatch(/^\^\d+\.\d+\.\d+$/u);
  expect(REPOSITORY_RULE_METADATA.runtime.node.major).toBe(24);
}

/*** Verify noncanonical, obsolete, incompatible, and non-caret ranges remain invalid. */
function assertUnsupportedBunTypes(): void {
  for (const typesRange of ['^1.4.02', '^1.4.1', '^1.4.2', '^1.5.0', '~1.4.5']) {
    const result = evaluateRepository(contextWithBunTypesRange(typesRange));
    expect(result.findings.map(({ ruleId }) => ruleId)).toContain(
      'package.dependencies.types-bun.policy',
    );
  }
}

/*** Verify that generated consumers receive only the canonical Atlas audit metadata. */
function assertAtlasAuditContract(): void {
  expect(REPOSITORY_RULE_METADATA.atlasAudit).toEqual({
    artifactName: 'atlas-audit',
    artifactPath: 'src/atlas-audit.json',
    command:
      'cd src && bunx @ankhorage/atlas@0.14.1 --out atlas-audit.json --rule cyclic-dependencies=block',
    packageName: '@ankhorage/atlas',
    rule: 'cyclic-dependencies=block',
    toolVersion: '0.14.1',
  });
  expect('pkgvizAudit' in REPOSITORY_RULE_METADATA).toBe(false);
}

/*** Verify the canonical Changesets delegates and generated workflow commands. */
function assertChangesetsScriptContract(): void {
  expect(REPOSITORY_RULE_METADATA.changesets).toEqual({
    binaryName: 'ankhorage-changeset',
    ownerPackageScripts: {
      'devtools:changeset:create': 'bun src/cli/bin/changeset.ts',
      'devtools:changeset:status': 'bun src/cli/bin/changeset.ts status --since=origin/main',
      'devtools:changeset:version': 'bun src/cli/bin/changeset.ts version',
    },
    packageName: '@changesets/cli',
    packageScripts: {
      'devtools:changeset:create': 'ankh devtools changeset create',
      'devtools:changeset:status': 'ankh devtools changeset status',
      'devtools:changeset:version': 'ankh devtools changeset version',
    },
    workflowCommands: {
      publish: 'ankh devtools changeset publish',
      status: 'bun run devtools:changeset:status',
      version: 'bun run devtools:changeset:version',
    },
  });
  assertRequiredChangesetsScripts();
}

/*** Verify public packages require every canonical Devtools Changesets script. */
function assertRequiredChangesetsScripts(): void {
  const { requiredScripts } = REPOSITORY_RULE_METADATA.publicPackage;
  expect(requiredScripts).toContainEqual({
    name: 'devtools:changeset:create',
    ruleId: 'package.scripts.changeset.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:changeset:status',
    ruleId: 'package.scripts.changeset-status.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:changeset:version',
    ruleId: 'package.scripts.version-packages.required',
  });
}

/*** Verify renamed Devtools scripts retain their established rule identities. */
function assertRequiredScriptContract(): void {
  const { requiredScripts } = REPOSITORY_RULE_METADATA.publicPackage;
  expect(requiredScripts).toContainEqual({
    name: 'devtools:lint:check',
    ruleId: 'package.scripts.lint.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:lint:apply',
    ruleId: 'package.scripts.lint-fix.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:format:apply',
    ruleId: 'package.scripts.format.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:format:check',
    ruleId: 'package.scripts.format-check.required',
  });
  expect(requiredScripts).toContainEqual({
    name: 'devtools:knip:check',
    ruleId: 'package.scripts.knip.required',
  });
}

/*** Verify the generic evaluator fails closed without repository facts. */
function assertMissingFacts(): void {
  const result = evaluateRepository(createCanonicalContext(), { capabilities: [] });

  expect(result.findings).toEqual([]);
  expect(result.results.every(({ status }) => status === 'INCOMPLETE')).toBe(true);
  expect(result.diagnostics.some(({ code }) => code === 'missing-capability')).toBe(true);
}

/*** Build one canonical package and repository fact fixture. */
function createCanonicalContext(): RepositoryRuleContext {
  return {
    cliCommands: [],
    imports: [],
    packageJson: {
      dependencies: canonicalDependencies(),
      exports: [],
      fields: canonicalFields(),
      packageManager: REPOSITORY_RULE_METADATA.runtime.bun.packageManager,
      scripts: canonicalScripts(),
    },
    paths: REPOSITORY_RULE_METADATA.publicPackage.requiredRepoPaths.map(({ path, kind }) => ({
      kind,
      path,
    })),
    workflowBunVersions: {
      '.github/workflows/ci.yml': REPOSITORY_RULE_METADATA.runtime.bun.version,
      '.github/workflows/release.yml': REPOSITORY_RULE_METADATA.runtime.bun.version,
    },
  };
}

/*** Build canonical facts with one explicit @types/bun declaration. */
function contextWithBunTypesRange(typesRange: string): RepositoryRuleContext {
  const context = createCanonicalContext();
  return {
    ...context,
    packageJson: {
      ...context.packageJson,
      dependencies: context.packageJson.dependencies.map((dependency) =>
        dependency.name === '@types/bun' ? { ...dependency, value: typesRange } : dependency,
      ),
    },
  };
}

/*** Build canonical direct dependency facts. */
function canonicalDependencies(): RepositoryRuleContext['packageJson']['dependencies'] {
  return [
    { name: '@ankhorage/devtools', section: 'devDependencies', value: '^2.0.13' },
    { name: '@ankhorage/paradox', section: 'devDependencies', value: '^0.2.6' },
    {
      name: '@types/bun',
      section: 'devDependencies',
      value: REPOSITORY_RULE_METADATA.runtime.bun.typesRange,
    },
    { name: '@types/node', section: 'devDependencies', value: '^26.6.2' },
    { name: 'typescript', section: 'devDependencies', value: '~6.0.3' },
  ];
}

/*** Build canonical required package fields. */
function canonicalFields(): RepositoryRuleContext['packageJson']['fields'] {
  return {
    bugs: { url: 'https://example.com/issues' },
    description: 'Example package',
    exports: { '.': './dist/index.js' },
    files: ['dist'],
    homepage: 'https://example.com',
    keywords: ['ankhorage'],
    license: 'MIT',
    name: '@ankhorage/example',
    publishConfig: { access: 'public' },
    publishConfigAccess: 'public',
    repository: { type: 'git', url: 'https://example.com/repo.git' },
    type: 'module',
    version: '1.0.0',
  };
}

/*** Build canonical required package scripts. */
function canonicalScripts(): Readonly<Record<string, string>> {
  return Object.fromEntries(
    REPOSITORY_RULE_METADATA.publicPackage.requiredScripts.map(({ name }) => [name, 'run ' + name]),
  );
}
