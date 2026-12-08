---
title: "LexicalHighlighter | C++"
slug: /cpp/cpp/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "词法（BM25 风格）高亮器，用于高亮检索到的文本字段中匹配的查询词。它派生自 `Highlighter`。 | C++"
type: origin
token: shared-Highlighter-LexicalHighlighter
displayed_sidebar: cppSidebar

---

# LexicalHighlighter

词法（BM25 风格）高亮器，用于高亮检索到的文本字段中匹配的查询词。它派生自 `Highlighter`。

```cpp
LexicalHighlighter();
```

**方法：**

- `const std::string& HighlightType() const`

    获取高亮器类型，始终为“Lexical”。

- `WithHighlightQueries(const std::vector<HighlightQuery>& queries)`

    设置高亮查询。

- `AddHighlightQuery(HighlightQuery query)` / `AddHighlightQuery(std::string type, std::string field, std::string text)`

    添加高亮查询。

- `WithHighlightSearchText(bool value)`

    设置搜索输入文本是否也会被高亮。

- `WithPreTags(const std::vector<std::string>& tags)` / `AddPreTag(std::string tag)`

    设置或添加包裹高亮片段的前置标签。

- `WithPostTags(const std::vector<std::string>& tags)` / `AddPostTag(std::string tag)`

    设置或添加包裹高亮片段的后置标签。

- `WithFragmentOffset(int64_t value)`

    设置片段偏移量。

- `WithFragmentSize(int64_t value)`

    设置片段大小，以字符为单位。

- `WithNumOfFragments(int64_t value)`

    设置每个字段返回的片段数量。

### HighlightQuery\{#highlightquery}

词法高亮查询：在 `field` 中匹配给定 `type` 的 `text`。

- **type** (*std::string*)

    查询类型，例如“term”或“phrase”。

- **field** (*std::string*)

    要高亮的字段。

- **text** (*std::string*)

    要匹配的文本。

## 示例\{#example}

构建一个词法高亮器，并将其传递给 `Search()`。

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
