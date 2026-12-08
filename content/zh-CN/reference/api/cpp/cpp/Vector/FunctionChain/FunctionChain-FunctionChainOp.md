---
title: "FunctionChainOp | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainOp
sidebar_label: "FunctionChainOp"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "函数链管道中的单个操作，例如 `\"map\"`、`\"sort\"` 或 `\"limit\"`。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainOp
displayed_sidebar: cppSidebar

---

# FunctionChainOp

函数链管道中的单个操作，例如 `"map"`、`"sort"` 或 `"limit"`。

```cpp
FunctionChainOp();
explicit FunctionChainOp(std::string op);
```

**参数：**

- **op** （*std::string*）

    操作名称，例如 `"map"`、`"sort"` 或 `"limit"`。

**方法：**

- `FunctionChainOp& WithExpr(const FunctionChainExpr& expr)`

    将函数表达式附加到此操作。

- `FunctionChainOp& AddInput(const std::string& input)`

    为此操作添加一个输入列。

- `FunctionChainOp& AddOutput(const std::string& output)`

    为此操作添加一个输出列。

- `FunctionChainOp& AddParam(const std::string& key, const nlohmann::json& value)`

    设置此操作的命名参数。

- `const std::string& Op() const`

    返回操作名称。

- `bool HasExpr() const`

    如果已附加函数表达式，则返回 `true`。

- `const FunctionChainExpr& Expr() const`

    返回已附加的函数表达式。

- `const std::vector<std::string>& Inputs() const`

    返回此操作的输入列。

- `const std::vector<std::string>& Outputs() const`

    返回此操作的输出列。

- `const std::unordered_map<std::string, nlohmann::json>& Params() const`

    返回此操作的命名参数。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// A raw map operation with an expression
auto op = FunctionChainOp("map")
    .WithExpr(FunctionChainExpr("round_decimal"))
    .AddOutput("$score");
```
