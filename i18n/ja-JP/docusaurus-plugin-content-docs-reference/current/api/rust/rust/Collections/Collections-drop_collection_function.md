---
title: "drop_collection_function() | Rust"
slug: /rust/rust/Collections-drop_collection_function
sidebar_label: "drop_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションスキーマから関数を削除します。 | Rust"
type: origin
token: shared-Collections-drop_collection_function
displayed_sidebar: rustSidebar

---

# drop_collection_function()

コレクションスキーマから関数を削除します。

```rust
pub async fn drop_collection_function(&self, request: DropCollectionFunctionRequest) -> Result<()>
```

このリクエストタイプは**非推奨**です。Milvus 3.0 以降では、関数を個別に削除することはサポートされていません。代わりに `DropFunctionFieldRequest` を使用してください。

## リクエスト構文\{#request-syntax}

```rust
let request = DropCollectionFunctionRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    関数が属するコレクションの名前です。必須です。

- `function_name: String`

    削除する関数の名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropCollectionFunctionRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
client.drop_collection_function(request).await?;
```
