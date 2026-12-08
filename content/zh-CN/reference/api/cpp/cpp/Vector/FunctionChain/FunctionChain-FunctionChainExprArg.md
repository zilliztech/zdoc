---
title: "FunctionChainExprArg | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainExprArg
sidebar_label: "FunctionChainExprArg"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "函数链表达式中的单个参数：可以是列引用或字面量值。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainExprArg
displayed_sidebar: cppSidebar

---

# FunctionChainExprArg

函数链表达式中的单个参数：可以是列引用或字面量值。

```cpp
FunctionChainExprArg();
explicit FunctionChainExprArg(FunctionChainColumnRef column);
explicit FunctionChainExprArg(nlohmann::json literal);
```

**方法：**

- `bool IsColumn() const`

    如果此参数为列引用，则返回 `true`。

- `bool IsLiteral() const`

    如果此参数为字面量值，则返回 `true`。

- `const std::string& ColumnName() const`

    当此参数为列引用时，返回列名。

- `const nlohmann::json& Literal() const`

    当此参数为字面量值时，返回字面量值。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// A column reference argument inside a function-chain expression
auto arg = FunctionChainExprArg(col("$score"));
```
