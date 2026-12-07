---
title: "Lexical Highlighter | BYOC"
slug: /text-highlighter
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud の Highlighter は、テキストフィールド内の一致した語句をカスタマイズ可能なタグで囲むことで注釈を付けます。ハイライトは、ドキュメントが一致する理由の説明、結果の可読性の向上、検索および RAG アプリケーションでのリッチなレンダリングを支援します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-text-highlighter
sidebar_label: "Lexical Highlighter"
sidebar_position: 14
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/text-highlighter.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Lexical Highlighter

Zilliz Cloud の Highlighter は、テキストフィールド内の一致した語句をカスタマイズ可能なタグで囲むことで注釈を付けます。ハイライトは、ドキュメントが一致する理由を説明し、結果の可読性を高め、検索や RAG アプリケーションでのリッチなレンダリングをサポートします。

ハイライトは、最終的な検索結果セットに対する後処理ステップとして実行されます。候補の取得、フィルタリングロジック、ランキング、スコアリングには影響しません。

Highlighter では、次の 3 つの独立した制御項目を提供します。

- **ハイライトする語句**

    ハイライトする語句の取得元を選択できます。たとえば、**BM25 全文検索**で使用される検索語句、または**テキストベースのフィルタリング式**（`TEXT_MATCH` 条件など）で指定されたクエリ語句をハイライトします。

- **ハイライトする語句のレンダリング方法**

    各一致の前後に挿入するタグを設定することで、一致した語句がハイライト出力でどのように表示されるかを制御できます。たとえば、`{}` のような単純なマーカーや、`<em></em>` のような HTML タグを使用してリッチにレンダリングできます。

- **ハイライトされたテキストの返却方法**

    フラグメントとして返されるハイライト結果について、フラグメントの開始位置、長さ、返される数を制御できます。

以降のセクションでは、これらのシナリオについて説明します。

## BM25 全文検索での検索語句のハイライト\{#search-term-highlighting-in-bm25-full-text-search}

BM25 全文検索を実行する際に、返された結果内の**検索語句**をハイライトして、ドキュメントがクエリに一致した理由を説明できます。BM25 全文検索の詳細は、[全文検索](./full-text-search) を参照してください。

このシナリオでは、ハイライトされる語句は BM25 全文検索で使用される検索語句から直接取得されます。Highlighter はこれらの語句を使用して、最終結果内の一致したテキストに注釈を付けます。

テキストフィールドに次の内容が格納されているとします。

```plaintext
Milvus supports full text search. Use BM25 for keyword relevance. Filters can narrow results.
```

**Highlighter 設定**

BM25 全文検索で検索語句をハイライトするには、`LexicalHighlighter` を作成し、BM25 全文検索の検索語句ハイライトを有効にします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import LexicalHighlighter

highlighter = LexicalHighlighter(
    pre_tags=["{"],              # Tag inserted before each highlighted term
    post_tags=["}"],             # Tag inserted after each highlighted term
    highlight_search_text=True   # Enable search term highlighting for BM25 full text search
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))              // Tag inserted before each highlighted term
        .postTags(Arrays.asList("}"))             // Tag inserted after each highlighted term
        .highlightSearchText(true)                // Enable search term highlighting for BM25 full text search
        .build();
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])            // Tag inserted before each highlighted term
    .post_tags(["}"])           // Tag inserted after each highlighted term
    .highlight_search_text(true); // Enable search term highlighting for BM25 full text search
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});             // Tag inserted before each highlighted term
highlighter->WithPostTags({"}"});            // Tag inserted after each highlighted term
highlighter->WithHighlightSearchText(true);  // Enable search term highlighting for BM25 full text search
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],             // Tag inserted before each highlighted term
    post_tags: ["}"],            // Tag inserted after each highlighted term
    highlight_search_text: true, // Enable search term highlighting for BM25 full text search
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",            // Tag inserted before each highlighted term
        ["post_tags"] = "[\"}\"]",           // Tag inserted after each highlighted term
        ["highlight_search_text"] = "true"   // Enable search term highlighting for BM25 full text search
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


この例では:

- `pre_tags` と `post_tags` は、ハイライトされたテキストが出力でどのように表示されるかを制御します。この場合、一致した語句は `{}` で囲まれます（例: `{term}`）。複数のタグをリストとして指定することもできます（例: `["<b>", "<i>"]`）。複数の語句がハイライトされる場合、タグは順番に適用され、一致した順序に従ってローテーションされます。

- `highlight_search_text=True` は、BM25 全文検索の検索語句をハイライト対象語句のソースとして使用するよう Zilliz Cloud に指示します。

Highlighter オブジェクトを作成したら、その設定を BM25 全文検索リクエストに適用します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
results = client.search(
    ...,
    data=["BM25"],      # Search term used in BM25 full text search
    # highlight-next-line
    highlighter=highlighter # Pass highlighter config here
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("highlighter_demo")
        .data(Collections.singletonList(new EmbeddedText("BM25")))  // Search term used in BM25 full text search
        .annsField("sparse_vector")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)   // Pass highlighter config here
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true);

let res = client
    .search(
        SearchRequest::builder()
            .collection_name("highlighter_demo")
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["BM25".to_string()])) // Search term
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)   // Pass highlighter config here
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);

auto request = milvus::SearchRequest()
    .WithCollectionName("highlighter_demo")
    .WithAnnsField("sparse_vector")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("BM25")        // Search term used in BM25 full text search
    .WithHighlighter(highlighter);  // Pass highlighter config here

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
};

