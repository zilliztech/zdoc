---
title: "LexicalHighlighter | Java"
slug: /java/java/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "LexicalHighlighter インスタンスは、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライトは、カスタマイズ可能なタグを使用して一致した範囲に注釈を付け、読みやすさと UI レンダリングを向上させるためのフラグメントベースのスニペットを返すことができます。取得、フィルタリング、ランキング、スコアリングには影響しません。 | Java"
type: docx
token: VNw2dXf4wopDtYxVSvlc21aDn2g
sidebar_position: 2
keywords: 
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - zilliz
  - zilliz cloud
  - クラウド
  - LexicalHighlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# LexicalHighlighter

`LexicalHighlighter` インスタンスは、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライトは、カスタマイズ可能なタグを使用して一致した範囲に注釈を付け、読みやすさと UI レンダリングを向上させるためのフラグメントベースのスニペットを返すことができます。取得、フィルタリング、ランキング、スコアリングには影響しません。

```java
io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter
```

## コンストラクター\{#constructor}

このコンストラクターは、新しい `LexicalHighlighter` インスタンスを初期化します。

```java
LexicalHighlighter.builder()
    .highlightQueries(List<HighlightQuery>)
    .highlightSearchText(Boolean)
    .preTags(List<String>)
    .postTags(List<String>)
    .fragmentOffset(Integer)
    .fragmentSize(Integer)
    .numOfFragments(Integer)
    .build();
```

**ビルダーメソッド：**

- `highlightQueries(List<HighlightQuery>)`

    テキストベースのフィルターで指定されたクエリ語のうち、ハイライトする語を定義します。各エントリは、`HighlightQuery` インスタンスである必要があります。

    ```java
    import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
    import java.util.ArrayList;
    import java.util.List;

    LexicalHighlighter.HighlightQuery q = new LexicalHighlighter.HighlightQuery(
        "<QueryType>",
        "<text field name>",
        "<terms to highlight>"
    );

    List<LexicalHighlighter.HighlightQuery> queries = new ArrayList<>();
    queries.add(q);
    ```

    未設定の場合、フィルタリング用語はハイライトされません。

    詳細については、[Text Highlighter](https://milvus.io/docs/text-highlighter.md) を参照してください。

- `highlightSearchText(Boolean)`

    BM25 全文検索で使用される検索語をハイライトするかどうかを指定します。True の場合、BM25 クエリ語がハイライト対象語のソースとして使用されます。未設定の場合、BM25 検索語はハイライトされません。

- `preTags(List<String>)`

    返されるハイライトで、一致した各用語の前に挿入されるタグです。プレーン文字列（例：`{`）または HTML セーフなマーカー（例：`<em>`、`<mark>`）をサポートします。複数のタグを指定した場合、タグは一致した順序に従ってローテーションされます。

- `postTags(List<String>)`

    一致した各用語の後に挿入されるタグで、`pre_tags` と組み合わせて使用します。複数のタグを指定した場合、ローテーションは pre_tags と同じ順序に従います。

- `fragmentOffset(Integer)`

    フラグメントベースの出力を返すときに、最初にハイライトされた一致の前に保持する先行コンテキストの文字数です。デフォルトの動作では、追加の先行コンテキストは保持されません。

- `fragmentSize(Integer)`

    返される各フラグメントの最大長（文字数）です。ハイライターは、フラグメントの長さをこのサイズ程度に制限します。

- `numOfFragments(Integer)`

    テキスト値ごとに返すフラグメントの最大数です。未設定の場合、デフォルトは複数のフラグメントです（実装のデフォルトです。一般的な値については、例を参照してください）。

**戻り値の型：**

*LexicalHighlighter*

**戻り値：**

**LexicalHighlighter** インスタンスです。

## 例\{#examples}

BM25 全文検索で検索語をハイライトします。

```java
import io.milvus.common.clientenum.FunctionType;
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
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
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

// 2. Create a collection with a "text" field and a BM25 output field "sparse_vector"
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
collectionSchema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("sparse_vector"))
        .build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("sparse_vector")
        .metricType(IndexParam.MetricType.BM25)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("your_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
JsonObject row1 = new JsonObject();
row1.addProperty("id", 1L);
row1.addProperty("text", "this is a test document about the test keyword");
rows.add(row1);
JsonObject row2 = new JsonObject();
row2.addProperty("id", 2L);
row2.addProperty("text", "my doc about the test");
rows.add(row2);
client.insert(InsertReq.builder()
        .collectionName("your_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("your_collection").build());

// 4. Configure a LexicalHighlighter and run a BM25 search
List<String> preTags = new ArrayList<>();
preTags.add("{");

List<String> postTags = new ArrayList<>();
postTags.add("}");

LexicalHighlighter highlighter = LexicalHighlighter.builder()
    .highlightSearchText(true)
    .preTags(preTags)
    .postTags(postTags)
    .build();

SearchResp searchR = client.search(SearchReq.builder()
    .collectionName("your_collection")
    .data(Collections.singletonList(new EmbeddedText("test")))
    .annsField("sparse_vector")
    .metricType(IndexParam.MetricType.BM25)
    .topK(10)
    .outputFields(Collections.singletonList("text"))
    .highlighter(highlighter)
    .build());
```

Text Match でクエリ語をハイライトします。

```java
import io.milvus.common.clientenum.FunctionType;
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
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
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

// 2. Create a collection with a "text" field and a BM25 output field "sparse_vector"
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
collectionSchema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("sparse_vector"))
        .build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("sparse_vector")
        .metricType(IndexParam.MetricType.BM25)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("your_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
JsonObject row1 = new JsonObject();
row1.addProperty("id", 1L);
row1.addProperty("text", "this is a my doc about test");
rows.add(row1);
JsonObject row2 = new JsonObject();
row2.addProperty("id", 2L);
row2.addProperty("text", "another my doc here");
rows.add(row2);
client.insert(InsertReq.builder()
        .collectionName("your_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("your_collection").build());

// 4. Configure a LexicalHighlighter with a TextMatch query and run a BM25 search
LexicalHighlighter.HighlightQuery q = new LexicalHighlighter.HighlightQuery(
    "TextMatch",
    "text",
    "my doc"
);

List<LexicalHighlighter.HighlightQuery> queries = new ArrayList<>();
queries.add(q);

List<String> preTags = new ArrayList<>();
preTags.add("<mark>");

List<String> postTags = new ArrayList<>();
postTags.add("</mark>");

LexicalHighlighter highlighter = LexicalHighlighter.builder()
    .highlightQueries(queries)
    .preTags(preTags)
    .postTags(postTags)
    .build();

SearchResp searchR = client.search(SearchReq.builder()
    .collectionName("your_collection")
    .data(Collections.singletonList(new EmbeddedText("my doc")))
    .annsField("sparse_vector")
    .metricType(IndexParam.MetricType.BM25)
    .topK(10)
    .outputFields(Collections.singletonList("text"))
    .highlighter(highlighter)
    .build());
```
