---
title: "describeCollection() | Java"
slug: /java/java/Collections-describeCollection
sidebar_label: "describeCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションの詳細情報を一覧表示します。 | Java"
type: docx
token: WEE6ddFntowCIixVMCmc3pESnug
sidebar_position: 11
keywords: 
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - describeCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeCollection()

この操作は、特定のコレクションの詳細情報を一覧表示します。

```java
public DescribeCollectionResp describeCollection(DescribeCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
describeCollection(DescribeCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .collectionId(Long collectionId)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `collectionId(Long collectionId)`

    コレクションの数値 ID です。名前ではなく ID でコレクションを識別する必要がある場合に使用します。

**戻り値の型：**

*DescribeCollectionResp*

**戻り値：**

指定したコレクションに関する詳細情報を含む **DescribeCollectionResp** オブジェクトです。

- `getCollectionName()` (*String*)

    コレクションの名前です。

- `getCollectionID()` (*Long*)

    コレクションの内部 ID です。

- `getDatabaseName()` (*String*)

    コレクションが属するデータベースの名前です。

- `getDescription()` (*String*)

    コレクションの説明です。

- `getNumOfPartitions()` (*Long*)

    コレクション内のパーティション数です。

- `getFieldNames()` (*List\<String\>*)

    コレクション内のすべてのフィールドの名前です。

- `getVectorFieldNames()` (*List\<String\>*)

    コレクション内のすべてのベクトルフィールドの名前です。

- `getPrimaryFieldName()` (*String*)

    主キーフィールドの名前です。

- `getEnableDynamicField()` (*Boolean*)

    動的フィールドが有効かどうかです。

- `getAutoID()` (*Boolean*)

    主キーの値が自動生成されるかどうかです。

- `getCollectionSchema()` (*CollectionSchema*)

    コレクションのスキーマです。詳細については、[CollectionSchema](./CollectionSchema-CollectionSchema) を参照してください。

- `getCreateTime()` (*Long*)

    コレクションの作成時刻です。

- `getCreateUtcTime()` (*Long*)

    コレクションの作成時刻（UTC）です。

- `getConsistencyLevel()` (*ConsistencyLevel*)

    コレクションの整合性レベルです。詳細については、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `getShardsNum()` (*Integer*)

    コレクション内のシャード数です。

- `getProperties()` (*Map&lt;String, String&gt;*)

    コレクションのプロパティです。

- `getAliases()` (*List\<String\>*)

    コレクションのエイリアスです。

- `getUpdateTimestamp()` (*Long*)

    コレクションの最終更新タイムスタンプです。

- `getEnableNamespace()` (*Boolean*)

    名前空間が有効かどうかです。

- `getSchemaVersion()` (*Integer*)

    コレクションのスキーマバージョンです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

名前または ID で選択されたコレクションのメタデータを返します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DescribeCollectionReq;
import io.milvus.v2.service.collection.response.DescribeCollectionResp;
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
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Describe the collection
DescribeCollectionResp collection = client.describeCollection(
    DescribeCollectionReq.builder()
        .databaseName("default")
        .collectionName("books")
        .build());
```
