# API Reference <a name="API Reference" id="api-reference"></a>

## Constructs <a name="Constructs" id="Constructs"></a>

### UmamiAnalyticsConstruct <a name="UmamiAnalyticsConstruct" id="umami-analytics-construct.UmamiAnalyticsConstruct"></a>

- *Implements:* constructs.IConstruct, constructs.IDependable

AWS CDK v2 construct that deploys Umami Analytics on AWS Fargate behind an Application Load Balancer and CloudFront distribution, backed by an RDS PostgreSQL database in private subnets.

#### Initializers <a name="Initializers" id="umami-analytics-construct.UmamiAnalyticsConstruct.Initializer"></a>

```typescript
import { UmamiAnalyticsConstruct } from 'umami-analytics-construct'

new UmamiAnalyticsConstruct(scope: Construct, id: string, props?: UmamiAnalyticsConstructProps)
```

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.scope">scope</a></code> | <code>constructs.Construct</code> | *No description.* |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.id">id</a></code> | <code>string</code> | *No description.* |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.props">props</a></code> | <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps">UmamiAnalyticsConstructProps</a></code> | *No description.* |

---

##### `scope`<sup>Required</sup> <a name="scope" id="umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.scope"></a>

- *Type:* constructs.Construct

---

##### `id`<sup>Required</sup> <a name="id" id="umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.id"></a>

- *Type:* string

---

##### `props`<sup>Optional</sup> <a name="props" id="umami-analytics-construct.UmamiAnalyticsConstruct.Initializer.parameter.props"></a>

- *Type:* <a href="#umami-analytics-construct.UmamiAnalyticsConstructProps">UmamiAnalyticsConstructProps</a>

---

#### Methods <a name="Methods" id="Methods"></a>

| **Name** | **Description** |
| --- | --- |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.toString">toString</a></code> | Returns a string representation of this construct. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.with">with</a></code> | Applies one or more mixins to this construct. |

---

##### `toString` <a name="toString" id="umami-analytics-construct.UmamiAnalyticsConstruct.toString"></a>

```typescript
public toString(): string
```

Returns a string representation of this construct.

##### `with` <a name="with" id="umami-analytics-construct.UmamiAnalyticsConstruct.with"></a>

```typescript
public with(mixins: ...IMixin[]): IConstruct
```

Applies one or more mixins to this construct.

Mixins are applied in order. The list of constructs is captured at the
start of the call, so constructs added by a mixin will not be visited.
Use multiple `with()` calls if subsequent mixins should apply to added
constructs.

###### `mixins`<sup>Required</sup> <a name="mixins" id="umami-analytics-construct.UmamiAnalyticsConstruct.with.parameter.mixins"></a>

- *Type:* ...constructs.IMixin[]

The mixins to apply.

---

#### Static Functions <a name="Static Functions" id="Static Functions"></a>

| **Name** | **Description** |
| --- | --- |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.isConstruct">isConstruct</a></code> | Checks if `x` is a construct. |

---

##### `isConstruct` <a name="isConstruct" id="umami-analytics-construct.UmamiAnalyticsConstruct.isConstruct"></a>

```typescript
import { UmamiAnalyticsConstruct } from 'umami-analytics-construct'

UmamiAnalyticsConstruct.isConstruct(x: any)
```

Checks if `x` is a construct.

Use this method instead of `instanceof` to properly detect `Construct`
instances, even when the construct library is symlinked.

Explanation: in JavaScript, multiple copies of the `constructs` library on
disk are seen as independent, completely different libraries. As a
consequence, the class `Construct` in each copy of the `constructs` library
is seen as a different class, and an instance of one class will not test as
`instanceof` the other class. `npm install` will not create installations
like this, but users may manually symlink construct libraries together or
use a monorepo tool: in those cases, multiple copies of the `constructs`
library can be accidentally installed, and `instanceof` will behave
unpredictably. It is safest to avoid using `instanceof`, and using
this type-testing method instead.

###### `x`<sup>Required</sup> <a name="x" id="umami-analytics-construct.UmamiAnalyticsConstruct.isConstruct.parameter.x"></a>

- *Type:* any

Any object.

---

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.node">node</a></code> | <code>constructs.Node</code> | The tree node. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.appSecret">appSecret</a></code> | <code>aws-cdk-lib.aws_secretsmanager.ISecret</code> | The Secrets Manager secret providing `APP_SECRET` to Umami. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.cloudfrontDistribution">cloudfrontDistribution</a></code> | <code>aws-cdk-lib.aws_cloudfront.Distribution</code> | The CloudFront distribution serving Umami over HTTPS. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.cluster">cluster</a></code> | <code>aws-cdk-lib.aws_ecs.ICluster</code> | The ECS cluster running the Umami Fargate service. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.databaseInstance">databaseInstance</a></code> | <code>aws-cdk-lib.aws_rds.DatabaseInstance</code> | The RDS PostgreSQL database instance used by Umami. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.databaseUrlSecret">databaseUrlSecret</a></code> | <code>aws-cdk-lib.aws_secretsmanager.ISecret</code> | The Secrets Manager secret storing the composed PostgreSQL `DATABASE_URL` connection URI. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.service">service</a></code> | <code>aws-cdk-lib.aws_ecs_patterns.ApplicationLoadBalancedFargateService</code> | The Application Load Balanced Fargate service running Umami. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.vpc">vpc</a></code> | <code>aws-cdk-lib.aws_ec2.IVpc</code> | The VPC hosting Umami Analytics resources. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstruct.property.bastion">bastion</a></code> | <code>aws-cdk-lib.aws_ec2.BastionHostLinux</code> | Optional EC2 Bastion host, provisioned only when `enableBastion` is `true`. |

