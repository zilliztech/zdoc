---
title: "search() | Rust"
slug: /rust/rust/Vector-search
sidebar_label: "search()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "搜索向量字段，并为每个查询向量返回按排名排列的命中结果。 | Rust"
type: origin
token: shared-Vector-search
displayed_sidebar: rustSidebar

---

# search()

搜索向量字段，并为每个查询向量返回按排名排列的命中结果。

```rust
pub async fn search(&self, request: SearchRequest) -> Result<SearchResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .output_fields(["id", "title"])
    .limit(5)
    .build()?;
```

**请求字段：**

<NextChannel action="exclude">

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要搜索的 Collection 的名称。必需。

- `ids: Ids`

    其存储向量用作搜索目标的主键。此参数与 `vectors` 互斥；设置后，无需提供查询向量或向量字段。参见 [Ids](./Vector-Ids)。

- `vector_field: String`

    要搜索的向量字段（ANN 字段）的名称。当请求通过 `ids` 以主键 ID 为目标时，无需提供此参数。

- `vectors: SearchVectors`

    查询向量，每个查询对应一个。支持 dense float、binary、float16、bfloat16、sparse、int8、embedded-text 和 struct embedding-list 输入。参见 [SearchVectors](./Vector-SearchVectors)。

- `partition_names: Vec<String>`

    用于限制搜索范围的 Partition 名称；为空时搜索整个 Collection。

- `filter: String`

    在向量搜索之前应用的标量过滤表达式。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    过滤表达式引用的占位符值。使用 `add_filter_template()` 添加一个。参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `output_fields: Vec<String>`

    为每个命中结果返回的标量字段名称。

- `limit: i64`

    每个查询向量返回的命中结果数量。该值默认为 `10`。

- `offset: i64`

    每个查询向量要跳过的前导命中结果数量。该值默认为 `0`。

- `round_decimal: i64`

    返回分数保留的小数位数；`-1` 表示禁用舍入。该值默认为 `-1`。

- `ignore_growing: bool`

    搜索期间是否忽略正在增长的 Segment。该值默认为 `false`。

- `group_by_field: String`

    用于对搜索结果进行分组的标量字段。

- `group_size: i64`

    每组返回的结果数。该值默认为 `1`。

- `strict_group_size: bool`

    每个组是否必须返回恰好 `group_size` 个结果。该值默认为 `false`。

- `radius: Option<f64>`

    范围搜索半径，用于过滤返回的距离。

- `range_filter: Option<f64>`

    与 `radius` 一起使用的距离下界或上界。

- `metric_type: Option<MetricType>`

    用于搜索的距离或相似度度量；未设置时使用服务器默认值。参见 [MetricType](./Management-MetricType)。

- `order_by_fields: Vec<OrderByField>`

    用于对搜索结果进行排序的标量字段。参见 [OrderByField](./Vector-OrderByField)。

- `extra_params: HashMap<String, String>`

    额外的搜索参数，例如 `nprobe` 或 `ef`，会作为 `search_params` 转发到底层搜索 RPC。构建请求时，保留键（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）会被拒绝；由类型化 setter 管理的键会在转换期间被覆盖。使用 `add_extra_param()` 添加一个额外参数。

- `rerank: Option<FunctionScore>`

    单向量搜索的重排配置，通过 `FunctionScore::new()` 和一个或多个基于函数的重排器（例如 [BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank) 或 [ModelRerank](./Function-ModelRerank)）构建。此参数与 `function_chains` 互斥。参见 [FunctionScore](./Vector-FunctionScore)。

- `timezone: String`

    搜索或过滤 Timestamptz 字段时应用的时区。

