---
title: "describe_collection() | Rust"
slug: /rust/rust/Collections-describe_collection
sidebar_label: "describe_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスキーマとプロパティを説明します。 | Rust"
type: origin
token: shared-Collections-describe_collection
displayed_sidebar: rustSidebar

---

# describe_collection()

コレクションのスキーマとプロパティを説明します。

```rust
pub async fn describe_collection(&self, request: DescribeCollectionRequest) -> Result<DescribeCollectionResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    説明するコレクションの名前です。必須です。

**戻り値の型：**

*Result\<DescribeCollectionResponse\>*

**戻り値：**

指定したコレクションの説明を含む **DescribeCollectionResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
DescribeCollectionResponse
    description() // -> &CollectionDesc
```

**メソッド：**

<NextChannel action="exclude">

- `description()` (*&CollectionDesc*) -

    コレクションの説明です。スキーマ、シャード、パーティション、エイリアス、整合性レベル、プロパティが含まれます。詳細は [CollectionDesc](./Collections-CollectionDesc) を参照してください。

</NextChannel>

<NextChannel action="include">

- `description()` (*&CollectionDesc*)

    コレクションの説明です。スキーマ、シャード、パーティション、エイリアス、整合性レベル、プロパティが含まれます。詳細は [CollectionDesc](./Collections-CollectionDesc) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.describe_collection(request).await?;
println!("name: {}", resp.description().get_collection_name());
```
