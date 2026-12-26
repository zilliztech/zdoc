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
description: "用于 Spark 数据平面的客户端，支持通过 Compute Gateway 按需创建 Spark Connect 会话。 | Cloud"
sidebar_position: 440
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# spark

用于 Spark 数据平面的客户端，支持通过 Compute Gateway 按需创建 Spark Connect 会话。

`SparkDataClient` 定义于 `zilliz_sdk.data.spark`，提供对通过 Compute Gateway 按需创建的 Spark Connect 会话的数据平面访问。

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
- [`start()`](./spark/start.md)
- [`status()`](./spark/status.md)

## 子客户端\{#sub-clients}
- [`jobs`](./spark/jobs.md)
