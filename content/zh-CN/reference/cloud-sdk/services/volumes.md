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
description: "统一 Volume 客户端，提供覆盖控制面与数据面的 Volume 操作，包括读取和上传。 | Cloud"
sidebar_position: 474
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# volumes

统一 Volume 客户端，提供覆盖控制面与数据面的 Volume 操作，包括读取和上传。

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
