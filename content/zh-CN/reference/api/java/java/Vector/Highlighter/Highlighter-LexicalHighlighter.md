---
title: "LexicalHighlighter | Java"
slug: /java/java/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "LexicalHighlighter 实例用于配置搜索结果中文本字段的后处理词项高亮。高亮功能使用可自定义的标签标注匹配范围，并可返回基于片段的摘录，以提升可读性和 UI 渲染效果。它不会影响检索、过滤、排序或评分。 | Java"
type: docx
token: VNw2dXf4wopDtYxVSvlc21aDn2g
sidebar_position: 2
keywords: 
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - IVF
  - Zilliz
  - Zilliz Cloud
  - 云
  - LexicalHighlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# LexicalHighlighter

一个 `LexicalHighlighter` 实例用于配置搜索结果中文本字段的后处理词项高亮。高亮功能使用可自定义的标签标注匹配范围，并可返回基于片段的摘录，以提升可读性和 UI 渲染效果。它不会影响检索、过滤、排序或评分。

```java
io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter
```

## 构造函数\{#constructor}

此构造函数用于初始化一个新的 `LexicalHighlighter` 实例。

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

**构建器方法：**

- `highlightQueries(List<HighlightQuery>)`

    定义基于文本的过滤条件中哪些查询词将被高亮。每个条目都必须是一个 `HighlightQuery` 实例。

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

    如果未设置，则不会高亮任何过滤词。

    有关详细信息，请参见 [文本高亮器](https://milvus.io/docs/text-highlighter.md)。

- `highlightSearchText(Boolean)`

    是否高亮 BM25 全文搜索中使用的搜索词。如果为 True，则 BM25 查询词将用作高亮词的来源。如果未设置，则不会高亮 BM25 搜索词。

- `preTags(List<String>)`

    在返回的高亮内容中，插入到每个匹配词项之前的标签。支持纯字符串（例如 `{`）或对 HTML 安全的标记（例如 `<em>`、`<mark>`）。如果提供了多个标签，这些标签会按照匹配顺序轮换。

- `postTags(List<String>)`

    插入到每个匹配词项之后的标签，与 `pre_tags` 配对使用。如果提供了多个标签，轮换顺序与 pre_tags 相同。

- `fragmentOffset(Integer)`

    返回基于片段的输出时，第一个高亮匹配项之前要保留的前导上下文字符数。默认行为不保留额外的前导上下文。

- `fragmentSize(Integer)`

    每个返回片段的最大长度（以字符为单位）。高亮器会将片段长度大致限制为该大小。

- `numOfFragments(Integer)`

    每个文本值返回的最大片段数。如果未设置，则默认返回多个片段（实现默认值；典型值请参见示例）。

**返回类型：**

*LexicalHighlighter*

**返回：**

一个 **LexicalHighlighter** 实例。

## 示例\{#examples}

高亮 BM25 全文搜索中的搜索词：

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

高亮 Text Match 中的查询词：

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
