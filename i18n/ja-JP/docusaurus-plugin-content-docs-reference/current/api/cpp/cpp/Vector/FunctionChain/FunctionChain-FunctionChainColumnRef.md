---
title: "FunctionChainColumnRef | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainColumnRef
sidebar_label: "FunctionChainColumnRef"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "関数チェーンの引数として使用されるコレクションフィールドへの参照です。 | C++"
type: origin
token: shared-FunctionChain-FunctionChainColumnRef
displayed_sidebar: cppSidebar

---

# FunctionChainColumnRef

関数チェーンの引数として使用されるコレクションフィールドへの参照です。

```cpp
FunctionChainColumnRef();
explicit FunctionChainColumnRef(std::string name);
```

**パラメーター：**

- **name** (*std::string*)

    フィールド名。例：`"$score"`。

**メソッド：**

- `const std::string& Name() const`

    参照先のフィールド名を返します。

- `void SetName(std::string name)`

    参照先のフィールド名を設定します。

## col()\{#col}

関数チェーン式で使用する列参照を作成します。

```cpp
FunctionChainColumnRef col(const std::string& name);
```

- **name** (*std::string*)

    参照先のフィールド名です。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Reference a result column inside a function-chain expression
auto column = col("$score");
```
