---
title: "OrderByField | Rust"
slug: /rust/rust/Vector-OrderByField
sidebar_label: "OrderByField"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This struct specifies a scalar field and direction used to order query or search results. | Rust"
type: origin
token: shared-Vector-OrderByField
displayed_sidebar: rustSidebar

---

# OrderByField

This struct specifies a scalar field and direction used to order query or search results.

```rust
pub struct OrderByField
```

**PARAMETERS:**

- `field_name: String`

    Name of the scalar field to order by.

- `direction: AggDirection`

    Sort direction, `Asc` or `Desc`. Defaults to `Asc`.

**METHODS:**

<NextChannel action="exclude">

- `new()` - Creates a value initialized with its SDK defaults.
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - Sets or returns the field name.
- `direction(value)` / `set_direction(value)` / `get_direction()` - Sets or returns the sort direction.

</NextChannel>

<NextChannel action="include">

- `new()`

    Creates a value initialized with its SDK defaults.

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    Sets or returns the field name.

- `direction(value)` / `set_direction(value)` / `get_direction()`

    Sets or returns the sort direction.

</NextChannel>

## Example\{#example}

```rust
let order = OrderByField::new()
    .field_name("price")
    .direction(AggDirection::Desc);
```
