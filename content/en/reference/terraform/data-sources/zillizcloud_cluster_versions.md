---
title: "zillizcloud_cluster_versions (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster_versions
sidebar_label: "zillizcloud_cluster_versions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists eligible Milvus version series and channels for Dedicated cluster creation or backup restoration. | Cloud"
sidebar_position: 29
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_versions (Data Source)

Lists eligible Milvus version series and channels for Dedicated cluster creation or backup restoration.

## Example Usage\{#example-usage}

```terraform
data "zillizcloud_cluster_versions" "create" {
  region_id = "aws-us-east-2"
}

data "zillizcloud_cluster_versions" "restore" {
  backup_id = "backup-xxxxxxxxxxxxxxxx"
}

output "creation_candidates" {
  value = data.zillizcloud_cluster_versions.create.regions
}

output "restore_candidates" {
  value = data.zillizcloud_cluster_versions.restore.regions
}
```

## Schema\{#schema}

- `backup_id` (String)\
    Backup ID to query for restoration. The API resolves the source region when region_id is omitted.
- `region_id` (String)\
    Region to query. Required for creation. During restore, a region other than the backup's source region yields an empty list.
- `regions` (Attributes List) **Read-only**\
    Eligible versions grouped by region. The API returns at most one region. List order does not imply a default selection.
    - `region_id` (String) **Read-only**\
        Region ID.
    - `versions` (Attributes List) **Read-only**\
        Eligible Milvus versions.
        - `channel` (String) **Read-only**\
            Version channel, such as GA, PUBLIC_PREVIEW, or ORIGIN.
        - `milvus_version` (String) **Read-only**\
            Milvus version series.