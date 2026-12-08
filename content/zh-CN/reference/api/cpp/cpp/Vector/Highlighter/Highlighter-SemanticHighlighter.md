---
title: "SemanticHighlighter | C++"
slug: /cpp/cpp/Highlighter-SemanticHighlighter
sidebar_label: "SemanticHighlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种语义高亮器，用于高亮与查询在语义上相关的段落。它派生自 `Highlighter`。 | C++"
type: origin
token: shared-Highlighter-SemanticHighlighter
displayed_sidebar: cppSidebar

---

# SemanticHighlighter

一种语义高亮器，用于高亮与查询在语义上相关的段落。它派生自 `Highlighter`。

```cpp
SemanticHighlighter();
```

**方法：**

- `const std::string& HighlightType() const`

    获取高亮器类型，始终为“Semantic”。

- `WithQueries(const std::vector<std::string>& queries)` / `AddQuery(std::string query)`

    设置或添加高亮查询。

- `WithInputFields(const std::vector<std::string>& input_fields)` / `AddInputField(std::string input_field)`

    设置或添加要高亮的输入字段。

- `WithPreTags(const std::vector<std::string>& tags)` / `AddPreTag(std::string tag)`

    设置或添加包裹高亮片段的前置标签。

- `WithPostTags(const std::vector<std::string>& tags)` / `AddPostTag(std::string tag)`

    设置或添加包裹高亮片段的后置标签。

- `WithThreshold(float value)`

    设置用于高亮的语义相似度阈值。

- `WithHighlightOnly(bool value)`

    设置是否仅返回高亮内容。

- `WithModelDeploymentID(std::string value)`

    设置用于语义高亮的模型部署 ID。

- `WithMaxClientBatchSize(int64_t value)`

    设置每个批次发送的最大查询数。

## 示例\{#example}

构建一个语义高亮器，并将其传递给 `Search()`。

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