const res = await client.search({
    collection_name: "highlighter_demo",
    data: ["BM25"],             // Search term used in BM25 full text search
    anns_field: "sparse_vector",
    limit: 10,
    output_fields: ["text"],
    highlighter,                // Pass highlighter config here
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = "highlighter_demo",
    VectorFieldName = "sparse_vector",
    Texts = new[] { "BM25" },   // Search term used in BM25 full text search
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter    // Pass highlighter config here
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


**ハイライト出力**

ハイライトが有効な場合、Zilliz Cloud はハイライトされたテキストを各検索結果の専用の `highlight` フィールドで返します。`highlight` オブジェクトは、各ハイライト対象フィールド名を、`fragments` リストと対応する `scores` リストを含むオブジェクトにマッピングします。デフォルトでは、ハイライト出力は最初に一致した語句から始まるフラグメントとして返されます。

この例では、検索語句は `"BM25"` であるため、返された結果内でハイライトされます。`fragments` にはハイライトされたテキストが格納され、`scores` には各フラグメントに対応する数値スコアが格納されます。このページに表示されているスコア値は例示です。

```json
{
    ...,
    "highlight": {
        "text": {
            "fragments": [
                "{BM25} for keyword relevance. Filters can narrow results."
            ],
            "scores": [0.72]
        }
    }
}
```

返されるフラグメントの位置、長さ、数を制御するには、[ハイライトされたテキストをフラグメントとして返す](./text-highlighter#fragment-based-highlighting-output) を参照してください。

## フィルタリングでのクエリ語句のハイライト\{#query-term-highlighting-in-filtering}

検索語句のハイライトに加えて、テキストベースのフィルタリング式で使用される語句をハイライトできます。

<Admonition type="info" icon="📘" title="Notes">

現在、クエリ語句のハイライトでは `TEXT_MATCH` フィルタリング条件のみがサポートされています。詳細は、[テキストマッチ](./text-match) を参照してください。

</Admonition>

このシナリオでは、ハイライトされる語句はテキストベースのフィルタリング式から取得されます。フィルタリングはどのドキュメントが一致するかを決定し、Highlighter は一致したテキストの範囲に注釈を付けます。

テキストフィールドに次の内容が格納されているとします。

```plaintext
This document explains how text filtering works in Milvus.
```

**Highlighter 設定**

フィルタリングで使用されるクエリ語句をハイライトするには、`LexicalHighlighter` を作成し、フィルタリング条件に対応する `highlight_query` を定義します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import LexicalHighlighter

highlighter = LexicalHighlighter(
    pre_tags=["{"],              # Tag inserted before each highlighted term
    post_tags=["}"],             # Tag inserted after each highlighted term
    highlight_query=[{
        "type": "TextMatch",     # Text filtering type
        "field": "text",         # Target text field
        "text": "text filtering" # Terms to highlight
    }]
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))              // Tag inserted before each highlighted term
        .postTags(Arrays.asList("}"))             // Tag inserted after each highlighted term
        // Text filtering type, target text field, terms to highlight
        .addHighlightQuery(new LexicalHighlighter.HighlightQuery("TextMatch", "text", "text filtering"))
        .build();
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])            // Tag inserted before each highlighted term
    .post_tags(["}"])           // Tag inserted after each highlighted term
    // Text filtering type, target text field, terms to highlight
    .add_highlight_query(
        HighlightQuery::new()
            .query_type("TextMatch")
            .field("text")
            .text("text filtering"),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});    // Tag inserted before each highlighted term
highlighter->WithPostTags({"}"});   // Tag inserted after each highlighted term
// Text filtering type, target text field, terms to highlight
highlighter->AddHighlightQuery("TextMatch", "text", "text filtering");
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],              // Tag inserted before each highlighted term
    post_tags: ["}"],             // Tag inserted after each highlighted term
    highlight_query: [
        { type: "TextMatch", field: "text", text: "text filtering" },
    ],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",                       // Tag inserted before each highlighted term
        ["post_tags"] = "[\"}\"]",                      // Tag inserted after each highlighted term
        ["highlight_query"] = "[{\"type\":\"TextMatch\",\"field\":\"text\",\"text\":\"text filtering\"}]"
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


この設定では:

- `pre_tags` と `post_tags` は、ハイライトされたテキストが出力でどのように表示されるかを制御します。この場合、一致した語句は `{}` で囲まれます（例: `{term}`）。複数のタグをリストとして指定することもできます（例: `["<b>", "<i>"]`）。複数の語句がハイライトされる場合、タグは順番に適用され、一致した順序に従ってローテーションされます。

- `highlight_query` は、ハイライトするフィルタリング語句を定義します。

Highlighter オブジェクトを作成したら、同じフィルタリング式と Highlighter 設定を検索リクエストに適用します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
results = client.search(
    ...,
    filter='TEXT_MATCH(text, "text filtering")',
    # highlight-next-line
    highlighter=highlighter # Pass highlighter config here
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .addHighlightQuery(new LexicalHighlighter.HighlightQuery("TextMatch", "text", "text filtering"))
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("highlighter_demo")
        .data(Collections.singletonList(new EmbeddedText("BM25")))
        .annsField("sparse_vector")
        .filter("TEXT_MATCH(text, \"text filtering\")")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)   // Pass highlighter config here
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .add_highlight_query(
        HighlightQuery::new()
            .query_type("TextMatch")
            .field("text")
            .text("text filtering"),
    );

let res = client
    .search(
        SearchRequest::builder()
            .collection_name("highlighter_demo")
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["BM25".to_string()]))
            .filter(r#"TEXT_MATCH(text, "text filtering")"#)
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)   // Pass highlighter config here
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->AddHighlightQuery("TextMatch", "text", "text filtering");

auto request = milvus::SearchRequest()
    .WithCollectionName("highlighter_demo")
    .WithAnnsField("sparse_vector")
    .WithFilter(R"(TEXT_MATCH(text, "text filtering"))")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("BM25")
    .WithHighlighter(highlighter);  // Pass highlighter config here

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_query: [
        { type: "TextMatch", field: "text", text: "text filtering" },
    ],
};

