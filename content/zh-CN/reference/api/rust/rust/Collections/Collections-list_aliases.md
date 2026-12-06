---
title: "list_aliases() | Rust"
slug: /rust/rust/Collections-list_aliases
sidebar_label: "list_aliases()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出所选 Database 中与某个 Collection 关联的别名。 | Rust"
type: origin
token: shared-Collections-list_aliases
displayed_sidebar: rustSidebar

---

# list_aliases()

列出所选 Database 中与某个 Collection 关联的别名。

```rust
pub async fn list_aliases(&self, request: ListAliasesRequest) -> Result<ListAliasesResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListAliasesRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要列出其别名的 Collection 的名称。

**返回类型：**

*Result\<ListAliasesResponse\>*

**返回：**

一个包含该 Collection 别名的 **ListAliasesResponse**。如果操作失败，则返回 `Error`。

```rust
ListAliasesResponse
    database_name() // -> &str
    collection_name() // -> &str
    aliases() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `database_name()` （*&str*） -

    包含该带别名 Collection 的 Database。

- `collection_name()` （*&str*） -

    别名所指向的 Collection。

- `aliases()` （*&[String]*） -

    该 Collection 的别名。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    包含该带别名 Collection 的 Database。

- `collection_name()` (*&str*)

    别名所指向的 Collection。

- `aliases()` (*&[String]*)

    该 Collection 的别名。

</NextChannel>

## 示例\{#example}

```rust
let request = ListAliasesRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_aliases(request).await?;
for alias in resp.aliases() {
    println!("alias: {alias}");
}
```
