---
title: "SemanticHighlighter | C++"
slug: /cpp/cpp/Highlighter-SemanticHighlighter
sidebar_label: "SemanticHighlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "クエリに意味的に関連する文章をハイライトするセマンティックハイライターです。`Highlighter` から派生します。 | C++"
type: origin
token: shared-Highlighter-SemanticHighlighter
displayed_sidebar: cppSidebar

---

# SemanticHighlighter

クエリに意味的に関連する文章をハイライトするセマンティックハイライターです。`Highlighter` から派生します。

```cpp
SemanticHighlighter();
```

**メソッド：**

- `const std::string& HighlightType() const`

    ハイライターの種類を取得します。常に「Semantic」です。

- `WithQueries(const std::vector<std::string>& queries)` / `AddQuery(std::string query)`

    ハイライトクエリを設定または追加します。

- `WithInputFields(const std::vector<std::string>& input_fields)` / `AddInputField(std::string input_field)`

    ハイライトする入力フィールドを設定または追加します。

- `WithPreTags(const std::vector<std::string>& tags)` / `AddPreTag(std::string tag)`

    ハイライトされたフラグメントを囲むプリタグを設定または追加します。

- `WithPostTags(const std::vector<std::string>& tags)` / `AddPostTag(std::string tag)`

    ハイライトされたフラグメントを囲むポストタグを設定または追加します。

- `WithThreshold(float value)`

    ハイライトのセマンティック類似度のしきい値を設定します。

- `WithHighlightOnly(bool value)`

    ハイライトされたコンテンツのみを返すかどうかを設定します。

- `WithModelDeploymentID(std::string value)`

    セマンティックハイライトに使用するモデルデプロイメント ID を設定します。

- `WithMaxClientBatchSize(int64_t value)`

    バッチごとに送信されるクエリの最大数を設定します。

## 例\{#example}

セマンティックハイライターを構築し、`Search()` に渡します。

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = milvus::MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

auto highlighter = std::make_shared<SemanticHighlighter>();
highlighter->WithQueries({"What is Milvus?"})
    .WithInputFields({"text"})
    .WithThreshold(0.7f)
    .WithHighlightOnly(true);

SearchRequest request;
request.WithCollectionName("my_collection").WithHighlighter(highlighter);
SearchResponse response;
auto status = client->Search(request, response);
```
