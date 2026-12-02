---
title: "ResultRowIter | Rust"
slug: /rust/rust/Vector-ResultRowIter
sidebar_label: "ResultRowIter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种借用迭代器，用于遍历搜索结果、混合搜索结果、查询结果或 get 结果的各行。它由对应响应中的 `rows()` 返回，并产出 `ResultRow` 值，直接读取列式结果数据中的字段值。 | Rust"
type: origin
token: shared-Vector-ResultRowIter
displayed_sidebar: rustSidebar

---

# ResultRowIter

一种借用迭代器，用于遍历搜索结果、混合搜索结果、查询结果或 get 结果的各行。它由对应响应中的 `rows()` 返回，并产出 `ResultRow` 值，直接读取列式结果数据中的字段值。

```rust
pub struct ResultRowIter<'a>
```

该迭代器实现了 `Iterator`，其 `Item = ResultRow<'a>`，并且还实现了 `ExactSizeIterator` 和 `FusedIterator`。

**方法：**

- `next()`

    返回结果中的下一个 `ResultRow`；如果所有行均已耗尽，则返回 `None`。

- `size_hint()`

    返回迭代器中剩余的行数。

## 示例\{#example}

```rust
let resp = client.search(request).await?;
for row in resp.rows()? {
    println!("hit #{}", row.index());
}
```
