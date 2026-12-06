---
title: "get() | Rust"
slug: /rust/rust/Vector-get
sidebar_label: "get()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves entities by their primary-key values. | Rust"
type: origin
token: shared-Vector-get
displayed_sidebar: rustSidebar

---

# get()

Retrieves entities by their primary-key values.

```rust
pub async fn get(&self, request: GetRequest) -> Result<GetResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to read from. Required.

- `partition_names: Vec<String>`

    Partition names to restrict the retrieval to; reads the whole collection when empty.

- `ids: Ids`

    Primary-key values of the entities to retrieve. Required. See [Ids](./Vector-Ids).

- `output_fields: Vec<String>`

    Names of the fields returned for each entity.

- `consistency_level: Option<ConsistencyLevel>`

    Consistency guarantee for the read; the collection default is used when unset. See [ConsistencyLevel](./Collections-ConsistencyLevel).

- `extra_params: HashMap<String, String>`

    Additional query parameters, forwarded verbatim as `query_params` on the underlying query RPC with no validation and no override by this SDK; the server interprets unrecognized keys. Use `add_extra_param()` to add one.

- `rls_principal: Option<String>`

    Principal name used to enforce row-level security. Required for requests against an RLS-enabled collection unless `skip_rls` is set.

- `skip_rls: bool`

    Whether the request explicitly bypasses row-level security. Defaults to `false`.

**RETURN TYPE:**

*Result\<GetResponse\>*

**RETURNS:**

A **QueryResponse** containing the rows matched by the query. Returns an `Error` if the operation fails.

```rust
QueryResponse
    results() // -> &QueryResults
    session_timestamp() // -> u64
    cost() // -> i64
    scanned_remote_bytes() // -> i64
    scanned_total_bytes() // -> i64
    cache_hit_ratio() // -> f32
```

**METHODS:**

<NextChannel action="exclude">

- `results()` (*&QueryResults*) -

    The rows matched by the query.

    - `get_output_fields()` (*&[FieldData]*) -

        The output field values of the returned rows. See [FieldData](./Vector-FieldData).

    - `get_output_field_names()` (*&[String]*) -

        The names of the output fields.

    - `get_output_field()` (*Option&lt;&FieldData&gt;*) -

        The value of the named output field for the returned rows, when present. See [FieldData](./Vector-FieldData).

    - `get_row_count()` (*u64*) -

        The number of rows returned.

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*) -

        The element indices of the matched rows.

    - `is_empty()` (*bool*) -

        Whether no rows were returned.

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*) -

        The returned rows as entity values. See [EntityRow](./Vector-EntityRow).

    - `get_output_row()` (*Result&lt;EntityRow&gt;*) -

        The row at the given index as an entity value. See [EntityRow](./Vector-EntityRow).

    - `rows()` (*Result&lt;ResultRowIter&gt;*) -

        Returns a borrowing iterator over the matched rows, reading values directly from the column-oriented result data. See [ResultRowIter](./Vector-ResultRowIter).

- `session_timestamp()` (*u64*) -

    The session timestamp of the query.

- `cost()` (*i64*) -

    The execution cost reported by the server.

- `scanned_remote_bytes()` (*i64*) -

    The number of bytes scanned remotely.

- `scanned_total_bytes()` (*i64*) -

    The total number of bytes scanned.

- `cache_hit_ratio()` (*f32*) -

    The ratio of scanned bytes served from the cache.

</NextChannel>

<NextChannel action="include">

- `results()` (*&QueryResults*)

    The rows matched by the query.

    - `get_output_fields()` (*&[FieldData]*)

        The output field values of the returned rows. See [FieldData](./Vector-FieldData).

    - `get_output_field_names()` (*&[String]*)

        The names of the output fields.

    - `get_output_field()` (*Option&lt;&FieldData&gt;*)

        The value of the named output field for the returned rows, when present. See [FieldData](./Vector-FieldData).

    - `get_row_count()` (*u64*)

        The number of rows returned.

    - `get_element_indices()` (*&[Vec&lt;i64&gt;]*)

        The element indices of the matched rows.

    - `is_empty()` (*bool*)

        Whether no rows were returned.

    - `get_output_rows()` (*Result&lt;Vec&lt;EntityRow&gt;&gt;*)

        The returned rows as entity values. See [EntityRow](./Vector-EntityRow).

    - `get_output_row()` (*Result&lt;EntityRow&gt;*)

        The row at the given index as an entity value. See [EntityRow](./Vector-EntityRow).

    - `rows()` (*Result&lt;ResultRowIter&gt;*)

        Returns a borrowing iterator over the matched rows, reading values directly from the column-oriented result data. See [ResultRowIter](./Vector-ResultRowIter).

- `session_timestamp()` (*u64*)

    The session timestamp of the query.

- `cost()` (*i64*)

    The execution cost reported by the server.

- `scanned_remote_bytes()` (*i64*)

    The number of bytes scanned remotely.

- `scanned_total_bytes()` (*i64*)

    The total number of bytes scanned.

- `cache_hit_ratio()` (*f32*)

    The ratio of scanned bytes served from the cache.

</NextChannel>

## Example\{#example}

```rust
let request = GetRequest::builder()
    .collection_name("books")
    .ids(Ids::Int64(vec![1, 2, 3]))
    .output_fields(["id", "title"])
    .build()?;
let resp = client.get(request).await?;
```
