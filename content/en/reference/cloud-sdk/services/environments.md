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
description: "Exposes regional metadata for compute specs and Ray runtime information. | Cloud"
sidebar_position: 171
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# environments

Exposes regional metadata for compute specs and Ray runtime information.

The `EnvironmentsClient` class provides regional metadata, including compute specifications and Ray runtime information. It is defined in the `zilliz_sdk.control.environments` module.

## Client\{#client}

```python
zilliz_sdk.control.environments.EnvironmentsClient
```

- Client: `EnvironmentsClient` — `client.environments`
- Region control plane

## Methods\{#methods}
- [`get_ray_runtime_info()`](./environments/get_ray_runtime_info.md)
- [`list_compute_specs()`](./environments/list_compute_specs.md)