---

##### `node`<sup>Required</sup> <a name="node" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.node"></a>

```typescript
public readonly node: Node;
```

- *Type:* constructs.Node

The tree node.

---

##### `appSecret`<sup>Required</sup> <a name="appSecret" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.appSecret"></a>

```typescript
public readonly appSecret: ISecret;
```

- *Type:* aws-cdk-lib.aws_secretsmanager.ISecret

The Secrets Manager secret providing `APP_SECRET` to Umami.

---

##### `cloudfrontDistribution`<sup>Required</sup> <a name="cloudfrontDistribution" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.cloudfrontDistribution"></a>

```typescript
public readonly cloudfrontDistribution: Distribution;
```

- *Type:* aws-cdk-lib.aws_cloudfront.Distribution

The CloudFront distribution serving Umami over HTTPS.

---

##### `cluster`<sup>Required</sup> <a name="cluster" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.cluster"></a>

```typescript
public readonly cluster: ICluster;
```

- *Type:* aws-cdk-lib.aws_ecs.ICluster

The ECS cluster running the Umami Fargate service.

---

##### `databaseInstance`<sup>Required</sup> <a name="databaseInstance" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.databaseInstance"></a>

```typescript
public readonly databaseInstance: DatabaseInstance;
```

- *Type:* aws-cdk-lib.aws_rds.DatabaseInstance

The RDS PostgreSQL database instance used by Umami.

---

##### `databaseUrlSecret`<sup>Required</sup> <a name="databaseUrlSecret" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.databaseUrlSecret"></a>

```typescript
public readonly databaseUrlSecret: ISecret;
```

- *Type:* aws-cdk-lib.aws_secretsmanager.ISecret

The Secrets Manager secret storing the composed PostgreSQL `DATABASE_URL` connection URI.

---

##### `service`<sup>Required</sup> <a name="service" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.service"></a>

```typescript
public readonly service: ApplicationLoadBalancedFargateService;
```

- *Type:* aws-cdk-lib.aws_ecs_patterns.ApplicationLoadBalancedFargateService

The Application Load Balanced Fargate service running Umami.

---

##### `vpc`<sup>Required</sup> <a name="vpc" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.vpc"></a>

```typescript
public readonly vpc: IVpc;
```

- *Type:* aws-cdk-lib.aws_ec2.IVpc

The VPC hosting Umami Analytics resources.

---

##### `bastion`<sup>Optional</sup> <a name="bastion" id="umami-analytics-construct.UmamiAnalyticsConstruct.property.bastion"></a>

```typescript
public readonly bastion: BastionHostLinux;
```

- *Type:* aws-cdk-lib.aws_ec2.BastionHostLinux

Optional EC2 Bastion host, provisioned only when `enableBastion` is `true`.

---


## Structs <a name="Structs" id="Structs"></a>

### UmamiAnalyticsConstructProps <a name="UmamiAnalyticsConstructProps" id="umami-analytics-construct.UmamiAnalyticsConstructProps"></a>

Configuration properties for `UmamiAnalyticsConstruct`.

#### Initializer <a name="Initializer" id="umami-analytics-construct.UmamiAnalyticsConstructProps.Initializer"></a>

```typescript
import { UmamiAnalyticsConstructProps } from 'umami-analytics-construct'

const umamiAnalyticsConstructProps: UmamiAnalyticsConstructProps = { ... }
```

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.appSecret">appSecret</a></code> | <code>aws-cdk-lib.aws_secretsmanager.ISecret</code> | An existing AWS Secrets Manager secret to supply as `APP_SECRET` to Umami. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.cpu">cpu</a></code> | <code>number</code> | The number of CPU units used by the Umami Fargate task. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.databaseInstanceType">databaseInstanceType</a></code> | <code>aws-cdk-lib.aws_ec2.InstanceType</code> | The EC2 instance type for the RDS PostgreSQL database instance. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.databaseName">databaseName</a></code> | <code>string</code> | The name of the PostgreSQL database created for Umami. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.desiredCount">desiredCount</a></code> | <code>number</code> | The desired number of Umami Fargate tasks to run. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.enableBastion">enableBastion</a></code> | <code>boolean</code> | Whether to provision an EC2 Bastion host with network access to the RDS PostgreSQL database. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.environment">environment</a></code> | <code>{[ key: string ]: string}</code> | Additional non-secret environment variables to pass to the Umami container. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.memoryLimitMiB">memoryLimitMiB</a></code> | <code>number</code> | The amount (in MiB) of memory used by the Umami Fargate task. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.postgresVersion">postgresVersion</a></code> | <code>aws-cdk-lib.aws_rds.PostgresEngineVersion</code> | The PostgreSQL engine version for the RDS database instance. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.removalPolicy">removalPolicy</a></code> | <code>aws-cdk-lib.RemovalPolicy</code> | The removal policy applied to stateful resources such as the RDS database instance. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.umamiImageTag">umamiImageTag</a></code> | <code>string</code> | The container image tag to pull from `ghcr.io/umami-software/umami`. |
| <code><a href="#umami-analytics-construct.UmamiAnalyticsConstructProps.property.vpc">vpc</a></code> | <code>aws-cdk-lib.aws_ec2.IVpc</code> | An existing VPC to deploy Umami Analytics resources into. |

