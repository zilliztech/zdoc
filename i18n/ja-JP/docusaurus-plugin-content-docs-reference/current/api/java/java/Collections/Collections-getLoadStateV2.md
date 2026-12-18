---
title: "getLoadStateV2() | Java"
slug: /java/java/Collections-getLoadStateV2
sidebar_label: "getLoadStateV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクションまたはパーティションの詳細なロード状態情報を取得します。現在のロード状態とロード進捗の両方が必要な場合に使用します。 | Java"
type: docx
token: JEgudTxxYocs2VxLjgccpB7SnOb
sidebar_position: 43
keywords: 
  - オープンソースのベクトル DB
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトル DB とは
  - zilliz
  - zilliz cloud
  - クラウド
  - getLoadStateV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# getLoadStateV2()

この操作は、コレクションまたはパーティションの詳細なロード状態情報を取得します。現在のロード状態とロード進捗の両方が必要な場合に使用します。

```java
public GetLoadStateResp getLoadStateV2(GetLoadStateReq request)
```

## リクエスト構文\{#request-syntax}

```java
getLoadStateV2(GetLoadStateReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .build());
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    コレクションを含むデータベースです。

- `collectionName(String collectionName)`

    ロード状態を検査するコレクションです。

- `partitionName(String partitionName)`

    オプションのパーティション名です。省略すると、コレクションレベルのロード状態を検査します。

**戻り値の型：**

*GetLoadStateResp*

**戻り値：**

コレクションのロード状態を示す **GetLoadStateResp** オブジェクトです。コレクションまたはパーティションが存在しない場合、レスポンスは例外をスローする代わりに `LoadStateNotExist` を報告します。

- `getState()` (*LoadState*)

    コレクションのロード状態です。

- `getStateName()` (*String*)

    ロード状態の名前です。状態が設定されていない場合は `null` です。

- `getProgress()` (*Long*)

    コレクションのロード進捗をパーセンテージで表したものです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    検証が失敗した場合、またはサーバーがこの操作に対してエラーを返した場合に、この例外がスローされます。

## 例\{#example}


```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.GetLoadStateReq;
import io.milvus.v2.service.collection.response.GetLoadStateResp;
import java.util.Collections;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection named "book"
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("book")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

GetLoadStateResp resp = client.getLoadStateV2(GetLoadStateReq.builder()
        .collectionName("book")
        .build());
System.out.println(resp.getState());
System.out.println(resp.getProgress());
```
