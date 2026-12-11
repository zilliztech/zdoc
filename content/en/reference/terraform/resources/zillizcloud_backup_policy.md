---
title: "zillizcloud_backup_policy (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_backup_policy
sidebar_label: "zillizcloud_backup_policy"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages automated backups for a Zilliz Cloud cluster, including backup frequency, retention period, and optional cross-region backup copies. | Cloud"
sidebar_position: 2
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_backup_policy (Resource)

Manages automated backups for a Zilliz Cloud cluster, including backup frequency, retention period, and optional cross-region backup copies.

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


# Basic backup policy - backup on weekdays
resource "zillizcloud_backup_policy" "basic" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,2,3,4,5" # Monday through Friday
  start_time     = "02:00-04:00"
  retention_days = 7
  enabled        = true
}

# Advanced backup policy with cross-region copies
resource "zillizcloud_backup_policy" "with_cross_region" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,3,5,7" # Monday, Wednesday, Friday, Sunday
  start_time     = "03:00-05:00"
  retention_days = 14
  enabled        = true
  cross_region_copies = [
    {
      region_id      = "aws-us-west-2"
      retention_days = 7
    },
    {
      region_id      = "aws-eu-west-1"
      retention_days = 5
    }
  ]
}
```

## Schema\{#schema}

- `cluster_id` (String) **Required**\
    The ID of the cluster to configure the backup policy for.

    You can obtain this value from the output of the `zillizcloud_cluster` resource.
- `cross_region_copies` (Attributes List)\
    Configuration for cross-region backup copies.

    This allows you to replicate backups to other regions for disaster recovery purposes.
    - `region_id` (String) **Required**\
        The target region ID for the cross-region backup copy.

        Example: `aws-us-west-2`
    - `retention_days` (Number) **Required**\
        The number of days to retain cross-region backup copies.

        **Valid range:** 1-30 days
- `enabled` (Boolean)\
    Whether the backup policy is enabled.

    Defaults to `true`.
- `frequency` (String) **Required**\
    The backup frequency specified as days of the week.

    Use a comma-separated list of numbers where 1=Monday through 7=Sunday.

    **Examples:**
    - `"1,2,3,4,5"` - Backup on weekdays
    - `"1,3,5"` - Backup on Monday, Wednesday, Friday
    - `"7"` - Backup on Sunday only
- `id` (String) **Read-only**\
    The unique identifier for the backup policy resource.

    **Format:** `/clusters/{cluster_id}/backups/policy`
- `region_id` (String) **Required**\
    The region ID where the cluster is located.

    Example: `aws-us-east-1`, `gcp-us-west1`
- `retention_days` (Number) **Required**\
    The number of days to retain backups.

    **Valid range:** 1-30 days
- `start_time` (String) **Required**\
    The time window during which backups can start.

    **Format:** `HH:MM-HH:MM` (24-hour format, UTC)

    **Example:** `"02:00-04:00"` - Backups can start between 2:00 AM and 4:00 AM UTC