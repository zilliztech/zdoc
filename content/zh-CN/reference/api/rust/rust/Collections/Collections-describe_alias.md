---
title: "describe_alias() | Rust"
slug: /rust/rust/Collections-describe_alias
sidebar_label: "describe_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将别名解析为其 Database 和规范 Collection 名称。 | Rust"
type: origin
token: shared-Collections-describe_alias
displayed_sidebar: rustSidebar

---

# describe_alias()

将别名解析为其 Database 和规范 Collection 名称。

```rust
pub async fn describe_alias(&self, request: DescribeAliasRequest) -> Result<DescribeAliasResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**参数：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `alias: String`

    要解析的别名。必需。

**返回类型：**

*Result\<DescribeAliasResponse\>*

**返回：**

一个 **DescribeAliasResponse**，其中包含该别名指向的 Collection。如果操作失败，则返回 `Error`。

```rust
DescribeAliasResponse
    database_name() // -> &str
    alias() // -> &str
    collection_name() // -> &str
```

**方法：**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    包含该别名的 Database。

- `alias()` (*&str*) -

    别名名称。

- `collection_name()` (*&str*) -

    该别名指向的 Collection。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    包含该别名的 Database。

- `alias()` (*&str*)

    别名名称。

- `collection_name()` (*&str*)

    该别名指向的 Collection。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
let resp = client.describe_alias(request).await?;
println!("alias {} -> {}", resp.alias(), resp.collection_name());
```
