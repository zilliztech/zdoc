---
title: "RefreshExternalCollectionStateCode | C++"
slug: /cpp/cpp/Collections-RefreshExternalCollectionStateCode
sidebar_label: "RefreshExternalCollectionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "该枚举描述外部 Collection 刷新任务的状态。刷新任务会从 `IN_PROGRESS` 转变为 `COMPLETED` 或 `FAILED`。 | C++"
type: origin
token: shared-Collections-RefreshExternalCollectionStateCode
displayed_sidebar: cppSidebar

---

# RefreshExternalCollectionStateCode

该枚举描述外部 Collection 刷新任务的状态。刷新任务会从 `IN_PROGRESS` 转变为 `COMPLETED` 或 `FAILED`。

```cpp
enum class RefreshExternalCollectionStateCode {
    PENDING = 0,
    IN_PROGRESS = 1,
    COMPLETED = 2,
    FAILED = 3,
};
```

**常量：**

- **PENDING** (0)

    刷新任务处于待处理状态。

- **IN_PROGRESS** (1)

    刷新任务正在运行。

- **COMPLETED** (2)

    刷新任务已完成。

- **FAILED** (3)

    刷新任务已失败。

## 示例\{#example}

```cpp
#include <milvus/types/RefreshExternalCollectionState.h>
using namespace milvus;

if (job.State() == RefreshExternalCollectionStateCode::COMPLETED) {
    // The external collection refresh completed.
}
```
