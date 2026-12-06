---
title: "list_databases() | Rust"
slug: /rust/rust/Database-list_databases
sidebar_label: "list_databases()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出已通过身份验证的用户可见的 Database。 | Rust"
type: origin
token: shared-Database-list_databases
displayed_sidebar: rustSidebar

---

# list_databases()

列出已通过身份验证的用户可见的 Database。

```rust
pub async fn list_databases(&self, request: ListDatabasesRequest) -> Result<ListDatabasesResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListDatabasesRequest::builder()
    .build()?;
```

**请求字段：**

此请求不接受任何字段。

**返回类型：**

*Result\<ListDatabasesResponse\>*

**返回：**

一个包含 Database 名称的 **ListDatabasesResponse**。如果操作失败，则返回 `Error`。

```rust
ListDatabasesResponse
    database_names() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `database_names()` (*&[String]*) -

    Database 的名称。

</NextChannel>

<NextChannel action="include">

- `database_names()` (*&[String]*)

    Database 的名称。

</NextChannel>

## 示例\{#example}

```rust
let request = ListDatabasesRequest::builder().build()?;
let resp = client.list_databases(request).await?;
for name in resp.database_names() {
    println!("database: {name}");
}
```
