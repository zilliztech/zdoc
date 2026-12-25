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
description: "全局平面中备份的控制平面操作。 | Cloud"
sidebar_position: 46
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# backups

全局平面中备份的控制平面操作。

通过 `zilliz_sdk.control._generated.global_plane.backups` 模块中的 `GeneratedBackupsClient` 暴露全局控制平面备份操作。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.backups.GeneratedBackupsClient
```

- 客户端: `GeneratedBackupsClient` — `client.backups`
- 全局控制面

## 方法\{#methods}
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
