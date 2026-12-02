---
title: "create_collection() | Rust"
slug: /rust/rust/Collections-create_collection
sidebar_label: "create_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションを作成し、必要に応じてそのインデックスとロード状態も作成します。 | Rust"
type: origin
token: shared-Collections-create_collection
displayed_sidebar: rustSidebar

---

# create_collection()

コレクションを作成し、必要に応じてそのインデックスとロード状態も作成します。

```rust
pub async fn create_collection(&self, request: impl Into<CreateCollectionRequest>) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(
        CollectionSchema::new()
            .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
            .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4)),
    )
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    作成するコレクションの名前です。必須です。

- `description: Option<String>`

    コレクションの説明です。省略可能です。

- `schema: Option<CollectionSchema>`

    フィールドを含むコレクションスキーマです。プライマリキーフィールドを 1 つだけ含める必要があります。必須です。[CollectionSchema](./Collections-CollectionSchema) を参照してください。

    struct フィールドは [StructFieldSchema](./Collections-StructFieldSchema) で構成します。`mmap.enabled` や `warmup` などの struct レベルのパラメーターには `type_param()` を使用します。

- `num_partitions: i64`

    作成するパーティション数です。デフォルトは `0` です。

- `num_shards: i32`

    コレクションのシャード数です。デフォルトは `1` です。

- `consistency_level: ConsistencyLevel`

    コレクションの読み取りに使用するデフォルトの整合性レベルです。デフォルトは `Bounded` です。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `index_params: Vec<IndexParam>`

    コレクションと同時に作成されるインデックスパラメーターです。追加するには `index_param()` を使用します。[IndexParam](./Collections-IndexParam) を参照してください。

- `properties: HashMap<String, String>`

    TTL 設定などのコレクションプロパティです。

### シンプルなコレクションのリクエスト構文\{#simple-collection-request-syntax}

```rust
let request = CreateSimpleCollectionRequest::builder()
    .collection_name("quick_setup")
    .dimension(128)
    .metric_type(MetricType::Cosine)
    .build()?;
```

`CreateSimpleCollectionRequest` はディスパッチ前に `CreateCollectionRequest` に変換されるため、同じ `create_collection` メソッドに渡されます。

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    作成するコレクションの名前です。必須です。

- `dimension: u32`

    float ベクトルフィールドの次元数です。0 より大きい必要があります。

- `primary_field: String`

    プライマリキーフィールドの名前です。デフォルトは `id` です。

- `primary_field_type: DataType`

    プライマリキーのデータ型です。`Int64` または `VarChar` である必要があります。デフォルトは `Int64` です。[DataType](./Collections-DataType) を参照してください。

- `id_type: Option<String>`

    プライマリキー型の生のエイリアスです。`int` は `Int64` に、`string` または `str` は `VarChar` にマップされます。

- `max_length: u32`

    `VarChar` プライマリキーの最大長です。デフォルトは `65535` です。

- `vector_field: String`

    float ベクトルフィールドの名前です。デフォルトは `vector` です。

- `auto_id: bool`

    プライマリキーが自動生成されるかどうかです。デフォルトは `false` です。

- `enable_dynamic_field: bool`

    動的フィールドが有効かどうかです。デフォルトは `true` です。

- `consistency_level: ConsistencyLevel`

    コレクションの読み取りに使用するデフォルトの整合性レベルです。デフォルトは `Bounded` です。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `metric_type: MetricType`

    ベクトルフィールド上に作成される AutoIndex が使用するメトリックタイプです。デフォルトは `Cosine` です。[MetricType](./Management-MetricType) を参照してください。

- `num_shards: i32`

    コレクションのシャード数です。デフォルトは `1` です。

- `num_partitions: i64`

    作成するパーティション数です。デフォルトは `0` です。

- `properties: HashMap<String, String>`

    コレクションプロパティです。

- `description: Option<String>`

    コレクションの説明です。省略可能です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。インデックスパラメーターが指定されている場合、インデックスの作成とロードは非同期の後続操作として続行されます。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(
        CollectionSchema::new()
            .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
            .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4)),
    )
    .build()?;
client.create_collection(request).await?;
```
