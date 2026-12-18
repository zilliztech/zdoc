---
title: "optimize() | Java"
slug: /java/java/Management-optimize
sidebar_label: "optimize()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、たとえばセグメントをターゲットサイズに Compaction したり、インデックスを再構築したりすることにより、コレクションのデータの物理レイアウトを最適化します。 | Java"
type: docx
token: SxrVdEzD4oLV9MxZbuzc6ltNnKe
sidebar_position: 31
keywords: 
  - ベクトルデータベース
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - 大規模言語モデル
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - optimize()
  - javaV230
displayed_sidebar: javaSidebar

---

# optimize()

この操作は、たとえばセグメントをターゲットサイズに Compaction したり、インデックスを再構築したりすることにより、コレクションのデータの物理レイアウトを最適化します。

```java
public OptimizeTask optimize(OptimizeReq request)
```

## リクエスト構文\{#request-syntax}

```java
optimize(OptimizeReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .targetSize(String targetSize)
    .async(boolean async)
    .timeout(Long timeout)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `targetSize(String targetSize)`

    ターゲットセグメントサイズです（例：`"512MB"` または `"1GB"`）。`null` 値の場合は、サーバーのデフォルト値が使用されます。

- `async(boolean async)`

    最適化をバックグラウンドで実行するかどうかを指定します。`false`（デフォルト）の場合、操作は最適化が完了するまでブロックされます。`true` の場合、`OptimizeTask` がすぐに返されます。

- `timeout(Long timeout)`

    タイムアウト時間（ミリ秒）です。`null` 値はタイムアウトなしを意味します。

**戻り値：**

*OptimizeTask*

進捗を追跡し、最適化結果を提供する **OptimizeTask** です。

### OptimizeTask\{#optimizetask}

**メソッド：**

- `void start()`

    最適化タスクを開始します。

- `boolean isDone()`

    最適化が完了したかどうかを返します。

- `boolean isCancelled()`

    最適化がキャンセルされたかどうかを返します。

- `ProgressStage getProgress()`

    現在の進捗ステージを返します。

- `List<String> getProgressHistoryAsStrings()`

    進捗履歴を文字列として返します。

- `boolean cancel()`

    最適化のキャンセルを試行します。

- `OptimizeResp getResult(Long timeoutMs)`

    結果が利用可能になるか、タイムアウトが経過するまでブロックし、その後 `OptimizeResp` を返します。

**ProgressStage** の値：`INITIALIZING`、`WAITING_FOR_INDEXES`、`COMPACTING`、`WAITING_FOR_COMPACTION`、`WAITING_FOR_INDEX_REBUILD`、`REFRESHING_LOAD`、`CANCELLED`。

### OptimizeResp\{#optimizeresp}

**メソッド：**

- `String getStatus()`

    操作ステータスを返します。

- `String getCollectionName()`

    最適化されたコレクションの名前を返します。

- `Long getCompactionId()`

    Compaction ID を返します。

- `String getTargetSize()`

    ターゲットセグメントサイズを返します。

- `List<String> getProgress()`

    進捗メッセージを返します。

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
import io.milvus.v2.service.utility.OptimizeTask;
import io.milvus.v2.service.utility.request.OptimizeReq;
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

// 4. Optimize the collection
OptimizeTask task = client.optimize(OptimizeReq.builder()
        .collectionName("test")
        .targetSize("2048MB")
        .build());
```

## 関連操作\{#related-operations}

- [compact()](./Management-compact)

- [getCompactionState()](./Management-getCompactionState)
