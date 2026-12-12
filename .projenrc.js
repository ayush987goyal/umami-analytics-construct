const { awscdk, github, javascript } = require('projen');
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

  depsUpgradeOptions: {
    workflowOptions: {
      schedule: javascript.UpgradeDependenciesSchedule.WEEKLY,
      labels: ['auto-merge'],
    },
  },
  githubOptions: {
    mergify: false,
    pullRequestLintOptions: {
      trigger: github.PullRequestLintTrigger.PULL_REQUEST,
    },
  },
  autoMerge: false,
  autoApproveUpgrades: false,
});

const autoMergeWorkflow = project.github.addWorkflow('auto-merge-upgrades');
autoMergeWorkflow.on({
  workflowRun: {
    workflows: ['build'],
    types: ['completed'],
  },
});
autoMergeWorkflow.addJob('merge', {
  runsOn: ['ubuntu-latest'],
  permissions: {
    contents: github.workflows.JobPermission.WRITE,
    pullRequests: github.workflows.JobPermission.WRITE,
  },
  if: [
    "github.event.workflow_run.conclusion == 'success'",
    "github.event.workflow_run.event == 'pull_request'",
    "github.event.workflow_run.head_branch == 'github-actions/upgrade-main'",
    'github.event.workflow_run.head_repository.full_name == github.repository',
  ].join(' && '),
  steps: [
    {
      name: 'Squash and merge upgrade PR',
      env: {
        GH_TOKEN: '${{ secrets.PROJEN_GITHUB_TOKEN }}',
        GH_REPO: '${{ github.repository }}',
      },
      run: [
        'PR_NUMBER=$(gh pr list --repo "$GH_REPO" --state open --head github-actions/upgrade-main --label auto-merge --json number,labels --jq \'[.[] | select(([.labels[].name] | index("do-not-merge")) == null)][0].number // empty\')',
        'if [ -z "$PR_NUMBER" ]; then echo "No eligible auto-merge upgrade PR found."; exit 0; fi',
        'gh pr merge "$PR_NUMBER" --repo "$GH_REPO" --squash --delete-branch',
      ].join('\n'),
    },
  ],
});

project.synth();
