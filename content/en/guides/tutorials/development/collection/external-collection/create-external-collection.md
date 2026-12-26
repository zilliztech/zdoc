---
title: "Create an External Collection | Cloud"
slug: /create-external-collection
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "An external collection is a type of data collection in Milvus that accesses data from external storage systems or database tables such as AWS S3 and Iceberg without copying it into Milvus. It acts as a query layer over data lakes while maintaining compatibility with Milvus query interfaces. | Cloud"
type: origin
displayed_sidebar: default
token: shared-create-external-collection
sidebar_label: "Create an External Collection"
sidebar_position: 1
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/collections/create-an-external-collection.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Create an External Collection

An external collection is a type of data collection in Zilliz Cloud that accesses data from external storage systems or database tables such as AWS S3 and Iceberg without copying it into Zilliz Cloud. It acts as a query layer over data lakes while maintaining compatibility with Zilliz Cloud query interfaces.

<Admonition type="info" icon="📘" title="Notes">

This feature requires Storage V3. For enablement instructions and compatibility considerations, see [Storage V3](https://milvus.io/docs/storage-v3.md).

</Admonition>

## Overview\{#overview}

In a typical AI data pipeline, users may already have stored their data in Parquet or other formats on their storage system, such as AWS S3. To make Zilliz Cloud consume this externally stored data, users usually need to import it into Zilliz Cloud' own storage using Extract-Transform-Load (ETL) pipelines.

This bring-your-data-to-Zilliz Cloud workflow creates redundant data that is hard to synchronize and adds to the engineering maintenance burden to ensure data consistency.

![Bring data to compute workflow](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7cc29fe0e24e7e4313f0f2e6b8d55154b90e5428eab22a3cab66921df045f361.png)

To resolve these issues, Zilliz Cloud delivers external collections that let you access your externally stored data from Zilliz Cloud without worrying about data synchronization and ETL pipelines.

![Bring compute to data workflow](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/8d7e054b57e9071441af433351aeb032e3932f76d58f8f242d9d8a32945224dd.png)

Once created, an external collection can access your data directly and keep it in the same place where you store it. In the background, Zilliz Cloud creates manifest files to record the mappings between the Zilliz Cloud metadata and the rows in external data files. After the manifest files are ready, you can create indexes in the external collection as you would in any managed collection.

When your data changes, manually triggering a sub-second refresh updates the metadata, keeping Zilliz Cloud always up to date.

## Step 1: Create schema\{#step-1-create-schema}

As with creating a managed collection, you also need to create a schema before creating an external collection. However, the schema is slightly different from that of a managed collection.

### Preparation\{#preparation}

- You have obtained an **API key** with sufficient permissions  (read/write on the target and read on the source for cross-cluster sources). Username:password tokens are not accepted.

    For details, refer to [API Keys](./manage-api-keys).

- For data-file sources (parquet, iceberg-table, lance-table, vortex), you have integrated your object storage bucket and created an external volume containing the target data files.

    For details, refer to [AWS](./integrate-with-aws-s3), [GCP](./integrate-with-gcp), and [Azure](./integrate-with-azure-blob-storage) docs.

    For details, refer to [External Volumes](./external-volume).

- For a collection from another dedicated cluster, the source is a regular collection (not another external collection) on **a dedicated cluster compatible with Milvus v3.0.x** in the **same project and region** as the target, and the target is a database for Search in Lake-Search accessed through the project endpoint with a query cluster.

- Cross-cluster sources (`milvus://`) are available through SDKs and the RESTful API only in the current release — the console does not support this source type yet. Cloud providers: **AWS regions are supported.**

### Support data sources\{#support-data-sources}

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

    For this source, `external_spec` is optional. If you omit it or its `format` field, the format defaults to `milvus-table`. For details, refer to [Use a Collection from a Serving Cluster as Data Source](./use-collection-from-a-dedicated-cluster-as-data-source).

### Set up schema\{#set-up-schema}

Once you have an external volume containing the target data files, create the schema to map collection columns to Parquet files (`parquet`), a lance table (`lance-table`), an Iceberg table (`iceberg-table`), or Vortex files of the 0.56.0 format (`vortex`).

For a cross-cluster source, set `external_source` to a `milvus://` URI instead. The `external_spec` parameter is optional for such a source; if you omit it or its `format` field, the format defaults to `milvus-table`. The `snapshot_id` and `extfs` settings do not apply to `milvus://` sources.

<NextChannel action="include">

If the source collection has StructArray fields, the target external collection can project a subset of the source Struct subfields. This covers a NULL StructArray value in the source row, empty subfield arrays, null values in individual Struct elements (element-nullable subfields), and nested Array subfields inside the Struct.

</NextChannel>

<Admonition type="info" icon="📘" title="Notes">

The external source should end with a forward slash (/) to indicate this is a folder.

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema = MilvusClient.create_schema(
    external_source='volume://my_volume/path/to/a/folder/',
    external_spec='{"format": "parquet"}'
)
```

</TabItem>

<TabItem value='java'>

```java
JsonObject externalSpec = new JsonObject();
externalSpec.addProperty("format", "parquet");
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .externalSource("volume://my_volume/path/to/a/folder/")
        .externalSpec(externalSpec)
        .build();
```

</TabItem>

<TabItem value='go'>

```go
schema := entity.NewSchema().
    WithName("product_embeddings").
    WithExternalSource("volume://my_volume/path/to/a/folder/").
    WithExternalSpec(`{"format": "parquet"}`)
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = CollectionSchema::new()
    .enable_dynamic_field(false)
    .external_source("volume://my_volume/path/to/a/folder/")
    .external_spec(json!({"format": "parquet"}));
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::CollectionSchema schema;
schema.SetEnableDynamicField(false);
schema.SetExternalSource("volume://my_volume/path/to/a/folder/");
schema.SetExternalSpec(nlohmann::json{{"format", "parquet"}});
```

</TabItem>

<TabItem value='javascript'>

```javascript
const external_source = 'volume://my_volume/path/to/a/folder/';
const external_spec = '{"format": "parquet"}';
```

</TabItem>

<TabItem value='bash'>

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

</TabItem>

</Tabs>

## Step 2: Add fields\{#step-2-add-fields}

Once the schema is ready, you can add fields as follows:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema.add_field(
    field_name="product_id",
    datatype=DataType.INT64,
    # highlight-next
    external_field="id" # field name in the external data file
)
schema.add_field(
    field_name="product_name",
    datatype=DataType.VARCHAR,
    max_length=512,
    # highlight-next
    external_field="name"
)
schema.add_field(
    field_name="embedding",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
    # highlight-next
    external_field="vector"
)
```

</TabItem>

<TabItem value='java'>

```java
schema.addField(AddFieldReq.builder()
        .fieldName("product_id")
        .dataType(DataType.Int64)
        .externalField("id")
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("product_name")
        .dataType(DataType.VarChar)
        .maxLength(512)
        .externalField("name")
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(768)
        .externalField("vector")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
schema = schema.
    WithField(
        entity.NewField().
            WithName("product_id").
            WithDataType(entity.FieldTypeInt64).
            WithExternalField("id"),
    ).
    WithField(
        entity.NewField().
            WithName("product_name").
            WithDataType(entity.FieldTypeVarChar).
            WithMaxLength(512).
            WithExternalField("name"),
    ).
    WithField(
        entity.NewField().
            WithName("embedding").
            WithDataType(entity.FieldTypeFloatVector).
            WithDim(768).
            WithExternalField("vector"),
    )
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = schema
    .add_field(
        FieldSchema::new()
            .name("product_id")
            .data_type(DataType::Int64)
            .external_field("id"),
    )
    .add_field(
        FieldSchema::new()
            .name("product_name")
            .data_type(DataType::VarChar)
            .max_length(512)
            .external_field("name"),
    )
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(768)
            .external_field("vector"),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
schema.AddField(milvus::FieldSchema("product_id", milvus::DataType::INT64, "").WithExternalField("id"));
schema.AddField(milvus::FieldSchema("product_name", milvus::DataType::VARCHAR, "").WithMaxLength(512).WithExternalField("name"));
schema.AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR, "").WithDimension(768).WithExternalField("vector"));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const schema = [
    { name: 'product_id', data_type: 'Int64', external_field: 'id' },
    { name: 'product_name', data_type: 'VarChar', max_length: 512, external_field: 'name' },
    { name: 'embedding', data_type: 'FloatVector', dim: 768, external_field: 'vector' },
];
```

</TabItem>

<TabItem value='bash'>

```bash
export schema="{
    \"externalSource\": \"volume://my_volume/path/to/a/folder\",
    \"externalSpec\": \"{\\\"format\\\": \\\"parquet\\\"}\",
    \"fields\": $fields
}"
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="Notes">

- In addition to top-level fields, an external collection can include StructArray fields whose elements are read from a Struct or list-of-Structs column in the external data source. For details, see [Use a StructArray field in an external collection](./create-struct-array#use-a-structarray-field-in-an-external-collection).
- The dynamic field is available only in external collections that use the `milvus-table` format, where the hidden `$meta` column is supplied by the source snapshot. Enabling the dynamic field in an external collection with any other format fails. For details, see [Enable Dynamic Field](./enable-dynamic-field).

</Admonition>

<NextChannel action="include">

### Map precomputed sparse vectors\{#map-precomputed-sparse-vectors}

An external collection can expose a sparse vector field whose values are precomputed in the source data. Declare the field as `SPARSE_FLOAT_VECTOR` and map it to the source column with `external_field` as you would for any other field:

```python
schema.add_field(
    field_name="sparse_vec",
    datatype=DataType.SPARSE_FLOAT_VECTOR,
    external_field="sparse_vec" # column name in the external data file
)
```

The source column can store sparse vectors in any of the following representations, provided the source file format supports it:

| Representation | Description |
| --- | --- |
| Arrow `map<index, weight>` | An Arrow Map column with integer indices and floating-point weights. |
| Arrow `struct<indices: list<I>, values: list<V>>` | A Struct column with parallel index and weight lists. The child lists may be `list` or `large_list`. |
| Binary | Raw bytes encoding consecutive `(uint32, float32)` index-weight pairs. A separate `dim` is not required. |

Indices (`I`) may be typed `int32`, `uint32`, `int64`, or `uint64`, and weights (`V`) may be typed `float32` or `float64`.

When the external data is read, rows are normalized to ascending indices without modifying the source files. The following source rows are rejected:

- Rows containing duplicate indices.
- Rows with an index outside the range `[0, UINT32_MAX)`.
- Rows with a negative or non-finite weight, or a weight that does not fit a float32.
- Binary rows that do not contain complete `(uint32, float32)` pairs.

Null handling is permissive on whole rows but strict within them: nullable fields accept null rows, empty rows remain empty sparse vectors, and a non-null Struct whose two child lists are both null also represents an empty vector. However, a Struct with only one null child list, or null indices or weights inside a list, is rejected.

<Admonition type="info" icon="📘" title="Notes">

- Adding a sparse vector field to an already-created external collection follows the same schema-evolution rules as other fields: map it with `external_field` and refresh the collection. For the evolution limits, refer to [Alter External Collection Schema](./alter-external-collection-schema).

</Admonition>

</NextChannel>

## Step 3: Create a collection\{#step-3-create-a-collection}

After adding all the fields to the schema, you can create the external collection.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType
import time

# connect the database
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.use_database(
    db_name="my_database"
)
# create the collection
client.create_collection(
    collection_name="test_collection",
    schema=schema
)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.JsonObject;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.*;
import io.milvus.v2.service.utility.request.GetRefreshExternalCollectionProgressReq;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.GetRefreshExternalCollectionProgressResp;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;
import java.util.concurrent.TimeUnit;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);
client.useDatabase("my_database");
CreateCollectionReq createReq = CreateCollectionReq.builder()
        .collectionName("test_collection")
        .collectionSchema(schema)
        .build();
client.createCollection(createReq);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "github.com/milvus-io/milvus/client/v3/entity"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "context"
    "fmt"
    "github.com/milvus-io/milvus/client/v3/index"
    "time"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()
milvusAddr := "YOUR_CLUSTER_ENDPOINT"
token := "YOUR_CLUSTER_TOKEN"
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
    APIKey: token,
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
err = client.UseDatabase(ctx, milvusclient.NewUseDatabaseOption("my_database"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("test_collection", schema))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let client = ClientV2::new(
    &ConnectConfig::new()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN"),
)
.await?;

client.use_database("my_database").await?;

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name("test_collection")
            .schema(schema)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <thread>
#include <chrono>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"));
status = client->UseDatabase("my_database");
status = client->CreateCollection(milvus::CreateCollectionRequest()
    .WithCollectionName("test_collection")
    .WithCollectionSchema(std::make_shared<milvus::CollectionSchema>(schema)));
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
    address: "YOUR_CLUSTER_ENDPOINT",
    token: "YOUR_CLUSTER_TOKEN",
});

await client.useDatabase({ db_name: "my_database" });

await client.createCollection({
    collection_name: "test_collection",
    schema,
    external_source,
    external_spec,
});
```

</TabItem>

<TabItem value='bash'>

```bash
export PROJECT_ENDPOINT='YOUR_CLUSTER_ENDPOINT'
export TOKEN='YOUR_CLUSTER_TOKEN'

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"schema\": $schema
}"
```

</TabItem>

</Tabs>

## Step 4: Create indexes\{#step-4-create-indexes}

You can create indexes for external collection fields as you do in managed collections.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()
# Add indexes
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="COSINE"
)
index_params.add_index(
    field_name="product_name",
    index_type="AUTOINDEX"
)
client.create_index(
    db_name="my_database",
    collection_name="test_collection",
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
IndexParam indexParamForIdField = IndexParam.builder()
        .fieldName("product_name")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .build();
IndexParam indexParamForVectorField = IndexParam.builder()
        .fieldName("embedding")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
List<IndexParam> indexParams = new ArrayList<>();
indexParams.add(indexParamForIdField);
indexParams.add(indexParamForVectorField);
CreateIndexReq createIndexReq = CreateIndexReq.builder()
        .databaseName("my_database")
        .collectionName("test_collection")
        .indexParams(indexParams)
        .build();
client.createIndex(createIndexReq);
```

</TabItem>

<TabItem value='go'>

```go
collectionName := "test_collection"

indexTask, err := client.CreateIndex(ctx,
    milvusclient.NewCreateIndexOption(collectionName, "embedding", index.NewAutoIndex(entity.COSINE)))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
err = indexTask.Await(ctx)
if err != nil {
    fmt.Println(err.Error())
    // handle err
}

_, err = client.CreateIndex(ctx,
    milvusclient.NewCreateIndexOption(collectionName, "product_name", index.NewAutoIndex(entity.L2)))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("test_collection")
            .index_param(
                IndexParam::new()
                    .field_name("embedding")
                    .index_type(IndexType::AutoIndex)
                    .metric_type(MetricType::Cosine),
            )
            .index_param(
                IndexParam::new()
                    .field_name("product_name")
                    .index_type(IndexType::AutoIndex),
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::CreateIndexRequest indexRequest;
indexRequest.WithDatabaseName("my_database");
indexRequest.WithCollectionName("test_collection");
indexRequest.AddIndex(milvus::IndexDesc("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE));
indexRequest.AddIndex(milvus::IndexDesc("product_name", "", milvus::IndexType::AUTOINDEX));
status = client->CreateIndex(indexRequest);
```

</TabItem>

<TabItem value='javascript'>

```javascript
client.createIndex({
    db_name: "my_database",
    collection_name: "test_collection",
    field_name: "product_name",
    index_type: "AUTOINDEX"
})
client.createIndex({
    db_name: "my_database",
    collection_name: "test_collection",
    field_name: "embedding",
    index_type: "AUTOINDEX",
    metric_type: "COSINE"
})
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
        {
            "fieldName": "embedding",
            "metricType": "COSINE",
            "indexName": "embedding",
            "indexType": "AUTOINDEX"
        },
        {
            "fieldName": "product_name",
            "indexName": "product_name",
            "indexType": "AUTOINDEX"
        }
    ]'

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"indexParams\": $indexParams
}"
```

</TabItem>

</Tabs>

## Step 5: Refresh data\{#step-5-refresh-data}

Once the collection is ready, refresh it to create the metadata and indexes for your data.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
job_id = client.refresh_external_collection(
    db_name="my_database",
    collection_name="test_collection"
)
while True:
    progress = client.get_refresh_external_collection_progress(job_id=job_id)
    print(f"  {progress.state}: {progress.progress}%")
    if progress.state == "RefreshCompleted":
        elapsed = progress.end_time - progress.start_time
        print(f"  Completed in {elapsed}ms")
        break
    elif progress.state == "RefreshFailed":
        print(f"  Failed: {progress.reason}")
        break
    time.sleep(2)
```

</TabItem>

<TabItem value='java'>

```java
RefreshExternalCollectionResp refreshResp = client.refreshExternalCollection(
        RefreshExternalCollectionReq.builder()
                .databaseName("my_database")
                .collectionName("test_collection")
                .build());

long jobId = refreshResp.getJobId();

while (true) {
    GetRefreshExternalCollectionProgressResp resp = client.getRefreshExternalCollectionProgress(
            GetRefreshExternalCollectionProgressReq.builder()
                    .jobId(jobId)
                    .build());
    RefreshExternalCollectionJobInfo jobInfo = resp.getJobInfo();
    if ("RefreshCompleted".equals(jobInfo.getState())) {
        long elapsed = jobInfo.getEndTime() - jobInfo.getStartTime();
        System.out.printf("  Refresh completed in %dms%n", elapsed);
        break;
    } else if ("RefreshFailed".equals(jobInfo.getState())) {
        System.out.printf("  Refresh failed: %s%n", jobInfo.getReason());
    }
    TimeUnit.SECONDS.sleep(2);
}
```

</TabItem>

<TabItem value='go'>

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    milvusclient.NewRefreshExternalCollectionOption("test_collection"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
jobID := refreshResult.JobID
for {
    progress, err := client.GetRefreshExternalCollectionProgress(ctx,
        milvusclient.NewGetRefreshExternalCollectionProgressOption(jobID))
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    fmt.Printf("State: %s\n", progress.State)
    if progress.State == entity.RefreshStateCompleted {
        fmt.Println("Refresh completed!")
        break
    }
    if progress.State == entity.RefreshStateFailed {
        fmt.Printf("Refresh failed: %s\n", progress.Reason)
        break
    }
    time.Sleep(2 * time.Second)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let refresh = client
    .refresh_external_collection(
        RefreshExternalCollectionRequest::builder()
            .database_name("my_database")
            .collection_name("test_collection")
            .build()?,
    )
    .await?;
loop {
    let progress = client
        .get_refresh_external_collection_progress(
            GetRefreshExternalCollectionProgressRequest::builder()
                .job_id(refresh.job_id())
                .build()?,
        )
        .await?;
    let job_info = progress.job_info();
    println!("  {}: {}%", job_info.get_state().as_str(), job_info.get_progress());
    match job_info.get_state() {
        RefreshExternalCollectionStateCode::Completed => {
            println!("  Completed in {}ms", job_info.get_end_time() - job_info.get_start_time());
            break;
        }
        RefreshExternalCollectionStateCode::Failed => {
            println!("  Failed: {}", job_info.get_reason());
            break;
        }
        _ => tokio::time::sleep(std::time::Duration::from_secs(2)).await,
    }
}
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::RefreshExternalCollectionRequest refreshRequest;
refreshRequest.WithDatabaseName("my_database");
refreshRequest.WithCollectionName("test_collection");
milvus::RefreshExternalCollectionResponse refreshResponse;
status = client->RefreshExternalCollection(refreshRequest, refreshResponse);
while (true) {
    milvus::GetRefreshExternalCollectionProgressRequest progressRequest;
    progressRequest.WithJobID(refreshResponse.JobID());
    milvus::GetRefreshExternalCollectionProgressResponse progressResponse;
    status = client->GetRefreshExternalCollectionProgress(progressRequest, progressResponse);
    const auto& jobInfo = progressResponse.JobInfo();
    std::cout << "  progress: " << jobInfo.Progress() << "%" << std::endl;
    if (jobInfo.State() == milvus::RefreshExternalCollectionStateCode::COMPLETED) {
        std::cout << "  Completed in " << (jobInfo.EndTime() - jobInfo.StartTime()) << "ms" << std::endl;
        break;
    } else if (jobInfo.State() == milvus::RefreshExternalCollectionStateCode::FAILED) {
        std::cout << "  Failed: " << jobInfo.Reason() << std::endl;
        break;
    }
    std::this_thread::sleep_for(std::chrono::seconds(2));
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const job = await client.refreshExternalCollection({
    db_name: "my_database",
    collection_name: "test_collection",
});
while (true) {
    const progress = await client.getRefreshExternalCollectionProgress({ job_id: job.job_id });
    console.log(`${progress.job_info.state}: ${progress.job_info.progress}%`);
    if (progress.job_info.state === "RefreshCompleted" || progress.job_info.state === "RefreshFailed") break;
    await new Promise((resolve) => setTimeout(resolve, 2000));
}
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"test_collection\",
    \"externalSource\": \"volume://my_volume/path/to/a/folder\",
    \"externalSpec\": \"{\\\"format\\\": \\\"parquet\\\"}\"
}"
```

</TabItem>

</Tabs>

The refresh operation is asynchronous, so you need to set up an iteration to monitor its progress.

<Admonition type="info" icon="📘" title="Notes">

- The refresh operation scans the metadata of the data files and generates the manifest files accordingly. It usually takes 150-250 ms.

- The manifest files record the mapping between the metadata in Zilliz Cloud and the rows in external files.

- If there is an update to your source data, you need to manually call refresh again to keep Zilliz Cloud up to date.

- A refresh that requires removing all active metadata without any insertions results in a denial.

</Admonition>

## Troubleshooting\{#troubleshooting}

The following table lists the errors you may encounter when you create or refresh an external collection whose source is a collection on another dedicated cluster (`milvus://`), and how to resolve them.

| Scenario | Error message | Resolution |
| --- | --- | --- |
| Malformed URI or missing segment | `invalid external_source: external_source must be milvus://<instance_id>/<db_name>/<collection_name>` | Correct the URI so that it includes all three segments. |
| Source instance does not exist, or you lack read permission on it | `Source cluster <id> does not exist or you do not have permission to read it.` | Check the instance ID and the permissions of your API key. |
| Source collection does not exist | `Source collection <name> on cluster <id> is unavailable: ... collection not found ...` | Check the database name and the collection name. |
| Format conflict | `external_spec.format must be "milvus-table" (or omitted) for a milvus:// source, got "parquet"` | Omit `external_spec`, or set its `format` to `milvus-table`. |
| Concurrent refresh | `Refresh job <id> is already in progress for collection <name>; wait for it to complete before refreshing again.` | Wait for the current refresh job to complete. |

## Follow-ups\{#follow-ups}

Once you have refreshed the external collection, you can  perform similarity searches and queries in the external collection as you would in any managed collection, except that collections in a database for Lake-Search must be attached to a Lake-Search for searches and queries. For details, refer to [Create a Lake-Search Cluster](./create-lake-search-cluster) and its sibling pages.

Before conducting DQL operations, such as search, query, get, and hybrid search, you need to create a session to attach the compute resources of a Lake-Search. For details, refer to [Lake-Search DQL Operations](./dql-sessions-external-collection).
