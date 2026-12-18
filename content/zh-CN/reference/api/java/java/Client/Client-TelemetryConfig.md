---
title: "TelemetryConfig | Java"
slug: /java/java/Client-TelemetryConfig
sidebar_label: "TelemetryConfig"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "TelemetryConfig 实例保存客户端遥测配置，用于上报指标、心跳和服务器推送的命令。 | Java"
type: docx
token: C5PrdABXTokjv0xcpb9cZQd5nSb
sidebar_position: 10
keywords: 
  - 大语言模型
  - 向量化
  - k 最近邻算法
  - ANNS
  - zilliz
  - zilliz cloud
  - 云
  - TelemetryConfig
  - javaV230
displayed_sidebar: javaSidebar

---

# TelemetryConfig

`TelemetryConfig` 保存客户端遥测配置，用于上报指标、心跳和服务器推送的命令。

```java
io.milvus.telemetry.TelemetryConfig
```

## 构造函数\{#constructor}

此构建器创建遥测配置。

```java
TelemetryConfig.builder()
    .enabled(boolean enabled)
    .heartbeatIntervalMs(long heartbeatIntervalMs)
    .samplingRate(double samplingRate)
    .errorMaxCount(int errorMaxCount)
    .clientId(String clientId)
    .build()
```

**构建器方法：**

- `enabled(boolean enabled)`

    遥测上报是否已启用。该值默认为 `true`。

- `heartbeatIntervalMs(long heartbeatIntervalMs)`

    心跳之间的间隔（毫秒），同时也是指标窗口。每次心跳都会携带自上次心跳以来的操作。该值默认为 `10000`。

- `samplingRate(double samplingRate)`

    已记录操作的采样率（0.0 到 1.0）。该值默认为 `1.0`。

- `errorMaxCount(int errorMaxCount)`

    保留的已记录错误的最大数量。该值默认为 `100`。

- `clientId(String clientId)`

    可选的稳定身份标识。为空时使用随机 UUID。

**返回类型：**

*TelemetryConfig*

**方法：**

- `boolean isEnabled()`

    返回遥测上报是否已启用。

- `long getHeartbeatIntervalMs()`

    返回以毫秒为单位的心跳间隔。

- `double getSamplingRate()`

    返回已记录操作的采样率。

- `int getErrorMaxCount()`

    返回保留的已记录错误的最大数量。

- `String getClientId()`

    返回稳定的客户端身份标识。

## 示例\{#example}

```java
import io.milvus.telemetry.TelemetryConfig;
import io.milvus.v2.client.ConnectConfig;

// Configure the client telemetry
ConnectConfig config = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .telemetryConfig(TelemetryConfig.builder()
                .enabled(true)
                .heartbeatIntervalMs(15000)
                .build())
        .build();
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
