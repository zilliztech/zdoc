---
title: "upsert() | Rust"
slug: /rust/rust/Vector-upsert
sidebar_label: "upsert()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクション内の新しいエンティティを挿入するか、既存のエンティティを更新します。 | Rust"
type: origin
token: shared-Vector-upsert
displayed_sidebar: rustSidebar

---

# upsert()

コレクション内の新しいエンティティを挿入するか、既存のエンティティを更新します。

```rust
pub async fn upsert(&self, request: UpsertRequest) -> Result<UpsertResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = UpsertRequest::builder()
    .insert(
        InsertRequest::builder()
            .collection_name("books")
            .rows(vec![EntityRow::from_iter([
                ("id".into(), json!(1)),
                ("title".into(), json!("Milvus")),
            ])])
            .build()?,
    )
    .partial_update(false)
    .build()?;
```

**リクエストフィールド：**

<NextChannel action="exclude">

- `insert: InsertRequest`

    コレクション名とエンティティデータを含む `InsertRequest` です。必須です。

- `partial_update: bool`

    upsert で部分更新を適用するかどうかです。いずれかのフィールド操作で `Replace` 以外の操作タイプを使用した場合、暗黙的に有効になります。

- `field_ops: Vec<FieldPartialUpdateOp>`

    部分更新中に適用されるフィールドごとの操作（`ArrayAppend` や `ArrayRemove` など）です。各操作にはフィールド名が必要です。追加するには `add_field_op()` を使用します。

    この構造体は、upsert 時にフィールド値がどのように適用されるかを説明します。`ArrayAppend` と `ArrayRemove` は配列フィールドにのみ適用され、リクエストの部分更新セマンティクスを暗黙的に有効にします。これらの配列操作には Milvus 2.6.17 以降が必要です。`PathReplace` は、`path` で選択された値（Array フィールドでは `[index]`、構造体フィールドでは `[index][child]`）を置き換え、`path` を設定する必要があります。

    ```rust
    pub struct FieldPartialUpdateOp
    ```

    **パラメーター：**

    - `field_name: String`

        更新するフィールドの名前です。

    - `op_type: FieldPartialUpdateOpType`

        フィールドに適用する操作で、`Replace`、`ArrayAppend`、`ArrayRemove`、`PathReplace` のいずれかです。デフォルトは `Replace` です。

    - `path: String`

        `PathReplace` で使用する置換パスです。Array フィールドでは `[index]`、構造体フィールドでは `[index][child]` を指定します。

    **メソッド：**

    - `new()` - SDK のデフォルト値で初期化された値を作成します。
    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - フィールド名を設定または返します。
    - `op_type(value)` / `set_op_type(value)` / `get_op_type()` - 操作タイプを設定または返します。
    - `path(value)` / `set_path(value)` / `get_path()` - 置換パスを設定または返します。

    **FieldPartialUpdateOpType**

    部分更新中に既存のフィールドに適用される操作を定義します。

    ```rust
    pub enum FieldPartialUpdateOpType {
        Replace,
        ArrayAppend,
        ArrayRemove,
        PathReplace,
    }
    ```

    **定数：**

    - **Replace**

        既存のフィールド値を上書きします。これがデフォルトです。

    - **ArrayAppend**

        指定された要素を既存の配列フィールドに追加します。

    - **ArrayRemove**

        既存の配列フィールドから、指定された要素のすべての出現を削除します。

    - **PathReplace**

        `path` で選択された既存の値を置き換えます。たとえば、Array フィールドの `[0]`、構造体フィールドの `[0][child]` などです。`path` を設定する必要があります。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。RLS が有効なコレクションに対するリクエストでは、`skip_rls` が設定されていない限り必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

<NextChannel action="include">

- `insert: InsertRequest`

    コレクション名とエンティティデータを含む `InsertRequest` です。必須です。

- `partial_update: bool`

    upsert で部分更新を適用するかどうかです。いずれかのフィールド操作で `Replace` 以外の操作タイプを使用した場合、暗黙的に有効になります。

- `field_ops: Vec<FieldPartialUpdateOp>`

    部分更新中に適用されるフィールドごとの操作（`ArrayAppend` や `ArrayRemove` など）です。各操作にはフィールド名が必要です。追加するには `add_field_op()` を使用します。

    この構造体は、upsert 時にフィールド値がどのように適用されるかを説明します。`ArrayAppend` と `ArrayRemove` は配列フィールドにのみ適用され、リクエストの部分更新セマンティクスを暗黙的に有効にします。これらの配列操作には Milvus 2.6.17 以降が必要です。`PathReplace` は、`path` で選択された値（Array フィールドでは `[index]`、構造体フィールドでは `[index][child]`）を置き換え、`path` を設定する必要があります。

    ```rust
    pub struct FieldPartialUpdateOp
    ```

    **パラメーター：**

    - `field_name: String`

        更新するフィールドの名前です。

    - `op_type: FieldPartialUpdateOpType`

        フィールドに適用する操作で、`Replace`、`ArrayAppend`、`ArrayRemove`、`PathReplace` のいずれかです。デフォルトは `Replace` です。

    - `path: String`

        `PathReplace` で使用する置換パスです。Array フィールドでは `[index]`、構造体フィールドでは `[index][child]` を指定します。

    **メソッド：**

    - `new()`

        SDK のデフォルト値で初期化された値を作成します。

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        フィールド名を設定または返します。

    - `op_type(value)` / `set_op_type(value)` / `get_op_type()`

        操作タイプを設定または返します。

    - `path(value)` / `set_path(value)` / `get_path()`

        置換パスを設定または返します。

    **FieldPartialUpdateOpType**

    部分更新中に既存のフィールドに適用される操作を定義します。

    ```rust
    pub enum FieldPartialUpdateOpType {
        Replace,
        ArrayAppend,
        ArrayRemove,
        PathReplace,
    }
    ```

    **定数：**

    - **Replace**

        既存のフィールド値を上書きします。これがデフォルトです。

    - **ArrayAppend**

        指定された要素を既存の配列フィールドに追加します。

    - **ArrayRemove**

        既存の配列フィールドから、指定された要素のすべての出現を削除します。

    - **PathReplace**

        `path` で選択された既存の値を置き換えます。たとえば、Array フィールドの `[0]`、構造体フィールドの `[0][child]` などです。`path` を設定する必要があります。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。RLS が有効なコレクションに対するリクエストでは、`skip_rls` が設定されていない限り必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

**戻り値の型：**

*Result\<UpsertResponse\>*

**戻り値：**

割り当てられた主キーと行ごとのステータスを含む変更結果です。操作が失敗した場合は `Error` を返します。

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

    upsert された行数です。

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

    upsert された行数です。

- `timestamp()` (*u64*)

    変更のタイムスタンプです。

- `cost()` (*i64*)

    サーバーから報告された実行コストです。

</NextChannel>

## 例\{#example}

```rust
let request = UpsertRequest::builder()
    .insert(
        InsertRequest::builder()
            .collection_name("books")
            .rows(vec![EntityRow::from_iter([
                ("id".into(), json!(1)),
                ("title".into(), json!("Milvus")),
            ])])
            .build()?,
    )
    .build()?;
let resp = client.upsert(request).await?;
```
