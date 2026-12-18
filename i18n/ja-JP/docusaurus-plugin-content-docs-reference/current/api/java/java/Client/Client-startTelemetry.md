---
title: "startTelemetry() | Java"
slug: /java/java/Client-startTelemetry
sidebar_label: "startTelemetry()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、接続のセットアップ中にワーカーの起動が意図的に延期されたテレメトリーマネージャーを起動します。 | Java"
type: docx
token: NLr1dU4t1oyTHcxZvXUc10Aundb
sidebar_position: 9
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - startTelemetry()
  - javaV230
displayed_sidebar: javaSidebar

---

# startTelemetry()

接続のセットアップ中にワーカーの起動が意図的に延期されたテレメトリーマネージャーを起動します。

```java
public void startTelemetry()
```

このメソッドは、テレメトリーの開始が延期された状態でクライアントが作成された場合に便利です。接続のセットアップ後に呼び出すと、メトリクスとハートビートの報告を開始できます。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

client.startTelemetry();
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
