import {
  CfnOutput,
  RemovalPolicy,
  SecretValue,
  aws_cloudfront as cloudfront,
  aws_cloudfront_origins as origins,
  aws_ec2 as ec2,
  aws_ecs as ecs,
  aws_ecs_patterns as ecsPatterns,
  aws_rds as rds,
  aws_secretsmanager as secretsmanager,
} from 'aws-cdk-lib';
import { Construct } from 'constructs';

const DEFAULT_DATABASE_NAME = 'umami';
const DEFAULT_UMAMI_IMAGE_REPOSITORY = 'ghcr.io/umami-software/umami';
const DEFAULT_UMAMI_IMAGE_TAG = 'postgresql-latest';
const UMAMI_CONTAINER_PORT = 3000;

/**
 * Configuration properties for `UmamiAnalyticsConstruct`.
 */
export interface UmamiAnalyticsConstructProps {
  /**
   * An existing VPC to deploy Umami Analytics resources into.
   *
   * @default - A new VPC is created.
   */
  readonly vpc?: ec2.IVpc;

  /**
   * Whether to provision an EC2 Bastion host with network access to the RDS PostgreSQL database.
   *
   * Disabled by default to reduce cost and attack surface. When enabled, the bastion
   * is placed in private subnets and accessed via AWS Systems Manager Session Manager.
   *
   * @default false
   */
  readonly enableBastion?: boolean;

  /**
   * The container image tag to pull from `ghcr.io/umami-software/umami`.
   *
   * @default 'postgresql-latest'
   */
  readonly umamiImageTag?: string;

  /**
   * The PostgreSQL engine version for the RDS database instance.
   *
   * @default rds.PostgresEngineVersion.VER_16
   */
  readonly postgresVersion?: rds.PostgresEngineVersion;

  /**
   * The EC2 instance type for the RDS PostgreSQL database instance.
   *
   * @default - AWS CDK default RDS instance type.
   */
  readonly databaseInstanceType?: ec2.InstanceType;

  /**
   * The name of the PostgreSQL database created for Umami.
   *
   * @default 'umami'
   */
  readonly databaseName?: string;

  /**
   * An existing AWS Secrets Manager secret to supply as `APP_SECRET` to Umami.
   *
   * @default - A new 64-character secret is automatically generated in Secrets Manager.
   */
  readonly appSecret?: secretsmanager.ISecret;

  /**
   * The number of CPU units used by the Umami Fargate task.
   *
   * @default 1024
   */
  readonly cpu?: number;

  /**
   * The amount (in MiB) of memory used by the Umami Fargate task.
   *
   * @default 2048
   */
  readonly memoryLimitMiB?: number;

  /**
   * The desired number of Umami Fargate tasks to run.
   *
   * @default 1
   */
  readonly desiredCount?: number;

  /**
   * Additional non-secret environment variables to pass to the Umami container.
   *
   * @default - No additional environment variables.
   */
  readonly environment?: { [key: string]: string };

  /**
   * The removal policy applied to stateful resources such as the RDS database instance.
   *
   * @default - AWS CDK defaults.
   */
  readonly removalPolicy?: RemovalPolicy;
}

/**
 * AWS CDK v2 construct that deploys Umami Analytics on AWS Fargate behind an
 * Application Load Balancer and CloudFront distribution, backed by an RDS
 * PostgreSQL database in private subnets.
 */
export class UmamiAnalyticsConstruct extends Construct {
  /**
   * The VPC hosting Umami Analytics resources.
   */
  public readonly vpc: ec2.IVpc;

  /**
   * The ECS cluster running the Umami Fargate service.
   */
  public readonly cluster: ecs.ICluster;

  /**
   * Optional EC2 Bastion host, provisioned only when `enableBastion` is `true`.
   */
  public readonly bastion?: ec2.BastionHostLinux;

  /**
   * The RDS PostgreSQL database instance used by Umami.
   */
  public readonly databaseInstance: rds.DatabaseInstance;

  /**
   * The Secrets Manager secret providing `APP_SECRET` to Umami.
   */
  public readonly appSecret: secretsmanager.ISecret;

  /**
   * The Secrets Manager secret storing the composed PostgreSQL `DATABASE_URL` connection URI.
   */
  public readonly databaseUrlSecret: secretsmanager.ISecret;

  /**
   * The Application Load Balanced Fargate service running Umami.
   */
  public readonly service: ecsPatterns.ApplicationLoadBalancedFargateService;

  /**
   * The CloudFront distribution serving Umami over HTTPS.
   */
  public readonly cloudfrontDistribution: cloudfront.Distribution;

