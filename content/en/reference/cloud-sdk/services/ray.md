---
title: "ray | Cloud"
slug: /cloud-sdk/services/ray
sidebar_label: "ray"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Data-plane client for on-demand Ray clusters, connecting via the Compute Gateway. | Cloud"
sidebar_position: 432
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# ray

Data-plane client for on-demand Ray clusters, connecting via the Compute Gateway.

The `RayDataClient` in `zilliz_sdk.data.ray` serves as the data-plane entry point for working with on-demand Ray clusters through the Compute Gateway.

## Client\{#client}

```python
zilliz_sdk.data.ray.RayDataClient
```

- Client: `RayDataClient` — `client.ray`
- Data plane

## Methods\{#methods}
- [`close()`](./ray/close.md)
- [`cluster()`](./ray/cluster.md)
- [`connect()`](./ray/connect.md)
- [`prepare()`](./ray/prepare.md)
- [`run()`](./ray/run.md)
- [`runtime_info()`](./ray/runtime_info.md)
- [`stop()`](./ray/stop.md)
- [`read_milvus()`](./ray/read_milvus.md)
- [`start()`](./ray/start.md)
- [`status()`](./ray/status.md)
- [`write_milvus()`](./ray/write_milvus.md)
