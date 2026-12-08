---
title: "LexicalHighlighter | C++"
slug: /cpp/cpp/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "取得されたテキストフィールド内で一致するクエリ語句をハイライトする Lexical（BM25 形式）ハイライターです。`Highlighter` から派生します。 | C++"
type: origin
token: shared-Highlighter-LexicalHighlighter
displayed_sidebar: cppSidebar

---

# LexicalHighlighter

取得されたテキストフィールド内で一致するクエリ語句をハイライトする Lexical（BM25 形式）ハイライターです。`Highlighter` から派生します。

```cpp
LexicalHighlighter();
```

**メソッド:**

- `const std::string& HighlightType() const`

    ハイライターの種類を取得します。常に "Lexical" です。

- `WithHighlightQueries(const std::vector<HighlightQuery>& queries)`

    ハイライトクエリを設定します。

- `AddHighlightQuery(HighlightQuery query)` / `AddHighlightQuery(std::string type, std::string field, std::string text)`

    ハイライトクエリを追加します。

- `WithHighlightSearchText(bool value)`

    検索入力テキストもハイライトするかどうかを設定します。

- `WithPreTags(const std::vector<std::string>& tags)` / `AddPreTag(std::string tag)`

    ハイライトされたフラグメントを囲むプレタグを設定または追加します。

- `WithPostTags(const std::vector<std::string>& tags)` / `AddPostTag(std::string tag)`

    ハイライトされたフラグメントを囲むポストタグを設定または追加します。

- `WithFragmentOffset(int64_t value)`

    フラグメントのオフセットを設定します。

- `WithFragmentSize(int64_t value)`

    フラグメントのサイズを文字数で設定します。

- `WithNumOfFragments(int64_t value)`

    フィールドごとに返されるフラグメント数を設定します。

### HighlightQuery\{#highlightquery}

Lexical ハイライトクエリです。指定された `type` の `text` を `field` 内で照合します。

- **type** (*std::string*)

    クエリの種類です（たとえば "term" や "phrase"）。

- **field** (*std::string*)

    ハイライトするフィールドです。

- **text** (*std::string*)

    照合するテキストです。

## 例\{#example}

Lexical ハイライターを構築し、`Search()` に渡します。

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = milvus::MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

auto highlighter = std::make_shared<LexicalHighlighter>();
highlighter->WithHighlightSearchText(true)
    .WithPreTags({"**"})
    .WithPostTags({"**"})
    .WithFragmentSize(80);

SearchRequest request;
request.WithCollectionName("my_collection").WithHighlighter(highlighter);
SearchResponse response;
auto status = client->Search(request, response);
```
