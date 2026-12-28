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
description: "Check Studio access and explicitly request organization-wide Spark and Ray access. | Cloud"
sidebar_position: 506
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# studio

Check Studio access and explicitly request organization-wide Spark and Ray access.

StudioClient checks Zilliz Studio access and submits organization-wide Spark and Ray access requests.

## Client\{#client}

```python
zilliz_sdk.control.studio.StudioClient
```

- Client: `StudioClient` — `client.studio`
- Global control plane

## Methods\{#methods}
- [`access()`](./studio/access.md)
- [`request_access()`](./studio/request_access.md)
