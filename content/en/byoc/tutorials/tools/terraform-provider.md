---
title: "Terraform Provider | BYOC"
slug: /terraform-provider
sidebar_label: "Terraform Provider"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz offers a fully managed Milvus service, streamlining the deployment and scaling of vector search applications with security in mind, and eliminating the need to build and maintain complex infrastructure, including both the cloud infrastructure Zilliz provides and your own. | BYOC"
type: origin
token: BX6iwjUzLi7udfksJoxc7jK1nsW
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Terraform Provider

Zilliz offers a fully managed Milvus service, streamlining the deployment and scaling of vector search applications with security in mind, and eliminating the need to build and maintain complex infrastructure, including both the cloud infrastructure Zilliz provides and your own.

The [Zilliz Cloud Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) is an open-source Infrastructure as Code (IaC) solution that enables you to dynamically build, change, and version your Zilliz Cloud resources. Before using it, you must configure the provider with proper credentials, such as a Zilliz Cloud API key with appropriate permissions. To get up and running quickly, start with the [Getting Started guide](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start).

## Authentication\{#authentication}

<NextChannel action="exclude">

Before you begin a resource deployment using Terraform, you must authenticate Terraform with the Zilliz Cloud platform. You must use a Zilliz Cloud API key with the appropriate permissions to complete authentication before cloud-plane operations with this Terraform provider. To create a Zilliz Cloud API key, follow these steps:

<Procedures>

