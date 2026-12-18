---
title: "getFlushAllState() | Java"
slug: /java/java/Management-getFlushAllState
sidebar_label: "getFlushAllState()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、以前の flush-all 操作が完了したかどうかを確認します。`flushAll` を非同期で呼び出し、完了をポーリングする必要がある場合に使用します。 | Java"
type: docx
token: U55Vd0IR9oz8m9xS76scr4KDnNh
sidebar_position: 24
keywords: 
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - getFlushAllState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFlushAllState()

この操作は、以前の flush-all 操作が完了したかどうかを確認します。`flushAll` を非同期で呼び出し、完了をポーリングする必要がある場合に使用します。

```java
public GetFlushAllStateResp getFlushAllState(GetFlushAllStateReq request)
```

## リクエスト構文\{#request-syntax}

```java
getFlushAllState(GetFlushAllStateReq.builder()
    .databaseName(String databaseName)
    .flushAllTs(Long flushAllTs)
    .build());
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    `flushAll` の呼び出し時に使用されたデータベースです。

- `flushAllTs(Long flushAllTs)`

    `flushAll` が返す flush-all タイムスタンプです。

**戻り値の型：**

*GetFlushAllStateResp*

**戻り値：**

flush-all 操作が完了したかどうかを示す **GetFlushAllStateResp** オブジェクトです。

- `getFlushed()` (*Boolean*)

    flush-all 操作が完了したかどうかです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    検証が失敗した場合、またはサーバーがこの操作のエラーを返した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.FlushAllReq;
import io.milvus.v2.service.utility.request.GetFlushAllStateReq;
import io.milvus.v2.service.utility.response.FlushAllResp;
import io.milvus.v2.service.utility.response.GetFlushAllStateResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

FlushAllResp flush = client.flushAll(FlushAllReq.builder()
        .databaseName("default")
        .build());
GetFlushAllStateResp state = client.getFlushAllState(GetFlushAllStateReq.builder()
        .databaseName("default")
        .flushAllTs(flush.getFlushAllTs())
        .build());
System.out.println(state.getFlushed());
```

## 関連操作\{#related-operations}

- [flushAll()](./Management-flushAll)

- [flush()](./Management-flush)
