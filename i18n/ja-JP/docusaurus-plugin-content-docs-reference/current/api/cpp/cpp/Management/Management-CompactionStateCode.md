---
title: "CompactionStateCode | C++"
slug: /cpp/cpp/Management-CompactionStateCode
sidebar_label: "CompactionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、`GetCompactionState()` から返される Compaction ジョブの状態を表します。 | C++"
type: origin
token: shared-Management-CompactionStateCode
displayed_sidebar: cppSidebar

---

# CompactionStateCode

この列挙型は、`GetCompactionState()` から返される Compaction ジョブの状態を表します。

```cpp
enum class CompactionStateCode {
    UNKNOWN = 0,
    EXECUTING = 1,
    COMPLETED = 2,
};
```

**定数:**

- **UNKNOWN** (0)

    Compaction 状態は不明です。

- **EXECUTING** (1)

    Compaction ジョブは実行中です。

- **COMPLETED** (2)

    Compaction ジョブは完了しました。

## 例\{#example}

```cpp
#include <milvus/types/CompactionState.h>
using namespace milvus;

auto state = response.State().State();
if (state == CompactionStateCode::COMPLETED) {
    // Handle the completed compaction.
}
```
