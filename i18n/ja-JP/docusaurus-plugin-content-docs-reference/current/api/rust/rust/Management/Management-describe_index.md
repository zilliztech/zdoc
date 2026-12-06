---
title: "describe_index() | Rust"
slug: /rust/rust/Management-describe_index
sidebar_label: "describe_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクション上のインデックスの構成とビルド状態を返します。 | Rust"
type: origin
token: shared-Management-describe_index
displayed_sidebar: rustSidebar

---

# describe_index()

コレクション上のインデックスの構成とビルド状態を返します。

```rust
pub async fn describe_index(&self, request: DescribeIndexRequest) -> Result<DescribeIndexResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    インデックスを記述する対象のコレクションの名前です。必須です。

- `field_name: String`

    インデックスが付けられたフィールドの名前です。結果はこのフィールド上のインデックスに絞り込まれます。

- `index_name: String`

    説明対象のインデックスの名前です。空の場合、コレクション上のすべてのインデックスが返されます。

- `timestamp: u64`

    特定の時点のインデックスメタデータを特定するために使用するタイムスタンプ（マイクロ秒単位）です。

**戻り値の型:**

*Result\<DescribeIndexResponse\>*

**戻り値:**

インデックスの説明を含む **DescribeIndexResponse** です。操作に失敗した場合は `Error` を返します。

```rust
DescribeIndexResponse
    indexes() // -> &[IndexDesc]
```

**メソッド:**

<NextChannel action="exclude">

- `indexes()` (*&[IndexDesc]*) -

    インデックスの説明です。[IndexDesc](./Management-IndexDesc) を参照してください。

</NextChannel>

<NextChannel action="include">

- `indexes()` (*&[IndexDesc]*)

    インデックスの説明です。[IndexDesc](./Management-IndexDesc) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
let resp = client.describe_index(request).await?;
for desc in resp.indexes() {
    println!("state: {:?}", desc.get_state());
}
```
