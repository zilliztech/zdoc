---
title: "spark | Cloud"
slug: /cloud-sdk/services/spark
sidebar_label: "spark"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 Compute Gateway 操作按需 Spark Connect 会话的数据面客户端。 | Cloud"
sidebar_position: 440
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# spark

通过 Compute Gateway 操作按需 Spark Connect 会话的数据面客户端。

## 客户端\{#client}

```python
zilliz_sdk.data.spark.SparkDataClient
```

- 客户端: `SparkDataClient` — `client.spark`
- 数据面

## 方法\{#methods}
- [`channel_builder()`](./spark/channel_builder.md)
- [`close()`](./spark/close.md)
- [`cluster()`](./spark/cluster.md)
- [`connect()`](./spark/connect.md)
- [`prepare()`](./spark/prepare.md)
- [`stop()`](./spark/stop.md)

## 子客户端\{#sub-clients}
- [`jobs`](./spark/jobs.md)
