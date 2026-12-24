---
title: "backups | Cloud"
slug: /cloud-sdk/services/backups
sidebar_label: "backups"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Control-plane operations for backups in the global plane. | Cloud"
sidebar_position: 46
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# backups

Control-plane operations for backups in the global plane.

Exposes global control-plane backup operations through `GeneratedBackupsClient` from the `zilliz_sdk.control._generated.global_plane.backups` module.

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.backups.GeneratedBackupsClient
```

- Client: `GeneratedBackupsClient` — `client.backups`
- Global control plane

## Methods\{#methods}
- [`create_backup()`](./backups/create_backup.md)
- [`delete_backup()`](./backups/delete_backup.md)
- [`describe_backup()`](./backups/describe_backup.md)
- [`export_backup()`](./backups/export_backup.md)
- [`get_backup_policy()`](./backups/get_backup_policy.md)
- [`iter_backups()`](./backups/iter_backups.md)
- [`list_backups()`](./backups/list_backups.md)
- [`restore_cluster_backup()`](./backups/restore_cluster_backup.md)
- [`restore_collection_backup()`](./backups/restore_collection_backup.md)
- [`set_backup_policy()`](./backups/set_backup_policy.md)
