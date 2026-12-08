---
title: "FunctionChainColumnRef | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainColumnRef
sidebar_label: "FunctionChainColumnRef"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "对用作函数链参数的 Collection 字段的引用。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainColumnRef
displayed_sidebar: cppSidebar

---

# FunctionChainColumnRef

对用作函数链参数的 Collection 字段的引用。

```cpp
FunctionChainColumnRef();
explicit FunctionChainColumnRef(std::string name);
```

**参数：**

- **name** （*std::string*）

    字段名称，例如 `"$score"`。

**方法：**

- `const std::string& Name() const`

    返回所引用字段的名称。

- `void SetName(std::string name)`

    设置所引用字段的名称。

## col()\{#col}

创建用于函数链表达式的列引用。

```cpp
FunctionChainColumnRef col(const std::string& name);
```

- **name** （*std::string*）

    所引用字段的名称。

## Example\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Reference a result column inside a function-chain expression
auto column = col("$score");
```
