---
title: "ModelRerank | C++"
slug: /cpp/cpp/Function-ModelRerank
sidebar_label: "ModelRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "単一の `Search` 向けのモデルベースのリランカーです。検索結果を外部のリランキングモデルに送信して再スコアリングします。 | C++"
type: origin
token: shared-Function-ModelRerank
displayed_sidebar: cppSidebar

---

# ModelRerank

単一の `Search` 向けのモデルベースのリランカーです。検索結果を外部のリランキングモデルに送信し、再スコアリングします。

```cpp
explicit ModelRerank(std::string name);
```

**メソッド:**

- `void SetProvider(const std::string& name)`

    リランキングサービスプロバイダー名です。

- `void SetQueries(const std::vector<std::string>& queries)`

    モデルに渡すクエリ文字列のリストです。その数は、検索操作のクエリ数と一致する必要があります。

- `void SetEndpoint(const std::string& url)`

    リランキングモデルサービスの URL です。

- `void SetMaxClientBatchSize(int64_t val)`

    1 バッチで処理するドキュメントの最大数です。

## 例\{#example}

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
