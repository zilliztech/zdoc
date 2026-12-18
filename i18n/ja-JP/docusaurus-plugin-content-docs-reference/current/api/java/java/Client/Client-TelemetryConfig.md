---
title: "TelemetryConfig | Java"
slug: /java/java/Client-TelemetryConfig
sidebar_label: "TelemetryConfig"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "TelemetryConfig インスタンスは、メトリクス、ハートビート、およびサーバーからプッシュされるコマンドの報告に使用するクライアントのテレメトリー設定を保持します。 | Java"
type: docx
token: C5PrdABXTokjv0xcpb9cZQd5nSb
sidebar_position: 10
keywords: 
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - ANNS
  - zilliz
  - zilliz cloud
  - クラウド
  - TelemetryConfig
  - javaV230
displayed_sidebar: javaSidebar

---

# TelemetryConfig

`TelemetryConfig` は、メトリクス、ハートビート、およびサーバーからプッシュされるコマンドの報告に使用するクライアントのテレメトリー設定を保持します。

```java
io.milvus.telemetry.TelemetryConfig
```

## コンストラクター\{#constructor}

このビルダーは、テレメトリー設定を作成します。

```java
TelemetryConfig.builder()
    .enabled(boolean enabled)
    .heartbeatIntervalMs(long heartbeatIntervalMs)
    .samplingRate(double samplingRate)
    .errorMaxCount(int errorMaxCount)
    .clientId(String clientId)
    .build()
```

**ビルダーメソッド：**

- `enabled(boolean enabled)`

    テレメトリーの報告が有効かどうかです。デフォルト：`true`。

- `heartbeatIntervalMs(long heartbeatIntervalMs)`

    ハートビート間の間隔（ミリ秒）です。これはメトリクスウィンドウでもあります。各ハートビートには、前回のハートビート以降の操作が含まれます。デフォルト：`10000`。

- `samplingRate(double samplingRate)`

    記録された操作のサンプリングレート（0.0～1.0）です。デフォルト：`1.0`。

- `errorMaxCount(int errorMaxCount)`

    保持される記録済みエラーの最大数です。デフォルト：`100`。

- `clientId(String clientId)`

    省略可能な安定した識別子です。空の場合は、ランダムな UUID が使用されます。

**戻り値の型：**

*TelemetryConfig*

**メソッド：**

- `boolean isEnabled()`

    テレメトリーの報告が有効かどうかを返します。

- `long getHeartbeatIntervalMs()`

    ハートビート間の間隔をミリ秒単位で返します。

- `double getSamplingRate()`

    記録された操作のサンプリングレートを返します。

- `int getErrorMaxCount()`

    保持される記録済みエラーの最大数を返します。

- `String getClientId()`

    安定したクライアント識別子を返します。

## 例\{#example}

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
