---
title: "compact() | Java"
slug: /java/java/Management-compact
sidebar_label: "compact()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、小さなセグメントをより大きなセグメントにマージして、コレクションに Compaction を実行します。大量のデータをコレクションに挿入した後に、この操作を呼び出すことを推奨します。 | Java"
type: docx
token: LDQsdzUJQotV2GxWGaqcFkDenuq
sidebar_position: 2
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - compact()
  - javaV230
displayed_sidebar: javaSidebar

---

# compact()

この操作は、小さなセグメントをより大きなセグメントにマージして、コレクションに Compaction を実行します。大量のデータをコレクションに挿入した後に、この操作を呼び出すことを推奨します。

```java
public CompactResp compact(CompactReq request)
```

## リクエスト構文\{#request-syntax}

```java
compact(CompactReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .isClustering(Boolean isClustering)
    .isL0(Boolean isL0)
    .targetSize(Long targetSize)
    .targetSizeUnit(String targetSizeUnit)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトとして使用されます。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `isClustering(Boolean isClustering)`

    クラスタリング Compaction を実行するかどうかです。デフォルトは `Boolean.FALSE` です。

- `isL0(Boolean isL0)`

    L0 Compaction をリクエストするかどうかです。デフォルトは `Boolean.FALSE` で、クラスタリング Compaction とは独立しています。

- `targetSize(Long targetSize)`

    `targetSizeUnit` で表されるターゲットセグメントサイズです。`null` の場合は、サーバーのデフォルト値が使用されます。

- `targetSizeUnit(String targetSizeUnit)`

    `targetSize` の単位です。サポートされる値は `"b"`、`"kb"`、`"mb"`、`"gb"`、`"tb"`、`"pb"` です。デフォルトは `"mb"` です。

**戻り値の型：**

*CompactResp*

**戻り値：**

Compaction ID を含む **CompactResp** オブジェクトです。

- `getCompactionID()` (*Long*)

    Compaction の ID です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

クラスタリング、L0、ターゲットサイズの制御をオプションで指定して、コレクションの Compaction を開始します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.CompactReq;
import io.milvus.v2.service.utility.response.CompactResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Compact the collection
CompactResp response = client.compact(CompactReq.builder()
    .databaseName("default")
    .collectionName("test")
    .build());
```
