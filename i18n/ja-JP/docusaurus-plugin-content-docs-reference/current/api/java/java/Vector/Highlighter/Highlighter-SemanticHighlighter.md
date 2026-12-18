---
title: "SemanticHighlighter | Java"
slug: /java/java/Highlighter-SemanticHighlighter
sidebar_label: "SemanticHighlighter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "SemanticHighlighter インスタンスは、検索結果のテキストフィールドに対する後処理のセマンティックハイライトを構成します。完全一致する用語を照合するレキシカルハイライトとは異なり、セマンティックハイライトは、クエリとの意味的類似性に基づいて関連するテキストセグメントを特定し、マークします。ハイライトは、カスタマイズ可能なタグを使用して一致したスパンに注釈を付けます。取得、フィルタリング、ランキング、スコアリングには影響しません。 | Java"
type: docx
token: Q1M5dNmqoo9wizxhCD6cSJVcn8b
sidebar_position: 3
keywords: 
  - RAG
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - zilliz
  - zilliz cloud
  - クラウド
  - SemanticHighlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# SemanticHighlighter

`SemanticHighlighter` インスタンスは、検索結果のテキストフィールドに対する後処理のセマンティックハイライトを構成します。完全一致する用語を照合するレキシカルハイライトとは異なり、セマンティックハイライトは、クエリとの意味的類似性に基づいて関連するテキストセグメントを特定し、マークします。ハイライトは、カスタマイズ可能なタグを使用して一致したスパンに注釈を付けます。取得、フィルタリング、ランキング、スコアリングには影響しません。

```java
io.milvus.v2.service.vector.request.highlighter.SemanticHighlighter
```

## コンストラクター\{#constructor}

このコンストラクターは、新しい `SemanticHighlighter` インスタンスを初期化します。

```java
SemanticHighlighter.builder()
    .queries(List<String>)
    .inputFields(List<String>)
    .preTags(List<String>)
    .postTags(List<String>)
    .threshold(Float)
    .highlightOnly(Boolean)
    .modelDeploymentID(String)
    .maxClientBatchSize(Integer)
    .build();
```

**ビルダーメソッド：**

- `queries(List<String>)`

    ドキュメントと照合する検索クエリのリストです。ハイライターは、これらのクエリを使用して、結果内で意味的に関連するテキストセグメントを特定します。

- `inputFields(List<String>)`

    ハイライトするスキーマフィールドです。検索結果内のどのテキストフィールドをセマンティックハイライトの対象として処理するかを指定します。

- `preTags(List<String>)`

    返されるハイライト内で、一致した各セグメントの前に挿入されるタグです。単純な文字列（例：`{`）または HTML セーフなマーカー（例：`<em>`、`<mark>`）をサポートします。複数のタグを指定した場合、タグは一致した順序に従ってローテーションされます。

- `postTags(List<String>)`

    一致した各セグメントの後に挿入されるタグで、`pre_tags` とペアになります。複数のタグを指定した場合、ローテーションは `pre_tags` と同じ順序に従います。

- `threshold(Float)`

    ハイライトの「十分な一致」を定義する最小信頼スコア（0.0～1.0）です。セマンティックハイライトは、top-k の取得後に項目ごとに適用されます。このしきい値を超えてクエリに意味的に一致するセグメントのみが、`pre_tags`/`post_tags` を使用してハイライトされたフラグメントを返します。未設定の場合、しきい値を下回るセグメントは空の結果（`fragments=[], scores=[]`）を返します。

- `highlightOnly(Boolean)`

    `True`（デフォルト）の場合、クエリに意味的に関連する文単位のフラグメントのみが返され、最も関連性の高いコンテキストに集中するのに役立ちます。`False` に設定した場合は、長さがモデルのコンテキスト制限を超えない限り、それらのフラグメントを含む段落全体が代わりに返されます。ただし、段落全体が返される場合、`scores` フィールドは意味を持たなくなります。

