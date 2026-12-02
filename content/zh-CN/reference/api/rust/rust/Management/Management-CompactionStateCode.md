---
title: "CompactionStateCode | Rust"
slug: /rust/rust/Management-CompactionStateCode
sidebar_label: "CompactionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示 Compaction 任务的状态，由 `GetCompactionState()` 和 `GetCompactionPlans()` 返回。 | Rust"
type: origin
token: shared-Management-CompactionStateCode
displayed_sidebar: rustSidebar

---

# CompactionStateCode

此枚举表示 Compaction 任务的状态，由 `GetCompactionState()` 和 `GetCompactionPlans()` 返回。

```rust
pub enum CompactionStateCode {
    Unknown,
    Executing,
    Completed,
}
```

**常量：**

- **Unknown**

    Compaction 状态未知。这是默认值。

- **Executing**

    Compaction 任务当前正在运行。

- **Completed**

    Compaction 任务已完成。

## 示例\{#example}

```rust
let resp = client.get_compaction_state(request).await?;
if resp.state() == CompactionStateCode::Completed {
    println!("compaction completed");
}
```