---

##### `appSecret`<sup>Optional</sup> <a name="appSecret" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.appSecret"></a>

```typescript
public readonly appSecret: ISecret;
```

- *Type:* aws-cdk-lib.aws_secretsmanager.ISecret
- *Default:* A new 64-character secret is automatically generated in Secrets Manager.

An existing AWS Secrets Manager secret to supply as `APP_SECRET` to Umami.

---

##### `cpu`<sup>Optional</sup> <a name="cpu" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.cpu"></a>

```typescript
public readonly cpu: number;
```

- *Type:* number
- *Default:* 1024

The number of CPU units used by the Umami Fargate task.

---

##### `databaseInstanceType`<sup>Optional</sup> <a name="databaseInstanceType" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.databaseInstanceType"></a>

```typescript
public readonly databaseInstanceType: InstanceType;
```

- *Type:* aws-cdk-lib.aws_ec2.InstanceType
- *Default:* AWS CDK default RDS instance type.

The EC2 instance type for the RDS PostgreSQL database instance.

---

##### `databaseName`<sup>Optional</sup> <a name="databaseName" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.databaseName"></a>

```typescript
public readonly databaseName: string;
```

- *Type:* string
- *Default:* 'umami'

The name of the PostgreSQL database created for Umami.

---

##### `desiredCount`<sup>Optional</sup> <a name="desiredCount" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.desiredCount"></a>

```typescript
public readonly desiredCount: number;
```

- *Type:* number
- *Default:* 1

The desired number of Umami Fargate tasks to run.

---

##### `enableBastion`<sup>Optional</sup> <a name="enableBastion" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.enableBastion"></a>

```typescript
public readonly enableBastion: boolean;
```

- *Type:* boolean
- *Default:* false

Whether to provision an EC2 Bastion host with network access to the RDS PostgreSQL database.

Disabled by default to reduce cost and attack surface. When enabled, the bastion
is placed in private subnets and accessed via AWS Systems Manager Session Manager.

---

##### `environment`<sup>Optional</sup> <a name="environment" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.environment"></a>

```typescript
public readonly environment: {[ key: string ]: string};
```

- *Type:* {[ key: string ]: string}
- *Default:* No additional environment variables.

Additional non-secret environment variables to pass to the Umami container.

---

##### `memoryLimitMiB`<sup>Optional</sup> <a name="memoryLimitMiB" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.memoryLimitMiB"></a>

```typescript
public readonly memoryLimitMiB: number;
```

- *Type:* number
- *Default:* 2048

The amount (in MiB) of memory used by the Umami Fargate task.

---

##### `postgresVersion`<sup>Optional</sup> <a name="postgresVersion" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.postgresVersion"></a>

```typescript
public readonly postgresVersion: PostgresEngineVersion;
```

- *Type:* aws-cdk-lib.aws_rds.PostgresEngineVersion
- *Default:* rds.PostgresEngineVersion.VER_16

The PostgreSQL engine version for the RDS database instance.

---

##### `removalPolicy`<sup>Optional</sup> <a name="removalPolicy" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.removalPolicy"></a>

```typescript
public readonly removalPolicy: RemovalPolicy;
```

- *Type:* aws-cdk-lib.RemovalPolicy
- *Default:* AWS CDK defaults.

The removal policy applied to stateful resources such as the RDS database instance.

---

##### `umamiImageTag`<sup>Optional</sup> <a name="umamiImageTag" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.umamiImageTag"></a>

```typescript
public readonly umamiImageTag: string;
```

- *Type:* string
- *Default:* 'postgresql-latest'

The container image tag to pull from `ghcr.io/umami-software/umami`.

---

##### `vpc`<sup>Optional</sup> <a name="vpc" id="umami-analytics-construct.UmamiAnalyticsConstructProps.property.vpc"></a>

```typescript
public readonly vpc: IVpc;
```

- *Type:* aws-cdk-lib.aws_ec2.IVpc
- *Default:* A new VPC is created.

An existing VPC to deploy Umami Analytics resources into.

---



