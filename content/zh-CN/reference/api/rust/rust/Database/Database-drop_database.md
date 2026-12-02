---
title: "drop_database() | Rust"
slug: /rust/rust/Database-drop_database
sidebar_label: "drop_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "根据服务器策略删除 Database 及其拥有的资源。 | Rust"
type: origin
token: shared-Database-drop_database
displayed_sidebar: rustSidebar

---

# drop_database()

根据服务器策略删除 Database 及其拥有的资源。

```rust
pub async fn drop_database(&self, request: DropDatabaseRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**请求字段：**

- `database_name: String`

    要删除的 Database 名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.drop_database(request).await?;
```
