---
title: "has_collection() | Rust"
slug: /rust/rust/Collections-has_collection
sidebar_label: "has_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "リクエストのデータベースにコレクションが存在するかどうかを確認します。 | Rust"
type: origin
token: shared-Collections-has_collection
displayed_sidebar: rustSidebar

---

# has_collection()

リクエストのデータベースにコレクションが存在するかどうかを確認します。

```rust
pub async fn has_collection(&self, request: HasCollectionRequest) -> Result<HasCollectionResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象のデータベース名です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    確認するコレクションの名前です。必須です。

**戻り値の型：**

*Result\<HasCollectionResponse\>*

**戻り値：**

コレクションが存在するかどうかを示す **HasCollectionResponse** です。操作が失敗した場合は `Error` を返します。

```rust
HasCollectionResponse
    exists() // -> bool
```

**メソッド：**

<NextChannel action="exclude">

- `exists()` (*bool*) -

    コレクションが存在するかどうかです。

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    コレクションが存在するかどうかです。

</NextChannel>

## 例\{#example}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.has_collection(request).await?;
println!("exists: {}", resp.exists());
```
