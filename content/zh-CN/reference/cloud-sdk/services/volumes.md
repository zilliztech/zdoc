---
title: "volumes | Cloud"
slug: /cloud-sdk/services/volumes
sidebar_label: "volumes"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "VolumesClient 提供跨控制平面和数据平面的卷操作，包括读取和上传。 | Cloud"
sidebar_position: 474
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# volumes

VolumesClient 提供跨控制平面和数据平面的卷操作，包括读取和上传。

`VolumesClient` 定义于 `zilliz_sdk.data.volumes`，是卷操作的统一客户端。它将控制面操作与数据面读取和上传归组在一起。

## 客户端\{#client}

```python
zilliz_sdk.data.volumes.VolumesClient
```

- 客户端: `VolumesClient` — `client.volumes`
- 数据面

## 方法\{#methods}
- [`apply_upload_credentials()`](./volumes/apply_upload_credentials.md)
- [`apply_volume()`](./volumes/apply_volume.md)
- [`arrow_fs()`](./volumes/arrow_fs.md)
- [`create_volume()`](./volumes/create_volume.md)
- [`delete_files()`](./volumes/delete_files.md)
- [`delete_volume()`](./volumes/delete_volume.md)
- [`delete_volume_files()`](./volumes/delete_volume_files.md)
- [`describe_volume()`](./volumes/describe_volume.md)
- [`download()`](./volumes/download.md)
- [`get_read_url()`](./volumes/get_read_url.md)
- [`iter_files()`](./volumes/iter_files.md)
- [`iter_volumes()`](./volumes/iter_volumes.md)
- [`list_files()`](./volumes/list_files.md)
- [`list_volume_files()`](./volumes/list_volume_files.md)
- [`list_volumes()`](./volumes/list_volumes.md)
- [`modify_volume()`](./volumes/modify_volume.md)
- [`presign_read()`](./volumes/presign_read.md)
- [`presign_volume_read()`](./volumes/presign_volume_read.md)
- [`read_bytes()`](./volumes/read_bytes.md)
- [`upload()`](./volumes/upload.md)
- [`fs()`](./volumes/fs.md)
- [`write_bytes()`](./volumes/write_bytes.md)
