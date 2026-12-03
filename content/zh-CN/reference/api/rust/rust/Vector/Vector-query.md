---
title: "query() | Rust"
slug: /rust/rust/Vector-query
sidebar_label: "query()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "使用标量过滤条件查询 Collection，并返回匹配的 Entity。 | Rust"
type: origin
token: shared-Vector-query
displayed_sidebar: rustSidebar

---

# query()

使用标量过滤条件查询 Collection，并返回匹配的 Entity。

```rust
pub async fn query(&self, request: QueryRequest) -> Result<QueryResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = QueryRequest::builder()
    .collection_name("books")
    .filter("id > 0")
    .output_fields(["genre", "count(*)"])
    .group_by_fields(["genre"])
    .limit(10)
    .build()?;
```

**请求字段：**

<NextChannel action="exclude">

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要查询的 Collection 名称。必填。

- `partition_names: Vec<String>`

    用于限制查询范围的 Partition 名称；为空时查询整个 Collection。

- `ids: Ids`

    要检索的 Entity 的主键值。与 `filter` 互斥。请参见 [Ids](./Vector-Ids)。

- `filter: String`

    用于选择 Entity 的标量过滤表达式。与 `ids` 互斥。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    过滤表达式引用的占位符值。使用 `add_filter_template()` 添加一个占位符值。请参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `output_fields: Vec<String>`

    每行返回的字段名称。

- `limit: Option<i64>`

    要返回的最大行数。`None` 返回所有匹配行。

- `offset: Option<i64>`

    要跳过的开头行数。对于 `element_filter` 查询，offset 统计的是匹配元素的数量（服务器和查询迭代器的 seek 操作都会跳过匹配元素，与 pymilvus 的行为一致）；否则统计的是行数。

- `ignore_growing: bool`

    查询期间是否忽略 growing Segment。默认为 `false`。

- `timezone: String`

    查询或过滤 Timestamptz 字段时应用的时区。

- `consistency_level: Option<ConsistencyLevel>`

    查询的一致性保证；未设置时使用 Collection 的默认值。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `order_by_fields: Vec<OrderByField>`

    用于对查询结果排序的标量字段。请参见 [OrderByField](./Vector-OrderByField)。

- `extra_params: HashMap<String, String>`

    附加查询参数。

- `group_by_fields: Vec<String>`

    用于对聚合结果进行分组的标量字段。将其与 `output_fields` 中的 `count(*)` 或 `sum(field)` 等聚合表达式结合使用；服务器会为每个组返回一行。使用 `add_group_by_field()` 添加一个字段。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。对于针对启用了 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则为必填项。

- `skip_rls: bool`

    请求是否显式绕过行级安全。默认为 `false`。

</NextChannel>

<NextChannel action="include">

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要查询的 Collection 名称。必填。

- `partition_names: Vec<String>`

    用于限制查询范围的 Partition 名称；为空时查询整个 Collection。

- `ids: Ids`

    要检索的 Entity 的主键值。与 `filter` 互斥。请参见 [Ids](./Vector-Ids)。

- `filter: String`

    用于选择 Entity 的标量过滤表达式。与 `ids` 互斥。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    过滤表达式引用的占位符值。使用 `add_filter_template()` 添加一个占位符值。请参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `output_fields: Vec<String>`

    每行返回的字段名称。

- `limit: Option<i64>`

    要返回的最大行数。`None` 返回所有匹配行。

- `offset: Option<i64>`

    要跳过的开头行数。对于 `element_filter` 查询，offset 统计的是匹配元素的数量（服务器和查询迭代器的 seek 操作都会跳过匹配元素，与 pymilvus 的行为一致）；否则统计的是行数。

- `ignore_growing: bool`

    查询期间是否忽略 growing Segment。默认为 `false`。

- `timezone: String`

    查询或过滤 Timestamptz 字段时应用的时区。

