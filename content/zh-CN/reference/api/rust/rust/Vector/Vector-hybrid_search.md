---
title: "hybrid_search() | Rust"
slug: /rust/rust/Vector-hybrid_search
sidebar_label: "hybrid_search()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "执行多个向量搜索，并使用重排序策略或函数链合并它们。 | Rust"
type: origin
token: shared-Vector-hybrid_search
displayed_sidebar: rustSidebar

---

# hybrid_search()

执行多个向量搜索，并使用重排序策略或函数链合并它们。

```rust
pub async fn hybrid_search(&self, request: HybridSearchRequest) -> Result<SearchResponse>
```

## 请求语法\{#request-syntax}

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

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要搜索的 Collection 名称。必需。

- `partition_names: Vec<String>`

    用于限制搜索范围的 Partition 名称。

- `sub_requests: Vec<SubSearchRequest>`

    子向量搜索，每个子搜索都有各自的向量字段、查询向量、过滤条件和度量。至少需要一个子搜索。

- `rerank: Option<Function>`

    应用于合并结果的重排序策略。使用 `RRFRerank::new()` 或 `WeightedRerank::new()`。请参见 [RRFRerank](./Function-RRFRerank)、[WeightedRerank](./Function-WeightedRerank) 和 [Function](./Function-Function)。

- `limit: i64`

    重排序后返回的最终命中数。该值默认为 `10`。

- `offset: i64`

    要跳过的前导命中数。该值默认为 `0`。

- `round_decimal: i64`

    返回分数的小数位数；`-1` 表示禁用舍入。该值默认为 `-1`。

- `ignore_growing: bool`

    搜索期间是否忽略正在增长的 Segment。该值默认为 `false`。

- `extra_params: HashMap<String, String>`

    其他重排序参数，会作为 `rank_params` 转发到底层 hybrid-search RPC。构建请求时，保留键（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）会被拒绝；由类型化 setter 管理的键会在转换过程中被覆盖。使用 `add_extra_param()` 添加一个参数。

- `group_by_field: String`

    用于对合并结果分组的标量字段。

- `group_size: i64`

    每组返回的结果数。该值默认为 `1`。

- `strict_group_size: bool`

    每个组是否必须正好返回 `group_size` 个结果。该值默认为 `false`。

- `output_fields: Vec<String>`

    为每个命中返回的标量字段名称。

- `consistency_level: Option<ConsistencyLevel>`

    搜索的一致性保证；未设置时使用 Collection 的默认值。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `function_chains: Vec<FunctionChain>`

    用于对合并结果进行后处理的函数链。此参数与 `rerank` 互斥。使用 `add_function_chain()` 添加一个函数链。请参见 [FunctionChain](./Vector-FunctionChain)。

- `rls_principal: Option<String>`

    用于对每个子搜索强制执行行级安全的主体名称。除非设置了 `skip_rls`，否则对启用了 RLS 的 Collection 发起请求时必须提供此参数。

- `skip_rls: bool`

    请求是否显式绕过每个子搜索的行级安全。该值默认为 `false`。

### SubSearchRequest\{#subsearchrequest}

`sub_requests` 中的每一项描述针对单个向量字段的一次向量搜索。使用 `SubSearchRequest::builder()` 构建它，并将该列表传递给 `HybridSearchRequest::builder().sub_requests(...)`。

**请求字段：**

- `vector_field: String`

    要搜索的向量字段名称。必需。

- `vectors: SearchVectors`

    查询向量，封装在与字段数据类型匹配的 `SearchVectors` 枚举中（例如 `SearchVectors::Float`、`SearchVectors::Sparse`）。必需。请参见 [SearchVectors](./Vector-SearchVectors)。

- `filter: String`

    搜索前应用于 Entity 的标量过滤表达式。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    过滤表达式引用的占位符值。使用 `add_filter_template()` 添加一个占位符。请参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `limit: i64`

    此子搜索返回的最大命中数。该值默认为 `10`。

- `metric_type: Option<MetricType>`

    用于度量向量相似度的度量类型；未设置时回退到索引的度量类型。请参见 [MetricType](./Management-MetricType)。

- `extra_params: HashMap<String, String>`

    特定于索引的搜索参数，例如 IVF 索引的 `nprobe`，会作为 `search_params` 转发到底层子搜索 RPC。构建请求时，保留键（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）会被拒绝；由类型化 setter 管理的键会在转换过程中被覆盖。使用 `add_extra_param()` 添加一个参数。

- `radius: Option<f64>`

    与 `range_filter` 一起用于范围搜索的相似度半径；匹配距离在该范围内的结果。

- `range_filter: Option<f64>`

    用于范围搜索的相似度下限/upper 上限，与 `radius` 一起使用。

