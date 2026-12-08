---
title: "FunctionChain | C++"
slug: /cpp/cpp/FunctionChain-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "このクラスは、検索結果を後処理する関数チェーンを構築します。関数チェーンは、`Search` 呼び出しの結果列に対して一連の操作（map、sort、limit など）を実行します。1 つ以上の `FunctionChain` オブジェクトを `SearchRequest:WithFunctionChains()` または `SearchRequest::AddFunctionChain()` に渡します。関数チェーンとリランクは同時に使用できません。 | C++"
type: docx
token: O5LQdgKNToskGyxVoGUc7Mj1nrb
sidebar_position: 11
keywords: 
  - Chroma と Milvus の比較
  - Annoy ベクトル検索
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChain
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionChain

このクラスは、検索結果を後処理する関数チェーンを構築します。関数チェーンは、`Search` 呼び出しの結果列に対して一連の操作（map、sort、limit など）を実行します。1 つ以上の `FunctionChain` オブジェクトを `SearchRequest::WithFunctionChains()` または `SearchRequest::AddFunctionChain()` に渡します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。

```cpp
FunctionChain();
explicit FunctionChain(FunctionChainStage stage, std::string name = "");
```

**パラメーター：**

- **stage** (*FunctionChainStage*)

    チェーンの実行ステージです。検索結果の後処理には、`FunctionChainStage::L0_RERANK`、`L1_RERANK`、または `L2_RERANK` を使用します。

- **name** (*std::string*)

    チェーン名です。デフォルト：`""`。

**メソッド：**

- `WithName(std::string name)`

    チェーン名を設定します。

- `Map(const std::string& output, const FunctionChainExpr& expr)`

    式の結果を指定した出力列に書き込む map 操作を追加します。

- `Sort(const std::string& by, bool desc = true, const std::string& tie_break_col = "")`

    指定した列による sort 操作を追加します。タイブレーク列はオプションです。

- `Limit(int64_t limit, int64_t offset = 0)`

    任意のオフセットを指定して limit 操作を追加します。

- `AddOp(const FunctionChainOp& op)`

    パイプラインに生の操作を追加します。

- `FunctionChainStage Stage() const`

    チェーンの実行ステージを返します。

- `const std::string& Name() const`

    チェーン名を返します。

- `const std::vector<FunctionChainOp>& Ops() const`

    チェーンの操作をパイプライン順に返します。

## 関連する型\{#related-types}

- [FunctionChainStage](./FunctionChain-FunctionChainStage)

- [FunctionChainColumnRef](./FunctionChain-FunctionChainColumnRef)

- [FunctionChainExprArg](./FunctionChain-FunctionChainExprArg)

- [FunctionChainExpr](./FunctionChain-FunctionChainExpr)

- [FunctionChainOp](./FunctionChain-FunctionChainOp)

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = milvus::MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a function chain that combines and re-scores search results.
auto expr = milvus::FunctionChainExpr("num_combine")
    .AddColumnArg("$score")
    .AddColumnArg("$boost")
    .AddParam("method", "multiply");

auto chain = milvus::FunctionChain(milvus::FunctionChainStage::L1_RERANK, "combine_chain")
    .Map("$score", expr)
    .Sort("$score", true)
    .Limit(10);

auto request = milvus::SearchRequest()
    .WithCollectionName("demo")
    .WithLimit(10)
    .AddFloatVector({0.1f, 0.2f, 0.3f})
    .WithFunctionChains({chain});

milvus::SearchResponse response;
auto status = client->Search(request, response);
```
