---
title: "bulkImport() | Java"
slug: /java/java/BulkImport-bulkImport
sidebar_label: "bulkImport()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Milvus または Zilliz Cloud の準備済みデータファイルから一括インポートジョブを作成します。 | Java"
type: docx
token: HlcKdFOnpouIUjxL5hLcUU1GnFb
sidebar_position: 2
keywords: 
  - 情報検索
  - 次元削減
  - HNSW アルゴリズム
  - ベクトル類似検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - bulkImport()
  - javaV230
displayed_sidebar: javaSidebar

---

# bulkImport()

この操作では、準備済みのデータファイルを Milvus にインポートします。データファイルの準備方法については、[Prepare Source Data](https://milvus.io/docs/prepare-source-data.md) を参照してください。

```java
public static String bulkImport(String url, BaseImportRequest request)
```

## リクエスト構文\{#request-syntax}

```java
bulkImport.bulkImport(
    url,
    request
)
```

**パラメーター:**

- **url** (*String*)

    接続先の Milvus インスタンスのエンドポイントです。

- **request** (*[BaseImportRequest](./BulkImport-bulkImport)*)

    **BaseImportRequest** のインスタンスです。

**戻り値の型:**

*String*

**戻り値:**

作成されたインポートジョブの ID です。

## BaseImportRequest\{#baseimportrequest}

**BaseImportRequest** のインスタンスは、**MilvusImportRequest** に実装されています。

### MilvusImportRequest\{#milvusimportrequest}

```java
MilvusImportRequest.builder()
    .dbName(String dbName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .files(List<List<String>> files)
    .apiKey(String apiKey)
    .build()
```

**ビルダーメソッド:**

- `dbName(String dbName)`

    対象データベースの名前です。このパラメーターの値は、デフォルトで `default` です。

- `collectionName(String collectionName)`

    この操作の対象クラスターにあるコレクションの名前です。

- `partitionName(String partitionName)`

    この操作の対象クラスターにあるパーティションの名前です。値はデフォルトで `default` です。

- `files(List<List<String>> files)`

    文字列リストのリストです。各文字列リストには、単一の行ベースのファイルパス、または複数の列ベースのファイルパスが含まれます。

- `apiKey(String apiKey)`

    認証情報です。Milvus の場合は `userName:password` を、Zilliz Cloud の場合は API キーを使用します。

- `options(Map<String, Object> options)`

    インポートリクエストの追加オプションです。

- `rlsPrincipal(String rlsPrincipal)`

    インポートを実行する RLS プリンシパルの名前です。

- `skipRls(Boolean skipRls)`

    インポートで行レベルのセキュリティを明示的にバイパスするかどうかです。

**例外:**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

## 例\{#example}

Milvus からアクセス可能なファイルのインポートジョブを作成します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;

// 1. Set up a client and create a collection
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 2. Import data files into the collection
MilvusImportRequest request = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", request);
```
