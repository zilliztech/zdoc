---
title: "IndexStateCode | C++"
slug: /cpp/cpp/Management-IndexStateCode
sidebar_label: "IndexStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举描述索引的构建状态。 | C++"
type: origin
token: shared-Management-IndexStateCode
displayed_sidebar: cppSidebar

---

# IndexStateCode

此枚举描述索引的构建状态。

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

**常量：**

- **NONE** (0)

    没有可用的索引状态。

- **UNISSUED** (1)

    索引构建任务尚未下发。

- **IN_PROGRESS** (2)

    索引正在构建中。

- **FINISHED** (3)

    索引构建已成功完成。

- **FAILED** (4)

    索引构建失败。

- **RETRY** (5)

    索引构建正在等待重试。

## 示例\{#example}

```cpp
#include <milvus/types/IndexState.h>
using namespace milvus;

if (index_desc.StateCode() == IndexStateCode::FINISHED) {
    // The index is ready to load.
}
```
