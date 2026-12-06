---
title: "search() | Rust"
slug: /rust/rust/Vector-search
sidebar_label: "search()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ベクトルフィールドを検索し、各クエリベクトルに対してランク付けされたヒットを返します。 | Rust"
type: origin
token: shared-Vector-search
displayed_sidebar: rustSidebar

---

# search()

ベクトルフィールドを検索し、各クエリベクトルに対してランク付けされたヒットを返します。

```rust
pub async fn search(&self, request: SearchRequest) -> Result<SearchResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .output_fields(["id", "title"])
    .limit(5)
    .build()?;
```

**リクエストフィールド：**

<NextChannel action="exclude">

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    検索するコレクションの名前です。必須です。

- `ids: Ids`

    保存済みベクトルを検索対象として使用する主キーです。`vectors` とは相互に排他的です。設定した場合、クエリベクトルやベクトルフィールドは不要です。詳細は [Ids](./Vector-Ids) を参照してください。

- `vector_field: String`

    検索するベクトルフィールド（ANN フィールド）の名前です。`ids` を介して主キー ID を対象とするリクエストでは不要です。

- `vectors: SearchVectors`

    クエリごとに 1 つずつ指定するクエリベクトルです。dense float、binary、float16、bfloat16、sparse、int8、embedded-text、および struct embedding-list の入力に対応しています。詳細は [SearchVectors](./Vector-SearchVectors) を参照してください。

- `partition_names: Vec<String>`

    検索対象を制限するパーティション名です。空の場合はコレクション全体が検索されます。

