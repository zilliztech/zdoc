---
title: "IndexStateCode | C++"
slug: /cpp/cpp/Management-IndexStateCode
sidebar_label: "IndexStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、インデックスの構築状態を表します。 | C++"
type: origin
token: shared-Management-IndexStateCode
displayed_sidebar: cppSidebar

---

# IndexStateCode

この列挙型は、インデックスの構築状態を表します。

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

**定数：**

- **NONE**（0）

    利用可能なインデックス状態はありません。

- **UNISSUED**（1）

    インデックス構築タスクは発行されていません。

- **IN_PROGRESS**（2）

    インデックスは構築中です。

- **FINISHED**（3）

    インデックスの構築は正常に完了しました。

- **FAILED**（4）

    インデックスの構築に失敗しました。

- **RETRY**（5）

    インデックスの構築は再試行待ちです。

## 例\{#example}

```cpp
#include <milvus/types/IndexState.h>
using namespace milvus;

if (index_desc.StateCode() == IndexStateCode::FINISHED) {
    // The index is ready to load.
}
```
