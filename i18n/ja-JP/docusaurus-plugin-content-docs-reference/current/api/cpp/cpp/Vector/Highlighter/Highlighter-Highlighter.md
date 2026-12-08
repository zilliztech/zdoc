---
title: "Highlighter | C++"
slug: /cpp/cpp/Highlighter-Highlighter
sidebar_label: "Highlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索用の結果ハイライターの基底クラスです。ハイライターは、その設定をパラメーターマップにシリアル化し、検索リクエストと共に送信します。`HighlighterPtr`（`std::shared_ptr<Highlighter>`）を `SearchRequest::WithHighlighter()` または `SearchIteratorRequest::WithHighlighter()` に渡します。 | C++"
type: origin
token: shared-Highlighter-Highlighter
displayed_sidebar: cppSidebar

---

# Highlighter

検索用の結果ハイライターの基底クラスです。ハイライターは、その設定をパラメーターマップにシリアル化し、検索リクエストと共に送信します。`HighlighterPtr`（`std::shared_ptr<Highlighter>`）を `SearchRequest::WithHighlighter()` または `SearchIteratorRequest::WithHighlighter()` に渡します。

```cpp
using HighlighterPtr = std::shared_ptr<Highlighter>;
```

**メソッド：**

- `virtual const std::string& HighlightType() const = 0`

    ハイライターの種類を取得します（例："Lexical" または "Semantic"）。

- `virtual const std::unordered_map<std::string, std::string>& Params() const`

    ハイライターのシリアル化された設定パラメーターを取得します。

## 関連する型\{#related-types}

- [LexicalHighlighter](./Highlighter-LexicalHighlighter)

- [SemanticHighlighter](./Highlighter-SemanticHighlighter)

## 例\{#example}

ハイライターを `SearchRequest` にアタッチします。

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Attach a highlighter to a search request
HighlighterPtr highlighter = std::make_shared<LexicalHighlighter>();
SearchRequest request;
request.WithCollectionName("my_collection").WithHighlighter(highlighter);
SearchResponse response;
auto status = client->Search(request, response);
```