- `highlighter: Option<Highlighter>`

    全文搜索的文本高亮配置。

    此结构体配置搜索结果的文本高亮。

    ```rust
    pub struct Highlighter
    ```

    **参数：**

    - `highlight_type: HighlightType`

        高亮策略，取值为 `Lexical` 或 `Semantic`。该值默认为 `Lexical`。

    - `params: HashMap<String, String>`

        高亮参数，例如前置标签、后置标签和片段设置。

    **方法：**

    - `new()` - 创建一个使用 SDK 默认值初始化的值。
    - `highlight_type(value)` / `set_highlight_type(value)` / `get_highlight_type()` - 设置或返回高亮类型。
    - `params(value)` / `set_params(value)` / `get_params()` - 设置或返回高亮参数。

    `Highlighter` 还实现了 `From<LexicalHighlighter>` 和 `From<SemanticHighlighter>`，用于将类型化 Highlighter 转换为参数化形式。

- `consistency_level: Option<ConsistencyLevel>`

    搜索的一致性保证；未设置时使用 Collection 的默认值。参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `function_chains: Vec<FunctionChain>`

    用于后处理搜索结果的函数链。此参数与 `rerank` 互斥。使用 `add_function_chain()` 添加一个。参见 [FunctionChain](./Vector-FunctionChain)。

