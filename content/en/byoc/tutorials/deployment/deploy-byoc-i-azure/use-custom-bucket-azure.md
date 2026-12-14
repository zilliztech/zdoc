---
title: "Use Custom Buckets | BYOC"
slug: /use-custom-bucket-azure
beta: CONTACT SALES
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "In a BYOC project, all Dedicated clusters within the same data plane share the same object storage bucket provisioned at deployment time. If you want to isolate storage for each cluster — for data governance, compliance, or cost attribution — you can bind a pre-created Azure storage container to each cluster at creation time through the `bucketinfo` setting of the Zilliz Cloud Terraform Provider. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-use-custom-bucket-azure
sidebar_label: "Use Custom Buckets"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-custom-bucket-azure/source.md"

---

import Admonition from '@theme/Admonition';

# Use Custom Buckets

In a BYOC project, all Dedicated clusters within the same data plane share the same object storage bucket provisioned at deployment time. If you want to isolate storage for each cluster — for data governance, compliance, or cost attribution — you can bind a pre-created Azure storage container to each cluster at creation time through the `bucket_info` setting of the Zilliz Cloud Terraform Provider.

<Admonition type="info" title="Notes">

- Storage containers are created and owned by you. Zilliz Cloud does not create buckets on your behalf, and the container must exist before you create the cluster.

- `bucket_info` is set **at cluster creation only** and cannot be changed afterward. Plan your bucket-per-cluster layout before creating any cluster.

</Admonition>

## Constraints\{#constraints}

- `bucket_info` applies to clusters in BYOC projects only.

- It is a create-time-only setting. Modifying `bucket_info` after the cluster is created fails with `Cannot change bucket info after cluster is created`. To use a different container, back up your data, destroy the cluster, and recreate it with the new `bucket_info`.

- Custom buckets are currently configured through the [Zilliz Cloud Terraform Provider](/docs/byoc/terraform-provider).

## Prerequisites\{#prerequisites}

- A BYOC project on Azure. For details, see [Deploy BYOC-I on Microsoft Azure](/docs/byoc/deploy-byoc-i-azure).

- Terraform and the Zilliz Cloud Terraform Provider installed and authenticated. The provider authenticates through a Zilliz Cloud API key, which can be provided via the `ZILLIZCLOUD_API_KEY` environment variable. For details, see [Terraform Provider](/docs/byoc/terraform-provider).

- A storage account in the region of your BYOC data plane, with one or more containers to bind to clusters.

- The identity used by the BYOC data plane has the **Storage Blob Data Contributor** role on the storage account. Containers created at the storage-account level inherit this assignment, so newly created containers are writable by the data plane without extra per-container configuration.

## Prepare a custom container\{#prepare-a-custom-container}

On Azure, object storage lives in a **container** within a **storage account**. You can create a container with any tool you prefer. The following example uses the Azure CLI:

```bash
az storage container create \
  --account-name <storage-account-name> \
  -n <container-name> \
  --auth-mode login
```

<Admonition type="info" title="bucket_name format on Azure">

When binding the container to a cluster, the `bucket_name` value MUST follow the `container/storageaccount` format — for example, `milvus-custom-bucket/zillizprojbb227f2a4bb`. A bare container name or an S3-style bucket name is either rejected with error `96058` or, worse, accepted while cluster data silently lands in the built-in shared bucket.

</Admonition>

## Create a cluster bound to the container\{#create-a-cluster-bound-to-the-container}

The following example creates a Dedicated cluster whose data is persisted in the custom container:

```plaintext
provider "zillizcloud" {}

resource "zillizcloud_cluster" "az_custom_bucket" {
  cluster_name = "az-custom-bucket-inst"
  project_id   = "proj-xxxxxxxxxxxxxxxx"
  region_id    = "az-westus3"
  plan         = "BusinessCritical"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  replica      = 1

  bucket_info = {
    bucket_name = "milvus-custom-bucket/zillizprojbb227f2a4bb" # container/storageaccount
    prefix      = "milvus"                                      # no leading/trailing slashes
  }
}
```

In the resource above,

- `bucket_info.bucket_name`: The container to bind, in the `container/storageaccount` format. Replace the example value with your own.

- `bucket_info.prefix`: (Optional) The path prefix for cluster data within the container, without leading or trailing slashes. If omitted, data is written to the container root.

- Adjust `project_id`, `region_id`, `plan`, `cu_type`, `cu_size`, and `replica` to your project and workload.

Then apply the configuration:

```bash
terraform init
terraform plan
terraform apply
```

Before applying, check the `terraform plan` output and confirm the `bucket_info` block appears as expected. Once the cluster is created, verify the binding as described in Verify.

## One container per cluster across use cases\{#one-container-per-cluster-across-use-cases}

A common pattern is to pre-provision one container per use case — for example, ten containers for ten workloads — and bind each cluster to its own container. Because `bucket_info` is immutable after creation, define the mapping in Terraform so each cluster is created with the right container:

```plaintext
locals {
  usecases = {
    "alpha" = { bucket_name = "milvus-alpha/zillizprojexample", prefix = "milvus" }
    "beta"  = { bucket_name = "milvus-beta/zillizprojexample",  prefix = "milvus" }
    # ... one entry per use case
  }
}

resource "zillizcloud_cluster" "per_usecase" {
  for_each     = local.usecases
  cluster_name = "cluster-${each.key}"
  project_id   = "proj-xxxxxxxxxxxxxxxx"
  region_id    = "az-westus3"
  plan         = "BusinessCritical"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  replica      = 1

  bucket_info = each.value
}
```

<Admonition type="info" title="Notes">

- Create all containers before running `terraform apply`. A cluster cannot be re-bound after creation.

- Do not bind multiple clusters to the same container; one container per cluster keeps data isolation intact.

</Admonition>

## Verify\{#verify}

1. Read the configuration back from the Terraform state or describe the cluster and confirm `bucket_info` holds the expected `container/storageaccount` value and prefix.

1. Write some data into the cluster, then check the container in the Azure portal or with the Azure CLI. Cluster data appears under `<prefix>/<clusterId>/` — for example, `milvus/34ac681acb0d055/` containing `insert_log/`, `stats_log/`, and `json_stats/` paths.

1. If data instead appears under the built-in shared bucket, the `bucket_name` format was wrong. Double-check the `container/storageaccount` format and recreate the cluster.

## FAQs\{#faqs}

**Why did my apply fail with `96058`?**

The `bucket_name` value does not follow the Azure `container/storageaccount` format. See the format callout in Prepare a custom container.

**Can I change the bucket of an existing cluster?**

No. `bucket_info` is immutable after creation. To use a different container, back up your data, destroy the cluster with `terraform destroy`, and recreate it with the new `bucket_info`. Destroying the cluster does not delete the container or its objects; clean up storage yourself.

**Does Zilliz Cloud create the container for me?**

No. Containers are created and managed by you, by any means you prefer — Azure portal, Azure CLI, Terraform, or otherwise.

## Related\{#related}

- [Create Cluster](/docs/byoc/create-cluster)

- [Terraform Provider](/docs/byoc/terraform-provider)

- [Deploy BYOC-I on Microsoft Azure](/docs/byoc/deploy-byoc-i-azure)

- Upstream guide: [Configuring a Custom Bucket for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)
