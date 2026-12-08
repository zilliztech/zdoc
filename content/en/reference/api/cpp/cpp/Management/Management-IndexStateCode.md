---
title: "IndexStateCode | C++"
slug: /cpp/cpp/Management-IndexStateCode
sidebar_label: "IndexStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This enum describes the build state of an index. | C++"
type: origin
token: shared-Management-IndexStateCode
displayed_sidebar: cppSidebar

---

# IndexStateCode

This enum describes the build state of an index.

```cpp
enum class IndexStateCode {
    NONE = 0,
    UNISSUED = 1,
    IN_PROGRESS = 2,
    FINISHED = 3,
    FAILED = 4,
    RETRY = 5,
};
```

**Constants:**

- **NONE** (0)

    No index state is available.

- **UNISSUED** (1)

    The index-building task has not been issued.

- **IN_PROGRESS** (2)

    The index is being built.

- **FINISHED** (3)

    The index build completed successfully.

- **FAILED** (4)

    The index build failed.

- **RETRY** (5)

    The index build is waiting to be retried.

## Example\{#example}

```cpp
#include <milvus/types/IndexState.h>
using namespace milvus;

if (index_desc.StateCode() == IndexStateCode::FINISHED) {
    // The index is ready to load.
}
```
