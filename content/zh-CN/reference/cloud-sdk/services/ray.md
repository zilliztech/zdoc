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
description: "用于按需 Ray 集群的数据面客户端，通过 Compute Gateway 连接。 | Cloud"
sidebar_position: 432
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# ray

用于按需 Ray 集群的数据面客户端，通过 Compute Gateway 连接。

`zilliz_sdk.data.ray` 中的 `RayDataClient` 是通过 Compute Gateway 处理按需 Ray 集群的数据平面入口点。

## 客户端\{#client}

```python
zilliz_sdk.data.ray.RayDataClient
```

- 客户端: `RayDataClient` — `client.ray`
- 数据面

## 方法\{#methods}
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