- `timezone: String`

    在 Timestamptz 字段上进行过滤时应用的时区。

**返回类型：**

*Result\<SearchResponse\>*

**返回：**

一个 **SearchResponse**，包含每个查询向量的排序命中结果。如果操作失败，则返回 `Error`。

```rust
SearchResponse
    results() // -> &SearchResults
    session_timestamp() // -> u64
    cost() // -> i64
    scanned_remote_bytes() // -> i64
    scanned_total_bytes() // -> i64
    cache_hit_ratio() // -> f32
```

**方法：**

<NextChannel action="exclude">

- `results()` （*&SearchResults*） -

    排序后的命中结果，每个查询向量对应一组。

    - `get_results()` （*&[SingleResult]*） -

        命中结果，每个查询向量对应一个。

        - `get_ids()` （*&Ids*） -

            一个查询向量的命中结果 ID。请参见 [Ids](./Vector-Ids)。

        - `get_scores()` （*&[f32]*） -

            命中结果的相似度分数。

        - `get_element_indices()` （*Option&lt;&[i64]&gt;*） -

            命中结果的元素索引（如果存在）。

        - `get_output_fields()` （*&[FieldData]*） -

            命中结果的输出字段值。请参见 [FieldData](./Vector-FieldData)。

        - `get_output_field_names()` （*&[String]*） -

            输出字段的名称。

        - `get_primary_field_name()` （*&str*） -

            主键字段的名称。

        - `get_score_field_name()` （*&str*） -

            分数字段的名称。

        - `get_highlight_results()` （*&[HashMap&lt;String, HighlightResult&gt;]*） -

            每个命中结果的文本高亮结果（当请求全文搜索高亮时）。

            - `get_field_name()` （*&str*） -

                高亮字段的名称。

            - `get_fragments()` （*&[String]*） -

                高亮的文本片段。

            - `get_scores()` （*&[f32]*） -

                片段的相关性分数。

        - `len()` （*usize*） -

            一个查询向量的命中数。

        - `is_empty()` （*bool*） -

            该查询向量是否未返回任何命中结果。

        - `get_output_field()` （*Option&lt;&FieldData&gt;*） -

            命中结果指定输出字段的值（如果存在）。请参见 [FieldData](./Vector-FieldData)。

        - `get_output_rows()` （*Result&lt;Vec&lt;EntityRow&gt;&gt;*） -

            作为 Entity 行返回的命中结果。请参见 [EntityRow](./Vector-EntityRow)。

        - `get_output_row()` （*Result&lt;EntityRow&gt;*） -

            给定索引处的命中结果，以 Entity 行的形式返回。请参见 [EntityRow](./Vector-EntityRow)。

        - `rows()` （*Result&lt;ResultRowIter&gt;*） -

            返回匹配行的借用迭代器，直接从面向列的结果数据中读取值。请参见 [ResultRowIter](./Vector-ResultRowIter)。

    - `get_recalls()` （*&[f32]*） -

        每个查询向量的召回率。

    - `len()` （*usize*） -

        返回的命中组数。

    - `is_empty()` （*bool*） -

        是否未返回任何命中结果。

    - `iter()` （*std::slice::Iter&lt;SingleResult&gt;*） -

        遍历与每个查询向量关联的结果。

    - `get_agg_buckets()` （*&[Vec&lt;AggregationBucket&gt;]*） -

        搜索生成的聚合桶。

        - `get_key()` （*&[BucketKeyEntry]*） -

            桶键，每个分组字段对应一项。

            - `get_field_id()` （*i64*） -

                该键所属字段的 ID。

            - `get_field_name()` （*&str*） -

                该键所属字段的名称。

            - `get_value()` （*&AggregationBucketValue*） -

                桶键的值。请参见 [AggregationBucketValue](./Vector-AggregationBucketValue)。

        - `get_count()` （*i64*） -

            桶中的行数。

        - `get_metrics()` （*&HashMap&lt;String, AggregationMetricValue&gt;*） -

            为桶计算的度量值。请参见 [AggregationMetricValue](./Vector-AggregationMetricValue)。

        - `get_hits()` （*&[AggregationHit]*） -

            桶的代表性命中结果。

            - `get_pk()` （*Option&lt;&AggregationHitPk&gt;*） -

                代表性命中结果的主键。

            - `get_score()` （*f32*） -

                代表性命中结果的分数。

            - `get_fields()` （*&[AggregationHitField]*） -

                代表性命中结果的字段值。

                - `get_field_id()` （*i64*） -

                    字段的 ID。

                - `get_field_name()` （*&str*） -

                    字段的名称。

                - `get_value()` （*&AggregationHitFieldValue*） -

                    字段的值。请参见 [AggregationHitFieldValue](./Vector-AggregationHitFieldValue)。

        - `get_sub_groups()` （*&[AggregationBucket]*） -

            桶的嵌套子桶。

