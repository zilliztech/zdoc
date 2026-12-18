---
title: "flush() | Java"
slug: /java/java/Management-flush
sidebar_label: "flush()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ストリーミングデータをディスクにフラッシュし、現在のセグメントをシールします。 | Java"
type: docx
token: SfTCdUemEoNBDbxvn7PcHguFnPn
sidebar_position: 7
keywords: 
  - ANNS
  - ベクトル検索
  - kNN アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - flush()
  - javaV230
displayed_sidebar: javaSidebar

---

# flush()

この操作は、ストリーミングデータをディスクにフラッシュし、現在のセグメントをシールします。

```java
public void flush(FlushReq request)
```

## リクエスト構文\{#request-syntax}

```java
flush(FlushReq.builder()
    .databaseName(String databaseName)
    .collectionNames(List<String> collectionNames)
    .waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースが既定値になります。

- `collectionNames(List<String> collectionNames)`

    コレクション名のリストです。

- `waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)`

    フラッシュ完了を待機するタイムアウト値（ミリ秒）です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.FlushReq;
import java.util.Collections;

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
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .build());


// 3. Flush the collection
client.flush(FlushReq.builder()
    .collectionNames(Collections.singletonList("my_collection"))
    .build());
```
