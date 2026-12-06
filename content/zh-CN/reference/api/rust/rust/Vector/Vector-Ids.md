---
title: "Ids | Rust"
slug: /rust/rust/Vector-Ids
sidebar_label: "Ids"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于标识 Collection 中各行的主键值，可在 get、query、search 和 delete 操作中按 ID 定位行。 | Rust"
type: origin
token: shared-Vector-Ids
displayed_sidebar: rustSidebar

---

# Ids

用于标识 Collection 中各行的主键值，可在 get、query、search 和 delete 操作中按 ID 定位行。

```rust
pub enum Ids {
    Int64(Vec<i64>),
    VarChar(Vec<String>),
}
```

**常量：**

- **Int64(Vec\<i64\>)**

    整数主键值。

- **VarChar(Vec\<String\>)**

    字符串主键值。

**方法：**

<NextChannel action="exclude">

- `len()` （*usize*） -

    返回 ID 的数量。

- `is_empty()` （*bool*） -

    表示是否没有 ID。

</NextChannel>

<NextChannel action="include">

- `len()` (*usize*)

    返回 ID 的数量。

- `is_empty()` (*bool*)

    表示是否没有 ID。

</NextChannel>

## 示例\{#example}

```rust
let ids = Ids::Int64(vec![1, 2, 3]);
```
