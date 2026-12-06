---
title: "insert() | Rust"
slug: /rust/rust/Vector-insert
sidebar_label: "insert()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "エンティティをコレクションに挿入し、新しい行に割り当てられた主キーを返します。 | Rust"
type: origin
token: shared-Vector-insert
displayed_sidebar: rustSidebar

---

# insert()

エンティティをコレクションに挿入し、新しい行に割り当てられた主キーを返します。

```rust
pub async fn insert(&self, request: InsertRequest) -> Result<InsertResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = InsertRequest::builder()
    .collection_name("books")
    .columns(vec![
        FieldData::Int64 {
            name: "id".into(),
            values: vec![1, 2],
        },
        FieldData::FloatVector {
            name: "vector".into(),
            values: vec![vec![0.1, 0.2], vec![0.3, 0.4]],
        },
    ])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    挿入先のコレクションの名前です。必須です。

- `partition_name: String`

    挿入先のパーティションの名前です。空の場合は、デフォルトのパーティションが使用されます。

- `columns: Vec<FieldData>`

    列指向のフィールド値です。フィールドごとに 1 つの `FieldData` エントリを、行の順序に従って指定します。詳細は [FieldData](./Vector-FieldData) を参照してください。

- `rows: Vec<EntityRow>`

    行指向のエンティティを JSON オブジェクトとして指定します。`columns` と `rows` は同時に指定できません。1 つ追加するには、`row()` を使用します。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。`skip_rls` が設定されていない限り、RLS が有効なコレクションへのリクエストには必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

**戻り値の型：**

*Result\<InsertResponse\>*

**戻り値：**

割り当てられた主キーと行ごとのステータスを含む変更結果です。操作が失敗した場合は、`Error` を返します。

```rust
DmlResponse
    ids() // -> &Ids
    succeeded_indices() // -> &[u32]
    failed_indices() // -> &[u32]
    is_acknowledged() // -> bool
    insert_count() // -> i64
    delete_count() // -> i64
    upsert_count() // -> i64
    timestamp() // -> u64
    cost() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `ids()` (*&Ids*) -

    変更された行に割り当てられた主キーです。詳細は [Ids](./Vector-Ids) を参照してください。

- `succeeded_indices()` (*&[u32]*) -

    成功した行インデックスです。

- `failed_indices()` (*&[u32]*) -

    失敗した行インデックスです。

- `is_acknowledged()` (*bool*) -

    変更がサーバーによって確認されたかどうかです。

- `insert_count()` (*i64*) -

    挿入された行数です。

- `delete_count()` (*i64*) -

    削除された行数です。

- `upsert_count()` (*i64*) -

    アップサートされた行数です。

- `timestamp()` (*u64*) -

    変更のタイムスタンプです。

- `cost()` (*i64*) -

    サーバーから報告された実行コストです。

</NextChannel>

<NextChannel action="include">

- `ids()` (*&Ids*)

    変更された行に割り当てられた主キーです。詳細は [Ids](./Vector-Ids) を参照してください。

- `succeeded_indices()` (*&[u32]*)

    成功した行インデックスです。

- `failed_indices()` (*&[u32]*)

    失敗した行インデックスです。

- `is_acknowledged()` (*bool*)

    変更がサーバーによって確認されたかどうかです。

- `insert_count()` (*i64*)

    挿入された行数です。

- `delete_count()` (*i64*)

    削除された行数です。

- `upsert_count()` (*i64*)

    アップサートされた行数です。

- `timestamp()` (*u64*)

    変更のタイムスタンプです。

- `cost()` (*i64*)

    サーバーから報告された実行コストです。

</NextChannel>

## 例\{#example}

```rust
let request = InsertRequest::builder()
    .collection_name("books")
    .columns(vec![
        FieldData::Int64 {
            name: "id".into(),
            values: vec![1, 2],
        },
        FieldData::FloatVector {
            name: "vector".into(),
            values: vec![vec![0.1, 0.2], vec![0.3, 0.4]],
        },
    ])
    .build()?;
let resp = client.insert(request).await?;
```
