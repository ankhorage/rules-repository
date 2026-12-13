import { REPOSITORY_RULE_IDS as rules } from './repositoryRuleIds.js';

const BUN_VERSION = '1.4.5';
const BUN_TYPES_VERSION = '1.4.5';

/*** Canonical repository metadata used by validators and managed-file renderers. */
export const REPOSITORY_RULE_METADATA = {
  changesets: {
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
  },
  cli: {
    commandsRoot: 'src/cli/commands',
    legacyRootFile: 'src/cli.ts',
    packageExport: './cli',
    sourceRoot: 'src/cli',
  },
  dependencies: {
    compatibilityPackagePrefix: '@ankh/',
    legacySourceMarker: 'ankhorage4',
    localProtocolPrefixes: ['file:', 'link:', 'workspace:', 'github:', 'git:', 'git+'],
  },
  metadata: {
    capability: 'repository.metadata-facts',
    enforcement: {
      defaultMode: 'report-only',
      doctorActivation: 'reserved-for-doctor-after-inventory',
    },
    profiles: {
      nonSource: { canonicalPath: 'metadata/repository.json' },
      source: { canonicalPath: 'src/metadata/repository.json' },
    },
  },
  atlasAudit: {
    artifactName: 'atlas-audit',
    artifactPath: 'src/atlas-audit.json',
    command:
      'cd src && bunx @ankhorage/atlas@0.14.1 --out atlas-audit.json --rule cyclic-dependencies=block',
    packageName: '@ankhorage/atlas',
    rule: 'cyclic-dependencies=block',
    toolVersion: '0.14.1',
  },
  publicPackage: {
    dependencyRules: {
      bunTypes: rules.dependencyBunTypes,
      changesets: rules.dependencyChangesets,
      devtools: rules.dependencyDevtools,
      nodeTypes: rules.dependencyNodeTypes,
      paradox: rules.dependencyParadox,
      typescript: rules.dependencyTypescript,
    },
    packageManager: {
      bunRuleId: rules.packageManagerBun,
      requiredRuleId: rules.packageManagerRequired,
    },
    packageType: { ruleId: rules.packageTypeModule, value: 'module' },
    privateDisallowedRuleId: rules.packagePrivate,
    publishAccess: { ruleId: rules.packagePublishPublic, value: 'public' },
    requiredFields: [
      { kind: 'non-empty-string', name: 'name', ruleId: rules.packageName },
      { kind: 'non-empty-string', name: 'version', ruleId: rules.packageVersion },
      { kind: 'non-empty-string', name: 'type', ruleId: rules.packageType },
      { kind: 'non-empty-string', name: 'description', ruleId: rules.packageDescription },
      { kind: 'record', name: 'repository', ruleId: rules.packageRepository },
      { kind: 'non-empty-string', name: 'homepage', ruleId: rules.packageHomepage },
      { kind: 'record', name: 'bugs', ruleId: rules.packageBugs },
      { kind: 'non-empty-string', name: 'license', ruleId: rules.packageLicense },
      { kind: 'string-array', name: 'keywords', ruleId: rules.packageKeywords },
      { kind: 'string-array', name: 'files', ruleId: rules.packageFiles },
      { kind: 'record', name: 'exports', ruleId: rules.packageExports },
      { kind: 'record', name: 'publishConfig', ruleId: rules.packagePublishConfig },
    ],
    requiredRepoPaths: [
      { kind: 'file', path: 'README.md', ruleId: rules.repoReadme },
      { kind: 'file', path: 'CHANGELOG.md', ruleId: rules.repoChangelog },
      { kind: 'file', path: 'LICENSE', ruleId: rules.repoLicense },
      { kind: 'directory', path: '.changeset', ruleId: rules.repoChangeset },
      { kind: 'directory', path: '.github/workflows', ruleId: rules.repoWorkflows },
    ],
    requiredScripts: [
      { name: 'build', ruleId: rules.scriptBuild },
      { name: 'typecheck', ruleId: rules.scriptTypecheck },
      { name: 'devtools:lint:check', ruleId: rules.scriptLint },
      { name: 'devtools:lint:apply', ruleId: rules.scriptLintFix },
      { name: 'devtools:format:apply', ruleId: rules.scriptFormat },
      { name: 'devtools:format:check', ruleId: rules.scriptFormatCheck },
      { name: 'test', ruleId: rules.scriptTest },
      { name: 'devtools:knip:check', ruleId: rules.scriptKnip },
      { name: 'docs', ruleId: rules.scriptDocs },
      { name: 'devtools:changeset:create', ruleId: rules.scriptChangeset },
      { name: 'devtools:changeset:status', ruleId: rules.scriptChangesetStatus },
      { name: 'devtools:changeset:version', ruleId: rules.scriptVersionPackages },
    ],
  },
  runtime: {
    bun: {
      packageManager: `bun@${BUN_VERSION}`,
      typesRange: `^${BUN_TYPES_VERSION}`,
      version: BUN_VERSION,
      workflowTargets: [
        { path: '.github/workflows/ci.yml', ruleId: rules.ciBun },
        { path: '.github/workflows/release.yml', ruleId: rules.releaseBun },
      ],
    },
    node: {
      engineRange: '24.x',
      major: 24,
      setupVersion: '24',
    },
  },
  source: {
    catchAllDirectories: ['common', 'helpers', 'shared'],
  },
} as const;
