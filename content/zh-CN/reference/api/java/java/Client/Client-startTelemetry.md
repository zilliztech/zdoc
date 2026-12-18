---
title: "startTelemetry() | Java"
slug: /java/java/Client-startTelemetry
sidebar_label: "startTelemetry()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会启动遥测管理器，其工作线程在连接设置期间被有意延迟启动。 | Java"
type: docx
token: NLr1dU4t1oyTHcxZvXUc10Aundb
sidebar_position: 9
keywords: 
  - 什么是向量 Database
  - 向量 Database 比较
  - Faiss
  - 视频搜索
  - zilliz
  - zilliz cloud
  - 云
  - startTelemetry()
  - javaV230
displayed_sidebar: javaSidebar

---

# startTelemetry()

启动遥测管理器，其工作线程在连接设置期间被有意延迟启动。

```java
public void startTelemetry()
```

当客户端在创建时延迟了遥测启动，此方法会很有用。请在连接设置完成后调用此方法，以开始报告指标和心跳。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

client.startTelemetry();
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