const res = await client.search({
    collection_name: "highlighter_demo",
    data: ["BM25"],
    anns_field: "sparse_vector",
    filter: 'TEXT_MATCH(text, "text filtering")',
    limit: 10,
    output_fields: ["text"],
    highlighter,    // Pass highlighter config here
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    Expression = "TEXT_MATCH(text, \"text filtering\")",
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_query"] = "[{\"type\":\"TextMatch\",\"field\":\"text\",\"text\":\"text filtering\"}]"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = "highlighter_demo",
    VectorFieldName = "sparse_vector",
    Texts = new[] { "BM25" },
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter    // Pass highlighter config here
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


**ハイライト出力**

フィルタリングでクエリ語句のハイライトが有効な場合、Zilliz Cloud は専用の `highlight` フィールドにハイライトされたテキストを返します。デフォルトでは、ハイライト出力は最初に一致した語句から始まるフラグメントとして返されます。

この例では、最初に一致した語句は `"text"` であるため、返されるハイライトされたテキストはその位置から始まります。

```json
{
    ...,
    "highlight": {
        "text": {
            "fragments": [
                "{text} {filtering} works in Milvus."
            ],
            "scores": [0.72]
        }
    }
}
```

返されるフラグメントの位置、長さ、数を制御するには、[ハイライトされたテキストをフラグメントとして返す](./text-highlighter#fragment-based-highlighting-output) を参照してください。

## フラグメントベースのハイライト出力\{#fragment-based-highlighting-output}

デフォルトでは、Zilliz Cloud は最初に一致した語句から始まるフラグメントとしてハイライトされたテキストを返します。フラグメント関連の設定を使用すると、ハイライトする語句を変更せずに、フラグメントの返却方法をさらに制御できます。

テキストフィールドに次の内容が格納されているとします。

```plaintext
Milvus supports full text search. Use BM25 for keyword relevance. Filters can narrow results.
```

**Highlighter 設定**

ハイライトされたフラグメントの形状を制御するには、`LexicalHighlighter` でフラグメント関連のオプションを設定します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import LexicalHighlighter

highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,
    fragment_offset=5,     # Number of characters to reserve before the first matched term
    fragment_size=60,      # Max. length of each fragment to return
    num_of_fragments=1     # Max. number of fragments to return
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)
        .fragmentOffset(5)      // Number of characters to reserve before the first matched term
        .fragmentSize(60)       // Max. length of each fragment to return
        .numOfFragments(1)      // Max. number of fragments to return
        .build();
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true)
    .fragment_offset(5)     // Number of characters to reserve before the first matched term
    .fragment_size(60)      // Max. length of each fragment to return
    .num_of_fragments(1);   // Max. number of fragments to return
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);
highlighter->WithFragmentOffset(5);     // Number of characters to reserve before the first matched term
highlighter->WithFragmentSize(60);      // Max. length of each fragment to return
highlighter->WithNumOfFragments(1);     // Max. number of fragments to return
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
    fragment_offset: 5,     // Number of characters to reserve before the first matched term
    fragment_size: 60,      // Max. length of each fragment to return
    num_of_fragments: 1,    // Max. number of fragments to return
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true",
        ["fragment_offset"] = "5",      // Number of characters to reserve before the first matched term
        ["fragment_size"] = "60",       // Max. length of each fragment to return
        ["num_of_fragments"] = "1"      // Max. number of fragments to return
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


この設定では:

- `fragment_offset` は、最初にハイライトされた語句の前に先行コンテキストを確保します。

- `fragment_size` は、各フラグメントに含めるテキスト量を制限します。

- `num_of_fragments` は、返されるフラグメントの数を制御します。

Highlighter オブジェクトを作成したら、Highlighter 設定を検索リクエストに適用します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
results = client.search(
    ...,
    data=["BM25"],
    # highlight-next-line
    highlighter=highlighter # Pass highlighter config here
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)
        .fragmentOffset(5)
        .fragmentSize(60)
        .numOfFragments(1)
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("highlighter_demo")
        .data(Collections.singletonList(new EmbeddedText("BM25")))
        .annsField("sparse_vector")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)   // Pass highlighter config here
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true)
    .fragment_offset(5)
    .fragment_size(60)
    .num_of_fragments(1);

let res = client
    .search(
        SearchRequest::builder()
            .collection_name("highlighter_demo")
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["BM25".to_string()]))
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)   // Pass highlighter config here
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);
highlighter->WithFragmentOffset(5);
highlighter->WithFragmentSize(60);
highlighter->WithNumOfFragments(1);

auto request = milvus::SearchRequest()
    .WithCollectionName("highlighter_demo")
    .WithAnnsField("sparse_vector")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("BM25")
    .WithHighlighter(highlighter);  // Pass highlighter config here

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
    fragment_offset: 5,
    fragment_size: 60,
    num_of_fragments: 1,
};

