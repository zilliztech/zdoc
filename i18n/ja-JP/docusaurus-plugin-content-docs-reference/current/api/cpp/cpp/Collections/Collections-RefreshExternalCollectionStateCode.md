---
title: "RefreshExternalCollectionStateCode | C++"
slug: /cpp/cpp/Collections-RefreshExternalCollectionStateCode
sidebar_label: "RefreshExternalCollectionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、外部コレクションのリフレッシュジョブの状態を表します。リフレッシュジョブは `IN_PROGRESS` から `COMPLETED` または `FAILED` に遷移します。 | C++"
type: origin
token: shared-Collections-RefreshExternalCollectionStateCode
displayed_sidebar: cppSidebar

---

# RefreshExternalCollectionStateCode

この列挙型は、外部コレクションのリフレッシュジョブの状態を表します。リフレッシュジョブは `IN_PROGRESS` から `COMPLETED` または `FAILED` に遷移します。

```cpp
enum class RefreshExternalCollectionStateCode {
    PENDING = 0,
    IN_PROGRESS = 1,
    COMPLETED = 2,
    FAILED = 3,
};
```

**定数：**

- **PENDING**（0）

    リフレッシュジョブは待機中です。

- **IN_PROGRESS**（1）

    リフレッシュジョブは実行中です。

- **COMPLETED**（2）

    リフレッシュジョブは完了しました。

- **FAILED**（3）

    リフレッシュジョブは失敗しました。

## 例\{#example}

```cpp
#include <milvus/types/RefreshExternalCollectionState.h>
using namespace milvus;

if (job.State() == RefreshExternalCollectionStateCode::COMPLETED) {
    // The external collection refresh completed.
}
```
