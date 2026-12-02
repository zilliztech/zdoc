---
title: "ResultRowIter | Rust"
slug: /rust/rust/Vector-ResultRowIter
sidebar_label: "ResultRowIter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索、ハイブリッド検索、クエリ、または取得結果の行に対する借用イテレーターです。対応するレスポンスの `rows()` から返され、`ResultRow` 値を生成し、列指向の結果データからフィールド値を直接読み取ります。 | Rust"
type: origin
token: shared-Vector-ResultRowIter
displayed_sidebar: rustSidebar

---

# ResultRowIter

検索、ハイブリッド検索、クエリ、または取得結果の行に対する借用イテレーターです。対応するレスポンスの `rows()` から返され、`ResultRow` 値を生成し、列指向の結果データからフィールド値を直接読み取ります。

```rust
pub struct ResultRowIter<'a>
```

このイテレーターは、`Item = ResultRow<'a>` を持つ `Iterator` を実装し、`ExactSizeIterator` と `FusedIterator` も実装しています。

**メソッド：**

- `next()`

    結果内の次の `ResultRow` を返し、行が尽きた場合は `None` を返します。

- `size_hint()`

    イテレーターに残っている行数を返します。

## 例\{#example}

```rust
let resp = client.search(request).await?;
for row in resp.rows()? {
    println!("hit #{}", row.index());
}
```