const res = await client.search({
    collection_name: "highlighter_demo",
    data: ["BM25"],
    anns_field: "sparse_vector",
    limit: 10,
    output_fields: ["text"],
    highlighter,    // Pass highlighter config here
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true",
        ["fragment_offset"] = "5",
        ["fragment_size"] = "60",
        ["num_of_fragments"] = "1"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = "highlighter_demo",
    VectorFieldName = "sparse_vector",
    Texts = new[] { "BM25" },
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter    // Pass highlighter config here
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


**ハイライト出力**

フラグメントベースのハイライトが有効な場合、Zilliz Cloud は、フィールドの `highlight` オブジェクトの `fragments` リスト内のフラグメントとしてハイライトされたテキストを返します。

```json
{
    ...,
    "highlight": {
        "text": {
            "fragments": [
                "Use {BM25} for keyword relevance. Filters can narrow results."
            ],
            "scores": [0.72]
        }
    }
}
```

この出力では:

- `fragment_offset` が設定されているため、フラグメントは正確に `{BM25}` から始まりません。

- `num_of_fragments` が 1 であるため、フラグメントは 1 つだけ返されます。

- フラグメントの長さは `fragment_size` によって上限が設定されます。

## 例\{#examples}

### 事前準備\{#preparation}

Highlighter を使用する前に、コレクションが適切に設定されていることを確認してください。

次の例では、BM25 全文検索と `TEXT_MATCH` クエリをサポートするコレクションを作成し、サンプルドキュメントを挿入します。

<details>

<summary><strong>コレクションを準備する</strong></summary>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"}]}>
<TabItem value='python'>

```python
from pymilvus import (
    MilvusClient,
    DataType,
    Function,
    FunctionType,
    LexicalHighlighter,
)

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")
COLLECTION_NAME = "highlighter_demo"

# Clean up existing collection
if client.has_collection(COLLECTION_NAME):
    client.drop_collection(COLLECTION_NAME)

# Define schema
schema = client.create_schema(enable_dynamic_field=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True, auto_id=True)
schema.add_field(
    field_name="text",
    datatype=DataType.VARCHAR,
    max_length=2000,
    enable_analyzer=True,  # Required for BM25
    enable_match=True,     # Required for TEXT_MATCH
)
schema.add_field(field_name="sparse_vector", datatype=DataType.SPARSE_FLOAT_VECTOR)

# Add BM25 function
schema.add_function(Function(
    name="text_bm25",
    function_type=FunctionType.BM25,
    input_field_names=["text"],
    output_field_names=["sparse_vector"],
))

# Create index
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="sparse_vector",
    index_type="SPARSE_INVERTED_INDEX",
    metric_type="BM25",
    params={"inverted_index_algo": "DAAT_MAXSCORE", "bm25_k1": 1.2, "bm25_b": 0.75},
)

client.create_collection(collection_name=COLLECTION_NAME, schema=schema, index_params=index_params)

# Insert sample documents
docs = [
    "my first test doc",
    "my second test doc",
    "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
    "my second test doc. Milvus is an open-source vector database that suits AI applications "
    "of every size from running a demo chatbot to building web-scale search.",
]
client.insert(collection_name=COLLECTION_NAME, data=[{"text": t} for t in docs])
print(f"✓ Collection created with {len(docs)} documents\n")

# Helper for search params
SEARCH_PARAMS = {"metric_type": "BM25", "params": {"drop_ratio_search": 0.0}}

# Expected output:
# ✓ Collection created with 4 documents
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.HasCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import com.google.gson.JsonObject;
import java.util.*;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());
String COLLECTION_NAME = "highlighter_demo";

// Clean up existing collection
if (client.hasCollection(HasCollectionReq.builder().collectionName(COLLECTION_NAME).build())) {
    client.dropCollection(DropCollectionReq.builder().collectionName(COLLECTION_NAME).build());
}

// Define schema
CreateCollectionReq.CollectionSchema schema = client.createSchema();
schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .autoID(true)
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(2000)
        .enableAnalyzer(true)  // Required for BM25
        .enableMatch(true)     // Required for TEXT_MATCH
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("sparse_vector")
        .dataType(DataType.SparseFloatVector)
        .build());

// Add BM25 function
schema.addFunction(Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("sparse_vector"))
        .build());

// Create the collection with the BM25 index
IndexParam indexParam = IndexParam.builder()
        .fieldName("sparse_vector")
        .indexType(IndexParam.IndexType.SPARSE_INVERTED_INDEX)
        .metricType(IndexParam.MetricType.BM25)
        .build();

client.createCollection(CreateCollectionReq.builder()
        .collectionName(COLLECTION_NAME)
        .collectionSchema(schema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// Insert sample documents
List<String> docs = Arrays.asList(
        "my first test doc",
        "my second test doc",
        "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
        "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search."
);
List<JsonObject> rows = new ArrayList<>();
for (String doc : docs) {
    JsonObject row = new JsonObject();
    row.addProperty("text", doc);
    rows.add(row);
}
client.insert(InsertReq.builder().collectionName(COLLECTION_NAME).data(rows).build());
```

</TabItem>

<TabItem value='go'>

```go
collectionName := "highlighter_demo"

// Clean up existing collection
has, err := client.HasCollection(ctx, milvusclient.NewHasCollectionOption(collectionName))
if err != nil {
    log.Fatal(err)
}
if has {
    _ = client.DropCollection(ctx, milvusclient.NewDropCollectionOption(collectionName))
}

// Define schema
schema := entity.NewSchema().WithDynamicFieldEnabled(false).
    WithField(entity.NewField().WithName("id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true).WithIsAutoID(true)).
    WithField(entity.NewField().WithName("text").WithDataType(entity.FieldTypeVarChar).WithMaxLength(2000).WithEnableAnalyzer(true).WithEnableMatch(true)).
    WithField(entity.NewField().WithName("sparse_vector").WithDataType(entity.FieldTypeSparseVector))

// Add BM25 function
schema.WithFunction(entity.NewFunction().
    WithName("text_bm25").
    WithInputFields("text").
    WithOutputFields("sparse_vector").
    WithType(entity.FunctionTypeBM25))

// Create the BM25 index
indexOption := milvusclient.NewCreateIndexOption(collectionName, "sparse_vector", index.NewSparseInvertedIndex(entity.BM25, 0.05))
indexOption.WithExtraParam("inverted_index_algo", "DAAT_MAXSCORE")
indexOption.WithExtraParam("bm25_k1", 1.2)
indexOption.WithExtraParam("bm25_b", 0.75)

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption(collectionName, schema).
    WithIndexOptions(indexOption))
if err != nil {
    log.Fatal(err)
}

// Insert sample documents
docs := []string{
    "my first test doc",
    "my second test doc",
    "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
    "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search.",
}
_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption(collectionName).
    WithVarcharColumn("text", docs))
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;
use std::collections::HashMap;

let collection_name = "highlighter_demo";

// Clean up existing collection
if client
    .has_collection(HasCollectionRequest::builder().collection_name(collection_name).build()?)
    .await?
    .exists()
{
    client
        .drop_collection(DropCollectionRequest::builder().collection_name(collection_name).build()?)
        .await?;
}

// Define schema
let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true).auto_id(true))
    .add_field(
        FieldSchema::new()
            .name("text")
            .data_type(DataType::VarChar)
            .max_length(2000)
            .enable_analyzer(true)  // Required for BM25
            .enable_match(true),    // Required for TEXT_MATCH
    )
    .add_field(FieldSchema::new().name("sparse_vector").data_type(DataType::SparseFloatVector))
    .add_function(
        Function::new()
            .name("text_bm25")
            .function_type(FunctionType::Bm25)
            .input_fields(["text"])
            .output_fields(["sparse_vector"]),
    );

// Create the collection with the BM25 index
let index_param = IndexParam::new()
    .field_name("sparse_vector")
    .index_type(IndexType::SparseInvertedIndex)
    .metric_type(MetricType::Bm25)
    .extra_params(HashMap::from([
        ("inverted_index_algo".into(), "DAAT_MAXSCORE".into()),
        ("bm25_k1".into(), "1.2".into()),
        ("bm25_b".into(), "0.75".into()),
    ]));

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name(collection_name)
            .schema(schema)
            .index_param(index_param)
            .build()?,
    )
    .await?;

// Insert sample documents
let docs = vec![
    json!({"text": "my first test doc"}),
    json!({"text": "my second test doc"}),
    json!({"text": "my first test doc. Milvus is an open-source vector database built for GenAI applications."}),
    json!({"text": "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search."}),
];

client
    .insert(
        InsertRequest::builder()
            .collection_name(collection_name)
            .rows(docs)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <string>
#include <vector>

const std::string collection_name = "highlighter_demo";

// Clean up existing collection
milvus::HasCollectionResponse has_response;
auto status = client->HasCollection(milvus::HasCollectionRequest().WithCollectionName(collection_name), has_response);
if (has_response.Has()) {
    status = client->DropCollection(milvus::DropCollectionRequest().WithCollectionName(collection_name));
}

// Define schema
milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField({"id", milvus::DataType::INT64, "", true, true});
schema->AddField(milvus::FieldSchema("text", milvus::DataType::VARCHAR)
                    .WithMaxLength(2000)
                    .EnableAnalyzer(true)   // Required for BM25
                    .EnableMatch(true));    // Required for TEXT_MATCH
schema->AddField(milvus::FieldSchema("sparse_vector", milvus::DataType::SPARSE_FLOAT_VECTOR));

// Add BM25 function
milvus::FunctionPtr function = std::make_shared<milvus::Function>("text_bm25", milvus::FunctionType::BM25);
function->AddInputFieldName("text");
function->AddOutputFieldName("sparse_vector");
schema->AddFunction(function);

// Create the collection with the BM25 index
milvus::IndexDesc index_param("sparse_vector", "", milvus::IndexType::SPARSE_INVERTED_INDEX, milvus::MetricType::BM25);
index_param.AddExtraParam("inverted_index_algo", "DAAT_MAXSCORE");
index_param.AddExtraParam("bm25_k1", "1.2");
index_param.AddExtraParam("bm25_b", "0.75");

status = client->CreateCollection(milvus::CreateCollectionRequest()
                                     .WithCollectionName(collection_name)
                                     .WithCollectionSchema(schema)
                                     .AddIndex(std::move(index_param)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// Insert sample documents
std::vector<std::string> docs = {
    "my first test doc",
    "my second test doc",
    "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
    "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search.",
};

milvus::EntityRows rows;
for (const auto& doc : docs) {
    rows.push_back({{"text", doc}});
}

milvus::InsertResponse insert_response;
status = client->Insert(milvus::InsertRequest()
                            .WithCollectionName(collection_name)
                            .WithRowsData(std::move(rows)),
                        insert_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });
const COLLECTION_NAME = "highlighter_demo";

// Clean up existing collection
if (await client.hasCollection({ collection_name: COLLECTION_NAME })) {
    await client.dropCollection({ collection_name: COLLECTION_NAME });
}

// Create the collection with the BM25 function and index
await client.createCollection({
    collection_name: COLLECTION_NAME,
    schema: [
        { name: "id", data_type: DataType.Int64, is_primary_key: true, auto_id: true },
        { name: "text", data_type: DataType.VarChar, max_length: 2000, enable_analyzer: true, enable_match: true },
        { name: "sparse_vector", data_type: DataType.SparseFloatVector },
    ],
    functions: [
        {
            name: "text_bm25",
            type: "BM25",
            input_field_names: ["text"],
            output_field_names: ["sparse_vector"],
        },
    ],
    index_params: [
        {
            field_name: "sparse_vector",
            index_type: "SPARSE_INVERTED_INDEX",
            metric_type: "BM25",
            params: { inverted_index_algo: "DAAT_MAXSCORE", bm25_k1: 1.2, bm25_b: 0.75 },
        },
    ],
});

// Insert sample documents
const docs = [
    "my first test doc",
    "my second test doc",
    "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
    "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search.",
];
await client.insert({ collection_name: COLLECTION_NAME, data: docs.map(text => ({ text })) });

// Helper for search params
const SEARCH_PARAMS = { params: { drop_ratio_search: 0.0 } };
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    ApiKey = "YOUR_CLUSTER_TOKEN"
});
const string collectionName = "highlighter_demo";

// Clean up existing collection
if ((await client.HasCollectionAsync(new HasCollectionReq { CollectionName = collectionName })).Has)
{
    await client.DropCollectionAsync(new DropCollectionReq { CollectionName = collectionName });
}

// Define schema, BM25 function, and index
var schema = new CollectionSchema { Name = collectionName };
schema.Fields.Add(new FieldSchema("id", DataType.Int64, isPrimaryKey: true, autoId: true));
schema.Fields.Add(FieldSchema.CreateVarchar("text", maxLength: 2000, enableAnalyzer: true, enableMatch: true));
schema.Fields.Add(new FieldSchema("sparse_vector", DataType.SparseFloatVector));
schema.Functions.Add(FunctionSchema.CreateBm25("text_bm25", "text", "sparse_vector"));

await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = collectionName,
    Schema = schema,
    Indexes = new[] { new IndexParam("sparse_vector", null, IndexType.SparseInvertedIndex, MetricType.Bm25)
    {
        ExtraParams = { ["inverted_index_algo"] = "DAAT_MAXSCORE", ["bm25_k1"] = "1.2", ["bm25_b"] = "0.75" }
    } }
});

// Insert sample documents
string[] docs =
[
    "my first test doc",
    "my second test doc",
    "my first test doc. Milvus is an open-source vector database built for GenAI applications.",
    "my second test doc. Milvus is an open-source vector database that suits AI applications of every size from running a demo chatbot to building web-scale search."
];
await client.InsertAsync(new InsertReq
{
    CollectionName = collectionName,
    RowsData = docs.Select(text => (IDictionary<string, object?>)new Dictionary<string, object?> { ["text"] = text }).ToList()
});
```

</TabItem>

</Tabs>


</details>

### 例 1: BM25 全文検索で検索語句をハイライト\{#example-1-highlight-search-terms-in-bm25-full-text-search}

この例では、BM25 全文検索で検索語句をハイライトする方法を示します。

- BM25 全文検索では、`"test"` を検索語句として使用します。

- Highlighter は、"test" のすべての出現箇所を `{` タグと `}` タグで囲みます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,  # Highlight BM25 query terms
)
# highlight-end

results = client.search(
    collection_name=COLLECTION_NAME,
    data=["test"],
    anns_field="sparse_vector",
    limit=10,
    search_params=SEARCH_PARAMS,
    output_fields=["text"],
    # highlight-next-line
    highlighter=highlighter,
)

for hit in results[0]:
    print(f"  {hit.get('highlight', {}).get('text', {}).get('fragments', [])}")
print()
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String COLLECTION_NAME = "highlighter_demo";

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)  // Highlight BM25 query terms
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new EmbeddedText("test")))
        .annsField("sparse_vector")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let collection_name = "highlighter_demo";

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true); // Highlight BM25 query terms

