---
title: "Terraform Provider | BYOC"
slug: /terraform-provider
sidebar_label: "Terraform Provider"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz 提供全托管 Milvus 服务，在安全设计的基础上简化向量搜索应用的部署和扩展，并避免你构建和维护复杂基础设施，包括 Zilliz 提供的云基础设施以及你自己的基础设施。 | BYOC"
type: origin
token: GMnbw5a3kigAudkf5TqcaBJFnkd
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Terraform Provider

Zilliz 提供全托管 Milvus 服务，在安全设计的基础上简化向量搜索应用的部署和扩展，并避免你构建和维护复杂基础设施，包括 Zilliz 提供的云基础设施以及你自己的基础设施。

[Zilliz Cloud Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) 是一个开源 Infrastructure as Code (IaC) 方案，使你能够动态构建、更改和版本化 Zilliz Cloud 资源。使用前，你必须使用适当凭据配置 provider，例如具有相应权限的 Zilliz Cloud API key。如需快速上手，请参阅 [Getting Started 指南](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start)。

## 身份验证\{#authentication}

<NextChannel action="exclude">

在开始使用 Terraform 部署资源前，必须向 Zilliz Cloud 平台验证 Terraform 身份。在使用此 Terraform provider 执行 cloud-plane 操作前，必须使用具有适当权限的 Zilliz Cloud API key 完成身份验证。要创建 Zilliz Cloud API key，请按以下步骤操作：

