---
title: "get() | Rust"
slug: /rust/rust/Vector-get
sidebar_label: "get()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "按主键值检索 Entity。 | Rust"
type: origin
token: shared-Vector-get
displayed_sidebar: rustSidebar

---

# get()

按主键值检索 Entity。

```rust
pub async fn get(&self, request: GetRequest) -> Result<GetResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要从中读取的 Collection 名称。必填。

- `partition_names: Vec<String>`

    用于限制检索范围的 Partition 名称；为空时读取整个 Collection。

- `ids: Ids`

    要检索的 Entity 的主键值。必填。请参见 [Ids](./Vector-Ids)。

- `output_fields: Vec<String>`

    为每个 Entity 返回的字段名称。

- `consistency_level: Option<ConsistencyLevel>`

    读取的一致性保证；未设置时使用 Collection 的默认值。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `extra_params: HashMap<String, String>`

    其他查询参数，会原样作为底层查询 RPC 上的 `query_params` 转发，此 SDK 不进行验证，也不会覆盖这些参数；无法识别的键由服务器解释。请使用 `add_extra_param()` 添加一个参数。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。对于针对启用了 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则为必填。

- `skip_rls: bool`

    请求是否显式绕过行级安全。该值默认为 `false`。

**返回类型：**

*Result\<GetResponse\>*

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

<NextChannel action="exclude">

- `results()` （*&QueryResults*） -

    查询所匹配的行。

    - `get_output_fields()` （*&[FieldData]*） -

        返回行的输出字段值。请参见 [FieldData](./Vector-FieldData)。

    - `get_output_field_names()` （*&[String]*） -

        输出字段的名称。

    - `get_output_field()` （*Option&lt;&FieldData&gt;*） -

        返回行的指定输出字段值（如果存在）。请参见 [FieldData](./Vector-FieldData)。

    - `get_row_count()` （*u64*） -

        返回的行数。

    - `get_element_indices()` （*&[Vec&lt;i64&gt;]*） -

        匹配行的元素索引。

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

</NextChannel>

<NextChannel action="include">

- `results()` (*&QueryResults*)

    查询所匹配的行。

    - `get_output_fields()` (*&[FieldData]*)

        返回行的输出字段值。请参见 [FieldData](./Vector-FieldData)。

    - `get_output_field_names()` (*&[String]*)

        输出字段的名称。

    - `get_output_field()` (*Option&lt;&FieldData&gt;*)

        返回行的指定输出字段值（如果存在）。请参见 [FieldData](./Vector-FieldData)。

    - `get_row_count()` (*u64*)

        返回的行数。

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*)

        匹配行的元素索引。

    - `is_empty()` (*bool*)

        是否未返回任何行。

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

        以 Entity 值的形式返回的行。请参见 [EntityRow](./Vector-EntityRow)。

    - `get_output_row()` (*Result&lt;EntityRow&gt;*)

        指定索引处的行，以 Entity 值的形式表示。请参见 [EntityRow](./Vector-EntityRow)。

    - `rows()` (*Result&lt;ResultRowIter&gt;*)

        返回匹配行的借用迭代器，直接从面向列的结果数据中读取值。请参见 [ResultRowIter](./Vector-ResultRowIter)。

- `session_timestamp()` (*u64*)

    查询的会话时间戳。

- `cost()` (*i64*)

    服务器报告的执行成本。

- `scanned_remote_bytes()` (*i64*)

    远程扫描的字节数。

- `scanned_total_bytes()` (*i64*)

    扫描的总字节数。

- `cache_hit_ratio()` (*f32*)

    从缓存提供的已扫描字节所占比例。

</NextChannel>

## 示例\{#example}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
let resp = client.get(request).await?;
```
