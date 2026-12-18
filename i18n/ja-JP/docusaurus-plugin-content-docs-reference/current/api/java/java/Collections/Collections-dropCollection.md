---
title: "dropCollection() | Java"
slug: /java/java/Collections-dropCollection
sidebar_label: "dropCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作はコレクションを削除します。 | Java"
type: docx
token: WzKzdXYFxodRQqxqBu8cNihTnPc
sidebar_position: 13
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - dropCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollection()

この操作はコレクションを削除します。

```java
public void dropCollection(DropCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropCollection(DropCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .async(Boolean async)
    .timeout(Long timeout)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースが既定値になります。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `async(Boolean async)`

    **非推奨です。** 操作を非同期で実行するかどうかです。

- `timeout(Long timeout)`

    ミリ秒単位のタイムアウト期間です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.request.DropCollectionReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// drop a collection: test
DropCollectionReq dropCollectionReq = DropCollectionReq.builder()
        .collectionName("test")
        .build();
client.dropCollection(dropCollectionReq);
```
