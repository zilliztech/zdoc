---
title: "get() | Rust"
slug: /rust/rust/Vector-get
sidebar_label: "get()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "主キー値でエンティティを取得します。 | Rust"
type: origin
token: shared-Vector-get
displayed_sidebar: rustSidebar

---

# get()

主キー値でエンティティを取得します。

```rust
pub async fn get(&self, request: GetRequest) -> Result<GetResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    読み取り元のコレクション名です。必須です。

- `partition_names: Vec<String>`

    取得範囲を限定するパーティション名です。空の場合はコレクション全体を読み取ります。

- `ids: Ids`

    取得するエンティティの主キー値です。必須です。詳細は [Ids](./Vector-Ids) を参照してください。

- `output_fields: Vec<String>`

    各エンティティに対して返されるフィールドの名前です。

- `consistency_level: Option<ConsistencyLevel>`

    読み取りの整合性保証です。未設定の場合はコレクションのデフォルト値が使用されます。詳細は [ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `extra_params: HashMap<String, String>`

    追加のクエリパラメーターです。基盤となるクエリ RPC の `query_params` としてそのまま転送され、この SDK による検証や上書きは行われません。認識されないキーはサーバーによって解釈されます。追加するには `add_extra_param()` を使用します。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。`skip_rls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

**戻り値の型：**

*Result\<GetResponse\>*

**戻り値：**

クエリに一致した行を含む **QueryResponse** を返します。操作が失敗した場合は `Error` を返します。

```rust
QueryResponse
    results() // -> &QueryResults
    session_timestamp() // -> u64
    cost() // -> i64
    scanned_remote_bytes() // -> i64
    scanned_total_bytes() // -> i64
    cache_hit_ratio() // -> f32
```

**メソッド：**

<NextChannel action="exclude">

- `results()` (*&QueryResults*) -

    クエリに一致した行です。

    - `get_output_fields()` (*&[FieldData]*) -

        返された行の出力フィールド値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

    - `get_output_field_names()` (*&[String]*) -

        出力フィールドの名前です。

    - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

        返された行について、指定した出力フィールドの値です（存在する場合）。詳細は [FieldData](./Vector-FieldData) を参照してください。

    - `get_row_count()` (*u64*) -

        返された行数です。

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*) -

        一致した行の要素インデックスです。

    - `is_empty()` (*bool*) -

        行が返されなかったかどうかです。

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

        返された行をエンティティ値として表したものです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

    - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

        指定したインデックスの行をエンティティ値として表したものです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

    - `rows()` (*Result&lt;ResultRowIter&gt;*) -

        一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は [ResultRowIter](./Vector-ResultRowIter) を参照してください。

- `session_timestamp()` (*u64*) -

    クエリのセッションタイムスタンプです。

- `cost()` (*i64*) -

    サーバーから報告される実行コストです。

- `scanned_remote_bytes()` (*i64*) -

    リモートでスキャンされたバイト数です。

- `scanned_total_bytes()` (*i64*) -

    スキャンされた合計バイト数です。

- `cache_hit_ratio()` (*f32*) -

    スキャンされたバイトのうち、キャッシュから提供された割合です。

</NextChannel>

<NextChannel action="include">

- `results()` (*&QueryResults*)

    クエリに一致した行です。

    - `get_output_fields()` (*&[FieldData]*)

        返された行の出力フィールド値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

    - `get_output_field_names()` (*&[String]*)

        出力フィールドの名前です。

    - `get_output_field()` (*Option&lt;&FieldData&gt;*)

        返された行について、指定した出力フィールドの値です（存在する場合）。詳細は [FieldData](./Vector-FieldData) を参照してください。

    - `get_row_count()` (*u64*)

        返された行数です。

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*)

        一致した行の要素インデックスです。

    - `is_empty()` (*bool*)

        行が返されなかったかどうかです。

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

        返された行をエンティティ値として表したものです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

    - `get_output_row()` (*Result&lt;EntityRow&gt;*)

        指定したインデックスの行をエンティティ値として表したものです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

    - `rows()` (*Result&lt;ResultRowIter&gt;*)

        一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は [ResultRowIter](./Vector-ResultRowIter) を参照してください。

- `session_timestamp()` (*u64*)

    クエリのセッションタイムスタンプです。

- `cost()` (*i64*)

    サーバーから報告される実行コストです。

- `scanned_remote_bytes()` (*i64*)

    リモートでスキャンされたバイト数です。

- `scanned_total_bytes()` (*i64*)

    スキャンされた合計バイト数です。

- `cache_hit_ratio()` (*f32*)

    スキャンされたバイトのうち、キャッシュから提供された割合です。

</NextChannel>

## 例\{#example}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
let resp = client.get(request).await?;
```
