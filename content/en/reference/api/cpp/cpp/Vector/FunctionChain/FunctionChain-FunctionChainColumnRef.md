---
title: "FunctionChainColumnRef | C++"
slug: /cpp/cpp/FunctionChain-FunctionChainColumnRef
sidebar_label: "FunctionChainColumnRef"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A reference to a collection field used as a function-chain argument. | C++"
type: origin
token: shared-FunctionChain-FunctionChainColumnRef
displayed_sidebar: cppSidebar

---

# FunctionChainColumnRef

A reference to a collection field used as a function-chain argument.

```cpp
FunctionChainColumnRef();
explicit FunctionChainColumnRef(std::string name);
```

**PARAMETERS:**

- **name** (*std::string*)

    Field name, e.g. `"$score"`.

**METHODS:**

- `const std::string& Name() const`

    Returns the referenced field name.

- `void SetName(std::string name)`

    Sets the referenced field name.

## col()\{#col}

Creates a column reference for use in a function-chain expression.

```cpp
FunctionChainColumnRef col(const std::string& name);
```

- **name** (*std::string*)

    The referenced field name.

## Example\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Reference a result column inside a function-chain expression
auto column = col("$score");
```