- `modelDeploymentID(String)`

    セマンティック推論に使用するデプロイ済みハイライトモデルの ID です。このモデルは、クエリとドキュメントセグメントの間で意味的類似性がどのように計算されるかを決定します。

- `maxClientBatchSize(Integer)`

    1 バッチで処理する項目数を制限します。メモリ使用量と処理スループットを制御するのに役立ちます。

**戻り値の型：**

*SemanticHighlighter*

**戻り値：**

**SemanticHighlighter** インスタンスです。

## 例\{#examples}

密ベクトル検索で意味的に関連するテキストをハイライトします：

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.service.vector.request.highlighter.SemanticHighlighter;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "dense" vector field and a "document" text field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("dense").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("document").dataType(DataType.VarChar).maxLength(512).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("dense")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("your_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("dense", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
row.addProperty("document", "Artificial intelligence was founded as an academic discipline in 1956.");
client.insert(InsertReq.builder()
        .collectionName("your_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("your_collection").build());

// 4. Configure a SemanticHighlighter (requires a Zilliz Cloud model deployment) and run a search
List<String> queries = new ArrayList<>();
queries.add("When was artificial intelligence founded");
queries.add("Where was Alan Turing born?");

List<String> inputFields = new ArrayList<>();
inputFields.add("document");

List<String> preTags = new ArrayList<>();
preTags.add("<mark>");

List<String> postTags = new ArrayList<>();
postTags.add("</mark>");

SemanticHighlighter highlighter = SemanticHighlighter.builder()
    .queries(queries)
    .inputFields(inputFields)
    .preTags(preTags)
    .postTags(postTags)
    .modelDeploymentID("your-model-deployment-id")
    .build();

SearchResp searchR = client.search(SearchReq.builder()
    .collectionName("your_collection")
    .data(Collections.singletonList(new EmbeddedText("test")))
    .annsField("dense")
    .topK(3)
    .outputFields(Collections.singletonList("document"))
    .highlighter(highlighter)
    .build());
```

検索結果には、ハイライトされたフラグメントとその信頼スコアを含む `highlight` フィールドが含まれます：

```text
# Example output:
# hit: {
#     'id': 1,
#     'distance': 0.766,
#     'entity': {'document': 'Artificial intelligence was founded as an academic discipline in 1956.'},
#     'highlight': {
#         'document': {
#             'fragments': ['<mark>Artificial intelligence was founded as an academic discipline in 1956.</mark>'],
#             'scores': [1.0]
#         }
#     }
# }
```

`threshold` を使用して、信頼度の低いハイライトをフィルタリングします：

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.service.vector.request.highlighter.SemanticHighlighter;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "dense" vector field and a "document" text field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("dense").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("document").dataType(DataType.VarChar).maxLength(512).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("dense")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("your_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("dense", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
row.addProperty("document", "Artificial intelligence was founded as an academic discipline in 1956.");
client.insert(InsertReq.builder()
        .collectionName("your_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("your_collection").build());

// 4. Configure a SemanticHighlighter with a confidence threshold (requires a Zilliz Cloud model deployment)
List<String> queries = new ArrayList<>();
queries.add("When was artificial intelligence founded");
queries.add("Where was Alan Turing born?");

List<String> inputFields = new ArrayList<>();
inputFields.add("document");

List<String> preTags = new ArrayList<>();
preTags.add("<mark>");

List<String> postTags = new ArrayList<>();
postTags.add("</mark>");

SemanticHighlighter highlighter = SemanticHighlighter.builder()
    .queries(queries)
    .inputFields(inputFields)
    .preTags(preTags)
    .postTags(postTags)
    .threshold(0.8f)
    .modelDeploymentID("your-model-deployment-id")
    .build();

SearchResp searchR = client.search(SearchReq.builder()
    .collectionName("your_collection")
    .data(Collections.singletonList(new EmbeddedText("machine learning applications")))
    .annsField("dense")
    .topK(10)
    .outputFields(Collections.singletonList("document"))
    .highlighter(highlighter)
    .build());
```
