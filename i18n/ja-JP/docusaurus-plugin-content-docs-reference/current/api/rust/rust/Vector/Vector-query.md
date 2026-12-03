---
title: "query() | Rust"
slug: /rust/rust/Vector-query
sidebar_label: "query()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スカラーフィルターを使用してコレクションをクエリし、一致するエンティティを返します。 | Rust"
type: origin
token: shared-Vector-query
displayed_sidebar: rustSidebar

---

# query()

スカラーフィルターを使用してコレクションをクエリし、一致するエンティティを返します。

```rust
pub async fn query(&self, request: QueryRequest) -> Result<QueryResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = QueryRequest::builder()
    .collection_name("books")
    .filter("id > 0")
    .output_fields(["genre", "count(*)"])
    .group_by_fields(["genre"])
    .limit(10)
    .build()?;
```

**リクエストフィールド：**

<NextChannel action="exclude">

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    クエリするコレクションの名前です。必須です。

- `partition_names: Vec<String>`

    クエリ対象を限定するパーティション名です。空の場合はコレクション全体をクエリします。

- `ids: Ids`

    取得するエンティティの主キーです。`filter` と同時に指定できません。詳細は、[Ids](./Vector-Ids) を参照してください。

- `filter: String`

    エンティティを選択するスカラーフィルター式です。`ids` と同時に指定できません。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式から参照されるプレースホルダー値です。プレースホルダー値を追加するには `add_filter_template()` を使用します。詳細は、[FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `output_fields: Vec<String>`

    各行に対して返されるフィールドの名前です。

- `limit: Option<i64>`

    返す行の最大数です。`None` の場合は一致するすべての行を返します。

- `offset: Option<i64>`

    先頭からスキップする行数です。`element_filter` クエリでは、オフセットは一致した要素数をカウントします（サーバーとクエリイテレーターのシークはどちらも一致した要素をスキップし、pymilvus と同様に動作します）。それ以外の場合は行数をカウントします。

- `ignore_growing: bool`

    クエリ中に Growing セグメントを無視するかどうかです。デフォルトは `false` です。

- `timezone: String`

    Timestamptz フィールドをクエリまたはフィルタリングするときに適用されるタイムゾーンです。

- `consistency_level: Option<ConsistencyLevel>`

    クエリの整合性保証です。未設定の場合はコレクションのデフォルト値が使用されます。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `order_by_fields: Vec<OrderByField>`

    クエリ結果を並べ替えるために使用するスカラーフィールドです。詳細は、[OrderByField](./Vector-OrderByField) を参照してください。

- `extra_params: HashMap<String, String>`

    追加のクエリパラメーターです。

- `group_by_fields: Vec<String>`

    集計結果をグループ化するために使用するスカラーフィールドです。`output_fields` 内の `count(*)` や `sum(field)` などの集計式と組み合わせて使用します。サーバーはグループごとに 1 行を返します。フィールドを追加するには `add_group_by_field()` を使用します。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。`skip_rls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

<NextChannel action="include">

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    クエリするコレクションの名前です。必須です。

- `partition_names: Vec<String>`

    クエリ対象を限定するパーティション名です。空の場合はコレクション全体をクエリします。

- `ids: Ids`

    取得するエンティティの主キーです。`filter` と同時に指定できません。詳細は、[Ids](./Vector-Ids) を参照してください。

- `filter: String`

    エンティティを選択するスカラーフィルター式です。`ids` と同時に指定できません。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式から参照されるプレースホルダー値です。プレースホルダー値を追加するには `add_filter_template()` を使用します。詳細は、[FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `output_fields: Vec<String>`

    各行に対して返されるフィールドの名前です。

- `limit: Option<i64>`

    返す行の最大数です。`None` の場合は一致するすべての行を返します。

- `offset: Option<i64>`

    先頭からスキップする行数です。`element_filter` クエリでは、オフセットは一致した要素数をカウントします（サーバーとクエリイテレーターのシークはどちらも一致した要素をスキップし、pymilvus と同様に動作します）。それ以外の場合は行数をカウントします。

- `ignore_growing: bool`

    クエリ中に Growing セグメントを無視するかどうかです。デフォルトは `false` です。

- `timezone: String`

    Timestamptz フィールドをクエリまたはフィルタリングするときに適用されるタイムゾーンです。

- `consistency_level: Option<ConsistencyLevel>`

    クエリの整合性保証です。未設定の場合はコレクションのデフォルト値が使用されます。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `order_by_fields: Vec<OrderByField>`

    クエリ結果を並べ替えるために使用するスカラーフィールドです。詳細は、[OrderByField](./Vector-OrderByField) を参照してください。

- `extra_params: HashMap<String, String>`

    基になるクエリ RPC の `query_params` として検証なしで転送される追加のクエリパラメーターです。型付きセッター（`limit`、`offset`、`ignore_growing`、`timezone`、`order_by_fields`、`group_by_fields`）で設定された値は、同じキーの場合に優先されます。追加するには、`add_extra_param()` を使用します。

- `group_by_fields: Vec<String>`

    集計結果をグループ化するために使用するスカラーフィールドです。`output_fields` 内の `count(*)` や `sum(field)` などの集計式と組み合わせて使用します。サーバーはグループごとに 1 行を返します。フィールドを追加するには `add_group_by_field()` を使用します。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。`skip_rls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

**戻り値の型：**

*Result\<QueryResponse\>*

**戻り値：**

クエリに一致した行を含む **QueryResponse** です。操作が失敗した場合は `Error` を返します。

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

- `results()` (*&QueryResults*) -

    クエリに一致した行です。

    - `get_output_fields()` (*&[FieldData]*) -

        返された行の出力フィールド値です。詳細は、[FieldData](./Vector-FieldData) を参照してください。

    - `get_output_field_names()` (*&[String]*) -

        出力フィールドの名前です。

    - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

        返された行について、指定した出力フィールドの値です（存在する場合）。詳細は、[FieldData](./Vector-FieldData) を参照してください。

    - `get_row_count()` (*u64*) -

        返された行数です。これは、列指向フィールドデータの基になるエンティティ行をカウントします。結果が `element_filter` クエリから得られた場合、行マテリアライザーは代わりに一致した要素ごとに 1 行を生成します。これらの行が対象とする一致要素をカウントするには、`get_element_row_count()` を使用します。

    - `get_element_row_count()` (*u64*) -

        行マテリアライザーによって生成される行数です。`element_filter` の結果では、これは一致した要素数です（各エンティティが複数の要素と一致する場合があります）。それ以外の場合は `get_row_count()` と同じ値になります。

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*) -

        一致した行の要素インデックスです。`element_filter` イテレーターを使用した場合は、エンティティごとに 1 つの内側リストになります。

    - `is_empty()` (*bool*) -

        行が返されなかったかどうかです。

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

        返された行をエンティティ値として表したものです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

    - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

        指定したインデックスにある行をエンティティ値として表したものです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

    - `rows()` (*Result&lt;ResultRowIter&gt;*) -

        一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は、[ResultRowIter](./Vector-ResultRowIter) を参照してください。

- `session_timestamp()` (*u64*) -

    クエリのセッションタイムスタンプです。

- `cost()` (*i64*) -

    サーバーによって報告される実行コストです。

- `scanned_remote_bytes()` (*i64*) -

    リモートでスキャンされたバイト数です。

- `scanned_total_bytes()` (*i64*) -

    スキャンされた合計バイト数です。

- `cache_hit_ratio()` (*f32*) -

    スキャンされたバイトのうち、キャッシュから提供された割合です。

## 例\{#example}

```rust
let request = QueryRequest::builder()
    .collection_name("books")
    .filter("id > 0")
    .output_fields(["id", "title"])
    .limit(10)
    .build()?;
let resp = client.query(request).await?;
```