- `consistency_level: Option<ConsistencyLevel>`

    查询的一致性保证；未设置时使用 Collection 的默认值。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `order_by_fields: Vec<OrderByField>`

    用于对查询结果排序的标量字段。请参见 [OrderByField](./Vector-OrderByField)。

- `extra_params: HashMap<String, String>`

    附加查询参数，会作为 `query_params` 转发到底层查询 RPC，且不进行验证。对于同一个键，通过类型化 setter（`limit`、`offset`、`ignore_growing`、`timezone`、`order_by_fields`、`group_by_fields`）配置的值优先。使用 `add_extra_param()` 添加一个附加查询参数。

- `group_by_fields: Vec<String>`

    用于对聚合结果进行分组的标量字段。将其与 `output_fields` 中的 `count(*)` 或 `sum(field)` 等聚合表达式结合使用；服务器会为每个组返回一行。使用 `add_group_by_field()` 添加一个字段。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。对于针对启用了 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则为必填项。

- `skip_rls: bool`

    请求是否显式绕过行级安全。默认为 `false`。

</NextChannel>

**返回类型：**

*Result\<QueryResponse\>*

**返回：**

包含查询所匹配行的 **QueryResponse**。如果操作失败，则返回 `Error`。

```rust
QueryResponse
    results() // -> &QueryResults
    session_timestamp() // -> u64
    cost() // -> i64
    scanned_remote_bytes() // -> i64
    scanned_total_bytes() // -> i64
    cache_hit_ratio() // -> f32
```

**方法：**

- `results()` （*&QueryResults*） -

    查询所匹配的行。

    - `get_output_fields()` （*&[FieldData]*） -

        返回行的输出字段值。请参见 [FieldData](./Vector-FieldData)。

    - `get_output_field_names()` （*&[String]*） -

        输出字段的名称。

    - `get_output_field()` （*Option&lt;&FieldData&gt;*） -

        返回行的指定输出字段值（如果存在）。请参见 [FieldData](./Vector-FieldData)。

    - `get_row_count()` （*u64*） -

        返回的行数。此值统计的是支撑列式字段数据的 Entity 行。如果结果来自 `element_filter` 查询，行实体化器则会为每个匹配元素生成一行；请使用 `get_element_row_count()` 统计这些行所对应的匹配元素数量。

    - `get_element_row_count()` （*u64*） -

        行实体化器生成的行数。对于 `element_filter` 结果，此值是匹配元素的数量（每个 Entity 可能匹配多个元素）；否则等于 `get_row_count()`。

    - `get_element_indices()` （*&[Vec&lt;i64&gt;]*） -

        匹配行的元素索引；使用 `element_filter` 迭代器时，每个 Entity 对应一个内部列表。

    - `is_empty()` （*bool*） -

        是否未返回任何行。

    - `get_output_rows()` （*Result&lt;Vec&lt;EntityRow&gt;&gt;*） -

        以 Entity 值的形式返回的行。请参见 [EntityRow](./Vector-EntityRow)。

    - `get_output_row()` （*Result&lt;EntityRow&gt;*） -

        指定索引处的行，以 Entity 值的形式表示。请参见 [EntityRow](./Vector-EntityRow)。

    - `rows()` （*Result&lt;ResultRowIter&gt;*） -

        返回匹配行的借用迭代器，直接从面向列的结果数据中读取值。请参见 [ResultRowIter](./Vector-ResultRowIter)。

- `session_timestamp()` （*u64*） -

    查询的会话时间戳。

- `cost()` （*i64*） -

    服务器报告的执行成本。

- `scanned_remote_bytes()` （*i64*） -

    远程扫描的字节数。

- `scanned_total_bytes()` （*i64*） -

    扫描的总字节数。

- `cache_hit_ratio()` （*f32*） -

    从缓存提供的已扫描字节所占比例。

## 示例\{#example}

```rust
let request = QueryRequest::builder()
    .collection_name("books")
    .filter("id > 0")
    .output_fields(["id", "title"])
    .limit(10)
    .build()?;
let resp = client.query(request).await?;
```