- `search_aggregation: Option<SearchAggregation>`

    搜索的分层 bucket 聚合设置。

    此结构体描述搜索请求中某一层级的分层 bucket 聚合，可递归嵌套。通过 `SearchRequestBuilder::search_aggregation` 将其附加到搜索请求。此参数与 `group_by_field` 互斥；设置后，搜索的 `limit` 将被忽略，顶层 bucket 数量由 `size` 控制。

    ```rust
    pub struct SearchAggregation
    ```

    **参数：**

    - `fields: Vec<String>`

        分组字段。必须至少包含一个字段。

    - `size: i64`

        此层级返回的 bucket 最大数量。必须为正数。

    - `metrics: HashMap<String, MetricSpec>`

        按别名索引的度量聚合。

    - `order: Vec<OrderSpec>`

        应用于此层级 bucket 的排序规则。每个键都是度量别名或特殊键 `_count`/`_key` 之一。

    - `top_hits: Option<TopHitsSpec>`

        此层级每个 bucket 返回的文档快照。

    - `sub_aggregation: Option<Box<SearchAggregation>>`

        嵌套的递归聚合层级。

    **方法：**

    - `new()` - 创建一个使用 SDK 默认值初始化的值。
    - `fields(value)` / `set_fields(value)` / `get_fields()` - 设置或返回分组字段。
    - `add_field(value)` - 追加一个分组字段。
    - `size(value)` / `set_size(value)` / `get_size()` - 设置或返回 bucket 的最大数量。
    - `metrics(value)` / `set_metrics(value)` / `get_metrics()` - 设置或返回度量聚合。
    - `add_metric(alias, value)` - 按别名添加度量聚合。
    - `order(value)` / `set_order(value)` / `get_order()` - 设置或返回排序规则。
    - `add_order(value)` - 追加一条排序规则。
    - `top_hits(value)` / `set_top_hits(value)` / `get_top_hits()` - 设置或返回 top-hits 快照。
    - `sub_aggregation(value)` / `set_sub_aggregation(value)` / `get_sub_aggregation()` - 设置或返回嵌套层级。
    - `validate()` - 验证该聚合是否可以附加到搜索请求。

    **MetricOp**

    - `Avg` - 分组值的平均值。`MetricSpec::new()` 的默认运算符。

    - `Sum` - 分组值之和。

    - `Count` - 每组中保留的候选数量；指定字段时会跳过 `NULL` 值。

    - `Min` - 分组值的最小值。

    - `Max` - 分组值的最大值。

    **AggDirection**

    - `Asc` - 按升序对聚合 bucket 排序。

    - `Desc` - 按降序对聚合 bucket 排序。这是默认方向。

    > `SortDirection` 是 `AggDirection` 的已弃用别名，为兼容 Rust SDK 3.0.0 而保留。

    **MetricSpec**

    对某个字段进行的度量聚合，在 `SearchAggregation` 中按别名索引。

    ```rust
    MetricSpec::new()
        .op(MetricOp::Avg)
        .field_name("price")
    ```

    **方法：**

    - `op(value)` / `set_op(value)` / `get_op()` - 设置或返回 `MetricOp`。
    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回目标字段。

    **OrderSpec**

    应用于某个聚合层级中 bucket 的排序规则。

    ```rust
    OrderSpec::new()
        .key("avg_price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **方法：**

    - `key(value)` / `set_key(value)` / `get_key()` - 设置或返回度量别名、`"_count"` 或 `"_key"`。
    - `direction(value)` / `set_direction(value)` / `get_direction()` - 设置或返回 `AggDirection`。
    - `null_first(value)` / `set_null_first(value)` / `is_null_first()` - 设置或返回 null 值是否排在最前。

    **TopHitsSpec**

    某个聚合层级中每个 bucket 返回的文档快照。

    ```rust
    TopHitsSpec::new()
        .size(3)
        .sort([SortSpec::new().field_name("price").direction(AggDirection::Desc)])
    ```

    **方法：**

    - `size(value)` / `set_size(value)` / `get_size()` - 设置或返回每个 bucket 的 top hits 数量。
    - `sort(values)` / `set_sort(values)` / `get_sort()` - 设置或返回 `SortSpec` 规则。
    - `add_sort(value)` - 追加一条 `SortSpec` 规则。

    **SortSpec**

    一个 top-hits 排序条件。

    ```rust
    SortSpec::new()
        .field_name("price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **方法：**

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回用于排序的字段。
    - `direction(value)` / `set_direction(value)` / `get_direction()` - 设置或返回 `AggDirection`。
    - `null_first(value)` / `set_null_first(value)` / `is_null_first()` - 设置或返回 null 值是否排在最前。

- `rls_principal: Option<String>`

    用于实施行级安全的主体名称。对于发往已启用 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则此参数为必需。

- `skip_rls: bool`

    请求是否显式绕过行级安全。该值默认为 `false`。

</NextChannel>

<NextChannel action="include">

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要搜索的 Collection 的名称。必需。

- `ids: Ids`

    其存储向量用作搜索目标的主键。此参数与 `vectors` 互斥；设置后，无需提供查询向量或向量字段。参见 [Ids](./Vector-Ids)。

- `vector_field: String`

    要搜索的向量字段（ANN 字段）的名称。当请求通过 `ids` 以主键 ID 为目标时，无需提供此参数。

- `vectors: SearchVectors`

    查询向量，每个查询对应一个。支持 dense float、binary、float16、bfloat16、sparse、int8、embedded-text 和 struct embedding-list 输入。参见 [SearchVectors](./Vector-SearchVectors)。

- `partition_names: Vec<String>`

    用于限制搜索范围的 Partition 名称；为空时搜索整个 Collection。

- `filter: String`

    在向量搜索之前应用的标量过滤表达式。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    过滤表达式引用的占位符值。使用 `add_filter_template()` 添加一个。参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `output_fields: Vec<String>`

    为每个命中结果返回的标量字段名称。

- `limit: i64`

    每个查询向量返回的命中结果数量。该值默认为 `10`。

- `offset: i64`

    每个查询向量要跳过的前导命中结果数量。该值默认为 `0`。

- `round_decimal: i64`

    返回分数保留的小数位数；`-1` 表示禁用舍入。该值默认为 `-1`。

- `ignore_growing: bool`

    搜索期间是否忽略正在增长的 Segment。该值默认为 `false`。

- `group_by_field: String`

    用于对搜索结果进行分组的标量字段。

- `group_size: i64`

    每组返回的结果数。该值默认为 `1`。

- `strict_group_size: bool`

    每个组是否必须返回恰好 `group_size` 个结果。该值默认为 `false`。

- `radius: Option<f64>`

    范围搜索半径，用于过滤返回的距离。

- `range_filter: Option<f64>`

    与 `radius` 一起使用的距离下界或上界。

- `metric_type: Option<MetricType>`

    用于搜索的距离或相似度度量；未设置时使用服务器默认值。参见 [MetricType](./Management-MetricType)。

- `order_by_fields: Vec<OrderByField>`

    用于对搜索结果进行排序的标量字段。参见 [OrderByField](./Vector-OrderByField)。

- `extra_params: HashMap<String, String>`

    额外的搜索参数，例如 `nprobe` 或 `ef`，会作为 `search_params` 转发到底层搜索 RPC。构建请求时，保留键（`params`、`topk`、`anns_field`、`metric_type`、`round_decimal`、`order_by_fields`）会被拒绝；由类型化 setter 管理的键会在转换期间被覆盖。使用 `add_extra_param()` 添加一个额外参数。

- `rerank: Option<FunctionScore>`

    单向量搜索的重排配置，通过 `FunctionScore::new()` 和一个或多个基于函数的重排器（例如 [BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank) 或 [ModelRerank](./Function-ModelRerank)）构建。此参数与 `function_chains` 互斥。参见 [FunctionScore](./Vector-FunctionScore)。

- `timezone: String`

    搜索或过滤 Timestamptz 字段时应用的时区。

- `highlighter: Option<Highlighter>`

    全文搜索的文本高亮配置。

    此结构体配置搜索结果的文本高亮。

    ```rust
    pub struct Highlighter
    ```

    **参数：**

    - `highlight_type: HighlightType`

        高亮策略，取值为 `Lexical` 或 `Semantic`。该值默认为 `Lexical`。

    - `params: HashMap<String, String>`

        高亮参数，例如前置标签、后置标签和片段设置。

    **方法：**

    - `new()`

        创建一个使用 SDK 默认值初始化的值。

    - `highlight_type(value)` / `set_highlight_type(value)` / `get_highlight_type()`

        设置或返回高亮类型。

    - `params(value)` / `set_params(value)` / `get_params()`

        设置或返回高亮参数。

    `Highlighter` 还实现了 `From<LexicalHighlighter>` 和 `From<SemanticHighlighter>`，用于将类型化 Highlighter 转换为参数化形式。

- `consistency_level: Option<ConsistencyLevel>`

    搜索的一致性保证；未设置时使用 Collection 的默认值。参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `function_chains: Vec<FunctionChain>`

    用于后处理搜索结果的函数链。此参数与 `rerank` 互斥。使用 `add_function_chain()` 添加一个。参见 [FunctionChain](./Vector-FunctionChain)。

- `search_aggregation: Option<SearchAggregation>`

    搜索的分层 bucket 聚合设置。

    此结构体描述搜索请求中某一层级的分层 bucket 聚合，可递归嵌套。通过 `SearchRequestBuilder::search_aggregation` 将其附加到搜索请求。此参数与 `group_by_field` 互斥；设置后，搜索的 `limit` 将被忽略，顶层 bucket 数量由 `size` 控制。

    ```rust
    pub struct SearchAggregation
    ```

    **参数：**

    - `fields: Vec<String>`

        分组字段。必须至少包含一个字段。

    - `size: i64`

        此层级返回的 bucket 最大数量。必须为正数。

    - `metrics: HashMap<String, MetricSpec>`

        按别名索引的度量聚合。

    - `order: Vec<OrderSpec>`

        应用于此层级 bucket 的排序规则。每个键都是度量别名或特殊键 `_count`/`_key` 之一。

    - `top_hits: Option<TopHitsSpec>`

        此层级每个 bucket 返回的文档快照。

    - `sub_aggregation: Option<Box<SearchAggregation>>`

        嵌套的递归聚合层级。

    **方法：**

    - `new()`

        创建一个使用 SDK 默认值初始化的值。

    - `fields(value)` / `set_fields(value)` / `get_fields()`

        设置或返回分组字段。

    - `add_field(value)`

        追加一个分组字段。

    - `size(value)` / `set_size(value)` / `get_size()`

        设置或返回 bucket 的最大数量。

    - `metrics(value)` / `set_metrics(value)` / `get_metrics()`

        设置或返回度量聚合。

    - `add_metric(alias, value)`

        按别名添加度量聚合。

    - `order(value)` / `set_order(value)` / `get_order()`

        设置或返回排序规则。

    - `add_order(value)`

        追加一条排序规则。

    - `top_hits(value)` / `set_top_hits(value)` / `get_top_hits()`

        设置或返回 top-hits 快照。

    - `sub_aggregation(value)` / `set_sub_aggregation(value)` / `get_sub_aggregation()`

        设置或返回嵌套层级。

    - `validate()`

        验证该聚合是否可以附加到搜索请求。

    **MetricOp**

    - `Avg`

        分组值的平均值。`MetricSpec::new()` 的默认运算符。

    - `Sum`

        分组值之和。

    - `Count`

        每组中保留的候选数量；指定字段时会跳过 `NULL` 值。

    - `Min`

        分组值的最小值。

    - `Max`

        分组值的最大值。

    **AggDirection**

    - `Asc`

        按升序对聚合 bucket 排序。

    - `Desc`

        按降序对聚合 bucket 排序。这是默认方向。

    > `SortDirection` 是 `AggDirection` 的已弃用别名，为兼容 Rust SDK 3.0.0 而保留。

    **MetricSpec**

    对某个字段进行的度量聚合，在 `SearchAggregation` 中按别名索引。

    ```rust
    MetricSpec::new()
        .op(MetricOp::Avg)
        .field_name("price")
    ```

    **方法：**

    - `op(value)` / `set_op(value)` / `get_op()`

        设置或返回 `MetricOp`。

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        设置或返回目标字段。

    **OrderSpec**

    应用于某个聚合层级中 bucket 的排序规则。

    ```rust
    OrderSpec::new()
        .key("avg_price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **方法：**

    - `key(value)` / `set_key(value)` / `get_key()`

        设置或返回度量别名、`"_count"` 或 `"_key"`。

    - `direction(value)` / `set_direction(value)` / `get_direction()`

        设置或返回 `AggDirection`。

    - `null_first(value)` / `set_null_first(value)` / `is_null_first()`

        设置或返回 null 值是否排在最前。

    **TopHitsSpec**

    某个聚合层级中每个 bucket 返回的文档快照。

    ```rust
    TopHitsSpec::new()
        .size(3)
        .sort([SortSpec::new().field_name("price").direction(AggDirection::Desc)])
    ```

    **方法：**

    - `size(value)` / `set_size(value)` / `get_size()`

        设置或返回每个 bucket 的 top hits 数量。

    - `sort(values)` / `set_sort(values)` / `get_sort()`

        设置或返回 `SortSpec` 规则。

    - `add_sort(value)`

        追加一条 `SortSpec` 规则。

    **SortSpec**

    一个 top-hits 排序条件。

    ```rust
    SortSpec::new()
        .field_name("price")
        .direction(AggDirection::Desc)
        .null_first(false)
    ```

    **方法：**

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        设置或返回用于排序的字段。

    - `direction(value)` / `set_direction(value)` / `get_direction()`

        设置或返回 `AggDirection`。

    - `null_first(value)` / `set_null_first(value)` / `is_null_first()`

        设置或返回 null 值是否排在最前。

- `rls_principal: Option<String>`

    用于实施行级安全的主体名称。对于发往已启用 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则此参数为必需。

- `skip_rls: bool`

    请求是否显式绕过行级安全。该值默认为 `false`。

</NextChannel>

**返回类型：**

*Result\<SearchResponse\>*

**返回：**

一个 **SearchResponse**，包含每个查询向量的按排名排列的命中结果。如果操作失败，则返回 `Error`。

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

- `results()` (*&SearchResults*) -

    按排名排列的命中结果，每个查询向量对应一组。

    - `get_results()` (*&[SingleResult]*) -

        命中结果，每个查询向量对应一个。

        - `get_ids()` (*&Ids*) -

            一个查询向量的命中结果 ID。参见 [Ids](./Vector-Ids)。

        - `get_scores()` (*&[f32]*) -

            命中结果的相似度分数。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*) -

            命中结果的元素索引（若存在）。

        - `get_output_fields()` (*&[FieldData]*) -

            命中结果的输出字段值。参见 [FieldData](./Vector-FieldData)。

        - `get_output_field_names()` (*&[String]*) -

            输出字段的名称。

        - `get_primary_field_name()` (*&str*) -

            主键字段的名称。

        - `get_score_field_name()` (*&str*) -

            分数字段的名称。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*) -

            每个命中结果的文本高亮结果，在请求全文搜索高亮时存在。

            - `get_field_name()` (*&str*) -

                高亮字段的名称。

            - `get_fragments()` (*&[String]*) -

                高亮文本片段。

            - `get_scores()` (*&[f32]*) -

                片段的相关性分数。

        - `len()` (*usize*) -

            一个查询向量的命中结果数量。

        - `is_empty()` (*bool*) -

            该查询向量是否未返回任何命中结果。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

            命中的指定输出字段值（若存在）。参见 [FieldData](./Vector-FieldData)。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

            以 Entity 行形式返回的命中结果。参见 [EntityRow](./Vector-EntityRow)。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

            给定索引处的命中结果，以 Entity 行形式返回。参见 [EntityRow](./Vector-EntityRow)。

        - `rows()` (*Result&lt;ResultRowIter&gt;*) -

            返回匹配行的借用迭代器，直接读取面向列的结果数据中的值。参见 [ResultRowIter](./Vector-ResultRowIter)。

    - `get_recalls()` (*&[f32]*) -

        每个查询向量的召回率。

    - `len()` (*usize*) -

        返回的命中组数量。

    - `is_empty()` (*bool*) -

        是否未返回任何命中结果。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*) -

        遍历与每个查询向量关联的结果。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*) -

        搜索生成的聚合 bucket。

        - `get_key()` (*&[BucketKeyEntry]*) -

            bucket 键，每个分组字段对应一项。

            - `get_field_id()` (*i64*) -

                该键所属字段的 ID。

            - `get_field_name()` (*&str*) -

                该键所属字段的名称。

            - `get_value()` (*&AggregationBucketValue*) -

                bucket 键的值。参见 [AggregationBucketValue](./Vector-AggregationBucketValue)。

        - `get_count()` (*i64*) -

            bucket 中的行数。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*) -

            为 bucket 计算的度量值。参见 [AggregationMetricValue](./Vector-AggregationMetricValue)。

        - `get_hits()` (*&[AggregationHit]*) -

            bucket 的代表性命中结果。

            - `get_pk()` (*Option&lt;&AggregationHitPk&gt;*) -

                代表性命中结果的主键。

            - `get_score()` (*f32*) -

                代表性命中结果的分数。

            - `get_fields()` (*&[AggregationHitField]*) -

                代表性命中结果的字段值。

                - `get_field_id()` (*i64*) -

                    字段的 ID。

                - `get_field_name()` (*&str*) -

                    字段的名称。

                - `get_value()` (*&AggregationHitFieldValue*) -

                    字段的值。参见 [AggregationHitFieldValue](./Vector-AggregationHitFieldValue)。

        - `get_sub_groups()` (*&[AggregationBucket]*) -

            bucket 的嵌套子 bucket。

- `session_timestamp()` (*u64*) -

    搜索的会话时间戳。

- `cost()` (*i64*) -

    服务器报告的执行开销。

- `scanned_remote_bytes()` (*i64*) -

    从远程存储扫描的字节数。

- `scanned_total_bytes()` (*i64*) -

    扫描的总字节数。

- `cache_hit_ratio()` (*f32*) -

    由缓存提供的扫描字节数占比。

</NextChannel>

<NextChannel action="include">

- `results()` (*&SearchResults*)

    按排名排列的命中结果，每个查询向量对应一组。

    - `get_results()` (*&[SingleResult]*)

        命中结果，每个查询向量对应一个。

        - `get_ids()` (*&Ids*)

            一个查询向量的命中结果 ID。参见 [Ids](./Vector-Ids)。

        - `get_scores()` (*&[f32]*)

            命中结果的相似度分数。

        - `get_element_indices()` (*Option&lt;&[i64]&gt;*)

            命中结果的元素索引（若存在）。

        - `get_output_fields()` (*&[FieldData]*)

            命中结果的输出字段值。参见 [FieldData](./Vector-FieldData)。

        - `get_output_field_names()` (*&[String]*)

            输出字段的名称。

        - `get_primary_field_name()` (*&str*)

            主键字段的名称。

        - `get_score_field_name()` (*&str*)

            分数字段的名称。

        - `get_highlight_results()` (*&[HashMap&lt;String, HighlightResult&gt;]*)

            每个命中结果的文本高亮结果，在请求全文搜索高亮时存在。

            - `get_field_name()` (*&str*)

                高亮字段的名称。

            - `get_fragments()` (*&[String]*)

                高亮文本片段。

            - `get_scores()` (*&[f32]*)

                片段的相关性分数。

        - `len()` (*usize*)

            一个查询向量的命中结果数量。

        - `is_empty()` (*bool*)

            该查询向量是否未返回任何命中结果。

        - `get_output_field()` (*Option&lt;&FieldData&gt;*)

            命中的指定输出字段值（若存在）。参见 [FieldData](./Vector-FieldData)。

        - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

            以 Entity 行形式返回的命中结果。参见 [EntityRow](./Vector-EntityRow)。

        - `get_output_row()` (*Result&lt;EntityRow&gt;*)

            给定索引处的命中结果，以 Entity 行形式返回。参见 [EntityRow](./Vector-EntityRow)。

        - `rows()` (*Result&lt;ResultRowIter&gt;*)

            返回匹配行的借用迭代器，直接读取面向列的结果数据中的值。参见 [ResultRowIter](./Vector-ResultRowIter)。

    - `get_recalls()` (*&[f32]*)

        每个查询向量的召回率。

    - `len()` (*usize*)

        返回的命中组数量。

    - `is_empty()` (*bool*)

        是否未返回任何命中结果。

    - `iter()` (*std::slice::Iter&lt;SingleResult&gt;*)

        遍历与每个查询向量关联的结果。

    - `get_agg_buckets()` (*&[Vec&lt;AggregationBucket&gt;]*)

        搜索生成的聚合 bucket。

        - `get_key()` (*&[BucketKeyEntry]*)

            bucket 键，每个分组字段对应一项。

            - `get_field_id()` (*i64*)

                该键所属字段的 ID。

            - `get_field_name()` (*&str*)

                该键所属字段的名称。

            - `get_value()` (*&AggregationBucketValue*)

                bucket 键的值。参见 [AggregationBucketValue](./Vector-AggregationBucketValue)。

        - `get_count()` (*i64*)

            bucket 中的行数。

        - `get_metrics()` (*&HashMap&lt;String, AggregationMetricValue&gt;*)

            为 bucket 计算的度量值。参见 [AggregationMetricValue](./Vector-AggregationMetricValue)。

        - `get_hits()` (*&[AggregationHit]*)

            bucket 的代表性命中结果。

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

                    字段的值。参见 [AggregationHitFieldValue](./Vector-AggregationHitFieldValue)。

        - `get_sub_groups()` (*&[AggregationBucket]*)

            bucket 的嵌套子 bucket。

- `session_timestamp()` (*u64*)

    搜索的会话时间戳。

- `cost()` (*i64*)

    服务器报告的执行开销。

- `scanned_remote_bytes()` (*i64*)

    从远程存储扫描的字节数。

- `scanned_total_bytes()` (*i64*)

    扫描的总字节数。

- `cache_hit_ratio()` (*f32*)

    由缓存提供的扫描字节数占比。

</NextChannel>

## 示例\{#example}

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