let res = client
    .search(
        SearchRequest::builder()
            .collection_name(collection_name)
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["test".to_string()]))
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
const std::string collection_name = "highlighter_demo";

auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);  // Highlight BM25 query terms

auto request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithAnnsField("sparse_vector")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("test")
    .WithHighlighter(highlighter);

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const COLLECTION_NAME = "highlighter_demo";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
};

const res = await client.search({
    collection_name: COLLECTION_NAME,
    data: ["test"],
    anns_field: "sparse_vector",
    limit: 10,
    output_fields: ["text"],
    highlighter,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

const string collectionName = "highlighter_demo";

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true"   // Highlight BM25 query terms
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "sparse_vector",
    Texts = new[] { "test" },
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


<details>

<summary>期待される出力</summary>

```plaintext
['{test} doc']
['{test} doc']
['{test} doc. Milvus is an open-source vector database built for GenAI applications.']
['{test} doc. Milvus is an open-source vector database that suits AI applications of every size from run']
```

</details>

### 例 2: フィルタリングでクエリ語句をハイライト\{#example-2-highlight-query-terms-in-filtering}

この例では、`TEXT_MATCH` フィルターに一致した語句をハイライトする方法を示します。

- BM25 全文検索では、`"test"` をクエリ語句として使用します。

- `highlight_query` パラメーターは、`"my doc"` をハイライトリストに追加します

- Highlighter は、一致したすべての語句（`"my"`、`"test"`、`"doc"`）を `{` と `}` で囲みます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,   # Also highlight BM25 term
    highlight_query=[                     # Additional TEXT_MATCH terms to highlight
        {"type": "TextMatch", "field": "text", "text": "my doc"},
    ],
)
# highlight-end

results = client.search(
    collection_name=COLLECTION_NAME,
    data=["test"],
    anns_field="sparse_vector",
    limit=10,
    search_params=SEARCH_PARAMS,
    output_fields=["text"],
    # highlight-next-line
    highlighter=highlighter,
)

for hit in results[0]:
    print(f"  {hit.get('highlight', {}).get('text', {}).get('fragments', [])}")
print()
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String COLLECTION_NAME = "highlighter_demo";

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)   // Also highlight BM25 term
        // Additional TEXT_MATCH terms to highlight
        .addHighlightQuery(new LexicalHighlighter.HighlightQuery("TextMatch", "text", "my doc"))
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new EmbeddedText("test")))
        .annsField("sparse_vector")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let collection_name = "highlighter_demo";

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true)  // Also highlight BM25 term
    // Additional TEXT_MATCH terms to highlight
    .add_highlight_query(
        HighlightQuery::new()
            .query_type("TextMatch")
            .field("text")
            .text("my doc"),
    );

