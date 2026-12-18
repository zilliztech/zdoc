---
title: "describeIndex() | Java"
slug: /java/java/Management-describeIndex
sidebar_label: "describeIndex()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のインデックスの説明情報を取得します。 | Java"
type: docx
token: HH9bdZvbuoblNfxXeLycoHsSn9g
sidebar_position: 4
keywords: 
  - ベクトルデータベース比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 低コストのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - describeIndex()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeIndex()

この操作は、特定のインデックスの説明情報を取得します。

```java
public DescribeIndexResp describeIndex(DescribeIndexReq request)
```

## リクエスト構文\{#request-syntax}

```java
describeIndex(DescribeIndexReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .indexName(String indexName)
    .timestamp(Long timestamp)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合、デフォルトは現在のデータベースです。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `fieldName(String fieldName)`

    対象フィールドの名前です。

- `indexName(String indexName)`

    対象インデックスの名前です。

- `timestamp(Long timestamp)`

    タイムトラベルクエリ用のタイムスタンプです。デフォルトは `0L` です。

**戻り値の型：**

*DescribeIndexResp*

**戻り値：**

指定したインデックスの詳細を含む **DescribeIndexResp** オブジェクトです。

- `getIndexDescriptions()` (*List\<IndexDesc\>*)

    各 **IndexDesc** には、以下のゲッターがあります。

    - `getFieldName()` (*String*)

        インデックスが作成されたフィールドの名前です。

    - `getIndexName()` (*String*)

        インデックスの名前です。

    - `getId()` (*long*)

        インデックスの ID です。

    - `getIndexType()` (*IndexParam.IndexType*)

        インデックスタイプです。

    - `getMetricType()` (*IndexParam.MetricType*)

        インデックスで使用されるメトリクスタイプです。

    - `getExtraParams()` (*Map&lt;String, String&gt;*)

        追加のインデックスパラメーターです。

    - `getIndexedRows()` (*long*)

        インデックス化された行数です。

    - `getTotalRows()` (*long*)

        インデックスが認識している総行数です。

    - `getPendingIndexRows()` (*long*)

        インデックス化待ちの行数です。

    - `getIndexState()` (*IndexBuildState*)

        現在のインデックス構築状態です。可能な値は以下の通りです。

        - **IndexStateNone**

            インデックスの構築状態が設定されていません。

        - **Unissued**

            インデックス構築タスクはまだ発行されていません。

        - **InProgress**

            インデックス構築タスクは実行中です。

        - **Finished**

            インデックス構築タスクは正常に完了しました。

        - **Failed**

            インデックス構築タスクが失敗しました。

        - **Retry**

            インデックス構築タスクは再試行されます。

    - `getIndexFailedReason()` (*String*)

        インデックス構築が失敗した理由です。

    - `getProperties()` (*Map&lt;String, String&gt;*)

        **非推奨です。** 作成時に設定されたインデックスプロパティです。

- `getIndexDescByFieldName(String fieldName)` (*IndexDesc*)

    指定したフィールド名に対応するインデックスの説明情報を返します。見つからない場合は `null` を返します。フィールド名が `null` の場合、`IllegalArgumentException` をスローします。

- `getIndexDescByIndexName(String indexName)` (*IndexDesc*)

    指定したインデックス名に対応するインデックスの説明情報を返します。見つからない場合は `null` を返します。インデックス名が `null` の場合、`IllegalArgumentException` をスローします。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.index.request.DescribeIndexReq;
import io.milvus.v2.service.index.response.DescribeIndexResp;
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
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Create an index for the field "vector"
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. Describe the index for the field "vector"
DescribeIndexReq describeIndexReq = DescribeIndexReq.builder()
        .collectionName("test")
        .fieldName("vector")
        .build();
DescribeIndexResp describeIndexResp = client.describeIndex(describeIndexReq);
```
