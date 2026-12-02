---
title: "create_alias() | Rust"
slug: /rust/rust/Collections-create_alias
sidebar_label: "create_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个别名，可用于在查询和搜索请求中代替 Collection 名称。 | Rust"
type: origin
token: shared-Collections-create_alias
displayed_sidebar: rustSidebar

---

# create_alias()

创建一个别名，可用于在查询和搜索请求中代替 Collection 名称。

```rust
pub async fn create_alias(&self, request: CreateAliasRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要创建别名的 Collection 名称。必填。

- `alias: String`

    要创建的别名。必填。

**返回类型：**

*Result\<()\>*

**返回：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
client.create_alias(request).await?;
```