let res = client
    .search(
        SearchRequest::builder()
            .collection_name(collection_name)
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["test".to_string()]))
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
const std::string collection_name = "highlighter_demo";

auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);  // Also highlight BM25 term
// Additional TEXT_MATCH terms to highlight
highlighter->AddHighlightQuery("TextMatch", "text", "my doc");

auto request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithAnnsField("sparse_vector")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("test")
    .WithHighlighter(highlighter);

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const COLLECTION_NAME = "highlighter_demo";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,  // Also highlight BM25 term
    // Additional TEXT_MATCH terms to highlight
    highlight_query: [
        { type: "TextMatch", field: "text", text: "my doc" },
    ],
};

const res = await client.search({
    collection_name: COLLECTION_NAME,
    data: ["test"],
    anns_field: "sparse_vector",
    limit: 10,
    output_fields: ["text"],
    highlighter,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

const string collectionName = "highlighter_demo";

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true",   // Also highlight BM25 term
        ["highlight_query"] = "[{\"type\":\"TextMatch\",\"field\":\"text\",\"text\":\"my doc\"}]"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "sparse_vector",
    Texts = new[] { "test" },
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


<details>

<summary>期待される出力</summary>

```plaintext
['{my} first {test} {doc}']
['{my} second {test} {doc}']
['{my} first {test} {doc}. Milvus is an open-source vector database built for GenAI applications.']
['{my} second {test} {doc}. Milvus is an open-source vector database that suits AI applications of every siz']
```

</details>

### 例 3: ハイライトをフラグメントとして返す\{#example-3-return-highlights-as-fragments}

この例では、クエリは `"Milvus"` を検索し、次の設定でハイライトフラグメントを返します。

- `fragment_offset` は、最初にハイライトされたスパンの前に最大 20 文字の先行コンテキストを保持します（デフォルトは 0）。

- `fragment_size` は、各フラグメントを約 60 文字に制限します（デフォルトは 100）。

- `num_of_fragments` は、テキスト値ごとに返されるフラグメント数を制限します（デフォルトは 5）。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,
    fragment_offset=20,  # Keep 20 chars before match
    fragment_size=60,    # Max ~60 chars per fragment
)
# highlight-end

results = client.search(
    collection_name=COLLECTION_NAME,
    data=["Milvus"],  # Query term to highlight
    anns_field="sparse_vector",
    limit=10,
    search_params=SEARCH_PARAMS,
    output_fields=["text"],
    # highlight-next-line
    highlighter=highlighter,
)

for i, hit in enumerate(results[0]):
    frags = hit.get('highlight', {}).get('text', {}).get('fragments', [])
    print(f"  Doc {i+1}: {frags}")
print()
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String COLLECTION_NAME = "highlighter_demo";

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)
        .fragmentOffset(20)  // Keep 20 chars before match
        .fragmentSize(60)    // Max ~60 chars per fragment
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new EmbeddedText("Milvus")))
        .annsField("sparse_vector")
        .topK(10)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let collection_name = "highlighter_demo";

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true)
    .fragment_offset(20)  // Keep 20 chars before match
    .fragment_size(60);   // Max ~60 chars per fragment

