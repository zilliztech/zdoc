---
title: "has_collection() | Rust"
slug: /rust/rust/Collections-has_collection
sidebar_label: "has_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检查请求的 Database 中是否存在 Collection。 | Rust"
type: origin
token: shared-Collections-has_collection
displayed_sidebar: rustSidebar

---

# has_collection()

检查请求的 Database 中是否存在 Collection。

```rust
pub async fn has_collection(&self, request: HasCollectionRequest) -> Result<HasCollectionResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要检查的 Collection 的名称。为必需项。

**返回类型：**

*Result\<HasCollectionResponse\>*

**返回：**

一个 **HasCollectionResponse**，指示 Collection 是否存在。如果操作失败，则返回 `Error`。

```rust
HasCollectionResponse
    exists() // -> bool
```

**方法：**

<NextChannel action="exclude">

- `exists()`（*bool*）-

    Collection 是否存在。

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    Collection 是否存在。

</NextChannel>

## 示例\{#example}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.has_collection(request).await?;
println!("exists: {}", resp.exists());
```
