---
title: "RestoreSnapshotStateCode | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshotStateCode
sidebar_label: "RestoreSnapshotStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、スナップショット復元ジョブの状態を表します。 | C++"
type: origin
token: shared-Snapshots-RestoreSnapshotStateCode
displayed_sidebar: cppSidebar

---

# RestoreSnapshotStateCode

この列挙型は、スナップショット復元ジョブの状態を表します。

```cpp
enum class RestoreSnapshotStateCode {
    UNKNOWN = 0,
    PENDING = 1,
    EXECUTING = 2,
    COMPLETED = 3,
    FAILED = 4,
};
```

**定数：**

- **UNKNOWN** (0)

    復元ジョブの状態は不明です。

- **PENDING** (1)

    復元ジョブは保留中です。

- **EXECUTING** (2)

    復元ジョブは実行中です。

- **COMPLETED** (3)

    復元ジョブは完了しました。

- **FAILED** (4)

    復元ジョブは失敗しました。

## 例\{#example}

```cpp
#include <milvus/types/RestoreSnapshotState.h>
using namespace milvus;

if (job.State() == RestoreSnapshotStateCode::COMPLETED) {
    // The snapshot restore completed.
}
```
