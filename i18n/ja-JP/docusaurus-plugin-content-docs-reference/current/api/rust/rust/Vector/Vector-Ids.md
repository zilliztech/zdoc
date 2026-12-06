---
title: "Ids | Rust"
slug: /rust/rust/Vector-Ids
sidebar_label: "Ids"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの行を識別する主キー値です。get、query、search、delete 操作で、ID を指定して行を対象とするために使用します。 | Rust"
type: origin
token: shared-Vector-Ids
displayed_sidebar: rustSidebar

---

# Ids

コレクションの行を識別する主キー値です。get、query、search、delete 操作で、ID を指定して行を対象とするために使用します。

```rust
pub enum Ids {
    Int64(Vec<i64>),
    VarChar(Vec<String>),
}
```

**定数：**

- **Int64(Vec\<i64\>)**

    整数の主キー値です。

- **VarChar(Vec\<String\>)**

    文字列の主キー値です。

**メソッド：**

<NextChannel action="exclude">

- `len()` (*usize*) -

    ID の数を返します。

- `is_empty()` (*bool*) -

    ID が存在しないかどうかを示します。

</NextChannel>

<NextChannel action="include">

- `len()` (*usize*)

    ID の数を返します。

- `is_empty()` (*bool*)

    ID が存在しないかどうかを示します。

</NextChannel>

## 例\{#example}

```rust
let ids = Ids::Int64(vec![1, 2, 3]);
```
