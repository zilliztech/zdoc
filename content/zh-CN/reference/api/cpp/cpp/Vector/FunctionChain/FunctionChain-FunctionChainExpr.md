---
title: "FunctionChainExpr | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainExpr
sidebar_label: "FunctionChainExpr"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "供函数链操作使用的函数调用表达式，例如 `\"num_combine\"`、`\"decay\"`、`\"round_decimal\"`。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainExpr
displayed_sidebar: cppSidebar

---

# FunctionChainExpr

供函数链操作使用的 [Function](./Function-Function) 调用表达式，例如 `"num_combine"`、`"decay"`、`"round_decimal"`。

```cpp
FunctionChainExpr();
explicit FunctionChainExpr(std::string name);
```

**参数：**

- **name** （*std::string*）

    表达式名称，例如 `"num_combine"`。

**方法：**

- `FunctionChainExpr& AddColumnArg(const std::string& column)`

    追加一个列引用参数。

- `FunctionChainExpr& AddLiteralArg(const nlohmann::json& literal)`

    追加一个字面量参数。

- `FunctionChainExpr& AddParam(const std::string& key, const nlohmann::json& value)`

    设置表达式的命名参数。

- `const std::string& Name() const`

    返回表达式名称。

- `const std::vector<FunctionChainExprArg>& Args() const`

    返回表达式的参数。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    返回表达式的命名参数。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build a num_combine expression that multiplies $score and $boost
auto expr = FunctionChainExpr("num_combine")
    .AddColumnArg("$score")
    .AddColumnArg("$boost")
    .AddParam("method", "multiply");
```
