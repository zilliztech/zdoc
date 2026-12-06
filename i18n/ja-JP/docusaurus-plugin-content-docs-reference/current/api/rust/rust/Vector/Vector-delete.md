---
title: "delete() | Rust"
slug: /rust/rust/Vector-delete
sidebar_label: "delete()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "フィルター式または主キー ID で選択したエンティティを削除します。 | Rust"
type: origin
token: shared-Vector-delete
displayed_sidebar: rustSidebar

---

# delete()

フィルター式または主キー ID で選択したエンティティを削除します。

```rust
pub async fn delete(&self, request: DeleteRequest) -> Result<DeleteResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DeleteRequest::builder()
    .collection_name("books")
    .filter("id in [1, 2, 3]")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    削除対象のコレクションの名前です。必須です。

- `partition_name: String`

    削除対象のパーティションの名前です。

- `filter: String`

    削除するエンティティを選択するフィルター式です。`ids` とは同時に指定できません。削除条件を 1 つだけ指定する必要があります。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式で参照するプレースホルダー値（`{minimum}` など）です。追加するには `add_filter_template()` を使用します。[FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `ids: Ids`

    削除するエンティティの主キー値です。`filter` とは同時に指定できません。[Ids](./Vector-Ids) を参照してください。

- `consistency_level: ConsistencyLevel`

    行の確認および削除における整合性保証です。デフォルトは `Strong` です。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。`skip_rls` が設定されていない限り、RLS が有効なコレクションへのリクエストには必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

**戻り値の型：**

*Result\<DeleteResponse\>*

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

    変更された行に割り当てられた主キーです。[Ids](./Vector-Ids) を参照してください。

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

    変更された行に割り当てられた主キーです。[Ids](./Vector-Ids) を参照してください。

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
let request = DeleteRequest::builder()
    .collection_name("books")
    .filter("id in [1, 2, 3]")
    .build()?;
let resp = client.delete(request).await?;
```