let res = client
    .search(
        SearchRequest::builder()
            .collection_name(collection_name)
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["Milvus".to_string()]))  // Query term
            .limit(10)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
const std::string collection_name = "highlighter_demo";

auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);
highlighter->WithFragmentOffset(20);  // Keep 20 chars before match
highlighter->WithFragmentSize(60);    // Max ~60 chars per fragment

auto request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithAnnsField("sparse_vector")
    .WithLimit(10)
    .AddOutputField("text")
    .AddEmbeddedText("Milvus")  // Query term to highlight
    .WithHighlighter(highlighter);

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const COLLECTION_NAME = "highlighter_demo";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
    fragment_offset: 20,  // Keep 20 chars before match
    fragment_size: 60,    // Max ~60 chars per fragment
};

const res = await client.search({
    collection_name: COLLECTION_NAME,
    data: ["Milvus"],  // Query term to highlight
    anns_field: "sparse_vector",
    limit: 10,
    output_fields: ["text"],
    highlighter,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

const string collectionName = "highlighter_demo";

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true",
        ["fragment_offset"] = "20",   // Keep 20 chars before match
        ["fragment_size"] = "60"      // Max ~60 chars per fragment
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "sparse_vector",
    Texts = new[] { "Milvus" },   // Query term to highlight
    MetricType = MetricType.Bm25,
    Limit = 10,
    Parameters = highlighter
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


<details>

<summary>期待される出力</summary>

```plaintext
Doc 1: ['my first test doc. {Milvus} is an open-source vector database ']
Doc 2: ['my second test doc. {Milvus} is an open-source vector database']
```

</details>

### 例 4: 複数クエリのハイライト\{#example-4-multi-query-highlighting}

BM25 全文検索で複数のクエリを使用して検索する場合、各クエリの結果は独立してハイライトされます。1 つ目のクエリの結果にはその検索語句のハイライトが含まれ、2 つ目のクエリの結果にはその検索語句のハイライトが含まれます。以下同様です。各クエリは同じ `highlighter` 設定を使用しますが、それぞれ独立して適用します。

次の例では:

- 1 つ目のクエリは、結果セット内の `"test"` をハイライトします。

- 2 つ目のクエリは、結果セット内の `"Milvus"` をハイライトします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,
)
# highlight-end

results = client.search(
    collection_name=COLLECTION_NAME,
    data=["test", "Milvus"],  # Two queries
    anns_field="sparse_vector",
    limit=2,
    search_params=SEARCH_PARAMS,
    output_fields=["text"],
    # highlight-next-line
    highlighter=highlighter,
)

for nq_idx, hits in enumerate(results):
    query_term = ["test", "Milvus"][nq_idx]
    print(f"  Query '{query_term}':")
    for hit in hits:
        print(f"    {hit.get('highlight', {}).get('text', {}).get('fragments', [])}")
print()
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String COLLECTION_NAME = "highlighter_demo";

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .highlightSearchText(true)
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Arrays.asList(new EmbeddedText("test"), new EmbeddedText("Milvus")))  // Two queries
        .annsField("sparse_vector")
        .topK(2)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let collection_name = "highlighter_demo";

