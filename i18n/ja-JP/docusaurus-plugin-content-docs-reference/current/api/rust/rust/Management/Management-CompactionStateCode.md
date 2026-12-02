---
title: "CompactionStateCode | Rust"
slug: /rust/rust/Management-CompactionStateCode
sidebar_label: "CompactionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、`GetCompactionState()` および `GetCompactionPlans()` によって返される Compaction タスクの状態を表します。 | Rust"
type: origin
token: shared-Management-CompactionStateCode
displayed_sidebar: rustSidebar

---

# CompactionStateCode

この列挙型は、`GetCompactionState()` および `GetCompactionPlans()` によって返される Compaction タスクの状態を表します。

```rust
pub enum CompactionStateCode {
    Unknown,
    Executing,
    Completed,
}
```

**定数：**

- **Unknown**

    Compaction の状態は不明です。これがデフォルトです。

- **Executing**

    Compaction タスクは現在実行中です。

- **Completed**

    Compaction タスクは完了しています。

## 例\{#example}

```rust
let resp = client.get_compaction_state(request).await?;
if resp.state() == CompactionStateCode::Completed {
    println!("compaction completed");
}
```
