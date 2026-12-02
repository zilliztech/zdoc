---
title: "add_collection_function() | Rust"
slug: /rust/rust/Collections-add_collection_function
sidebar_label: "add_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のコレクションに関数を追加します。 | Rust"
type: origin
token: shared-Collections-add_collection_function
displayed_sidebar: rustSidebar

---

# add_collection_function()

既存のコレクションに関数を追加します。

```rust
pub async fn add_collection_function(&self, request: AddCollectionFunctionRequest) -> Result<()>
```

このリクエストタイプは**非推奨です**。Milvus 3.0 以降では、関数を個別に追加することはサポートされていません。代わりに `AddFunctionFieldRequest` を使用してください。

## リクエスト構文\{#request-syntax}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `function: Option<Function>`

    追加する関数です。名前とタイプが含まれます。必須です。詳細については、[Function](./Function-Function) を参照してください。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
client.add_collection_function(request).await?;
```
