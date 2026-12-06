---
title: "describe_database() | Rust"
slug: /rust/rust/Database-describe_database
sidebar_label: "describe_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索 Database 的元数据和属性。 | Rust"
type: origin
token: shared-Database-describe_database
displayed_sidebar: rustSidebar

---

# describe_database()

检索 Database 的元数据和属性。

```rust
pub async fn describe_database(&self, request: DescribeDatabaseRequest) -> Result<DescribeDatabaseResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**请求字段：**

- `database_name: String`

    要描述的 Database 名称。必填。

**返回类型：**

*Result\<DescribeDatabaseResponse\>*

**返回：**

一个包含 Database 详细信息的 **DescribeDatabaseResponse**。如果操作失败，则返回 `Error`。

```rust
DescribeDatabaseResponse
    database_name() // -> &str
    database_id() // -> i64
    created_timestamp() // -> u64
    properties() // -> &HashMap<String, String>
```

**方法：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    Database 的名称。

- `database_id()` (*i64*) -

    Database 的 ID。

- `created_timestamp()` (*u64*) -

    Database 的创建时间戳。

- `properties()` (*&HashMap&lt;String, String&gt;*) -

    Database 的属性。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    Database 的名称。

- `database_id()` (*i64*)

    Database 的 ID。

- `created_timestamp()` (*u64*)

    Database 的创建时间戳。

- `properties()` (*&HashMap&lt;String, String&gt;*)

    Database 的属性。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
let resp = client.describe_database(request).await?;
println!("properties: {:?}", resp.properties());
```
