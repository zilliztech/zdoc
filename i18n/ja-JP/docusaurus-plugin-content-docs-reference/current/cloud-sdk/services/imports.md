---
title: "imports | Cloud"
slug: /cloud-sdk/services/imports
sidebar_label: "imports"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "インポートに関するグローバルコントロールプレーンでの操作。 | Cloud"
sidebar_position: 116
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# imports

インポートに関するグローバルコントロールプレーンでの操作。

`imports` マウントは、グローバルコントロールプレーンでインポート操作を管理するための `GeneratedImportsClient` クラスを公開します。このクラスは `zilliz_sdk.control._generated.global_plane.imports` で定義されています。

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.imports.GeneratedImportsClient
```

- Client: `GeneratedImportsClient` — `client.imports`
- Global control plane

## Methods\{#methods}
- [`create_import_job()`](./imports/create_import_job.md)
- [`get_import_job_progress()`](./imports/get_import_job_progress.md)
- [`iter_imports()`](./imports/iter_imports.md)
- [`list_imports()`](./imports/list_imports.md)
