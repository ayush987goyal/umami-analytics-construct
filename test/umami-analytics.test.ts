import {
  RemovalPolicy,
  Stack,
  aws_ec2 as ec2,
  aws_rds as rds,
  aws_secretsmanager as secretsmanager,
} from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';

import { UmamiAnalyticsConstruct } from '../src';

describe('UmamiAnalyticsConstruct', () => {
  test('synthesizes secure defaults on CDK v2', () => {
    const stack = new Stack();

    const construct = new UmamiAnalyticsConstruct(stack, 'UmamiAnalytics');
    const template = Template.fromStack(stack);

    // Core infrastructure
    template.resourceCountIs('AWS::EC2::VPC', 1);
    template.resourceCountIs('AWS::ECS::Cluster', 1);
    template.hasResourceProperties('AWS::ECS::Cluster', {
      ClusterSettings: Match.arrayWith([
        { Name: 'containerInsights', Value: 'enabled' },
      ]),
    });

    // RDS PostgreSQL 16 in private subnets, encrypted, not publicly accessible
    template.hasResourceProperties('AWS::RDS::DBInstance', {
      Engine: 'postgres',
      EngineVersion: '16',
      DBName: 'umami',
      PubliclyAccessible: false,
      StorageEncrypted: true,
    });

    // Official Umami Docker image + Secrets Manager APP_SECRET and DATABASE_URL
    template.hasResourceProperties('AWS::ECS::TaskDefinition', {
      Cpu: '1024',
      Memory: '2048',
      ContainerDefinitions: Match.arrayWith([
        Match.objectLike({
          Image: 'ghcr.io/umami-software/umami:postgresql-latest',
          PortMappings: Match.arrayWith([
            Match.objectLike({ ContainerPort: 3000 }),
          ]),
          Secrets: Match.arrayWith([
            Match.objectLike({ Name: 'APP_SECRET' }),
            Match.objectLike({ Name: 'DATABASE_URL' }),
          ]),
        }),
      ]),
    });

    // Ensure legacy hardcoded HASH_SALT and plaintext DATABASE_URL are not in container Environment
    const taskDefs = template.findResources('AWS::ECS::TaskDefinition');
    for (const taskDef of Object.values(taskDefs)) {
      const containers = taskDef.Properties.ContainerDefinitions as Array<{
        Environment?: Array<{ Name: string; Value: string }>;
      }>;
      for (const container of containers) {
        const envNames = (container.Environment ?? []).map((e) => e.Name);
        expect(envNames).not.toContain('HASH_SALT');
        expect(envNames).not.toContain('DATABASE_URL');
        expect(envNames).not.toContain('APP_SECRET');
      }
    }

    // No legacy nodejs12.x Lambda or SchemaCreator custom resource
    template.resourceCountIs('AWS::Lambda::Function', 0);
    template.resourceCountIs('AWS::CloudFormation::CustomResource', 0);

    // Bastion host disabled by default
    expect(construct.bastion).toBeUndefined();
    template.resourceCountIs('AWS::EC2::Instance', 0);

    // Application Load Balancer on HTTP 80 with Umami /api/heartbeat health check (no broken port 443 listener)
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::LoadBalancer', {
      Type: 'application',
      Scheme: 'internet-facing',
    });
    template.resourceCountIs('AWS::ElasticLoadBalancingV2::Listener', 1);
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::Listener', {
      Port: 80,
      Protocol: 'HTTP',
    });
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::TargetGroup', {
      Protocol: 'HTTP',
      HealthCheckPath: '/api/heartbeat',
      Matcher: { HttpCode: '200' },
      TargetGroupAttributes: Match.arrayWith([
        { Key: 'deregistration_delay.timeout_seconds', Value: '60' },
      ]),
    });
    template.hasResourceProperties('AWS::ECS::Service', {
      LoadBalancers: Match.arrayWith([
        Match.objectLike({ ContainerPort: 3000 }),
      ]),
    });

    // CloudFront distribution with HTTPS redirect + CfnOutput
    template.resourceCountIs('AWS::CloudFront::Distribution', 1);
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: 'redirect-to-https',
        }),
        Origins: Match.arrayWith([
          Match.objectLike({
            CustomOriginConfig: Match.objectLike({
              OriginProtocolPolicy: 'http-only',
            }),
          }),
        ]),
      }),
    });

    const outputs = template.findOutputs('*');
    const domainOutputKeys = Object.keys(outputs).filter((k) =>
      k.includes('DistributionDomain'),
    );
    expect(domainOutputKeys.length).toBe(1);
  });

  test('enforces strict security group rules with no 0.0.0.0/0 on Postgres or all ports', () => {
    const stack = new Stack();
    new UmamiAnalyticsConstruct(stack, 'UmamiAnalytics');
    const template = Template.fromStack(stack);

    const securityGroups = template.findResources('AWS::EC2::SecurityGroup');
    const standaloneIngress = template.findResources(
      'AWS::EC2::SecurityGroupIngress',
    );

    // Find the RDS security group logical ID
    const dbSgEntry = Object.entries(securityGroups).find(([logicalId]) =>
      logicalId.includes('DatabaseInstanceSecurityGroup'),
    );
    expect(dbSgEntry).toBeDefined();
    const [dbSgLogicalId, dbSgResource] = dbSgEntry!;

    // DB security group has no inline ingress rules at all
    expect(dbSgResource.Properties.SecurityGroupIngress).toBeUndefined();

    const allIngressRules: Array<{
      CidrIp?: string;
      CidrIpv6?: string;
      FromPort?: number | Record<string, unknown>;
      ToPort?: number | Record<string, unknown>;
      IpProtocol?: string;
      GroupId?: Record<string, unknown>;
      SourceSecurityGroupId?: Record<string, unknown>;
    }> = [];

    for (const sg of Object.values(securityGroups)) {
      const rules = sg.Properties.SecurityGroupIngress ?? [];
      allIngressRules.push(...rules);
    }
    for (const ingress of Object.values(standaloneIngress)) {
      allIngressRules.push(ingress.Properties);
    }

    // No 0.0.0.0/0 or ::/0 allowed on PostgreSQL port 5432
    const publicPostgresRules = allIngressRules.filter(
      (r) =>
        (r.CidrIp === '0.0.0.0/0' || r.CidrIpv6 === '::/0') &&
        typeof r.FromPort === 'number' &&
        typeof r.ToPort === 'number' &&
        r.FromPort <= 5432 &&
        r.ToPort >= 5432,
    );
    expect(publicPostgresRules).toHaveLength(0);

    // No 0-65535 TCP open to 0.0.0.0/0
    const openAllPortsRules = allIngressRules.filter(
      (r) =>
        (r.CidrIp === '0.0.0.0/0' || r.CidrIpv6 === '::/0') &&
        r.FromPort === 0 &&
        r.ToPort === 65535,
    );
    expect(openAllPortsRules).toHaveLength(0);

    // DB security group ingress must ONLY come from the Fargate service SG (never 0.0.0.0/0)
    const dbIngressRules = Object.values(standaloneIngress).filter(
      (r) => JSON.stringify(r.Properties.GroupId).includes(dbSgLogicalId),
    );
    expect(dbIngressRules).toHaveLength(1);
    expect(dbIngressRules[0].Properties.CidrIp).toBeUndefined();
    expect(dbIngressRules[0].Properties.CidrIpv6).toBeUndefined();
    expect(dbIngressRules[0].Properties.SourceSecurityGroupId).toBeDefined();
    expect(
      JSON.stringify(dbIngressRules[0].Properties.SourceSecurityGroupId),
    ).toContain('UmamiServiceSecurityGroup');

    // Fargate service port 3000 ingress must ONLY come from the ALB SG
    const serviceIngressRules = Object.values(standaloneIngress).filter(
      (r) => r.Properties.FromPort === 3000 && r.Properties.ToPort === 3000,
    );
    expect(serviceIngressRules).toHaveLength(1);
    expect(serviceIngressRules[0].Properties.CidrIp).toBeUndefined();
    expect(
      JSON.stringify(serviceIngressRules[0].Properties.SourceSecurityGroupId),
    ).toContain('UmamiServiceLBSecurityGroup');
  });

  test('provisions bastion host and grants Postgres access when enableBastion is true', () => {
    const stack = new Stack();

    const construct = new UmamiAnalyticsConstruct(stack, 'UmamiAnalytics', {
      enableBastion: true,
    });
    const template = Template.fromStack(stack);

    expect(construct.bastion).toBeDefined();
    template.resourceCountIs('AWS::EC2::Instance', 1);

    const securityGroups = template.findResources('AWS::EC2::SecurityGroup');
    const dbSgLogicalId = Object.keys(securityGroups).find((id) =>
      id.includes('DatabaseInstanceSecurityGroup'),
    )!;

    // Both Fargate service and Bastion host should have SG-based ingress to RDS
    const standaloneIngress = template.findResources(
      'AWS::EC2::SecurityGroupIngress',
    );
    const dbIngressRules = Object.values(standaloneIngress).filter((r) =>
      JSON.stringify(r.Properties.GroupId).includes(dbSgLogicalId),
    );
    expect(dbIngressRules).toHaveLength(2);
    for (const rule of dbIngressRules) {
      expect(rule.Properties.SourceSecurityGroupId).toBeDefined();
      expect(rule.Properties.CidrIp).toBeUndefined();
      expect(rule.Properties.CidrIpv6).toBeUndefined();
    }
    const sources = dbIngressRules.map((r) =>
      JSON.stringify(r.Properties.SourceSecurityGroupId),
    );
    expect(sources.some((s) => s.includes('UmamiServiceSecurityGroup'))).toBe(
      true,
    );
    expect(sources.some((s) => s.includes('BastionInstanceSecurityGroup'))).toBe(
      true,
    );
  });

  test('supports custom VPC, image tag, Postgres version, appSecret, and Fargate sizing', () => {
    const stack = new Stack();
    const customVpc = new ec2.Vpc(stack, 'ExistingVpc', { maxAzs: 2 });
    const customAppSecret = new secretsmanager.Secret(
      stack,
      'CustomAppSecret',
    );

    const construct = new UmamiAnalyticsConstruct(stack, 'UmamiAnalytics', {
      vpc: customVpc,
      umamiImageTag: 'postgresql-v2.15.0',
      postgresVersion: rds.PostgresEngineVersion.VER_15,
      databaseInstanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),
      databaseName: 'custom_umami',
      appSecret: customAppSecret,
      cpu: 512,
      memoryLimitMiB: 1024,
      desiredCount: 2,
      environment: {
        DISABLE_TELEMETRY: '1',
      },
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const template = Template.fromStack(stack);

    // Reuses the custom VPC (still only 1 VPC in stack)
    expect(construct.vpc).toBe(customVpc);
    template.resourceCountIs('AWS::EC2::VPC', 1);

    // Reuses the custom appSecret (3 secrets total: customAppSecret, RDS secret, databaseUrlSecret)
    expect(construct.appSecret).toBe(customAppSecret);
    template.resourceCountIs('AWS::SecretsManager::Secret', 3);

    // Custom RDS config
    template.hasResourceProperties('AWS::RDS::DBInstance', {
      Engine: 'postgres',
      EngineVersion: '15',
      DBInstanceClass: 'db.t4g.micro',
      DBName: 'custom_umami',
    });

    // Custom Fargate task sizing, image tag, and env var
    template.hasResourceProperties('AWS::ECS::TaskDefinition', {
      Cpu: '512',
      Memory: '1024',
      ContainerDefinitions: Match.arrayWith([
        Match.objectLike({
          Image: 'ghcr.io/umami-software/umami:postgresql-v2.15.0',
          Environment: Match.arrayWith([
            { Name: 'DATABASE_TYPE', Value: 'postgresql' },
            { Name: 'DISABLE_TELEMETRY', Value: '1' },
          ]),
        }),
      ]),
    });

    template.hasResourceProperties('AWS::ECS::Service', {
      DesiredCount: 2,
    });
  });
});