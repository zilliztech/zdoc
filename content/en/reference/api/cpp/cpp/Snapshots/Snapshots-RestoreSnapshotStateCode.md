---
title: "RestoreSnapshotStateCode | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshotStateCode
sidebar_label: "RestoreSnapshotStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This enum describes the state of a snapshot restore job. | C++"
type: origin
token: shared-Snapshots-RestoreSnapshotStateCode
displayed_sidebar: cppSidebar

---

# RestoreSnapshotStateCode

This enum describes the state of a snapshot restore job.

```cpp
enum class RestoreSnapshotStateCode {
    UNKNOWN = 0,
    PENDING = 1,
    EXECUTING = 2,
    COMPLETED = 3,
    FAILED = 4,
};
```

**Constants:**

- **UNKNOWN** (0)

    The restore job state is unknown.

- **PENDING** (1)

    The restore job is pending.

- **EXECUTING** (2)

    The restore job is running.

- **COMPLETED** (3)

    The restore job completed.

- **FAILED** (4)

    The restore job failed.

## Example\{#example}

```cpp
#include <milvus/types/RestoreSnapshotState.h>
using namespace milvus;

if (job.State() == RestoreSnapshotStateCode::COMPLETED) {
    // The snapshot restore completed.
}
```
