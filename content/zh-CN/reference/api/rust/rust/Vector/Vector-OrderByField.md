---
title: "OrderByField | Rust"
slug: /rust/rust/Vector-OrderByField
sidebar_label: "OrderByField"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此结构体用于指定对查询或搜索结果排序的标量字段和方向。 | Rust"
type: origin
token: shared-Vector-OrderByField
displayed_sidebar: rustSidebar

---

# OrderByField

此结构体用于指定对查询或搜索结果排序的标量字段和方向。

```rust
pub struct OrderByField
```

**参数：**

- `field_name: String`

    用于排序的标量字段名称。

- `direction: AggDirection`

    排序方向，`Asc` 或 `Desc`。该值默认为 `Asc`。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回字段名称。
- `direction(value)` / `set_direction(value)` / `get_direction()` - 设置或返回排序方向。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    设置或返回字段名称。

- `direction(value)` / `set_direction(value)` / `get_direction()`

    设置或返回排序方向。

</NextChannel>

## 示例\{#example}

```rust
let order = OrderByField::new()
    .field_name("price")
    .direction(AggDirection::Desc);
```