1. 登录 [Zilliz Cloud console](https://cloud.zilliz.com/login)。

1. 在顶部导航栏右侧，点击 **API Keys**。

1. 在 API Keys 页面右上角点击 **+ API Key**。

1. 在出现的 **Create API Key** 对话框中，输入 API key 名称并配置其访问权限，然后点击 **Create** 生成 API key。

有关管理 API keys 的更多信息，请参阅 [API Keys](/docs/byoc/manage-api-keys)。

</NextChannel>

<NextChannel action="include">

使用 Terraform Provider 前，请为其配置具有所需资源操作权限的 Zilliz Cloud API 密钥。对于应用程序和自动化工作流，请使用服务账号 API 密钥。

获取服务账号 API 密钥：

<Procedures>

1. [创建服务账号](./manage-service-accounts)，并仅为其分配 Terraform 操作所需的角色。

1. 为服务账号[创建 API 密钥](./manage-api-keys-next)。密钥显示时请复制或下载，并安全保存。

1. 配置 Provider 使用该 API 密钥。

</Procedures>

有关 API 密钥管理和轮换的详情，请参阅 [API 密钥](./manage-api-keys-next)。

</NextChannel>

provider 支持以下参数：

- `api_key`：用于身份验证的 Zilliz Cloud API key，也可通过 `ZILLIZCLOUD_API_KEY` 环境变量提供。

- `host_address`：Zilliz Cloud 控制面地址。

- `region_id`：部分资源使用的默认云区域。

- `qps` / `burst`：API 调用的限流控制，默认分别为 10.0 和 10。

要执行 collection 操作、search 和 query 等 data-plane operations，需要使用目标 cluster 的冒号分隔用户名和密码，格式为 `username:password`，作为 cluster access token。

在下列资源中，clusters、users & roles 和 BYOC projects 资源使用 Zilliz Cloud APIs。database、collection & aliases、partition 和 index 资源使用 cluster access token。

## 可管理资源\{#manageable-resources}

目前，你可以使用此 provider 管理以下类型的资源：

### Clusters\{#clusters}

[Zilliz Cloud cluster](/docs/manage-cluster) 是运行在 Zilliz Cloud 上的 Milvus 实例。Zilliz Cloud 将其 clusters 分类为多种产品形态，包括 **Free**、**Serverless**、**Dedicated (Standard)**、**Dedicated (Enterprise)**、**On-Demand**、**Global** 和 **Bring Your Own Cloud (BYOC)**。有关这些产品形态的详细信息，请参阅 [Detailed Plan Comparison](/docs/select-zilliz-cloud-service-plans)。

你可以使用 Zilliz Cloud Terraform Provider 创建和管理任何特定产品形态的 clusters。详情请参阅以下资源、数据源和教程：

<Admonition type="info" title="注意">

在 BYOC 中使用 Terraform Provider 时，仅支持 dedicated 和 BYOC cluster 类型。BYOC projects 中不支持创建 Free 和 Serverless clusters。

</Admonition>

**资源**

- [Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [On-Demand Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [Global Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

**数据源**

- [Cluster (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster)

- [Clusters (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/clusters)

- [Cluster Versions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster_versions)

- [Regions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/regions)

- [Cloud Providers (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cloud_providers)

**教程**

- [Create a Free Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-free-cluster)

- [Create a Serverless Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-serverless-cluster)

- [Create a Dedicated Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-standard-cluster)

- [Scale Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/scale-cluster)

- [Migrating from Fixed CU Size to CU Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-cluster-autoscaling)

- [Migrating from Fixed Replica to Replica Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-replica-autoscaling)

- [Configuring a Custom Bucket for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)

- [Import Existing Clusters into Terraform Management](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)

### Database\{#database}

在 Zilliz Cloud 中，[database](/docs/database) 是组织和管理数据的逻辑单元。它仅在 dedicated clusters 中可用。创建 cluster 时，会创建一个默认 database。有关如何使用 Zilliz Cloud Terraform Provider 管理 database 的详细信息，请参阅以下资源和数据源：

- [Database (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [Databases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### Collection & Aliases\{#collection-and-aliases}

[collection](/docs/manage-collections) 是具有固定列和可变行的二维表。每一列表示一个字段，每一行表示一个实体。有关如何使用 Zilliz Cloud Terraform Provider 管理 collections 的详细信息，请参阅以下资源和数据源：

- [Aliases (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [Collection (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [Aliases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [Collections (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### Partition\{#partition}

partition 是 collection 的子集。每个 partition 与其父 collection 共享相同的数据结构，但只包含该 collection 中的一部分数据。本页帮助你了解如何管理 partitions。有关如何使用 Zilliz Cloud Terraform Provider 管理 partitions 的详细信息，请参阅以下资源和数据源：

- [Partitions (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [Partitions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### Index\{#index}

Zilliz Cloud 使用 [AUTOINDEX](/docs/autoindex-explained) 实现高效相似性搜索。它还提供这些 [metric types](/docs/search-metrics-explained)：**Cosine Similarity** (COSINE)、**Euclidean Distance** (L2)、**Inner Product** (IP)、**JACCARD** 和 **HAMMING**，用于衡量向量 embeddings 之间的距离。AUTOINDEX 也适用于 scalar fields，以加速 metadata filtering。有关如何使用 Zilliz Cloud Terraform Provider 管理 indexes 的详细信息，请参阅以下资源和数据源：

- [Index (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [Indexes (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### Users & Roles\{#users-and-roles}

在 Zilliz Cloud 中，你可以创建 cluster users，并为其分配 cluster roles 来定义权限，从而实现数据安全。user 表示具有适当配置凭据的 database user，并被分配一组 roles；role 是封装一组 privileges 并可分配给 users 的实体。你可以使用本节的资源和数据源实现 role-based access control (RBAC)。详情请参阅以下资源和数据源：

- [User (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [Users (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [Role (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [Roles (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### 备份与恢复\{#backup-and-restore}

你可以使用 provider 为 cluster 配置自动化备份，包括备份频率、保留期和跨区域副本。详情请参阅以下资源：

- [Backup Policy (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### 项目\{#projects}

project 是在 Zilliz Cloud 中组织 cluster 及其关联资源的单元。你可以使用 provider 创建和管理 project，并获取其他资源所需的 project ID。详情请参阅以下内容：

- [Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [Project (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Retrieving Project IDs in Your Zilliz Cloud Account](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API 密钥\{#api-keys}

你可以使用 provider 创建和管理具有范围权限的共享 API 密钥。详情请参阅以下资源：

- [API Key (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### 私有连接\{#private-connectivity}

你可以使用 provider 管理 project 的 private link endpoint 及其白名单，实现你的 VPC 与 Zilliz Cloud 之间的私有连接。详情请参阅以下内容：

**资源**

- [Private Endpoint (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint)

- [Private Endpoint Whitelist (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint_whitelist)

**数据源**

- [Private Endpoints (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoints)

- [Private Endpoint Services (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoint_services)

- [BYOC VPC Endpoint Service (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_vpc_endpoint_service)

**教程**

- [Connecting Privately to Zilliz Cloud with AWS PrivateLink](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/aws-privatelink)

### 卷\{#volumes}

你可以使用 provider 管理 Zilliz Cloud project 中的卷。详情请参阅以下资源：

- [Volume (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)

### BYOC projects\{#byoc-projects}

Zilliz Cloud 还提供 BYOC 方案，使组织能够将应用和数据托管在自己的云账号中，而不是依赖 Zilliz Cloud 的基础设施。BYOC 方案可部署为 BYOC 或 BYOC-I 模式，具体取决于你是否允许 Zilliz Cloud 通过跨账号权限代表你管理基础设施资源。详情请参阅 [BYOC Overview](/docs/byoc/byoc-intro)。

你可以使用 Zilliz Cloud Terraform Provider 创建 BYOC 或 BYOC-I project，并在你的 VPC 中部署相关 data plane resources。详情请参阅以下资源、数据源和教程：

**资源**

- [BYOC Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_project)

- [BYOC-I Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project)

- [BYOC-I Project Agent (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_agent)

- [BYOC-I Project Settings (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_settings)

**数据源**

- [BYOC-I Project Settings (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_i_project_settings)

- [External ID (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/external_id)

- [GCP Service Account (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/gcp_service_account)

**教程**

- [Create a BYOC Project using Terraform](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-project)

- [Create a BYOC-I Project using Terraform](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-i-project)

- [Prepare Resources for AWS BYOC Project Setup](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-aws-byoc)

- [Prepare Resources for GCP BYOC Project Setup](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-gcp-byoc)

- [Configuring Client-Side Encryption (CSE) for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-aws-cse-for-byoc-cluster)

- [Manage Milvus Cluster in BYOC Environments](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/managing-milvus-in-byoc)