  constructor(
    scope: Construct,
    id: string,
    props: UmamiAnalyticsConstructProps = {},
  ) {
    super(scope, id);

    const databaseName = props.databaseName ?? DEFAULT_DATABASE_NAME;
    const umamiImageTag = props.umamiImageTag ?? DEFAULT_UMAMI_IMAGE_TAG;
    const postgresVersion =
      props.postgresVersion ?? rds.PostgresEngineVersion.VER_16;

    this.vpc = props.vpc ?? new ec2.Vpc(this, 'Vpc');

    const databaseSubnets: ec2.SubnetSelection =
      this.vpc.privateSubnets.length > 0
        ? { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS }
        : { subnetType: ec2.SubnetType.PRIVATE_ISOLATED };

    this.cluster = new ecs.Cluster(this, 'Cluster', {
      vpc: this.vpc,
      containerInsights: true,
    });

    if (props.enableBastion) {
      this.bastion = new ec2.BastionHostLinux(this, 'Bastion', {
        vpc: this.vpc,
        subnetSelection: databaseSubnets,
      });
    }

    this.databaseInstance = new rds.DatabaseInstance(this, 'DatabaseInstance', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: postgresVersion,
      }),
      instanceType: props.databaseInstanceType,
      vpc: this.vpc,
      vpcSubnets: databaseSubnets,
      publiclyAccessible: false,
      storageEncrypted: true,
      databaseName,
      credentials: rds.Credentials.fromGeneratedSecret(databaseName, {
        // Exclude URI-reserved characters so DATABASE_URL is always a valid PostgreSQL connection string.
        excludeCharacters: '"@/\\:?#%[]&=+ \'',
      }),
      removalPolicy: props.removalPolicy,
    });

    this.appSecret =
      props.appSecret ??
      new secretsmanager.Secret(this, 'AppSecret', {
        description:
          'Application secret used by Umami Analytics for token signing and hashing',
        generateSecretString: {
          excludePunctuation: true,
          passwordLength: 64,
        },
      });

    this.databaseUrlSecret = this.createDatabaseUrlSecret(databaseName);

    this.service = new ecsPatterns.ApplicationLoadBalancedFargateService(
      this,
      'UmamiService',
      {
        cluster: this.cluster,
        memoryLimitMiB: props.memoryLimitMiB ?? 2048,
        cpu: props.cpu ?? 1024,
        desiredCount: props.desiredCount ?? 1,
        publicLoadBalancer: true,
        taskImageOptions: {
          containerPort: UMAMI_CONTAINER_PORT,
          image: ecs.ContainerImage.fromRegistry(
            `${DEFAULT_UMAMI_IMAGE_REPOSITORY}:${umamiImageTag}`,
          ),
          environment: {
            DATABASE_TYPE: 'postgresql',
            ...props.environment,
          },
          secrets: {
            APP_SECRET: ecs.Secret.fromSecretsManager(this.appSecret),
            DATABASE_URL: ecs.Secret.fromSecretsManager(this.databaseUrlSecret),
          },
        },
      },
    );

    this.configureDatabaseConnections();
    this.configureTargetGroup();

    this.cloudfrontDistribution = new cloudfront.Distribution(
      this,
      'Distribution',
      {
        defaultBehavior: {
          origin: new origins.LoadBalancerV2Origin(this.service.loadBalancer, {
            protocolPolicy: cloudfront.OriginProtocolPolicy.HTTP_ONLY,
          }),
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        },
      },
    );

    new CfnOutput(this, 'DistributionDomain', {
      value: this.cloudfrontDistribution.distributionDomainName,
    });
  }

  /**
   * Composes the PostgreSQL connection URI into a Secrets Manager secret using
   * CloudFormation dynamic references to the RDS-managed credentials secret, so
   * ECS can inject `DATABASE_URL` via `secrets` instead of plaintext `environment`.
   */
  private createDatabaseUrlSecret(databaseName: string): secretsmanager.Secret {
    const address = this.databaseInstance.instanceEndpoint.socketAddress;
    const dbSecret = this.databaseInstance.secret;
    if (!dbSecret) {
      throw new Error('Database secret should be present');
    }

    const username = dbSecret.secretValueFromJson('username').unsafeUnwrap();
    const password = dbSecret.secretValueFromJson('password').unsafeUnwrap();

    return new secretsmanager.Secret(this, 'DatabaseUrlSecret', {
      description: 'PostgreSQL connection URI for Umami Analytics',
      secretStringValue: SecretValue.unsafePlainText(
        `postgresql://${username}:${password}@${address}/${databaseName}`,
      ),
    });
  }

  private configureDatabaseConnections(): void {
    this.databaseInstance.connections.allowDefaultPortFrom(
      this.service.service,
      'Allow Umami Fargate service to connect to PostgreSQL',
    );

    if (this.bastion) {
      this.databaseInstance.connections.allowDefaultPortFrom(
        this.bastion,
        'Allow Bastion host to connect to PostgreSQL',
      );
    }
  }

  private configureTargetGroup(): void {
    this.service.targetGroup.configureHealthCheck({
      path: '/api/heartbeat',
      healthyHttpCodes: '200',
    });
    this.service.targetGroup.setAttribute(
      'deregistration_delay.timeout_seconds',
      '60',
    );
  }
}
