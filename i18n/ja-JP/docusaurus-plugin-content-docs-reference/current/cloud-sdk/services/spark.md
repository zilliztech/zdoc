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
description: "Compute Gateway を介したオンデマンドの Spark Connect セッションをサポートする、Spark データプレーン用のクライアント。 | Cloud"
sidebar_position: 440
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# spark

Compute Gateway を介したオンデマンドの Spark Connect セッションをサポートする、Spark データプレーン用のクライアント。

`zilliz_sdk.data.spark` で定義されている `SparkDataClient` は、Compute Gateway を通じてオンデマンドで作成される Spark Connect セッションへのデータプレーンアクセスを提供します。

## Client\{#client}

```python
zilliz_sdk.data.spark.SparkDataClient
```

- Client: `SparkDataClient` — `client.spark`
- Data plane

## Methods\{#methods}
- [`channel_builder()`](./spark/channel_builder.md)
- [`close()`](./spark/close.md)
- [`cluster()`](./spark/cluster.md)
- [`connect()`](./spark/connect.md)
- [`prepare()`](./spark/prepare.md)
- [`stop()`](./spark/stop.md)
- [`start()`](./spark/start.md)
- [`status()`](./spark/status.md)

## Sub-clients\{#sub-clients}
- [`jobs`](./spark/jobs.md)
