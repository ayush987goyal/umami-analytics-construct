const { awscdk, javascript } = require('projen');
const project = new awscdk.AwsCdkConstructLibrary({
  author: 'Ayush Goyal',
  authorAddress: 'ayush987goyal@gmail.com',
  cdkVersion: '2.170.0',
  defaultReleaseBranch: 'main',
  majorVersion: 2,
  packageManager: javascript.NodePackageManager.YARN_CLASSIC,
  projenUpgradeSecret: 'PROJEN_GITHUB_TOKEN',
  minNodeVersion: '20.0.0',
  workflowNodeVersion: '24.x',
  npmTrustedPublishing: true,
  jsiiVersion: '~6.0.0',
  typescriptVersion: '~6.0.0',
  jestOptions: {
    jestVersion: '^29',
  },

  name: 'umami-analytics-construct',
  description:
    'AWS CDK v2 construct to deploy Umami Analytics on AWS Fargate, RDS PostgreSQL, and CloudFront',
  repositoryUrl:
    'https://github.com/ayush987goyal/umami-analytics-construct.git',

  autoApproveOptions: {
    allowedUsernames: ['ayush987goyal'],
    secret: 'GITHUB_TOKEN',
  },
  autoApproveUpgrades: true,
});
project.synth();