- `filter: String`

    ベクトル検索の前に適用されるスカラーフィルター式です。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式から参照されるプレースホルダー値です。追加するには `add_filter_template()` を使用します。詳細は [FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `output_fields: Vec<String>`

    各ヒットに対して返されるスカラーフィールドの名前です。

- `limit: i64`

    クエリベクトルごとに返されるヒット数です。デフォルトは `10` です。

- `offset: i64`

    クエリベクトルごとにスキップする先頭のヒット数です。デフォルトは `0` です。

- `round_decimal: i64`

    返されるスコアの小数点以下の桁数です。`-1` は丸めを無効にします。デフォルトは `-1` です。

- `ignore_growing: bool`

    検索中に growing セグメントを無視するかどうかです。デフォルトは `false` です。

- `group_by_field: String`

    検索結果のグループ化に使用するスカラーフィールドです。

- `group_size: i64`

    グループごとに返す結果数です。デフォルトは `1` です。

- `strict_group_size: bool`

    各グループが正確に `group_size` 個の結果を返す必要があるかどうかです。デフォルトは `false` です。

- `radius: Option<f64>`

    返される距離をフィルタリングする範囲検索の半径です。

- `range_filter: Option<f64>`

    `radius` と組み合わせて使用する距離の下限または上限です。

- `metric_type: Option<MetricType>`

    検索に使用する距離または類似度のメトリクスです。未設定の場合はサーバーのデフォルトが使用されます。詳細は [MetricType](./Management-MetricType) を参照してください。

- `order_by_fields: Vec<OrderByField>`

    検索結果を並べ替えるために使用するスカラーフィールドです。詳細は [OrderByField](./Vector-OrderByField) を参照してください。

- `extra_params: HashMap<String, String>`

    `nprobe` や `ef` などの追加の検索パラメーターです。これらは基盤となる検索 RPC の `search_params` として転送されます。予約済みのキー（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）は、リクエストの構築時に拒否されます。型付きセッターで管理されるキーは、変換時に上書きされます。追加するには `add_extra_param()` を使用します。

- `rerank: Option<FunctionScore>`

    単一ベクトル検索の再ランキング設定です。`FunctionScore::new()` と、[BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank)、[ModelRerank](./Function-ModelRerank) などの 1 つ以上の関数ベースのランカーを使用して構築します。`function_chains` とは相互に排他的です。詳細は [FunctionScore](./Vector-FunctionScore) を参照してください。

- `timezone: String`

    Timestamptz フィールドの検索またはフィルタリング時に適用されるタイムゾーンです。

- `highlighter: Option<Highlighter>`

    全文検索用のテキストハイライト設定です。

    この構造体は、検索結果のテキストハイライトを設定します。

    ```rust
    pub struct Highlighter
    ```

    **パラメーター：**

    - `highlight_type: HighlightType`

        ハイライト戦略です。`Lexical` または `Semantic` を指定します。デフォルトは `Lexical` です。

    - `params: HashMap<String, String>`

        プレタグ、ポストタグ、フラグメント設定などのハイライトパラメーターです。

    **メソッド：**

    - `new()` - SDK のデフォルト値で初期化された値を作成します。
    - `highlight_type(value)` / `set_highlight_type(value)` / `get_highlight_type()` - ハイライトタイプを設定または返します。
    - `params(value)` / `set_params(value)` / `get_params()` - ハイライトパラメーターを設定または返します。

    `Highlighter` は `From<LexicalHighlighter>` および `From<SemanticHighlighter>` も実装しており、型付きハイライターをパラメーター化された形式に変換できます。

- `consistency_level: Option<ConsistencyLevel>`

    検索の整合性保証です。未設定の場合はコレクションのデフォルトが使用されます。詳細は [ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `function_chains: Vec<FunctionChain>`

    検索結果を後処理するために使用する関数チェーンです。`rerank` とは相互に排他的です。追加するには `add_function_chain()` を使用します。詳細は [FunctionChain](./Vector-FunctionChain) を参照してください。

- `search_aggregation: Option<SearchAggregation>`

    検索の階層バケット集計設定です。

    この構造体は、検索リクエストの 1 つの階層バケット集計レベルを表し、再帰的にネストできます。`SearchRequestBuilder::search_aggregation` を使用して検索リクエストにアタッチします。`group_by_field` とは相互に排他的です。設定すると、検索の `limit` は無視され、`size` が最上位のバケット数を制御します。

    ```rust
    pub struct SearchAggregation
    ```

    **パラメーター：**

    - `fields: Vec<String>`

        グループ化フィールドです。1 つ以上のフィールドを含める必要があります。

    - `size: i64`

        このレベルで返されるバケットの最大数です。正の値である必要があります。

    - `metrics: HashMap<String, MetricSpec>`

        エイリアスをキーとするメトリクス集計です。

    - `order: Vec<OrderSpec>`

        このレベルのバケットに適用される順序付けルールです。各キーは、メトリクスのエイリアスまたは特殊キー `_count`/`_key` のいずれかです。

    - `top_hits: Option<TopHitsSpec>`

        このレベルの各バケットに対して返されるドキュメントスナップショットです。

    - `sub_aggregation: Option<Box<SearchAggregation>>`

        ネストされた再帰的な集計レベルです。

    **メソッド：**

    - `new()` - SDK のデフォルト値で初期化された値を作成します。
    - `fields(value)` / `set_fields(value)` / `get_fields()` - グループ化フィールドを設定または返します。
    - `add_field(value)` - グループ化フィールドを追加します。
    - `size(value)` / `set_size(value)` / `get_size()` - バケットの最大数を設定または返します。
    - `metrics(value)` / `set_metrics(value)` / `get_metrics()` - メトリクス集計を設定または返します。
    - `add_metric(alias, value)` - エイリアスでメトリクス集計を追加します。
    - `order(value)` / `set_order(value)` / `get_order()` - 順序付けルールを設定または返します。
    - `add_order(value)` - 順序付けルールを追加します。
    - `top_hits(value)` / `set_top_hits(value)` / `get_top_hits()` - トップヒットのスナップショットを設定または返します。
    - `sub_aggregation(value)` / `set_sub_aggregation(value)` / `get_sub_aggregation()` - ネストされたレベルを設定または返します。
    - `validate()` - 集計を検索リクエストにアタッチできるかどうかを検証します。

    **MetricOp**

    - `Avg` - グループ化された値の平均です。`MetricSpec::new()` のデフォルト演算子です。

    - `Sum` - グループ化された値の合計です。

    - `Count` - 各グループに保持されている候補の数です。フィールドを指定した場合、`NULL` 値はスキップされます。

    - `Min` - グループ化された値の最小です。

    - `Max` - グループ化された値の最大です。

    **AggDirection**

    - `Asc` - 集計バケットを昇順で並べ替えます。

    - `Desc` - 集計バケットを降順で並べ替えます。これがデフォルトの方向です。

    > `SortDirection` は `AggDirection` の非推奨のエイリアスであり、Rust SDK 3.0.0 との互換性のために保持されています。

    **MetricSpec**

    `SearchAggregation` 内でエイリアスをキーとする、フィールドに対するメトリクス集計です。

    ```rust
    MetricSpec::new()
        .op(MetricOp::Avg)
        .field_name("price")
    ```

    **メソッド：**

    - `op(value)` / `set_op(value)` / `get_op()` - `MetricOp` を設定または返します。
    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 対象フィールドを設定または返します。

    **OrderSpec**

    集計レベルでバケットに適用される順序付けルールです。

    ```rust
    OrderSpec::new()
        .key("avg_price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **メソッド：**

    - `key(value)` / `set_key(value)` / `get_key()` - メトリクスのエイリアス、`"_count"`、または `"_key"` を設定または返します。
    - `direction(value)` / `set_direction(value)` / `get_direction()` - `AggDirection` を設定または返します。
    - `null_first(value)` / `set_null_first(value)` / `is_null_first()` - null 値が先頭にソートされるかどうかを設定または返します。

    **TopHitsSpec**

    集計レベルの各バケットに対して返されるドキュメントスナップショットです。

    ```rust
    TopHitsSpec::new()
        .size(3)
        .sort([SortSpec::new().field_name("price").direction(AggDirection::Desc)])
    ```

    **メソッド：**

    - `size(value)` / `set_size(value)` / `get_size()` - バケットごとのトップヒット数を設定または返します。
    - `sort(values)` / `set_sort(values)` / `get_sort()` - `SortSpec` ルールを設定または返します。
    - `add_sort(value)` - `SortSpec` ルールを追加します。

    **SortSpec**

    トップヒットの並べ替え基準です。

    ```rust
    SortSpec::new()
        .field_name("price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **メソッド：**

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 並べ替えの対象となるフィールドを設定または返します。
    - `direction(value)` / `set_direction(value)` / `get_direction()` - `AggDirection` を設定または返します。
    - `null_first(value)` / `set_null_first(value)` / `is_null_first()` - null 値が先頭にソートされるかどうかを設定または返します。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。RLS が有効なコレクションに対するリクエストでは、`skip_rls` が設定されていない限り必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

<NextChannel action="include">

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    検索するコレクションの名前です。必須です。

- `ids: Ids`

    保存済みベクトルを検索対象として使用する主キーです。`vectors` とは相互に排他的です。設定した場合、クエリベクトルやベクトルフィールドは不要です。詳細は [Ids](./Vector-Ids) を参照してください。

- `vector_field: String`

    検索するベクトルフィールド（ANN フィールド）の名前です。`ids` を介して主キー ID を対象とするリクエストでは不要です。

- `vectors: SearchVectors`

    クエリごとに 1 つずつ指定するクエリベクトルです。dense float、binary、float16、bfloat16、sparse、int8、embedded-text、および struct embedding-list の入力に対応しています。詳細は [SearchVectors](./Vector-SearchVectors) を参照してください。

- `partition_names: Vec<String>`

    検索対象を制限するパーティション名です。空の場合はコレクション全体が検索されます。

- `filter: String`

    ベクトル検索の前に適用されるスカラーフィルター式です。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式から参照されるプレースホルダー値です。追加するには `add_filter_template()` を使用します。詳細は [FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `output_fields: Vec<String>`

    各ヒットに対して返されるスカラーフィールドの名前です。

- `limit: i64`

    クエリベクトルごとに返されるヒット数です。デフォルトは `10` です。

- `offset: i64`

    クエリベクトルごとにスキップする先頭のヒット数です。デフォルトは `0` です。

- `round_decimal: i64`

    返されるスコアの小数点以下の桁数です。`-1` は丸めを無効にします。デフォルトは `-1` です。

- `ignore_growing: bool`

    検索中に growing セグメントを無視するかどうかです。デフォルトは `false` です。

- `group_by_field: String`

    検索結果のグループ化に使用するスカラーフィールドです。

- `group_size: i64`

    グループごとに返す結果数です。デフォルトは `1` です。

- `strict_group_size: bool`

    各グループが正確に `group_size` 個の結果を返す必要があるかどうかです。デフォルトは `false` です。

- `radius: Option<f64>`

    返される距離をフィルタリングする範囲検索の半径です。

- `range_filter: Option<f64>`

    `radius` と組み合わせて使用する距離の下限または上限です。

- `metric_type: Option<MetricType>`

    検索に使用する距離または類似度のメトリクスです。未設定の場合はサーバーのデフォルトが使用されます。詳細は [MetricType](./Management-MetricType) を参照してください。

- `order_by_fields: Vec<OrderByField>`

    検索結果を並べ替えるために使用するスカラーフィールドです。詳細は [OrderByField](./Vector-OrderByField) を参照してください。

- `extra_params: HashMap<String, String>`

    `nprobe` や `ef` などの追加の検索パラメーターです。これらは基盤となる検索 RPC の `search_params` として転送されます。予約済みのキー（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）は、リクエストの構築時に拒否されます。型付きセッターで管理されるキーは、変換時に上書きされます。追加するには `add_extra_param()` を使用します。

- `rerank: Option<FunctionScore>`

    単一ベクトル検索の再ランキング設定です。`FunctionScore::new()` と、[BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank)、[ModelRerank](./Function-ModelRerank) などの 1 つ以上の関数ベースのランカーを使用して構築します。`function_chains` とは相互に排他的です。詳細は [FunctionScore](./Vector-FunctionScore) を参照してください。

- `timezone: String`

    Timestamptz フィールドの検索またはフィルタリング時に適用されるタイムゾーンです。

- `highlighter: Option<Highlighter>`

    全文検索用のテキストハイライト設定です。

    この構造体は、検索結果のテキストハイライトを設定します。

    ```rust
    pub struct Highlighter
    ```

    **パラメーター：**

    - `highlight_type: HighlightType`

        ハイライト戦略です。`Lexical` または `Semantic` を指定します。デフォルトは `Lexical` です。

    - `params: HashMap<String, String>`

        プレタグ、ポストタグ、フラグメント設定などのハイライトパラメーターです。

    **メソッド：**

    - `new()`

        SDK のデフォルト値で初期化された値を作成します。

    - `highlight_type(value)` / `set_highlight_type(value)` / `get_highlight_type()`

        ハイライトタイプを設定または返します。

    - `params(value)` / `set_params(value)` / `get_params()`

        ハイライトパラメーターを設定または返します。

    `Highlighter` は `From<LexicalHighlighter>` および `From<SemanticHighlighter>` も実装しており、型付きハイライターをパラメーター化された形式に変換できます。

- `consistency_level: Option<ConsistencyLevel>`

    検索の整合性保証です。未設定の場合はコレクションのデフォルトが使用されます。詳細は [ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `function_chains: Vec<FunctionChain>`

    検索結果を後処理するために使用する関数チェーンです。`rerank` とは相互に排他的です。追加するには `add_function_chain()` を使用します。詳細は [FunctionChain](./Vector-FunctionChain) を参照してください。

- `search_aggregation: Option<SearchAggregation>`

    検索の階層バケット集計設定です。

    この構造体は、検索リクエストの 1 つの階層バケット集計レベルを表し、再帰的にネストできます。`SearchRequestBuilder::search_aggregation` を使用して検索リクエストにアタッチします。`group_by_field` とは相互に排他的です。設定すると、検索の `limit` は無視され、`size` が最上位のバケット数を制御します。

    ```rust
    pub struct SearchAggregation
    ```

    **パラメーター：**

    - `fields: Vec<String>`

        グループ化フィールドです。1 つ以上のフィールドを含める必要があります。

    - `size: i64`

        このレベルで返されるバケットの最大数です。正の値である必要があります。

    - `metrics: HashMap<String, MetricSpec>`

        エイリアスをキーとするメトリクス集計です。

    - `order: Vec<OrderSpec>`

        このレベルのバケットに適用される順序付けルールです。各キーは、メトリクスのエイリアスまたは特殊キー `_count`/`_key` のいずれかです。

    - `top_hits: Option<TopHitsSpec>`

        このレベルの各バケットに対して返されるドキュメントスナップショットです。

    - `sub_aggregation: Option<Box<SearchAggregation>>`

        ネストされた再帰的な集計レベルです。

    **メソッド：**

    - `new()`

        SDK のデフォルト値で初期化された値を作成します。

    - `fields(value)` / `set_fields(value)` / `get_fields()`

        グループ化フィールドを設定または返します。

    - `add_field(value)`

        グループ化フィールドを追加します。

    - `size(value)` / `set_size(value)` / `get_size()`

        バケットの最大数を設定または返します。

    - `metrics(value)` / `set_metrics(value)` / `get_metrics()`

        メトリクス集計を設定または返します。

    - `add_metric(alias, value)`

        エイリアスでメトリクス集計を追加します。

    - `order(value)` / `set_order(value)` / `get_order()`

        順序付けルールを設定または返します。

    - `add_order(value)`

        順序付けルールを追加します。

    - `top_hits(value)` / `set_top_hits(value)` / `get_top_hits()`

        トップヒットのスナップショットを設定または返します。

    - `sub_aggregation(value)` / `set_sub_aggregation(value)` / `get_sub_aggregation()`

        ネストされたレベルを設定または返します。

    - `validate()`

        集計を検索リクエストにアタッチできるかどうかを検証します。

    **MetricOp**

    - `Avg`

        グループ化された値の平均です。`MetricSpec::new()` のデフォルト演算子です。

    - `Sum`

        グループ化された値の合計です。

    - `Count`

        各グループに保持されている候補の数です。フィールドを指定した場合、`NULL` 値はスキップされます。

    - `Min`

        グループ化された値の最小です。

    - `Max`

        グループ化された値の最大です。

    **AggDirection**

    - `Asc`

        集計バケットを昇順で並べ替えます。

    - `Desc`

        集計バケットを降順で並べ替えます。これがデフォルトの方向です。

    > `SortDirection` は `AggDirection` の非推奨のエイリアスであり、Rust SDK 3.0.0 との互換性のために保持されています。

    **MetricSpec**

    `SearchAggregation` 内でエイリアスをキーとする、フィールドに対するメトリクス集計です。

    ```rust
    MetricSpec::new()
        .op(MetricOp::Avg)
        .field_name("price")
    ```

    **メソッド：**

    - `op(value)` / `set_op(value)` / `get_op()`

        `MetricOp` を設定または返します。

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        対象フィールドを設定または返します。

    **OrderSpec**

    集計レベルでバケットに適用される順序付けルールです。

    ```rust
    OrderSpec::new()
        .key("avg_price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **メソッド：**

    - `key(value)` / `set_key(value)` / `get_key()`

        メトリクスのエイリアス、`"_count"`、または `"_key"` を設定または返します。

    - `direction(value)` / `set_direction(value)` / `get_direction()`

        `AggDirection` を設定または返します。

    - `null_first(value)` / `set_null_first(value)` / `is_null_first()`

        null 値が先頭にソートされるかどうかを設定または返します。

    **TopHitsSpec**

    集計レベルの各バケットに対して返されるドキュメントスナップショットです。

    ```rust
    TopHitsSpec::new()
        .size(3)
        .sort([SortSpec::new().field_name("price").direction(AggDirection::Desc)])
    ```

    **メソッド：**

    - `size(value)` / `set_size(value)` / `get_size()`

        バケットごとのトップヒット数を設定または返します。

    - `sort(values)` / `set_sort(values)` / `get_sort()`

        `SortSpec` ルールを設定または返します。

    - `add_sort(value)`

        `SortSpec` ルールを追加します。

    **SortSpec**

    トップヒットの並べ替え基準です。

    ```rust
    SortSpec::new()
        .field_name("price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **メソッド：**

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        並べ替えの対象となるフィールドを設定または返します。

    - `direction(value)` / `set_direction(value)` / `get_direction()`

        `AggDirection` を設定または返します。

    - `null_first(value)` / `set_null_first(value)` / `is_null_first()`

        null 値が先頭にソートされるかどうかを設定または返します。

- `rls_principal: Option<String>`

    行レベルのセキュリティを適用するために使用するプリンシパル名です。RLS が有効なコレクションに対するリクエストでは、`skip_rls` が設定されていない限り必須です。

- `skip_rls: bool`

    リクエストが行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

</NextChannel>

**戻り値の型：**

*Result\<SearchResponse\>*

**戻り値：**

各クエリベクトルのランク付けされたヒットを含む **SearchResponse** です。操作が失敗した場合は `Error` を返します。

```rust
SearchResponse
    results() // -> &SearchResults
    session_timestamp() // -> u64
    cost() // -> i64
    scanned_remote_bytes() // -> i64
    scanned_total_bytes() // -> i64
    cache_hit_ratio() // -> f32
```

**メソッド：**

<NextChannel action="exclude">

- `results()` (*&SearchResults*) -

    ランク付けされたヒットです。クエリベクトルごとに 1 つのグループになります。

    - `get_results()` (*&[SingleResult]*) -

        ヒットです。クエリベクトルごとに 1 つずつ返されます。

        - `get_ids()` (*&Ids*) -

            1 つのクエリベクトルに対するヒットの ID です。詳細は [Ids](./Vector-Ids) を参照してください。

        - `get_scores()` (*&[f32]*) -

            ヒットの類似度スコアです。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*) -

            存在する場合は、ヒットの要素インデックスです。

        - `get_output_fields()` (*&[FieldData]*) -

            ヒットの出力フィールド値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

        - `get_output_field_names()` (*&[String]*) -

            出力フィールドの名前です。

        - `get_primary_field_name()` (*&str*) -

            主キーフィールドの名前です。

        - `get_score_field_name()` (*&str*) -

            スコアフィールドの名前です。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*) -

            全文検索のハイライトが要求された場合に、ヒットごとに得られるテキストハイライト結果です。

            - `get_field_name()` (*&str*) -

                ハイライトされたフィールドの名前です。

            - `get_fragments()` (*&[String]*) -

                ハイライトされたテキストのフラグメントです。

            - `get_scores()` (*&[f32]*) -

                フラグメントの関連性スコアです。

        - `len()` (*usize*) -

            1 つのクエリベクトルに対するヒット数です。

        - `is_empty()` (*bool*) -

            クエリベクトルに対してヒットが返されなかったかどうかです。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

            存在する場合は、ヒットの指定された出力フィールドの値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

            エンティティ行としてのヒットです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

            指定されたインデックスのヒットをエンティティ行として表します。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

        - `rows()` (*Result&lt;ResultRowIter&gt;*) -

            一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は [ResultRowIter](./Vector-ResultRowIter) を参照してください。

    - `get_recalls()` (*&[f32]*) -

        クエリベクトルごとの再現率です。

    - `len()` (*usize*) -

        返されるヒットグループの数です。

    - `is_empty()` (*bool*) -

        ヒットが返されなかったかどうかです。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*) -

        各クエリベクトルに関連付けられた結果を反復処理します。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*) -

        検索によって生成された集計バケットです。

        - `get_key()` (*&[BucketKeyEntry]*) -

            バケットキーです。グループ化されたフィールドごとに 1 つのエントリがあります。

            - `get_field_id()` (*i64*) -

                キーが属するフィールドの ID です。

            - `get_field_name()` (*&str*) -

                キーが属するフィールドの名前です。

            - `get_value()` (*&AggregationBucketValue*) -

                バケットキーの値です。詳細は [AggregationBucketValue](./Vector-AggregationBucketValue) を参照してください。

        - `get_count()` (*i64*) -

            バケット内の行数です。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*) -

            バケットに対して計算されたメトリクス値です。詳細は [AggregationMetricValue](./Vector-AggregationMetricValue) を参照してください。

        - `get_hits()` (*&[AggregationHit]*) -

            バケットの代表ヒットです。

            - `get_pk()` (*Option&lt;&AggregationHitPk&gt;*) -

                代表ヒットの主キーです。

            - `get_score()` (*f32*) -

                代表ヒットのスコアです。

            - `get_fields()` (*&[AggregationHitField]*) -

                代表ヒットのフィールド値です。

                - `get_field_id()` (*i64*) -

                    フィールドの ID です。

                - `get_field_name()` (*&str*) -

                    フィールドの名前です。

                - `get_value()` (*&AggregationHitFieldValue*) -

                    フィールドの値です。詳細は [AggregationHitFieldValue](./Vector-AggregationHitFieldValue) を参照してください。

        - `get_sub_groups()` (*&[AggregationBucket]*) -

            バケットのネストされたサブバケットです。

- `session_timestamp()` (*u64*) -

    検索のセッションタイムスタンプです。

- `cost()` (*i64*) -

    サーバーによって報告される実行コストです。

- `scanned_remote_bytes()` (*i64*) -

    リモートストレージからスキャンされたバイト数です。

- `scanned_total_bytes()` (*i64*) -

    スキャンされた合計バイト数です。

- `cache_hit_ratio()` (*f32*) -

    スキャンされたバイトのうち、キャッシュから提供された割合です。

</NextChannel>

<NextChannel action="include">

- `results()` (*&SearchResults*)

    ランク付けされたヒットです。クエリベクトルごとに 1 つのグループになります。

    - `get_results()` (*&[SingleResult]*)

        ヒットです。クエリベクトルごとに 1 つずつ返されます。

        - `get_ids()` (*&Ids*)

            1 つのクエリベクトルに対するヒットの ID です。詳細は [Ids](./Vector-Ids) を参照してください。

        - `get_scores()` (*&[f32]*)

            ヒットの類似度スコアです。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*)

            存在する場合は、ヒットの要素インデックスです。

        - `get_output_fields()` (*&[FieldData]*)

            ヒットの出力フィールド値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

        - `get_output_field_names()` (*&[String]*)

            出力フィールドの名前です。

        - `get_primary_field_name()` (*&str*)

            主キーフィールドの名前です。

        - `get_score_field_name()` (*&str*)

            スコアフィールドの名前です。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*)

            全文検索のハイライトが要求された場合に、ヒットごとに得られるテキストハイライト結果です。

            - `get_field_name()` (*&str*)

                ハイライトされたフィールドの名前です。

            - `get_fragments()` (*&[String]*)

                ハイライトされたテキストのフラグメントです。

            - `get_scores()` (*&[f32]*)

                フラグメントの関連性スコアです。

        - `len()` (*usize*)

            1 つのクエリベクトルに対するヒット数です。

        - `is_empty()` (*bool*)

            クエリベクトルに対してヒットが返されなかったかどうかです。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*)

            存在する場合は、ヒットの指定された出力フィールドの値です。詳細は [FieldData](./Vector-FieldData) を参照してください。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

            エンティティ行としてのヒットです。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*)

            指定されたインデックスのヒットをエンティティ行として表します。詳細は [EntityRow](./Vector-EntityRow) を参照してください。

        - `rows()` (*Result&lt;ResultRowIter&gt;*)

            一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は [ResultRowIter](./Vector-ResultRowIter) を参照してください。

    - `get_recalls()` (*&[f32]*)

        クエリベクトルごとの再現率です。

    - `len()` (*usize*)

        返されるヒットグループの数です。

    - `is_empty()` (*bool*)

        ヒットが返されなかったかどうかです。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*)

        各クエリベクトルに関連付けられた結果を反復処理します。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*)

        検索によって生成された集計バケットです。

        - `get_key()` (*&[BucketKeyEntry]*)

            バケットキーです。グループ化されたフィールドごとに 1 つのエントリがあります。

            - `get_field_id()` (*i64*)

                キーが属するフィールドの ID です。

            - `get_field_name()` (*&str*)

                キーが属するフィールドの名前です。

            - `get_value()` (*&AggregationBucketValue*)

                バケットキーの値です。詳細は [AggregationBucketValue](./Vector-AggregationBucketValue) を参照してください。

        - `get_count()` (*i64*)

            バケット内の行数です。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*)

            バケットに対して計算されたメトリクス値です。詳細は [AggregationMetricValue](./Vector-AggregationMetricValue) を参照してください。

        - `get_hits()` (*&[AggregationHit]*)

            バケットの代表ヒットです。

            - `get_pk()` (*Option&lt;&AggregationHitPk&gt;*)

                代表ヒットの主キーです。

            - `get_score()` (*f32*)

                代表ヒットのスコアです。

            - `get_fields()` (*&[AggregationHitField]*)

                代表ヒットのフィールド値です。

                - `get_field_id()` (*i64*)

                    フィールドの ID です。

                - `get_field_name()` (*&str*)

                    フィールドの名前です。

                - `get_value()` (*&AggregationHitFieldValue*)

                    フィールドの値です。詳細は [AggregationHitFieldValue](./Vector-AggregationHitFieldValue) を参照してください。

        - `get_sub_groups()` (*&[AggregationBucket]*)

            バケットのネストされたサブバケットです。

- `session_timestamp()` (*u64*)

    検索のセッションタイムスタンプです。

- `cost()` (*i64*)

    サーバーによって報告される実行コストです。

- `scanned_remote_bytes()` (*i64*)

    リモートストレージからスキャンされたバイト数です。

- `scanned_total_bytes()` (*i64*)

    スキャンされた合計バイト数です。

- `cache_hit_ratio()` (*f32*)

    スキャンされたバイトのうち、キャッシュから提供された割合です。

</NextChannel>

## 例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .output_fields(["id", "title"])
    .limit(5)
    .build()?;
let resp = client.search(request).await?;
```
