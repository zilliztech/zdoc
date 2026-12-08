---
title: "RestoreSnapshotStateCode | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshotStateCode
sidebar_label: "RestoreSnapshotStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举描述快照恢复任务的状态。 | C++"
type: origin
token: shared-Snapshots-RestoreSnapshotStateCode
displayed_sidebar: cppSidebar

---

# RestoreSnapshotStateCode

此枚举描述快照恢复任务的状态。

```cpp
enum class RestoreSnapshotStateCode {
    UNKNOWN = 0,
    PENDING = 1,
    EXECUTING = 2,
    COMPLETED = 3,
    FAILED = 4,
};
```

**常量：**

- **UNKNOWN**（0）

    恢复任务状态未知。

- **PENDING**（1）

    恢复任务待处理。

- **EXECUTING**（2）

    恢复任务正在运行。

- **COMPLETED**（3）

    恢复任务已完成。

- **FAILED**（4）

    恢复任务已失败。

## 示例\{#example}

```cpp
#include <milvus/types/RestoreSnapshotState.h>
using namespace milvus;

if (job.State() == RestoreSnapshotStateCode::COMPLETED) {
    // The snapshot restore completed.
}
```
