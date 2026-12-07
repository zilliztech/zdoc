## Step 1: Create schema

As with creating a managed collection, you also need to create a schema before creating an external collection. However, the schema is slightly different from that of a managed collection.

### Preparation

- You have obtained an **API key** with sufficient permissions  (read/write on the target and read on the source for cross-cluster sources). Username:password tokens are not accepted.

    For details, refer to [API Keys](manage-api-keys.md).

- For data-file sources (parquet, iceberg-table, lance-table, vortex), you have integrated your object storage bucket and created an external volume containing the target data files.

    For details, refer to [AWS](integrate-with-aws-s3.md), [GCP](integrate-with-gcp.md), and [Azure](integrate-with-azure-blob-storage.md) docs.

    For details, refer to [External Volumes](external-volume.md).

- For a collection from another dedicated cluster, the source is a regular collection (not another external collection) on **a dedicated cluster compatible with Milvus v3.0.x** in the **same project and region** as the target, and the target is a database for Search in Lake-Search accessed through the project endpoint with a query cluster.

- Cross-cluster sources (`milvus://`) are available through SDKs and the RESTful API only in the current release — the console does not support this source type yet. Cloud providers: **AWS regions are supported.**

### Support data sources

Zilliz Cloud supports the following data sources, and you should provide the corresponding external sources in the format you choose.

- `parquet`

    Set `external_source` to the folder containing the target Parquet files.

- `vortex`,

    Set `external_source` to the folder containing the Vortex columnar files for version 0.56.

- `lance-table`

    Set `external_source` to a folder path that contains sub-folders, such as **_transactions**, **_versions**, and **data**.

- `iceberg-table`

    Set `external_source` to the `metadata.json` file of the Iceberg table, and pass in the snapshot ID, as in

    ```python
    external_spec={
        "format": "iceberg-table",
        "snapshot_id": "473984310232959286"
    }
    ```

- `milvus-table`

    Set `external_source` to a `milvus://` URI. On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another dedicated cluster compatible with Milvus v3.0.x in the same project and region. The scheme must be lowercase, all three segments are required (including `default` as the database name), and a single trailing slash is tolerated.

    For this source, `external_spec` is optional. If you omit it or its `format` field, the format defaults to `milvus-table`. For details, refer to [Use a Collection from a Serving Cluster as Data Source](use-collection-from-a-dedicated-cluster-as-data-source.md).

### Set up schema

Once you have an external volume containing the target data files, create the schema to map collection columns to Parquet files (`parquet`), a lance table (`lance-table`), an Iceberg table (`iceberg-table`), or Vortex files of the 0.56.0 format (`vortex`).

For a cross-cluster source, set `external_source` to a `milvus://` URI instead. The `external_spec` parameter is optional for such a source; if you omit it or its `format` field, the format defaults to `milvus-table`. The `snapshot_id` and `extfs` settings do not apply to `milvus://` sources.

<NextChannel action="include">

If the source collection has StructArray fields, the target external collection can project a subset of the source Struct subfields. This covers a NULL StructArray value in the source row, empty subfield arrays, null values in individual Struct elements (element-nullable subfields), and nested Array subfields inside the Struct.

</NextChannel>

<div class="alert note">

The external source should end with a forward slash (/) to indicate this is a folder.

</div>

<div class="multipleCode">
    <a href="#python">Python</a>
    <a href="#java">Java</a>
    <a href="#go">Go</a>
    <a href="#rust">Rust</a>
    <a href="#cpp">C++</a>
    <a href="#javascript">NodeJS</a>
    <a href="#bash">cURL</a>
</div>

```python
schema = MilvusClient.create_schema(
    external_source='volume://my_volume/path/to/a/folder/',
    external_spec='{"format": "parquet"}'
)
```

```java
JsonObject externalSpec = new JsonObject();
externalSpec.addProperty("format", "parquet");
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .externalSource("volume://my_volume/path/to/a/folder/")
        .externalSpec(externalSpec)
        .build();
```

```go
schema := entity.NewSchema().
    WithName("product_embeddings").
    WithExternalSource("volume://my_volume/path/to/a/folder/").
    WithExternalSpec(`{"format": "parquet"}`)
```

```rust
let schema = CollectionSchema::new()
    .enable_dynamic_field(false)
    .external_source("volume://my_volume/path/to/a/folder/")
    .external_spec(json!({"format": "parquet"}));
```

```cpp
milvus::CollectionSchema schema;
schema.SetEnableDynamicField(false);
schema.SetExternalSource("volume://my_volume/path/to/a/folder/");
schema.SetExternalSpec(nlohmann::json{{"format", "parquet"}});
```

```javascript
const external_source = 'volume://my_volume/path/to/a/folder/';
const external_spec = '{"format": "parquet"}';
```

```bash
export fields='[
    {
        "fieldName": "product_id",
        "dataType": "Int64",
        "isPrimary": true
    },
    {
        "fieldName": "embedding",
        "dataType": "FloatVector",
        "elementTypeParams": {
            "dim": "768"
        }
    },
    {
        "fieldName": "product_name",
        "dataType": "VarChar",
        "elementTypeParams": {
            "max_length": 512
        }
    }
]'
```
