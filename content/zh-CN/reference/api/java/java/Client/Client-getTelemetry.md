---
title: "getTelemetry() | Java"
slug: /java/java/Client-getTelemetry
sidebar_label: "getTelemetry()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回已连接客户端的遥测管理器。 | Java"
type: docx
token: OykrdeI7zobXOuxXsxBcId4pn8c
sidebar_position: 7
keywords: 
  - 余弦距离
  - 什么是向量 Database
  - vectordb
  - 多模态向量 Database 检索
  - zilliz
  - zilliz cloud
  - 云
  - getTelemetry()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTelemetry()

此操作返回已连接客户端的遥测管理器。

```java
public ClientTelemetryManager getTelemetry()
```

**返回：**

*ClientTelemetryManager*

已连接客户端的遥测管理器；当遥测不可用时为 `null`。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在执行此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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
