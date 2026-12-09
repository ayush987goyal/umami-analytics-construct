# umami-analytics-construct

An AWS CDK v2 construct library for deploying [Umami Analytics](https://umami.is/) on AWS using **ECS Fargate**, **Application Load Balancer**, **RDS PostgreSQL**, **AWS Secrets Manager**, and **Amazon CloudFront**.

## Architecture

```text
Internet (HTTPS)
   │
   ▼
Amazon CloudFront (HTTPS redirect, caching disabled, ALL_VIEWER origin request policy)
   │ HTTP (port 80)
   ▼
Application Load Balancer (Public Subnets)
   │ HTTP (port 3000, SG-restricted to ALB only, /api/heartbeat health check)
   ▼
ECS Fargate Service (Private Subnets, Container Insights enabled)
   │  ├─ Image: ghcr.io/umami-software/umami:postgresql-latest (auto Prisma migrations)
   │  └─ Secrets via Secrets Manager: APP_SECRET, DATABASE_URL
   │ TCP (port 5432, SG-restricted to Fargate & optional Bastion only)
   ▼
RDS PostgreSQL 16 (Private Subnets, encrypted storage, non-public)
```

### Key Features

- **AWS CDK v2 & JSII compatible** (`aws-cdk-lib` `^2.170.0`, `constructs` `^10.5.1`).
- **Official Umami image**: Uses `ghcr.io/umami-software/umami:postgresql-latest` (configurable via `umamiImageTag`), which automatically runs Prisma database migrations on startup—no separate schema-creator Lambda needed.
- **Locked-down networking**:
  - RDS PostgreSQL 16 is deployed in private subnets with storage encryption enabled and `publiclyAccessible: false`.
  - PostgreSQL port `5432` is accessible **only** from the Fargate service security group (and the optional Bastion host when `enableBastion: true`).
  - Fargate tasks run in private subnets and accept traffic on port `3000` **only** from the Application Load Balancer security group.
  - CloudFront enforces HTTPS via `REDIRECT_TO_HTTPS`.
- **Secrets Manager integration**:
  - Automatically generates a 64-character `APP_SECRET` in AWS Secrets Manager (or accepts a user-provided `appSecret`) and injects it via ECS `secrets`.
  - Composes `DATABASE_URL` into a Secrets Manager secret from the RDS-managed credentials (with URL-reserved characters excluded) and injects it via ECS `secrets`, keeping database credentials out of plaintext ECS task definition environment variables.
- **Cost-conscious defaults**: The EC2 Bastion host is disabled by default (`enableBastion: false`) and, when enabled, runs in private subnets for secure access via AWS Systems Manager Session Manager.

## Installation

```bash
npm install umami-analytics-construct aws-cdk-lib constructs
```

or with Yarn:

```bash
yarn add umami-analytics-construct aws-cdk-lib constructs
```

## Usage

### Basic Example

```ts
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { UmamiAnalyticsConstruct } from 'umami-analytics-construct';

export class AnalyticsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    new UmamiAnalyticsConstruct(this, 'UmamiAnalytics');
  }
}
```

### Advanced Configuration

```ts
import * as cdk from 'aws-cdk-lib';
import {
  aws_ec2 as ec2,
  aws_rds as rds,
  aws_secretsmanager as secretsmanager,
} from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { UmamiAnalyticsConstruct } from 'umami-analytics-construct';

export class AnalyticsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = new ec2.Vpc(this, 'AnalyticsVpc', { maxAzs: 2 });
    const appSecret = secretsmanager.Secret.fromSecretNameV2(
      this,
      'ExistingAppSecret',
      'umami/app-secret',
    );

    new UmamiAnalyticsConstruct(this, 'UmamiAnalytics', {
      vpc,
      umamiImageTag: 'postgresql-v2.15.0',
      postgresVersion: rds.PostgresEngineVersion.VER_16,
      databaseInstanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),
      databaseName: 'umami',
      appSecret,
      cpu: 512,
      memoryLimitMiB: 1024,
      desiredCount: 2,
      enableBastion: true,
      environment: {
        DISABLE_TELEMETRY: '1',
      },
      removalPolicy: cdk.RemovalPolicy.SNAPSHOT,
    });
  }
}
```

## Props Reference

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `vpc` | `ec2.IVpc` | New `ec2.Vpc` | Existing VPC to deploy into. |
| `enableBastion` | `boolean` | `false` | Provision a private-subnet EC2 Bastion host (SSM Session Manager) with PostgreSQL access. |
| `umamiImageTag` | `string` | `'postgresql-latest'` | Container image tag on `ghcr.io/umami-software/umami`. |
| `postgresVersion` | `rds.PostgresEngineVersion` | `PostgresEngineVersion.VER_16` | RDS PostgreSQL engine version. |
| `databaseInstanceType` | `ec2.InstanceType` | CDK default | RDS PostgreSQL instance class/size. |
| `databaseName` | `string` | `'umami'` | PostgreSQL database name created for Umami. |
| `appSecret` | `secretsmanager.ISecret` | Auto-generated 64-char secret | Secrets Manager secret injected into the container as `APP_SECRET`. |
| `cpu` | `number` | `1024` | Fargate task CPU units. |
| `memoryLimitMiB` | `number` | `2048` | Fargate task memory (MiB). |
| `desiredCount` | `number` | `1` | Desired number of Fargate tasks. |
| `environment` | `{ [key: string]: string }` | `undefined` | Additional non-secret environment variables for the Umami container. |
| `removalPolicy` | `RemovalPolicy` | CDK default | Removal policy for stateful resources (RDS database instance). |

See [API.md](./API.md) for full auto-generated JSII API documentation.

## Outputs & Exposed Properties

The construct exposes `vpc`, `cluster`, `bastion` (optional), `databaseInstance`, `appSecret`, `databaseUrlSecret`, `service`, and `cloudfrontDistribution`, and emits a CloudFormation output (`DistributionDomain`) containing the CloudFront domain name.

> **Note on `DATABASE_URL` rotation**: `databaseUrlSecret` composes the PostgreSQL connection URI from the RDS-managed credentials secret at deploy time so that ECS injects `DATABASE_URL` via `secrets` rather than plaintext `environment`. If you enable automated RDS password rotation, update `databaseUrlSecret` as part of your rotation workflow.

## Migrating from CDK v1

If you are upgrading from the previous CDK v1 version of this construct, note the following breaking changes and security improvements:

1. **AWS CDK v2**: Peer dependencies changed from `@aws-cdk/*` (`1.x`) and `constructs` `^3` to `aws-cdk-lib` (`^2.170.0`) and `constructs` (`^10.5.1`).
2. **Official Umami v2/v3 container image**: Migrated from deprecated `ghcr.io/mikecao/umami:postgresql-latest` to `ghcr.io/umami-software/umami:postgresql-latest`.
3. **Removed EOL `SchemaCreator` Lambda**: Removed the `nodejs12.x` custom resource Lambda, static Umami v1 `schema.sql`, and bundled `pg` dependency. Official Umami images run Prisma migrations automatically on startup.
4. **RDS PostgreSQL 16**: Upgraded default engine version from EOL PostgreSQL `11.9` to PostgreSQL `16` with storage encryption enabled and `publiclyAccessible: false`.
5. **Secrets Manager for `APP_SECRET` and `DATABASE_URL`**: Replaced the hardcoded plaintext `HASH_SALT` with an auto-generated Secrets Manager secret passed as `APP_SECRET`, and moved `DATABASE_URL` from plaintext `environment` to ECS `secrets`.
6. **Hardened Networking & ALB**:
   - Replaced `NetworkLoadBalancedFargateService` (and its cert-less port 443 listener and `0.0.0.0/0` ports `0-65535` rule) with `ApplicationLoadBalancedFargateService` using `/api/heartbeat` health checks and ALB-only port `3000` ingress.
   - Removed `databaseInstance.connections.allowDefaultPortFromAnyIpv4()`; PostgreSQL port `5432` is now restricted strictly to the Fargate service (and optional Bastion host).
   - `bastion` is now optional (`enableBastion?: boolean`, default `false`) and typed as `ec2.BastionHostLinux | undefined`.

## License

[Apache-2.0](./LICENSE)