---
title: "CompactionStateCode | C++"
slug: /cpp/cpp/Management-CompactionStateCode
sidebar_label: "CompactionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举描述由 `GetCompactionState()` 返回的 Compaction 任务状态。 | C++"
type: origin
token: shared-Management-CompactionStateCode
displayed_sidebar: cppSidebar

---

# CompactionStateCode

此枚举描述由 `GetCompactionState()` 返回的 Compaction 任务状态。

```cpp
enum class CompactionStateCode {
    UNKNOWN = 0,
    EXECUTING = 1,
    COMPLETED = 2,
};
```

**常量：**

- **UNKNOWN** (0)

    此 Compaction 状态未知。

- **EXECUTING** (1)

    Compaction 任务正在执行。

- **COMPLETED** (2)

    Compaction 任务已完成。

## 示例\{#example}

```cpp
#include <milvus/types/CompactionState.h>
using namespace milvus;

auto state = response.State().State();
if (state == CompactionStateCode::COMPLETED) {
    // Handle the completed compaction.
}
```
