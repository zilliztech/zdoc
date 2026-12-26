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
description: "Compute Gateway 経由で接続する、オンデマンド Ray クラスター用のデータプレーンクライアントです。 | Cloud"
sidebar_position: 432
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# ray

Compute Gateway 経由で接続する、オンデマンド Ray クラスター用のデータプレーンクライアントです。

`zilliz_sdk.data.ray` の `RayDataClient` は、Compute Gateway を通じてオンデマンド Ray クラスターを操作するためのデータプレーンのエントリポイントとして機能します。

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
