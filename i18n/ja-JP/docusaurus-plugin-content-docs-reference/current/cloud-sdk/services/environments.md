---
title: "environments | Cloud"
slug: /cloud-sdk/services/environments
sidebar_label: "environments"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "コンピュートスペックのリージョンメタデータと Ray ランタイム情報を公開します。 | Cloud"
sidebar_position: 171
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# environments

コンピュートスペックのリージョンメタデータと Ray ランタイム情報を公開します。

`EnvironmentsClient` クラスは、コンピュート仕様や Ray ランタイム情報を含むリージョンごとのメタデータを提供します。このクラスは `zilliz_sdk.control.environments` モジュールで定義されています。

## Client\{#client}

```python
zilliz_sdk.control.environments.EnvironmentsClient
```

- Client: `EnvironmentsClient` — `client.environments`
- Region control plane

## Methods\{#methods}
- [`get_ray_runtime_info()`](./environments/get_ray_runtime_info.md)
- [`list_compute_specs()`](./environments/list_compute_specs.md)
