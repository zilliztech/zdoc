---
title: "drop_alias() | Rust"
slug: /rust/rust/Collections-drop_alias
sidebar_label: "drop_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除别名，而不删除底层 Collection。 | Rust"
type: origin
token: shared-Collections-drop_alias
displayed_sidebar: rustSidebar

---

# drop_alias()

删除别名，而不删除底层 Collection。

```rust
pub async fn drop_alias(&self, request: DropAliasRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `alias: String`

    要删除的别名。必需。

**返回类型：**

*Result\<()\>*

**返回：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
client.drop_alias(request).await?;
```