- `session_timestamp()` （*u64*） -

    搜索的会话时间戳。

- `cost()` （*i64*） -

    服务器报告的执行成本。

- `scanned_remote_bytes()` （*i64*） -

    从远程存储扫描的字节数。

- `scanned_total_bytes()` （*i64*） -

    扫描的总字节数。

- `cache_hit_ratio()` （*f32*） -

    从缓存提供的已扫描字节数占比。

</NextChannel>

<NextChannel action="include">

- `results()` (*&SearchResults*)

    排序后的命中结果，每个查询向量对应一组。

    - `get_results()` (*&[SingleResult]*)

        命中结果，每个查询向量对应一个。

        - `get_ids()` (*&Ids*)

            一个查询向量的命中结果 ID。请参见 [Ids](./Vector-Ids)。

        - `get_scores()` (*&[f32]*)

            命中结果的相似度分数。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*)

            命中结果的元素索引（如果存在）。

        - `get_output_fields()` (*&[FieldData]*)

            命中结果的输出字段值。请参见 [FieldData](./Vector-FieldData)。

        - `get_output_field_names()` (*&[String]*)

            输出字段的名称。

        - `get_primary_field_name()` (*&str*)

            主键字段的名称。

        - `get_score_field_name()` (*&str*)

            分数字段的名称。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*)

            每个命中结果的文本高亮结果（当请求全文搜索高亮时）。

            - `get_field_name()` (*&str*)

                高亮字段的名称。

            - `get_fragments()` (*&[String]*)

                高亮的文本片段。

            - `get_scores()` (*&[f32]*)

                片段的相关性分数。

        - `len()` (*usize*)

            一个查询向量的命中数。

        - `is_empty()` (*bool*)

            该查询向量是否未返回任何命中结果。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*)

            命中结果指定输出字段的值（如果存在）。请参见 [FieldData](./Vector-FieldData)。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

            作为 Entity 行返回的命中结果。请参见 [EntityRow](./Vector-EntityRow)。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*)

            给定索引处的命中结果，以 Entity 行的形式返回。请参见 [EntityRow](./Vector-EntityRow)。

        - `rows()` (*Result&lt;ResultRowIter&gt;*)

            返回匹配行的借用迭代器，直接从面向列的结果数据中读取值。请参见 [ResultRowIter](./Vector-ResultRowIter)。

    - `get_recalls()` (*&[f32]*)

        每个查询向量的召回率。

    - `len()` (*usize*)

        返回的命中组数。

    - `is_empty()` (*bool*)

        是否未返回任何命中结果。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*)

        遍历与每个查询向量关联的结果。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*)

        搜索生成的聚合桶。

        - `get_key()` (*&[BucketKeyEntry]*)

            桶键，每个分组字段对应一项。

            - `get_field_id()` (*i64*)

                该键所属字段的 ID。

            - `get_field_name()` (*&str*)

                该键所属字段的名称。

            - `get_value()` (*&AggregationBucketValue*)

                桶键的值。请参见 [AggregationBucketValue](./Vector-AggregationBucketValue)。

        - `get_count()` (*i64*)

            桶中的行数。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*)

            为桶计算的度量值。请参见 [AggregationMetricValue](./Vector-AggregationMetricValue)。

        - `get_hits()` (*&[AggregationHit]*)

            桶的代表性命中结果。

            - `get_pk()` (*Option&lt;&AggregationHitPk&gt;*)

                代表性命中结果的主键。

            - `get_score()` (*f32*)

                代表性命中结果的分数。

            - `get_fields()` (*&[AggregationHitField]*)

                代表性命中结果的字段值。

                - `get_field_id()` (*i64*)

                    字段的 ID。

                - `get_field_name()` (*&str*)

                    字段的名称。

                - `get_value()` (*&AggregationHitFieldValue*)

                    字段的值。请参见 [AggregationHitFieldValue](./Vector-AggregationHitFieldValue)。

        - `get_sub_groups()` (*&[AggregationBucket]*)

            桶的嵌套子桶。

- `session_timestamp()` (*u64*)

    搜索的会话时间戳。

- `cost()` (*i64*)

    服务器报告的执行成本。

- `scanned_remote_bytes()` (*i64*)

    从远程存储扫描的字节数。

- `scanned_total_bytes()` (*i64*)

    扫描的总字节数。

- `cache_hit_ratio()` (*f32*)

    从缓存提供的已扫描字节数占比。

</NextChannel>

## 示例\{#example}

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
