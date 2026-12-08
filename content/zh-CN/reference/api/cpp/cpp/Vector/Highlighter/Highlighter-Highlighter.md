---
title: "Highlighter | C++"
slug: /cpp/cpp/Highlighter-Highlighter
sidebar_label: "Highlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于搜索结果的高亮器基类。高亮器会将自身配置序列化为一个参数映射，并随搜索请求一同发送。请将一个 `HighlighterPtr`（一个 `std::shared_ptr<Highlighter>`）传递给 `SearchRequest::WithHighlighter()` 或 `SearchIteratorRequest::WithHighlighter()`。 | C++"
type: origin
token: shared-Highlighter-Highlighter
displayed_sidebar: cppSidebar

---

# Highlighter

用于搜索结果的高亮器基类。高亮器会将自身配置序列化为一个参数映射，并随搜索请求一同发送。请将一个 `HighlighterPtr`（一个 `std::shared_ptr<Highlighter>`）传递给 `SearchRequest::WithHighlighter()` 或 `SearchIteratorRequest::WithHighlighter()`。

```cpp
using HighlighterPtr = std::shared_ptr<Highlighter>;
```

**方法：**

- `virtual const std::string& HighlightType() const = 0`

    获取高亮器类型，例如“Lexical”或“Semantic”。

- `virtual const std::unordered_map<std::string, std::string>& Params() const`

    获取高亮器序列化后的配置参数。

## 相关类型\{#related-types}

- [LexicalHighlighter](./Highlighter-LexicalHighlighter)

- [SemanticHighlighter](./Highlighter-SemanticHighlighter)

## 示例\{#example}

将高亮器附加到 `SearchRequest`。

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
