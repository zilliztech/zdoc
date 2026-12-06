---
title: "OrderByField | Rust"
slug: /rust/rust/Vector-OrderByField
sidebar_label: "OrderByField"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この構造体は、クエリまたは検索結果を並べ替えるために使用するスカラーフィールドと方向を指定します。 | Rust"
type: origin
token: shared-Vector-OrderByField
displayed_sidebar: rustSidebar

---

# OrderByField

この構造体は、クエリまたは検索結果を並べ替えるために使用するスカラーフィールドと方向を指定します。

```rust
pub struct OrderByField
```

**パラメーター:**

- `field_name: String`

    並べ替えの基準とするスカラーフィールドの名前です。

- `direction: AggDirection`

    並べ替え方向は `Asc` または `Desc` です。デフォルトは `Asc` です。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - フィールド名を設定または返します。
- `direction(value)` / `set_direction(value)` / `get_direction()` - 並べ替え方向を設定または返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    フィールド名を設定または返します。

- `direction(value)` / `set_direction(value)` / `get_direction()`

    並べ替え方向を設定または返します。

</NextChannel>

## 例\{#example}

```rust
let order = OrderByField::new()
    .field_name("price")
    .direction(AggDirection::Desc);
```
