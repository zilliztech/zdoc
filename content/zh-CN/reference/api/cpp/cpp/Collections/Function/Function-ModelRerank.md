---
title: "ModelRerank | C++"
slug: /cpp/cpp/Function-ModelRerank
sidebar_label: "ModelRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于单个 `Search` 的基于模型的重排器。将搜索结果发送到外部重排模型进行重新评分。 | C++"
type: origin
token: shared-Function-ModelRerank
displayed_sidebar: cppSidebar

---

# ModelRerank

用于单个 `Search` 的基于模型的重排器。将搜索结果发送到外部重排模型进行重新评分。

```cpp
explicit ModelRerank(std::string name);
```

**方法：**

- `void SetProvider(const std::string& name)`

    重排服务提供方名称。

- `void SetQueries(const std::vector<std::string>& queries)`

    传递给模型的查询字符串列表。其数量必须与搜索操作中的查询数量一致。

- `void SetEndpoint(const std::string& url)`

    重排模型服务的 URL。

- `void SetMaxClientBatchSize(int64_t val)`

    每批处理的最大文档数。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
#include <iostream>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a FunctionScore that rescored rows with an external model
auto model = ModelRerank("my_model");
model.SetProvider("cohere");
model.SetEndpoint("https://api.example.com/rerank");
model.SetQueries({"What is Milvus?"});
auto score = FunctionScore().AddFunction(std::make_shared<ModelRerank>(model));

SearchResponse response;
auto status = client->Search(
    SearchRequest()
        .WithCollectionName("my_collection")
        .WithAnnsField("vector")
        .AddFloatVector({0.1f, 0.2f, 0.3f})
        .WithRerank(std::make_shared<FunctionScore>(score))
        .WithLimit(1),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
