---
title: "FunctionChainExprArg | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainExprArg
sidebar_label: "FunctionChainExprArg"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "関数チェーン式の単一の引数です。列参照またはリテラルのいずれかです。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainExprArg
displayed_sidebar: cppSidebar

---

# FunctionChainExprArg

関数チェーン式の単一の引数です。列参照またはリテラルのいずれかです。

```cpp
FunctionChainExprArg();
explicit FunctionChainExprArg(FunctionChainColumnRef column);
explicit FunctionChainExprArg(nlohmann::json literal);
```

**メソッド：**

- `bool IsColumn() const`

    この引数が列参照の場合は `true` を返します。

- `bool IsLiteral() const`

    この引数がリテラル値の場合は `true` を返します。

- `const std::string& ColumnName() const`

    これが列参照の場合は、列名を返します。

- `const nlohmann::json& Literal() const`

    これがリテラルの場合は、リテラル値を返します。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// A column reference argument inside a function-chain expression
auto arg = FunctionChainExprArg(col("$score"));
```
