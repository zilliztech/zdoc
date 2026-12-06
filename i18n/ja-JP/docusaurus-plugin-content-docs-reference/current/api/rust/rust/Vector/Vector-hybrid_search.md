---
title: "hybrid_search() | Rust"
slug: /rust/rust/Vector-hybrid_search
sidebar_label: "hybrid_search()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "複数のベクトル検索を実行し、再ランキング戦略または関数チェーンと組み合わせます。 | Rust"
type: origin
token: shared-Vector-hybrid_search
displayed_sidebar: rustSidebar

---

# hybrid_search()

複数のベクトル検索を実行し、再ランキング戦略または関数チェーンと組み合わせます。

```rust
pub async fn hybrid_search(&self, request: HybridSearchRequest) -> Result<SearchResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .metric_type(MetricType::Cosine)
            .build()?,
    ])
    .function_chains([FunctionChain::new()
        .name("refine")
        .stage(FunctionChainStage::L2Rerank)
        .limit(5, 0)])
    .limit(5)
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    検索するコレクションの名前です。必須です。

- `partition_names: Vec<String>`

    検索対象を制限するパーティション名です。

- `sub_requests: Vec<SubSearchRequest>`

    子ベクトル検索です。各検索には、独自のベクトルフィールド、クエリベクトル、フィルター、メトリックがあります。少なくとも1つのサブ検索が必要です。

- `rerank: Option<Function>`

    結合された結果に適用する再ランキング戦略です。`RRFRerank::new()` または `WeightedRerank::new()` を使用します。詳細は、[RRFRerank](./Function-RRFRerank)、[WeightedRerank](./Function-WeightedRerank)、[Function](./Function-Function) を参照してください。

- `limit: i64`

    再ランキング後に返される最終ヒット数です。デフォルトは `10` です。

- `offset: i64`

    スキップする先頭ヒット数です。デフォルトは `0` です。

- `round_decimal: i64`

    返されるスコアの小数点以下桁数です。`-1` は丸めを無効にします。デフォルトは `-1` です。

- `ignore_growing: bool`

    検索中に Growing セグメントを無視するかどうかです。デフォルトは `false` です。

- `extra_params: HashMap<String, String>`

    追加の再ランキングパラメーターです。基盤となるハイブリッド検索 RPC に `rank_params` として転送されます。予約済みキー（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）は、リクエストの構築時に拒否されます。型付きセッターで管理されるキーは、変換時に上書きされます。パラメーターを 1 つ追加するには `add_extra_param()` を使用します。

- `group_by_field: String`

    結合された結果をグループ化するために使用するスカラーフィールドです。

- `group_size: i64`

    グループごとに返す結果数です。デフォルトは `1` です。

- `strict_group_size: bool`

    各グループが正確に `group_size` 件の結果を返す必要があるかどうかです。デフォルトは `false` です。

- `output_fields: Vec<String>`

    各ヒットに対して返されるスカラーフィールドの名前です。

- `consistency_level: Option<ConsistencyLevel>`

    検索の整合性保証です。未設定の場合はコレクションのデフォルトが使用されます。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `function_chains: Vec<FunctionChain>`

    結合された結果を後処理するために使用する関数チェーンです。`rerank` とは排他的です。関数チェーンを追加するには `add_function_chain()` を使用します。詳細は、[FunctionChain](./Vector-FunctionChain) を参照してください。

- `rls_principal: Option<String>`

    すべてのサブ検索に行レベルセキュリティを適用するために使用するプリンシパル名です。RLS が有効なコレクションに対するリクエストでは、`skip_rls` が設定されていない限り必須です。

- `skip_rls: bool`

    リクエストがすべてのサブ検索で行レベルセキュリティを明示的にバイパスするかどうかです。デフォルトは `false` です。

### SubSearchRequest\{#subsearchrequest}

`sub_requests` の各エントリは、単一のベクトルフィールドに対する1つのベクトル検索を記述します。`SubSearchRequest::builder()` で構築し、そのリストを `HybridSearchRequest::builder().sub_requests(...)` に渡します。

**リクエストフィールド：**

- `vector_field: String`

    検索するベクトルフィールドの名前です。必須です。

- `vectors: SearchVectors`

    フィールドのデータ型に一致する `SearchVectors` enum でラップされたクエリベクトルです（例：`SearchVectors::Float`、`SearchVectors::Sparse`）。必須です。詳細は、[SearchVectors](./Vector-SearchVectors) を参照してください。

- `filter: String`

    検索前にエンティティに適用するスカラーフィルター式です。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    フィルター式から参照されるプレースホルダー値です。プレースホルダー値を追加するには `add_filter_template()` を使用します。詳細は、[FilterTemplateValue](./Vector-FilterTemplateValue) を参照してください。

- `limit: i64`

    このサブ検索で返される最大ヒット数です。デフォルトは `10` です。

- `metric_type: Option<MetricType>`

    ベクトル類似度を測定するためのメトリックタイプです。未設定の場合はインデックスのメトリックにフォールバックします。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `extra_params: HashMap<String, String>`

    IVF インデックスの `nprobe` など、インデックス固有の検索パラメーターです。基盤となるサブ検索 RPC に `search_params` として転送されます。予約済みキー（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）は、リクエストの構築時に拒否されます。型付きセッターで管理されるキーは、変換時に上書きされます。パラメーターを 1 つ追加するには `add_extra_param()` を使用します。

- `radius: Option<f64>`

    範囲検索で `range_filter` と組み合わせて使用する類似度半径です。距離が範囲内にある結果に一致します。

- `range_filter: Option<f64>`

    範囲検索で `radius` と連携して機能する Lower/upper 類似度境界です。

- `timezone: String`

    Timestamptz フィールドをフィルタリングするときに適用されるタイムゾーンです。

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

    クエリベクトルごとに 1 グループとなる、ランク付けされたヒットです。

    - `get_results()` (*&[SingleResult]*) -

        各クエリベクトルに対応するヒットです。

        - `get_ids()` (*&Ids*) -

            1つのクエリベクトルに対するヒットの ID です。詳細は、[Ids](./Vector-Ids) を参照してください。

        - `get_scores()` (*&[f32]*) -

            ヒットの類似度スコアです。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*) -

            ヒットの要素インデックスです（存在する場合）。

        - `get_output_fields()` (*&[FieldData]*) -

            ヒットの出力フィールド値です。詳細は、[FieldData](./Vector-FieldData) を参照してください。

        - `get_output_field_names()` (*&[String]*) -

            出力フィールドの名前です。

        - `get_primary_field_name()` (*&str*) -

            主キーフィールドの名前です。

        - `get_score_field_name()` (*&str*) -

            スコアフィールドの名前です。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*) -

            全文検索のハイライトが要求された場合の、ヒットごとのテキストハイライト結果です。

            - `get_field_name()` (*&str*) -

                ハイライトされたフィールドの名前です。

            - `get_fragments()` (*&[String]*) -

                ハイライトされたテキストのフラグメントです。

            - `get_scores()` (*&[f32]*) -

                フラグメントの関連性スコアです。

        - `len()` (*usize*) -

            1つのクエリベクトルに対するヒット数です。

        - `is_empty()` (*bool*) -

            クエリベクトルに対してヒットが返されなかったかどうかです。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

            存在する場合の、ヒットの指定された出力フィールドの値です。詳細は、[FieldData](./Vector-FieldData) を参照してください。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

            エンティティ行としてのヒットです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

            指定されたインデックスのヒットをエンティティ行として表したものです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

        - `rows()` (*Result&lt;ResultRowIter&gt;*) -

            一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は、[ResultRowIter](./Vector-ResultRowIter) を参照してください。

    - `get_recalls()` (*&[f32]*) -

        クエリベクトルごとの再現率です。

    - `len()` (*usize*) -

        返されるヒットグループ数です。

    - `is_empty()` (*bool*) -

        ヒットが返されなかったかどうかです。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*) -

        各クエリベクトルに関連付けられた結果を反復処理します。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*) -

        検索によって生成される集約バケットです。

        - `get_key()` (*&[BucketKeyEntry]*) -

            グループ化されたフィールドごとに 1 エントリを持つバケットキーです。

            - `get_field_id()` (*i64*) -

                キーが属するフィールドの ID です。

            - `get_field_name()` (*&str*) -

                キーが属するフィールドの名前です。

            - `get_value()` (*&AggregationBucketValue*) -

                バケットキーの値です。詳細は、[AggregationBucketValue](./Vector-AggregationBucketValue) を参照してください。

        - `get_count()` (*i64*) -

            バケット内の行数です。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*) -

            バケットに対して計算されたメトリック値です。詳細は、[AggregationMetricValue](./Vector-AggregationMetricValue) を参照してください。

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

                    フィールドの値です。詳細は、[AggregationHitFieldValue](./Vector-AggregationHitFieldValue) を参照してください。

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

    クエリベクトルごとに 1 グループとなる、ランク付けされたヒットです。

    - `get_results()` (*&[SingleResult]*)

        各クエリベクトルに対応するヒットです。

        - `get_ids()` (*&Ids*)

            1つのクエリベクトルに対するヒットの ID です。詳細は、[Ids](./Vector-Ids) を参照してください。

        - `get_scores()` (*&[f32]*)

            ヒットの類似度スコアです。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*)

            ヒットの要素インデックスです（存在する場合）。

        - `get_output_fields()` (*&[FieldData]*)

            ヒットの出力フィールド値です。詳細は、[FieldData](./Vector-FieldData) を参照してください。

        - `get_output_field_names()` (*&[String]*)

            出力フィールドの名前です。

        - `get_primary_field_name()` (*&str*)

            主キーフィールドの名前です。

        - `get_score_field_name()` (*&str*)

            スコアフィールドの名前です。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*)

            全文検索のハイライトが要求された場合の、ヒットごとのテキストハイライト結果です。

            - `get_field_name()` (*&str*)

                ハイライトされたフィールドの名前です。

            - `get_fragments()` (*&[String]*)

                ハイライトされたテキストのフラグメントです。

            - `get_scores()` (*&[f32]*)

                フラグメントの関連性スコアです。

        - `len()` (*usize*)

            1つのクエリベクトルに対するヒット数です。

        - `is_empty()` (*bool*)

            クエリベクトルに対してヒットが返されなかったかどうかです。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*)

            存在する場合の、ヒットの指定された出力フィールドの値です。詳細は、[FieldData](./Vector-FieldData) を参照してください。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

            エンティティ行としてのヒットです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*)

            指定されたインデックスのヒットをエンティティ行として表したものです。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

        - `rows()` (*Result&lt;ResultRowIter&gt;*)

            一致した行に対する借用イテレーターを返し、列指向の結果データから値を直接読み取ります。詳細は、[ResultRowIter](./Vector-ResultRowIter) を参照してください。

    - `get_recalls()` (*&[f32]*)

        クエリベクトルごとの再現率です。

    - `len()` (*usize*)

        返されるヒットグループ数です。

    - `is_empty()` (*bool*)

        ヒットが返されなかったかどうかです。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*)

        各クエリベクトルに関連付けられた結果を反復処理します。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*)

        検索によって生成される集約バケットです。

        - `get_key()` (*&[BucketKeyEntry]*)

            グループ化されたフィールドごとに 1 エントリを持つバケットキーです。

            - `get_field_id()` (*i64*)

                キーが属するフィールドの ID です。

            - `get_field_name()` (*&str*)

                キーが属するフィールドの名前です。

            - `get_value()` (*&AggregationBucketValue*)

                バケットキーの値です。詳細は、[AggregationBucketValue](./Vector-AggregationBucketValue) を参照してください。

        - `get_count()` (*i64*)

            バケット内の行数です。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*)

            バケットに対して計算されたメトリック値です。詳細は、[AggregationMetricValue](./Vector-AggregationMetricValue) を参照してください。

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

                    フィールドの値です。詳細は、[AggregationHitFieldValue](./Vector-AggregationHitFieldValue) を参照してください。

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
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .metric_type(MetricType::Cosine)
            .build()?,
    ])
    .rerank(RRFRerank::new())
    .limit(5)
    .build()?;
let resp = client.hybrid_search(request).await?;
```
