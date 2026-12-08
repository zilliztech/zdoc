---
title: "FunctionChainExpr | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainExpr
sidebar_label: "FunctionChainExpr"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "関数チェーン操作で使用される関数呼び出し式（例：`\"num_combine\"`、`\"decay\"`、`\"round_decimal\"`）。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainExpr
displayed_sidebar: cppSidebar

---

# FunctionChainExpr

関数チェーン操作で使用される [Function](./Function-Function) 呼び出し式です。例：`"num_combine"`、`"decay"`、`"round_decimal"`。

```cpp
FunctionChainExpr();
explicit FunctionChainExpr(std::string name);
```

**パラメーター：**

- **name** (*std::string*)

    式の名前です。例：`"num_combine"`。

**メソッド：**

- `FunctionChainExpr& AddColumnArg(const std::string& column)`

    列参照引数を追加します。

- `FunctionChainExpr& AddLiteralArg(const nlohmann::json& literal)`

    リテラル引数を追加します。

- `FunctionChainExpr& AddParam(const std::string& key, const nlohmann::json& value)`

    式の名前付きパラメーターを設定します。

- `const std::string& Name() const`

    式の名前を返します。

- `const std::vector<FunctionChainExprArg>& Args() const`

    式の引数を返します。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    式の名前付きパラメーターを返します。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build a num_combine expression that multiplies $score and $boost
auto expr = FunctionChainExpr("num_combine")
    .AddColumnArg("$score")
    .AddColumnArg("$boost")
    .AddParam("method", "multiply");
```