1. Sign in to the [Zilliz Cloud console](https://cloud.zilliz.com/login).

1. On the right of the top navigation bar, click **API Keys**.

1. Click **+ API Key** in the top right corner on the API Keys page.

1. In the **Create API Key** dialog box that appears, enter an API key name and configure its access privileges, and click **Create** to generate an API key.

</Procedures>

For more information about managing API keys, refer to [API Keys](/docs/byoc/manage-api-keys).

</NextChannel>

<NextChannel action="include">

Before using the Terraform provider, configure it with a Zilliz Cloud API key that has the permissions required for the resources you manage. For applications and automated workflows, use a service account API key.

To obtain a service account API key:

<Procedures>

1. [Create a service account](./manage-service-accounts) and assign only the roles required for your Terraform operations.

1. [Create an API key](./manage-api-keys-next) for the service account. Copy or download the key when it is displayed and store it securely.

1. Configure the provider to use the API key.

</Procedures>

For API key management and rotation, see [API Keys](./manage-api-keys-next).

</NextChannel>

The provider accepts the following arguments:

- `api_key`: The Zilliz Cloud API key used for authentication. It can also be provided through the `ZILLIZCLOUD_API_KEY` environment variable.

- `host_address`: The address of the Zilliz Cloud control plane.

- `region_id`: The default cloud region used by certain resources.

- `qps` / `burst`: Rate-limit controls for API calls, defaulting to 10.0 and 10 respectively.

To perform data-plane operations, such as collection manipulation, search, and query, you need to use a colon-separated username and password of the target cluster, in the format `username:password`, as the cluster access token.

Among the resources listed below, use Zilliz Cloud APIs for clusters, users & roles, and BYOC projects resources. And use the cluster access token for database, collection & aliases, partition, and index resources.

## Manageable Resources\{#manageable-resources}

Currently, you can use this provider to manage the following types of resources:

### Clusters\{#clusters}

A [Zilliz Cloud cluster](/docs/manage-cluster) is a Milvus instance that operates on Zilliz Cloud. Zilliz Cloud categorizes its clusters into various offerings, including **Free**, **Serverless**, **Dedicated (Standard)**, **Dedicated (Enterprise)**, **On-Demand**, **Global**, and **Bring Your Own Cloud (BYOC)**. For details on these offerings, refer to the [Detailed Plan Comparison](/docs/select-zilliz-cloud-service-plans).

You can use the Zilliz Cloud Terraform Provider to create and manage clusters of any specific offering. For details, refer to the resources, data sources, and tutorials below:

<Admonition type="info" title="Notes">

When using the Terraform Provider with BYOC, only dedicated and BYOC cluster types are supported. Free and Serverless cluster creation is not available in BYOC projects.

</Admonition>

**Resources**

- [Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [On-Demand Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [Global Cluster (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

**Data Sources**

- [Cluster (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster)

- [Clusters (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/clusters)

- [Cluster Versions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster_versions)

- [Regions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/regions)

- [Cloud Providers (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cloud_providers)

**Tutorials**

- [Create a Free Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-free-cluster)

- [Create a Serverless Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-serverless-cluster)

- [Create a Dedicated Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-standard-cluster)

- [Scale Cluster](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/scale-cluster)

- [Migrating from Fixed CU Size to CU Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-cluster-autoscaling)

- [Migrating from Fixed Replica to Replica Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-replica-autoscaling)

- [Configuring a Custom Bucket for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)

- [Import Existing Clusters into Terraform Management](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)

For a step-by-step walkthrough of binding a pre-created storage container to each cluster in Azure BYOC projects, see [Use Custom Buckets](./use-custom-bucket-azure).

### Database\{#database}

In Zilliz Cloud, a [database](/docs/database) serves as a logical unit for organizing and managing data. It is available only in dedicated clusters. Upon the creation of a cluster, a default database will be created. For details about how to manage database using Zilliz Cloud Terraform Provider, refer to the resources and data sources below:

- [Database (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [Databases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### Collection & Aliases\{#collection-and-aliases}

A [collection](/docs/manage-collections) is a two-dimensional table with fixed columns and variant rows. Each column represents a field, and each row represents an entity. For details about how to manage collections using Zilliz Cloud Terraform Provider, refer to the following resources and data sources below:

- [Aliases (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [Collection (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [Aliases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [Collections (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### Partition\{#partition}

A partition is a subset of a collection. Each partition shares the same data structure with its parent collection but contains only a subset of the data in the collection. This page helps you understand how to manage partitions. For details on how to manage partitions using Zilliz Cloud Terraform Provider, refer to the following resources and data sources below:

- [Partitions (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [Partitions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### Index\{#index}

Zilliz Cloud employs [AUTOINDEX](/docs/autoindex-explained) to enable efficient similarity searches. It also offers these [metric types](/docs/search-metrics-explained): **Cosine Similarity** (COSINE), **Euclidean Distance** (L2), **Inner Product** (IP), **JACCARD**, and **HAMMING** to measure the distances between vector embeddings. AUTOINDEX also applies to scalar fields to accelerate metadata filtering. For details about how to manage indexes using Zilliz Cloud Terraform Provider, refer to the following resources and data sources below:

- [Index (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [Indexes (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### Users & Roles\{#users-and-roles}

In Zilliz Cloud, you can create cluster users and assign them cluster roles to define the privileges, achieving data security. A user represents a database user with properly configured credentials and is assigned a set of roles, while a role is an entity that encapsulates a set of privileges and can be assigned to users. You can use this section's resources and data sources to implement role-based access control (RBAC). For details, refer to the resource and data sources below:

- [User (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [Users (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [Role (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [Roles (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### Backup and Restore\{#backup-and-restore}

You can use the provider to configure automated backups for a cluster, including backup frequency, retention period, and cross-region copies. For details, refer to the resource below:

- [Backup Policy (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### Projects\{#projects}

A project is a unit that organizes clusters and their associated resources in Zilliz Cloud. You can use the provider to create and manage projects, and to retrieve the project IDs required by other resources. For details, refer to the following:

- [Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [Project (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Retrieving Project IDs in Your Zilliz Cloud Account](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API Keys\{#api-keys}

You can use the provider to create and manage shared API keys with scoped permissions. For details, refer to the resource below:

- [API Key (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### Private Connectivity\{#private-connectivity}

You can use the provider to manage private link endpoints for a project and their whitelists, enabling private connectivity between your VPC and Zilliz Cloud. For details, refer to the following:

**Resources**

- [Private Endpoint (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint)

- [Private Endpoint Whitelist (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint_whitelist)

**Data Sources**

- [Private Endpoints (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoints)

- [Private Endpoint Services (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoint_services)

- [BYOC VPC Endpoint Service (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_vpc_endpoint_service)

**Tutorials**

- [Connecting Privately to Zilliz Cloud with AWS PrivateLink](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/aws-privatelink)

### Volumes\{#volumes}

You can use the provider to manage volumes in a Zilliz Cloud project. For details, refer to the resource below:

- [Volume (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)

### BYOC projects\{#byoc-projects}

Zilliz Cloud also offers a BYOC solution that enables organizations to host applications and data in their own cloud accounts rather than relying on Zilliz Cloud's infrastructure. The BYOC solution can be deployed in either BYOC or BYOC-I mode, depending on whether you permit Zilliz Cloud to manage your infrastructure resources on your behalf through cross-account permissions. For details, refer to [BYOC Overview](/docs/byoc/byoc-intro).

You can use the Zilliz Cloud Terraform Provider to create a BYOC or BYOC-I project and deploy related data plane resources within your VPC. For details, refer to the resources, data sources, and tutorials below:

**Resources**

- [BYOC Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_project)

- [BYOC-I Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project)

- [BYOC-I Project Agent (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_agent)

- [BYOC-I Project Settings (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_settings)

**Data Sources**

- [BYOC-I Project Settings (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_i_project_settings)

- [External ID (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/external_id)

- [GCP Service Account (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/gcp_service_account)

**Tutorials**

- [Create a BYOC Project using Terraform](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-project)

- [Create a BYOC-I Project using Terraform](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-i-project)

- [Prepare Resources for AWS BYOC Project Setup](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-aws-byoc)

- [Prepare Resources for GCP BYOC Project Setup](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-gcp-byoc)

- [Configuring Client-Side Encryption (CSE) for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-aws-cse-for-byoc-cluster)

- [Manage Milvus Cluster in BYOC Environments](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/managing-milvus-in-byoc)

