---
title: "zillizcloud_cluster (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cluster resource. If 'plan', 'cu_size' and 'cu_type' are not specified, then a free cluster is created. | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster (Resource)

Cluster resource. If 'plan', 'cu_size' and 'cu_type' are not specified, then a free cluster is created.

## Example Usage\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}

data "zillizcloud_project" "default" {
  # Fetching the default project information to be used in cluster provisioning
}

resource "zillizcloud_cluster" "free_plan_cluster" {
  cluster_name = "Cluster-01"                        # The name of the cluster
  plan         = "Free"                              # The service plan for the cluster The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_cluster" "serverless_plan_cluster" {
  cluster_name = "Cluster-02"                        # The name of the cluster
  plan         = "Serverless"                        # The service plan for the cluster# The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "standard_plan_cluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Standard"                          # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "enterprise_plan_cluster" {
  cluster_name = "Cluster-04"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

# Choose a version offered in the target region at creation.
resource "zillizcloud_cluster" "versioned_cluster" {
  cluster_name = "Cluster-versioned"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  project_id   = data.zillizcloud_project.default.id
  version = {
    milvus_version = "3.0.x"
    channel        = "PUBLIC_PREVIEW"
  }
}

# Create a cluster with CU autoscaling enabled from the start
resource "zillizcloud_cluster" "autoscaling_cluster" {
  cluster_name = "Cluster-05"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
}

# Create a cluster with both CU and replica autoscaling
resource "zillizcloud_cluster" "full_autoscaling_cluster" {
  cluster_name = "Cluster-06"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
  replica_settings = {
    dynamic_scaling = {
      min = 1
      max = 3
    }
  }
}

# Create a dedicated cluster and disable its public address.
# NOTE: disabling the public address requires a private link (Enterprise plan or
# higher). Private link setup is asynchronous: after registering a
# zillizcloud_private_endpoint, wait until the cluster's private_link_address is
# populated before setting public_address_enabled = false, otherwise the apply
# will fail with a clear error and you can simply re-apply a few minutes later.
resource "zillizcloud_cluster" "private_only_cluster" {
  cluster_name           = "Cluster-06"
  region_id              = "aws-us-east-2"
  plan                   = "Enterprise"
  cu_size                = 1
  cu_type                = "Performance-optimized"
  project_id             = data.zillizcloud_project.default.id
  public_address_enabled = false
}

# Use an AVAILABLE Azure CMEK integration registered in the target project and region.
# Its key_identifier must be a versionless URL: https://<vault>.vault.azure.net/keys/<key>.
variable "azure_cmek_integration_id" {
  type        = string
  description = "ID of an existing Azure CMEK integration."
}

variable "azure_cmek_cluster_version" {
  type = object({
    milvus_version = string
    channel        = string
  })
  description = "A Milvus version and channel supporting CMEK in the integration's region."
}

data "zillizcloud_customer_managed_encryption_key" "azure" {
  id = var.azure_cmek_integration_id

  lifecycle {
    postcondition {
      condition     = self.status == "AVAILABLE"
      error_message = "The Azure CMEK integration must be AVAILABLE before creating the cluster."
    }
  }
}

resource "zillizcloud_cluster" "azure_cmek_cluster" {
  cluster_name   = "Azure-CMEK-cluster"
  project_id     = data.zillizcloud_customer_managed_encryption_key.azure.project_id
  region_id      = data.zillizcloud_customer_managed_encryption_key.azure.region_id
  key_identifier = data.zillizcloud_customer_managed_encryption_key.azure.key_identifier
  plan           = "Enterprise"
  cu_size        = 1
  cu_type        = "Performance-optimized"
  version        = var.azure_cmek_cluster_version
}
```

## Schema\{#schema}

- `aws_cse_key_arn` (String)\
    Legacy alias for key_identifier. Existing configurations and state remain supported for all clouds. Prefer key_identifier for new configurations. If both fields are configured they must match; switching field names for the same key does not change the cluster. The effective key is immutable after creation.
- `bucket_info` (Attributes)\
    Bucket information for the cluster. Only used for BYOC clusters.
    - `bucket_name` (String) **Required**\
        The name of the bucket to be used for the cluster.
    - `prefix` (String)\
        The prefix within the bucket to use for the cluster. If not provided, the cluster will use the bucket's root directory.
- `cluster_name` (String) **Required**\
    The name of the cluster to be created. It is a string of no more than 32 characters.
- `connect_address` (String) **Read-only**\
    The endpoint used to connect to the cluster. For Free, Serverless and Dedicated clusters this is the public endpoint reachable from the internet; for BYOC clusters this is the internal address within your VPC.
- `create_time` (String) **Read-only**\
    The time at which the cluster has been created.
- `cu_settings` (Attributes)\
    Query CU (computing unit) scaling configuration for the cluster. The cu_settings and cu_size cannot be set simultaneously.
    - `dynamic_scaling` (Attributes)\
        Dynamic scaling configuration for query CUs (computing units).
        - `max` (Number)\
            Maximum number of query CUs (computing units) for autoscaling. Must be greater than or equal to min.
        - `min` (Number)\
            Minimum number of query CUs (computing units) for autoscaling. Must be at least 1.
    - `schedule_scaling` (Attributes List)\
        Scheduled scaling configuration for query CUs (computing units). Allows you to schedule CU scaling at specific times using cron expressions.
        - `cron` (String) **Required**\
            Cron expression defining when the scheduled scaling should occur.
        - `target` (Number) **Required**\
            Target number of query CUs (computing units) for the scheduled scaling. Must be at least 1.
        - `timezone` (String)\
            The timezone for the cron expression. Defaults to Etc/UTC.
- `cu_size` (Number)\
    The size of the CU to be used for the created cluster. It is an integer from 1 to 256.
- `cu_type` (String)\
    The type of the CU used for the Zilliz Cloud cluster to be created. Available options are Performance-optimized, Capacity-optimized and Tiered-storage.
- `description` (String) **Read-only**\
    An optional description about the cluster.
- `desired_status` (String)\
    The desired status of the cluster. Possible values are RUNNING and SUSPENDED. Defaults to RUNNING.
- `id` (String) **Read-only**\
    Cluster identifier
- `key_identifier` (String)\
    Encryption key identifier for a Dedicated cluster: an AWS KMS key ARN, GCP CryptoKey resource name, or versionless Azure AES Key Vault key URL. The key must be registered as an AVAILABLE CMEK integration in the same project and region. Supported for SaaS and BYOC subject to backend eligibility. Immutable after creation; omit both key fields on an existing cluster to preserve its key during in-place updates. When replacing an encrypted cluster (for example on version or project changes), explicitly set key_identifier (or "" to create an unencrypted replacement). The legacy aws_cse_key_arn alias is retained in state with the same value. When importing, the key can only be recovered if the cluster API returns it.
- `labels` (Map of String)\
    A map of labels to assign to the cluster. Labels are key-value pairs that can be used to organize and categorize clusters.
- `load_balancer_security_groups` (Set of String)\
    A set of security group IDs to associate with the load balancer of the cluster.
- `milvus_version` (String) **Read-only**\
    The Milvus version series currently reported by the cluster.
- `password` (String) **Read-only**\
    The password of the cluster user generated by default. It will not be displayed again, so note it down and securely store it.
- `plan` (String)\
    The plan tier of the Zilliz Cloud service. Available options are Serverless, Standard and Enterprise.
- `private_link_address` (String) **Read-only**\
    The private endpoint of the cluster. You can set up a private link to allow your VPS in the same cloud region to access your cluster.
- `project_id` (String) **Required**\
    The ID of the project where the cluster is to be created.
- `prompt` (String) **Read-only**\
    The statement indicating that this operation succeeds.
- `public_address_enabled` (Boolean)\
    Whether the cluster's public address is enabled. When omitted, the provider tracks the current value without managing it — new clusters default to enabled on the API side, and out-of-band changes (e.g. from the console) are preserved. Set it explicitly to manage the value declaratively. Only dedicated (non-BYOC) clusters have a public address; when disabled, the cluster is only reachable via its private link address. Disabling requires an active private link (Enterprise plan or higher); note that private link setup is asynchronous, so a newly registered `zillizcloud_private_endpoint` may take a few minutes before the public address can be disabled. This attribute does not apply to BYOC clusters (they have no public address); configuring it on a BYOC cluster is an error.
- `region_id` (String)\
    The ID of the region where the cluster is to be created. Required unless region_id is configured in the provider. If omitted, the provider's region_id is used.
- `replica` (Number)\
    The number of replicas for the cluster. If omitted, the API default/current value is used.
- `replica_settings` (Attributes)\
    Query CU replica scaling configuration for the cluster. The replica_settings and replica cannot be set simultaneously.
    - `dynamic_scaling` (Attributes)\
        Dynamic scaling configuration for query CU replicas.
        - `max` (Number)\
            Maximum number of query CU replicas for autoscaling. Must be greater than or equal to min.
        - `min` (Number)\
            Minimum number of query CU replicas for autoscaling. Must be at least 1.
    - `schedule_scaling` (Attributes List)\
        Scheduled scaling configuration for query CU replicas. Allows you to schedule replica scaling at specific times using cron expressions.
        - `cron` (String) **Required**\
            Cron expression defining when the scheduled scaling should occur.
        - `target` (Number) **Required**\
            Target number of query CU replicas for the scheduled scaling. Must be at least 1.
        - `timezone` (String)\
            The timezone for the cron expression. Defaults to Etc/UTC.
- `status` (String)\
    The current status of the cluster. Possible values are RUNNING, SUSPENDING, SUSPENDED, and RESUMING.
- `timeouts` (Block)
    - `create` (String)\
        Timeout defaults to 45 mins. Accepts a string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
    - `update` (String)\
        Timeout defaults to 30 mins. Accepts a string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
- `username` (String) **Read-only**\
    The name of the cluster user generated by default.
- `version` (Attributes)\
    Milvus version selected when creating a Dedicated cluster. Adding, removing, or changing this selection on an existing cluster plans a replacement that can delete cluster data. Keep it unset for existing or imported clusters that should be preserved. Use the cluster upgrade workflow to change their running version.
    - `channel` (String) **Required**\
        The channel of the selected Milvus version.
    - `milvus_version` (String) **Required**\
        Milvus version series, such as `2.6.x`.