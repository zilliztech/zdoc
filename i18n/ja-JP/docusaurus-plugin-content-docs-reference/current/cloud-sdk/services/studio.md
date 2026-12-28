---
title: "studio | Cloud"
slug: /cloud-sdk/services/studio
sidebar_label: "studio"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Studioアクセスを確認し、組織全体のSparkおよびRayアクセスを明示的にリクエストします。 | Cloud"
sidebar_position: 506
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# studio

Studioアクセスを確認し、組織全体のSparkおよびRayアクセスを明示的にリクエストします。

StudioClient は Zilliz Studio へのアクセスを確認し、組織全体の Spark および Ray アクセス要求を送信します。

## Client\{#client}

```python
zilliz_sdk.control.studio.StudioClient
```

- Client: `StudioClient` — `client.studio`
- Global control plane

## Methods\{#methods}
- [`access()`](./studio/access.md)
- [`request_access()`](./studio/request_access.md)