let highlighter = LexicalHighlighter::new()
    .pre_tags(["{"])
    .post_tags(["}"])
    .highlight_search_text(true);

let res = client
    .search(
        SearchRequest::builder()
            .collection_name(collection_name)
            .vector_field("sparse_vector")
            // Two queries
            .vectors(SearchVectors::EmbeddedText(vec!["test".to_string(), "Milvus".to_string()]))
            .limit(2)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
const std::string collection_name = "highlighter_demo";

auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"{"});
highlighter->WithPostTags({"}"});
highlighter->WithHighlightSearchText(true);

auto request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithAnnsField("sparse_vector")
    .WithLimit(2)
    .AddOutputField("text")
    .AddEmbeddedText("test")     // First query
    .AddEmbeddedText("Milvus")   // Second query
    .WithHighlighter(highlighter);

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const COLLECTION_NAME = "highlighter_demo";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["{"],
    post_tags: ["}"],
    highlight_search_text: true,
};

const res = await client.search({
    collection_name: COLLECTION_NAME,
    data: ["test", "Milvus"],  // Two queries
    anns_field: "sparse_vector",
    limit: 2,
    output_fields: ["text"],
    highlighter,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

const string collectionName = "highlighter_demo";

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"{\"]",
        ["post_tags"] = "[\"}\"]",
        ["highlight_search_text"] = "true"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "sparse_vector",
    Texts = new[] { "test", "Milvus" },   // Two queries
    MetricType = MetricType.Bm25,
    Limit = 2,
    Parameters = highlighter
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


<details>

<summary>期待される出力</summary>

```plaintext
Query 'test':
  ['{test} doc']
  ['{test} doc']
Query 'Milvus':
  ['{Milvus} is an open-source vector database built for GenAI applications.']
  ['{Milvus} is an open-source vector database that suits AI applications of every size from running a dem']
```

</details>

### 例 5: カスタム HTML タグ\{#example-5-custom-html-tags}

ハイライトには、Web UI 向けの HTML セーフなタグなど、任意のタグを使用できます。これは、ブラウザーで検索結果をレンダリングする場合に便利です。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
highlighter = LexicalHighlighter(
    pre_tags=["<mark>"],
    post_tags=["</mark>"],
    highlight_search_text=True,
)
# highlight-end

results = client.search(
    collection_name=COLLECTION_NAME,
    data=["test"],
    anns_field="sparse_vector",
    limit=2,
    search_params=SEARCH_PARAMS,
    output_fields=["text"],
    # highlight-next-line
    highlighter=highlighter,
)

for hit in results[0]:
    print(f"  {hit.get('highlight', {}).get('text', {}).get('fragments', [])}")
print()
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

String COLLECTION_NAME = "highlighter_demo";

LexicalHighlighter highlighter = LexicalHighlighter.builder()
        .preTags(Arrays.asList("<mark>"))
        .postTags(Arrays.asList("</mark>"))
        .highlightSearchText(true)
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .data(Collections.singletonList(new EmbeddedText("test")))
        .annsField("sparse_vector")
        .topK(2)
        .outputFields(Collections.singletonList("text"))
        .metricType(IndexParam.MetricType.BM25)
        .highlighter(highlighter)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
// Note: the highlighter is not yet supported in milvus-sdk-go.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let collection_name = "highlighter_demo";

let highlighter = LexicalHighlighter::new()
    .pre_tags(["<mark>"])
    .post_tags(["</mark>"])
    .highlight_search_text(true);

let res = client
    .search(
        SearchRequest::builder()
            .collection_name(collection_name)
            .vector_field("sparse_vector")
            .vectors(SearchVectors::EmbeddedText(vec!["test".to_string()]))
            .limit(2)
            .metric_type(MetricType::Bm25)
            .output_fields(["text"])
            .highlighter(highlighter)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
const std::string collection_name = "highlighter_demo";

auto highlighter = std::make_shared<milvus::LexicalHighlighter>();
highlighter->WithPreTags({"<mark>"});
highlighter->WithPostTags({"</mark>"});
highlighter->WithHighlightSearchText(true);

auto request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithAnnsField("sparse_vector")
    .WithLimit(2)
    .AddOutputField("text")
    .AddEmbeddedText("test")
    .WithHighlighter(highlighter);

milvus::SearchResponse response;
auto status = client->Search(request, response);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { HighlightType } from "@zilliz/milvus2-sdk-node";

const COLLECTION_NAME = "highlighter_demo";

const highlighter = {
    type: HighlightType.Lexical,
    pre_tags: ["<mark>"],
    post_tags: ["</mark>"],
    highlight_search_text: true,
};

const res = await client.search({
    collection_name: COLLECTION_NAME,
    data: ["test"],
    anns_field: "sparse_vector",
    limit: 2,
    output_fields: ["text"],
    highlighter,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;

const string collectionName = "highlighter_demo";

var highlighter = new SearchParameters
{
    OutputFields = { "text" },
    HighlightType = HighlightType.Lexical,
    Highlighter =
    {
        ["pre_tags"] = "[\"<mark>\"]",
        ["post_tags"] = "[\"</mark>\"]",
        ["highlight_search_text"] = "true"
    }
};

var results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "sparse_vector",
    Texts = new[] { "test" },
    MetricType = MetricType.Bm25,
    Limit = 2,
    Parameters = highlighter
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: the highlighter is not yet supported in the RESTful API.
```

</TabItem>

</Tabs>


<details>

<summary>期待される出力</summary>

```plaintext
['<mark>test</mark> doc']
['<mark>test</mark> doc']
```

</details>
