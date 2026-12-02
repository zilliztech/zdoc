---
title: "alter_alias() | Rust"
slug: /rust/rust/Collections-alter_alias
sidebar_label: "alter_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将别名从其当前 Collection 重新指向另一个 Collection。 | Rust"
type: origin
token: shared-Collections-alter_alias
displayed_sidebar: rustSidebar

---

# alter_alias()

将别名从其当前 Collection 重新指向另一个 Collection。

```rust
pub async fn alter_alias(&self, request: AlterAliasRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    别名现在应指向的 Collection 名称。必需。

- `alias: String`

    要重新指向的别名。必需。

**返回类型：**

*Result\<()\>*

**返回：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
client.alter_alias(request).await?;
```
