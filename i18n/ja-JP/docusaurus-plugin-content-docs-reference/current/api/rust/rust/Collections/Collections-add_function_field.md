---
title: "add_function_field() | Rust"
slug: /rust/rust/Collections-add_function_field
sidebar_label: "add_function_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のコレクションに、関数とその出力フィールドおよびバインドされたインデックスを追加します。 | Rust"
type: origin
token: shared-Collections-add_function_field
displayed_sidebar: rustSidebar

---

# add_function_field()

既存のコレクションに、関数とその出力フィールドおよびバインドされたインデックスを追加します。

```rust
pub async fn add_function_field(&self, request: AddFunctionFieldRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_input_field("title")
            .add_output_field("title_vector"),
    )
    .index(
        IndexParam::new()
            .index_name("title_vector_idx")
            .index_type(IndexType::SparseInvertedIndex),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `field: Option<FieldSchema>`

    関数の出力フィールドのスキーマです。既存のコレクションに追加できる出力フィールドは、`SparseFloatVector`（BM25 用）および `BinaryVector`（MinHash 用）のみです。必須です。詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `function: Option<Function>`

    関数の定義です。名前とタイプが含まれます。必須です。詳細については、[Function](./Function-Function) を参照してください。

- `index: Option<IndexParam>`

    出力フィールドにバインドされたインデックスです。明示的なインデックスタイプを指定します。バインドされたインデックスは、出力フィールドを対象とする必要があります。必須です。詳細については、[IndexParam](./Collections-IndexParam) を参照してください。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗した場合は、`Error` を返します。

## 例\{#example}

```rust
let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_input_field("title")
            .add_output_field("title_vector"),
    )
    .index(
        IndexParam::new()
            .index_name("title_vector_idx")
            .index_type(IndexType::SparseInvertedIndex),
    )
    .build()?;
client.add_function_field(request).await?;
```
