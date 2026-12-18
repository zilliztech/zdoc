---
title: "getTelemetry() | Java"
slug: /java/java/Client-getTelemetry
sidebar_label: "getTelemetry()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、接続されたクライアントのテレメトリーマネージャーを返します。 | Java"
type: docx
token: OykrdeI7zobXOuxXsxBcId4pn8c
sidebar_position: 7
keywords: 
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - マルチモーダルベクトルデータベース検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getTelemetry()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTelemetry()

この操作は、接続されたクライアントのテレメトリーマネージャーを返します。

```java
public ClientTelemetryManager getTelemetry()
```

**戻り値：**

*ClientTelemetryManager*

接続されたクライアントのテレメトリーマネージャーで、テレメトリーを利用できない場合は `null` です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.grpc.CommandReply;
import io.milvus.telemetry.ClientTelemetryManager;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

ClientTelemetryManager telemetry = client.getTelemetry();
if (telemetry != null && telemetry.isSupported()) {
    telemetry.registerCommandHandler("custom_command", command -> {
        // Handle a server-pushed telemetry command.
        return CommandReply.newBuilder().setSuccess(true).build();
    });
}
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
