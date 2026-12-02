---
title: "use_database() | Rust"
slug: /rust/rust/Database-use_database
sidebar_label: "use_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "选择此客户端及其克隆在后续操作中使用的 Database。 | Rust"
type: origin
token: shared-Database-use_database
displayed_sidebar: rustSidebar

---

# use_database()

选择此客户端及其克隆在后续操作中使用的 Database。

```rust
pub async fn use_database(&self, database: impl Into<String>) -> Result<()>
```

切换到显式命名的 Database 时，会先通过 `describe_database` 验证目标是否存在；如果不存在，切换会失败并返回服务器错误。传入空名称会将选择重置为始终存在的 `default` Database，且不会产生额外的 RPC。

## 请求语法\{#request-syntax}

```rust
client.use_database("my_database").await?;
```

**参数：**

- `database: impl Into<String>`

    要选择的 Database 名称。空值会将选择重置为 `default` Database。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 另请参见\{#see-also}

- `pub fn current_database(&self) -> String`

    返回此客户端当前选择的 Database。

## 示例\{#example}

```rust
client.use_database("my_database").await?;
assert_eq!(client.current_database(), "my_database");
```
