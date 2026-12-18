---
title: "flushAll() | Java"
slug: /java/java/Management-flushAll
sidebar_label: "flushAll()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、データベース内のすべてのコレクションの挿入バッファーをフラッシュします。バックアップ、検証、または最近のすべての書き込みが永続化されている必要があるワークフローの前に使用してください。 | Java"
type: docx
token: KQqgduahOo13yOxiRMgcfXQxnxd
sidebar_position: 22
keywords: 
  - 近似最近傍探索
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - zilliz
  - zilliz cloud
  - クラウド
  - flushAll()
  - javaV230
displayed_sidebar: javaSidebar

---

# flushAll()

この操作は、データベース内のすべてのコレクションの挿入バッファーをフラッシュします。バックアップ、検証、または最近のすべての書き込みが永続化されている必要があるワークフローの前に使用してください。

```java
public FlushAllResp flushAll(FlushAllReq request)
```

## リクエスト構文\{#request-syntax}

```java
flushAll(FlushAllReq.builder()
    .databaseName(String databaseName)
    .waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)
    .build());
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    コレクションをフラッシュするデータベースです。省略すると、現在のデータベースコンテキストが使用されます。

- `waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)`

    flush-all 操作が完了するまでの待機時間です。0 より大きい値を指定すると、同期待機が有効になります。

**戻り値の型：**

*FlushAllResp*

**戻り値：**

flush-all タイムスタンプを含む **FlushAllResp** オブジェクトです。

- `getFlushAllTs()` (*Long*)

    flush-all 操作のタイムスタンプです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    検証が失敗した場合、またはサーバーがこの操作のエラーを返した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.FlushAllReq;
import io.milvus.v2.service.utility.response.FlushAllResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

FlushAllResp resp = client.flushAll(FlushAllReq.builder()
        .databaseName("default")
        .waitFlushedTimeoutMs(60000L)
        .build());
System.out.println(resp.getFlushAllTs());
```

## 関連操作\{#related-operations}

- [getFlushAllState()](./Management-getFlushAllState)

- [flush()](./Management-flush)
