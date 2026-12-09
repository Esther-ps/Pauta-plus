/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-isolated',
      severity: 'error',
      from: { path: '^src/domain' },
      to: {
        path: '^src/(presentation|application|infrastructure|platform)',
      },
    },
    {
      name: 'application-layers',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: '^src/(presentation|infrastructure|platform)' },
    },
    {
      name: 'presentation-layers',
      severity: 'error',
      from: { path: '^src/presentation' },
      to: { path: '^src/(domain|infrastructure|platform)' },
    },
    {
      name: 'infrastructure-layers',
      severity: 'error',
      from: { path: '^src/infrastructure' },
      to: { path: '^src/presentation' },
    },
    {
      name: 'platform-isolated',
      severity: 'error',
      from: { path: '^src/platform' },
      to: {
        path: '^src/(domain|application|presentation|infrastructure)',
      },
    },
    {
      name: 'shared-isolated',
      severity: 'error',
      from: { path: '^src/shared' },
      to: { path: '^src/(domain|application|presentation|infrastructure|platform)' },
    },
  ],
  options: {
    doNotFollow: {
      path: '\\.test\\.(ts|tsx)$',
    },
    tsPreCompilationDeps: false,
    exclude: 'node_modules',
  },
};