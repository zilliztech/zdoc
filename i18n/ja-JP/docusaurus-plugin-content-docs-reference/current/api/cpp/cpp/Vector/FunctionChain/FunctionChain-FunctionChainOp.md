---
title: "FunctionChainOp | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainOp
sidebar_label: "FunctionChainOp"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "関数チェーンパイプライン内の単一の操作です（例：`\"map\"`、`\"sort\"`、`\"limit\"`）。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainOp
displayed_sidebar: cppSidebar

---

# FunctionChainOp

関数チェーンパイプライン内の単一の操作です（例：`"map"`、`"sort"`、`"limit"`）。

```cpp
FunctionChainOp();
explicit FunctionChainOp(std::string op);
```

**パラメーター:**

- **op** (*std::string*)

    操作名です（例：`"map"`、`"sort"`、`"limit"`）。

**メソッド:**

- `FunctionChainOp& WithExpr(const FunctionChainExpr& expr)`

    この操作に関数式をアタッチします。

- `FunctionChainOp& AddInput(const std::string& input)`

    この操作に入力列を追加します。

- `FunctionChainOp& AddOutput(const std::string& output)`

    この操作に出力列を追加します。

- `FunctionChainOp& AddParam(const std::string& key, const nlohmann::json& value)`

    この操作の名前付きパラメーターを設定します。

- `const std::string& Op() const`

    操作名を返します。

- `bool HasExpr() const`

    関数式がアタッチされている場合は `true` を返します。

- `const FunctionChainExpr& Expr() const`

    アタッチされた関数式を返します。

- `const std::vector<std::string>& Inputs() const`

    この操作の入力列を返します。

- `const std::vector<std::string>& Outputs() const`

    この操作の出力列を返します。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    この操作の名前付きパラメーターを返します。

## Example\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// A raw map operation with an expression
auto op = FunctionChainOp("map")
    .WithExpr(FunctionChainExpr("round_decimal"))
    .AddOutput("$score");
```
