---
title: "drop_database_properties() | Rust"
slug: /rust/rust/Database-drop_database_properties
sidebar_label: "drop_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "移除所请求的可变 Database 属性。 | Rust"
type: origin
token: shared-Database-drop_database_properties
displayed_sidebar: rustSidebar

---

# drop_database_properties()

移除所请求的可变 Database 属性。

```rust
pub async fn drop_database_properties(&self, request: DropDatabasePropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_keys(["test.one", "test.two"])
    .build()?;
```

**请求字段：**

- `database_name: String`

    要更新的 Database 名称。必需。

- `property_keys: HashSet<String>`

    要移除的属性的键。至少需要一个属性键。使用 `property_key()` 添加一个属性键。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_key("database.replica.number")
    .build()?;
client.drop_database_properties(request).await?;
```
