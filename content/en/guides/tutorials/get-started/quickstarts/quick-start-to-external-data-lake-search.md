---
title: "Quickstart to Lake-Search (External Collection) | Cloud"
slug: /quick-start-to-external-data-lake-search
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "External data lake search lets you search massive datasets with zero-copy access to data in external storage or imported into Zilliz Cloud, without keeping compute resources running continuously. You can create collections from external volumes or imported files, build indexes and refresh metadata via the project data plane endpoint, and start a Lake-Search only when you need to run search or query workloads. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-quick-start-to-external-data-lake-search
sidebar_label: "Quickstart to Lake-Search (External Collection)"
sidebar_position: 11
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/quick-start-to-external-data-lake-search/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Quickstart to Lake-Search (External Collection)

External data lake search lets you search massive datasets with zero-copy access to data in external storage or imported into Zilliz Cloud, without keeping compute resources running continuously. You can create collections from external volumes or imported files, build indexes and refresh metadata via the project data plane endpoint, and start a Lake-Search only when you need to run search or query workloads.

To do so, the procedure is as follows:

## Before you start\{#before-you-start}

- **Create storage integration.**

    A storage integration is a profile that records your data location with access credentials. To set up storage integration, follow the steps to create an [AWS S3](./integrate-with-aws-s3), [Google GCS](./integrate-with-gcp), or [Azure](./integrate-with-azure-blob-storage) storage integration and obtain the storage integration ID.

- **Create an external volume.**

    An external volume is a path within storage integration. Ensure that your raw data is on that path. You can create multiple external volumes from the same storage integration. To create an external volume, refer to [External Volumes](./external-volume#create-an-external-volume).

## Step 1: Connect to a project endpoint.\{#step-1-connect-to-a-project-endpoint}

Before working on a database, connect to the project endpoint. You can obtain the project endpoint on the quickstart page after enabling Lake-Search on the Zilliz Cloud console.

<Admonition type="info" title="Notes">

External collection operations require an **API key** for authentication. This flow does not support `username:password` authentication.

</Admonition>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

# connect to database
client = MilvusClient(
    # a project-specific Lake-Search endpoint
    uri="https://{project-id}.{region}.api.zillizcloud.com",
    token="YOUR_API_KEY"
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import com.google.gson.JsonObject;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.*;
import io.milvus.v2.service.utility.request.RefreshExternalCollectionReq;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionResp;
import io.milvus.v2.service.utility.request.GetRefreshExternalCollectionProgressReq;
import io.milvus.v2.service.utility.response.GetRefreshExternalCollectionProgressResp;
import io.milvus.v2.client.MilvusClientV2Session;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("https://{project-id}.{region}.api.zillizcloud.com")
        .token("YOUR_API_KEY")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "https://{project-id}.{region}.api.zillizcloud.com",
    APIKey:  "YOUR_API_KEY",
})
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new()
    .uri("https://{project-id}.{region}.api.zillizcloud.com")
    .token("YOUR_API_KEY");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam(
    "https://{project-id}.{region}.api.zillizcloud.com", "YOUR_API_KEY"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";
import { DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
    address: "https://{project-id}.{region}.api.zillizcloud.com",
    token: "YOUR_API_KEY",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Requests.Database;
using Milvus.Client.V2.Requests.Utility;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Responses.Dql;
var config = new ConnectConfig
{
    Uri = "https://{project-id}.{region}.api.zillizcloud.com",
    ApiKey = "YOUR_API_KEY"
};
using var client = new MilvusClientV2(config);
await client.ConnectAsync();
```

</TabItem>

<TabItem value='bash'>

```bash
export PROJECT_ENDPOINT="https://{project-id}.{region}.api.zillizcloud.com"
export TOKEN="YOUR_API_KEY"
```

</TabItem>
</Tabs>

## Step 2: (Optional) Create a database.\{#step-2-optional-create-a-database}

Zilliz Cloud ships with a default database. If you choose that, skip this step. You can also create a database as follows.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.create_database(
    db_name="my_database"
)
```

</TabItem>

<TabItem value='java'>

```java
client.createDatabase(CreateDatabaseReq.builder()
        .databaseName("my_database")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
err = client.CreateDatabase(ctx, milvusclient.NewCreateDatabaseOption("my_database"))
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .create_database(CreateDatabaseRequest::builder()
        .database_name("my_database")
        .build()?)
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
status = client->CreateDatabase(milvus::CreateDatabaseRequest().WithDatabaseName("my_database"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createDatabase({ db_name: "my_database" });
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.CreateDatabaseAsync(new CreateDatabaseReq
{
    DatabaseName = "my_database"
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/databases/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database"
}'
```

</TabItem>
</Tabs>

## Step 3: Create an external collection.\{#step-3-create-an-external-collection}

Once the database is ready, you can create external collections in it. An external collection maps its columns to the data files you specify and attaches Lake-Search resources for the searches in that collection.

Unlike managed collections that require you to import your raw data into the collection, external collections generate metadata from your raw data via sub-second refresh operations.

The following example demonstrates how to set up the mapping relationship between collection fields and your data files. When creating the schema, specify the volume path and data format. This quickstart uses an Iceberg table. For the complete list of supported data sources and formats, see [Supported data sources and formats](./create-external-collection#support-data-sources).

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema = MilvusClient.create_schema(
    external_source='volume://my_volume/iceberg/metadata/00001-xxx.metadata.json',
    external_spec='{"format": "iceberg-table", "snapshot_id": "1234567890123456789"}'
)

schema.add_field(
    field_name="vector",
    datatype=DataType.FLOAT_VECTOR,
    dim=1536,
    # highlight-next
    external_field="embedding" # field name in the external data file
)

schema.add_field(
    field_name="product_id",
    datatype=DataType.VARCHAR,
    max_length=32,
    nullable=True,
    # highlight-next
    external_field="product_id"
)

schema.add_field(
    field_name="title",
    datatype=DataType.VARCHAR,
    max_length=512,
    nullable=True,
    # highlight-next
    external_field="title"
)

schema.add_field(
    field_name="main_category",
    datatype=DataType.VARCHAR,
    max_length=64,
    nullable=True,
    # highlight-next
    external_field="main_category"
)

schema.add_field(
    field_name="price",
    datatype=DataType.DOUBLE,
    nullable=True,
    # highlight-next
    external_field="price"
)

schema.add_field(
    field_name="average_rating",
    datatype=DataType.DOUBLE,
    nullable=True,
    # highlight-next
    external_field="average_rating"
)

schema.add_field(
    field_name="rating_number",
    datatype=DataType.INT64,
    nullable=True,
    # highlight-next
    external_field="rating_number"
)
```

</TabItem>

<TabItem value='java'>

```java
JsonObject externalSpec = new JsonObject();
externalSpec.addProperty("format", "iceberg-table");
externalSpec.addProperty("snapshot_id", "1234567890123456789");

CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .externalSource("volume://my_volume/iceberg/metadata/00001-xxx.metadata.json")
        .externalSpec(externalSpec)
        .build();

schema.addField(AddFieldReq.builder()
        .fieldName("vector")
        .dataType(DataType.FloatVector)
        .dimension(1536)
        .externalField("embedding")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("product_id")
        .dataType(DataType.VarChar)
        .maxLength(32)
        .isNullable(true)
        .externalField("product_id")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("title")
        .dataType(DataType.VarChar)
        .maxLength(512)
        .isNullable(true)
        .externalField("title")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("main_category")
        .dataType(DataType.VarChar)
        .maxLength(64)
        .isNullable(true)
        .externalField("main_category")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("price")
        .dataType(DataType.Double)
        .isNullable(true)
        .externalField("price")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("average_rating")
        .dataType(DataType.Double)
        .isNullable(true)
        .externalField("average_rating")
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("rating_number")
        .dataType(DataType.Int64)
        .isNullable(true)
        .externalField("rating_number")
        .build());
```

</TabItem>

<TabItem value='go'>

```go
schema := entity.NewSchema().
    WithExternalSource("volume://my_volume/iceberg/metadata/00001-xxx.metadata.json").
    WithExternalSpec(`{"format": "iceberg-table", "snapshot_id": "1234567890123456789"}`).
    WithField(entity.NewField().
        WithName("vector").
        WithDataType(entity.FieldTypeFloatVector).
        WithDim(1536).
        WithExternalField("embedding")).
    WithField(entity.NewField().
        WithName("product_id").
        WithDataType(entity.FieldTypeVarChar).
        WithMaxLength(32).
        WithNullable(true).
        WithExternalField("product_id")).
    WithField(entity.NewField().
        WithName("title").
        WithDataType(entity.FieldTypeVarChar).
        WithMaxLength(512).
        WithNullable(true).
        WithExternalField("title")).
    WithField(entity.NewField().
        WithName("main_category").
        WithDataType(entity.FieldTypeVarChar).
        WithMaxLength(64).
        WithNullable(true).
        WithExternalField("main_category")).
    WithField(entity.NewField().
        WithName("price").
        WithDataType(entity.FieldTypeDouble).
        WithNullable(true).
        WithExternalField("price")).
    WithField(entity.NewField().
        WithName("average_rating").
        WithDataType(entity.FieldTypeDouble).
        WithNullable(true).
        WithExternalField("average_rating")).
    WithField(entity.NewField().
        WithName("rating_number").
        WithDataType(entity.FieldTypeInt64).
        WithNullable(true).
        WithExternalField("rating_number"))
```

</TabItem>

<TabItem value='rust'>

```rust
let schema = CollectionSchema::new()
    .external_source("volume://my_volume/iceberg/metadata/00001-xxx.metadata.json")
    .external_spec(json!({
        "format": "iceberg-table",
        "snapshot_id": "1234567890123456789"
    }))
    .add_field(FieldSchema::new().name("vector").data_type(DataType::FloatVector).dimension(1536).external_field("embedding"))
    .add_field(FieldSchema::new().name("product_id").data_type(DataType::VarChar).max_length(32).nullable(true).external_field("product_id"))
    .add_field(FieldSchema::new().name("title").data_type(DataType::VarChar).max_length(512).nullable(true).external_field("title"))
    .add_field(FieldSchema::new().name("main_category").data_type(DataType::VarChar).max_length(64).nullable(true).external_field("main_category"))
    .add_field(FieldSchema::new().name("price").data_type(DataType::Double).nullable(true).external_field("price"))
    .add_field(FieldSchema::new().name("average_rating").data_type(DataType::Double).nullable(true).external_field("average_rating"))
    .add_field(FieldSchema::new().name("rating_number").data_type(DataType::Int64).nullable(true).external_field("rating_number"));
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->WithExternalSource("volume://my_volume/iceberg/metadata/00001-xxx.metadata.json");
schema->WithExternalSpec({
    {"format", "iceberg-table"},
    {"snapshot_id", "1234567890123456789"},
});

schema->AddField(milvus::FieldSchema()
    .WithName("vector")
    .WithDataType(milvus::DataType::FLOAT_VECTOR)
    .WithDimension(1536)
    .WithExternalField("embedding"));
schema->AddField(milvus::FieldSchema()
    .WithName("product_id")
    .WithDataType(milvus::DataType::VARCHAR)
    .WithMaxLength(32)
    .WithNullable(true)
    .WithExternalField("product_id"));
schema->AddField(milvus::FieldSchema()
    .WithName("title")
    .WithDataType(milvus::DataType::VARCHAR)
    .WithMaxLength(512)
    .WithNullable(true)
    .WithExternalField("title"));
schema->AddField(milvus::FieldSchema()
    .WithName("main_category")
    .WithDataType(milvus::DataType::VARCHAR)
    .WithMaxLength(64)
    .WithNullable(true)
    .WithExternalField("main_category"));
schema->AddField(milvus::FieldSchema()
    .WithName("price")
    .WithDataType(milvus::DataType::DOUBLE)
    .WithNullable(true)
    .WithExternalField("price"));
schema->AddField(milvus::FieldSchema()
    .WithName("average_rating")
    .WithDataType(milvus::DataType::DOUBLE)
    .WithNullable(true)
    .WithExternalField("average_rating"));
schema->AddField(milvus::FieldSchema()
    .WithName("rating_number")
    .WithDataType(milvus::DataType::INT64)
    .WithNullable(true)
    .WithExternalField("rating_number"));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const schema = [
    {
        name: "vector",
        data_type: DataType.FloatVector,
        type_params: { dim: "1536" },
        external_field: "embedding",
    },
    {
        name: "product_id",
        data_type: DataType.VarChar,
        type_params: { max_length: "32" },
        nullable: true,
        external_field: "product_id",
    },
    {
        name: "title",
        data_type: DataType.VarChar,
        type_params: { max_length: "512" },
        nullable: true,
        external_field: "title",
    },
    {
        name: "main_category",
        data_type: DataType.VarChar,
        type_params: { max_length: "64" },
        nullable: true,
        external_field: "main_category",
    },
    {
        name: "price",
        data_type: DataType.Double,
        nullable: true,
        external_field: "price",
    },
    {
        name: "average_rating",
        data_type: DataType.Double,
        nullable: true,
        external_field: "average_rating",
    },
    {
        name: "rating_number",
        data_type: DataType.Int64,
        nullable: true,
        external_field: "rating_number",
    },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
var schema = new CollectionSchema
{
    ExternalSource = "volume://my_volume/iceberg/metadata/00001-xxx.metadata.json",
    ExternalSpec = "{\"format\":\"iceberg-table\",\"snapshot_id\":\"1234567890123456789\"}"
};
schema.Fields.Add(new FieldSchema("vector", DataType.FloatVector) { Dimension = 1536, ExternalField = "embedding" });
schema.Fields.Add(FieldSchema.CreateVarchar("product_id", 32, nullable: true) { ExternalField = "product_id" });
schema.Fields.Add(FieldSchema.CreateVarchar("title", 512, nullable: true) { ExternalField = "title" });
schema.Fields.Add(FieldSchema.CreateVarchar("main_category", 64, nullable: true) { ExternalField = "main_category" });
schema.Fields.Add(new FieldSchema("price", DataType.Double) { Nullable = true, ExternalField = "price" });
schema.Fields.Add(new FieldSchema("average_rating", DataType.Double) { Nullable = true, ExternalField = "average_rating" });
schema.Fields.Add(new FieldSchema("rating_number", DataType.Int64) { Nullable = true, ExternalField = "rating_number" });
```

</TabItem>

<TabItem value='bash'>

```bash
export schema='{
    "externalSource": "volume://my_volume/iceberg/metadata/00001-xxx.metadata.json",
    "externalSpec": "{\"format\": \"iceberg-table\", \"snapshot_id\": \"1234567890123456789\"}",
    "fields": [
        {
            "fieldName": "vector",
            "dataType": "FloatVector",
            "elementTypeParams": {
                "dim": "1536"
            },
            "externalField": "embedding"
        },
        {
            "fieldName": "product_id",
            "dataType": "VarChar",
            "elementTypeParams": {
                "max_length": "32"
            },
            "nullable": true,
            "externalField": "product_id"
        },
        {
            "fieldName": "title",
            "dataType": "VarChar",
            "elementTypeParams": {
                "max_length": "512"
            },
            "nullable": true,
            "externalField": "title"
        },
        {
            "fieldName": "main_category",
            "dataType": "VarChar",
            "elementTypeParams": {
                "max_length": "64"
            },
            "nullable": true,
            "externalField": "main_category"
        },
        {
            "fieldName": "price",
            "dataType": "Double",
            "nullable": true,
            "externalField": "price"
        },
        {
            "fieldName": "average_rating",
            "dataType": "Double",
            "nullable": true,
            "externalField": "average_rating"
        },
        {
            "fieldName": "rating_number",
            "dataType": "Int64",
            "nullable": true,
            "externalField": "rating_number"
        }
    ]
}'
```

</TabItem>
</Tabs>

Then you can create a collection with the above schema. If you decide to use the default database, you can safely skip the `db_name` parameter.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.use_database(
    db_name="my_database"
)

# create the collection
client.create_collection(
    collection_name="my_collection",
    schema=schema
)
```

</TabItem>

<TabItem value='java'>

```java
client.useDatabase("my_database");

CreateCollectionReq createReq = CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(schema)
        .build();
client.createCollection(createReq);
```

</TabItem>

<TabItem value='go'>

```go
err = client.UseDatabase(ctx, milvusclient.NewUseDatabaseOption("my_database"))
if err != nil {
    // handle error
}

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("my_collection", schema))
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client.use_database("my_database").await?;

client
    .create_collection(CreateCollectionRequest::builder()
        .collection_name("my_collection")
        .schema(schema)
        .build()?)
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
status = client->UseDatabase("my_database");
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreateCollection(milvus::CreateCollectionRequest()
    .WithCollectionName("my_collection")
    .WithCollectionSchema(schema));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.useDatabase({ db_name: "my_database" });

await client.createCollection({
    collection_name: "my_collection",
    fields: schema,
    external_source: "volume://my_volume/iceberg/metadata/00001-xxx.metadata.json",
    external_spec: JSON.stringify({
        format: "iceberg-table",
        snapshot_id: "1234567890123456789",
    }),
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.UseDatabaseAsync(new UseDatabaseReq { DatabaseName = "my_database" });

// create the collection
await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = "my_collection",
    Schema = schema
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"my_collection\",
    \"schema\": $schema
}"
```

</TabItem>
</Tabs>


### Use a collection from a dedicated cluster as the data source\{#use-a-collection-from-a-dedicated-cluster-as-the-data-source}

The steps above create an external collection from data files on an external volume. You can also use a collection on another dedicated cluster as the data source: when creating the schema, set `external_source` to the `milvus://` URI of the source collection.

On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another dedicated cluster compatible with Milvus v3.0.x in the same project and region. The scheme must be lowercase, all three segments are required (including `default` as the database name), and a single trailing slash is tolerated.

- The source is a regular collection (not another external collection) on **a dedicated cluster compatible with Milvus v3.0.x** in the **same project and region** as the target.

- Connect to the project endpoint with your API key and the query cluster ID (in Python, `option={"cluster_id": "<query cluster id>"}`).

- Cross-cluster sources (`milvus://`) are available through SDKs and the RESTful API only in the current release — the console does not support this source type. Cloud providers: **AWS regions are supported.**

Create the collection with the schema as usual. For each field, set `external_field` to the name of the corresponding field in the source collection. You can omit `external_spec`, because the format of a `milvus://` source defaults to `milvus-table`.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

# Connect to the project endpoint with an API key and the query cluster ID
client = MilvusClient(
    uri="https://{project-id}.{region}.api.zillizcloud.com",
    token="YOUR_API_KEY",
    db_name="my_database",
    option={"cluster_id": "<query cluster id>"}
)

# Point the schema to the source collection; external_spec is omitted
schema = MilvusClient.create_schema(
    external_source="milvus://in01-xxxxxxxxxxxxxxx/default/products"
)

# Map each field to the corresponding field in the source collection
schema.add_field(
    field_name="vector",
    datatype=DataType.FLOAT_VECTOR,
    dim=1536,
    external_field="embedding"
)

schema.add_field(
    field_name="product_id",
    datatype=DataType.VARCHAR,
    max_length=32,
    external_field="product_id"
)

schema.add_field(
    field_name="title",
    datatype=DataType.VARCHAR,
    max_length=512,
    external_field="title"
)

# Create the collection
client.create_collection(
    collection_name="my_collection",
    schema=schema
)
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "my_collection",
    "schema": {
        "externalSource": "milvus://in01-xxxxxxxxxxxxxxx/default/products",
        "fields": [
            {
                "fieldName": "vector",
                "dataType": "FloatVector",
                "elementTypeParams": {
                    "dim": "1536"
                },
                "externalField": "embedding"
            },
            {
                "fieldName": "product_id",
                "dataType": "VarChar",
                "elementTypeParams": {
                    "max_length": "32"
                },
                "externalField": "product_id"
            },
            {
                "fieldName": "title",
                "dataType": "VarChar",
                "elementTypeParams": {
                    "max_length": "512"
                },
                "externalField": "title"
            }
        ]
    }
}'
```

</TabItem>
</Tabs>

Create indexes and refresh the collection as described in Step 4. For an external collection created from a collection on another dedicated cluster (`milvus://`):

A refresh re-binds the external collection to the `external_source` passed in the request and syncs the latest data. Omitting `external_source` reuses the persisted source, and the refresh still syncs the latest data from it.

A refresh job transitions from `RefreshInProgress` to `RefreshCompleted` or `RefreshFailed`. A second refresh submitted while one is in progress is rejected. Refresh waits for index building to finish, so its duration scales with data size — from seconds to hours for large collections.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
job_id = client.refresh_external_collection(
    collection_name="my_collection",
    external_source="milvus://in01-xxxxxxxxxxxxxxx/default/products"
)
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "my_collection",
    "externalSource": "milvus://in01-xxxxxxxxxxxxxxx/default/products"
}'
```

</TabItem>
</Tabs>

Once the refresh completes, create a Lake-Search and conduct searches as described in Step 5 and Step 6. For details, see [Use a Collection from a Serving Cluster as Data Source](./use-collection-from-a-dedicated-cluster-as-data-source).


## Step 4: Create indexes and refresh the collection.\{#step-4-create-indexes-and-refresh-the-collection}

You can create indexes in an external database as you do in managed collections. All vector fields should be indexed, and you can select to index some scalar fields for fast metadata filtering. However, you need to call refresh to build the index.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()

# Add indexes
index_params.add_index(
    field_name="vector",
    index_type="AUTOINDEX",
    metric_type="COSINE"
)

index_params.add_index(
    field_name="main_category",
    index_type="AUTOINDEX"
)

client.create_index(
    db_name="my_database",
    collection_name="my_collection",
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
IndexParam vectorIndex = IndexParam.builder()
        .fieldName("vector")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
IndexParam categoryIndex = IndexParam.builder()
        .fieldName("main_category")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .build();

client.createIndex(CreateIndexReq.builder()
        .databaseName("my_database")
        .collectionName("my_collection")
        .indexParams(Arrays.asList(vectorIndex, categoryIndex))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
vectorIndex := index.NewAutoIndex(entity.COSINE)
categoryIndex := index.NewGenericIndex("main_category", map[string]string{
    index.IndexTypeKey: string(index.AUTOINDEX),
})

vectorTask, err := client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "vector", vectorIndex))
if err != nil {
    // handle error
}
err = vectorTask.Await(ctx)
if err != nil {
    // handle error
}

categoryTask, err := client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "main_category", categoryIndex))
if err != nil {
    // handle error
}
err = categoryTask.Await(ctx)
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .create_index(CreateIndexRequest::builder()
        .collection_name("my_collection")
        .index_params(vec![
            IndexParam::new().field_name("vector").index_type(IndexType::AutoIndex).metric_type(MetricType::Cosine),
            IndexParam::new().field_name("main_category").index_type(IndexType::AutoIndex),
        ])
        .build()?)
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
status = client->CreateIndex(milvus::CreateIndexRequest()
    .WithCollectionName("my_collection")
    .AddIndex(milvus::IndexDesc("vector", "vector", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE))
    .AddIndex(milvus::IndexDesc("main_category", "main_category", milvus::IndexType::AUTOINDEX)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createIndex([
    {
        db_name: "my_database",
        collection_name: "my_collection",
        field_name: "vector",
        index_type: "AUTOINDEX",
        metric_type: "COSINE",
    },
    {
        db_name: "my_database",
        collection_name: "my_collection",
        field_name: "main_category",
        index_type: "AUTOINDEX",
    },
]);
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Add indexes
await client.CreateIndexAsync(new CreateIndexReq
{
    DatabaseName = "my_database",
    CollectionName = "my_collection",
    Indexes = new[]
    {
        new IndexParam("vector", null, IndexType.AutoIndex, MetricType.Cosine),
        new IndexParam("main_category", null, IndexType.AutoIndex, null)
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
    {
        "fieldName": "vector",
        "metricType": "COSINE",
        "indexName": "vector",
        "indexType": "AUTOINDEX"
    },
    {
        "fieldName": "main_category",
        "indexName": "main_category",
        "indexType": "AUTOINDEX"
    }
]'

curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d "{
    \"dbName\": \"my_database\",
    \"collectionName\": \"my_collection\",
    \"indexParams\": $indexParams
}"
```

</TabItem>
</Tabs>

Then refresh the external collection. You can omit `externalSource` and `externalSpec` to reuse the collection schema, or provide both to refresh the collection schema from a new source.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# refresh the external database
job_id = client.refresh_external_collection(
    collection_name="my_collection"
)
```

</TabItem>

<TabItem value='java'>

```java
RefreshExternalCollectionResp refreshResp = client.refreshExternalCollection(
        RefreshExternalCollectionReq.builder()
                .collectionName("my_collection")
                .build());
long jobId = refreshResp.getJobId();
```

</TabItem>

<TabItem value='go'>

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    milvusclient.NewRefreshExternalCollectionOption("my_collection"))
if err != nil {
    // handle error
}
jobID := refreshResult.JobID
```

</TabItem>

<TabItem value='rust'>

```rust
let resp = client
    .refresh_external_collection(RefreshExternalCollectionRequest::builder()
        .collection_name("my_collection")
        .build()?)
    .await?;
let job_id = resp.job_id();
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::RefreshExternalCollectionResponse refresh_response;
status = client->RefreshExternalCollection(
    milvus::RefreshExternalCollectionRequest().WithCollectionName("my_collection"),
    refresh_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
int64_t jobId = refresh_response.JobID();
```

</TabItem>

<TabItem value='javascript'>

```javascript
const resp = await client.refreshExternalCollection({ collection_name: "my_collection" });
const jobId = resp.job_id;
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Refresh the external collection
var refreshResp = await client.RefreshExternalCollectionAsync(new RefreshExternalCollectionReq
{
    CollectionName = "my_collection"
});
long jobId = refreshResp.JobId;
```

</TabItem>

<TabItem value='bash'>

```bash
# Refresh the external collection
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/jobs/external_collection/refresh" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "my_collection"
}'

# job-xxxxxxxxxxxxxxxxxxx
```

</TabItem>
</Tabs>

Then you can create a loop to wrap the progress-monitoring calls and track the refresh operation's progress.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
progress = client.get_refresh_external_collection_progress(job_id=job_id)
```

</TabItem>

<TabItem value='java'>

```java
GetRefreshExternalCollectionProgressResp progressResp = client.getRefreshExternalCollectionProgress(
        GetRefreshExternalCollectionProgressReq.builder()
                .jobId(jobId)
                .build());
```

</TabItem>

<TabItem value='go'>

```go
progress, err := client.GetRefreshExternalCollectionProgress(ctx,
    milvusclient.NewGetRefreshExternalCollectionProgressOption(jobID))
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let progress = client
    .get_refresh_external_collection_progress(GetRefreshExternalCollectionProgressRequest::builder()
        .job_id(job_id)
        .build()?)
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::GetRefreshExternalCollectionProgressResponse progress_response;
status = client->GetRefreshExternalCollectionProgress(
    milvus::GetRefreshExternalCollectionProgressRequest().WithJobID(jobId),
    progress_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const progress = await client.getRefreshExternalCollectionProgress({ job_id: jobId });
```

</TabItem>

<TabItem value='csharp'>

```csharp
var progressResp = await client.GetRefreshExternalCollectionProgressAsync(new GetRefreshExternalCollectionProgressReq
{
    JobId = jobId
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl -s --request POST \
    --url "${PROJECT_ENDPOINT}/v2/vectordb/jobs/external_collection/describe" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    -d '{
        "jobId": "job-xxxxxxxxxxxxxxxxxxx"
    }'
```

</TabItem>
</Tabs>

## Step 5: Create a Lake-Search\{#step-5-create-a-lake-search}

Once your external collection is ready, you need to attach it to a Lake-Search for searches. The following command creates a cluster and returns its ID.

```bash
export CONTROL_PLANE_ENDPOINT="https://api.cloud.zilliz.com"

curl --request POST \
--url "${CONTROL_PLANE_ENDPOINT}/v2/clusters/createOnDemandCluster" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxxxxxxxxxxxxxxx",
    "regionId": "aws-us-west-2",
    "clusterName": "my-lake-search",
    "cuSize": 8,
    "autoSuspend": 60
}'

# inxx-xxxxxxxxxxxxx
```

By default, the cluster automatically suspends for 60 seconds after the last request, and you can set it to a value that suits your use cases.

## Step 6: Conduct searches.\{#step-6-conduct-searches}

When you need to conduct searches, queries, or hybrid searches, you can attach to the Lake-Search created in the previous step through a session.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
session = client.session(
    cluster_id="inxx-xxxxxxxxxxxxx"
)
# highlight-end

# 1536-dimensional vector
query_vector = [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, ..., 0.9029438446296592]
res = session.search(
    db_name="my_database",
    collection_name="my_collection",
    anns_field="vector",
    data=[query_vector],
    limit=3,
    output_fields=["product_id", "title", "main_category", "price", "average_rating", "rating_number"]
)
```

</TabItem>

<TabItem value='java'>

```java
MilvusClientV2Session session = client.session("inxx-xxxxxxxxxxxxx");

FloatVec queryVector = new FloatVec(Arrays.asList(
        0.3580376395471989f,
        -0.6023495712049978f,
        0.18414012509913835f,
        -0.26286205330961354f,
        0.9029438446296592f /* ...remaining dims */));

SearchResp searchResp = session.search(SearchReq.builder()
        .databaseName("my_database")
        .collectionName("my_collection")
        .annsField("vector")
        .data(Collections.singletonList(queryVector))
        .limit(3)
        .outputFields(Arrays.asList("product_id", "title", "main_category", "price", "average_rating", "rating_number"))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
// Note: session-based search (client.session + cluster-scoped search) is not
// supported in the Go SDK as of client/v3.0.0.
```

</TabItem>

<TabItem value='rust'>

```rust
let session = client.session("inxx-xxxxxxxxxxxxx")?;

let query_vector = vec![
    0.3580376395471989,
    -0.6023495712049978,
    0.18414012509913835,
    -0.26286205330961354,
    0.9029438446296592 /* ...remaining dims */,
];

let results = session
    .search(SearchRequest::builder()
        .database_name("my_database")
        .collection_name("my_collection")
        .vector_field("vector")
        .vectors(SearchVectors::Float(vec![query_vector]))
        .limit(3)
        .output_fields(["product_id", "title", "main_category", "price", "average_rating", "rating_number"])
        .build()?)
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::MilvusClientV2SessionPtr session;
status = client->Session("inxx-xxxxxxxxxxxxx", session);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::SearchResponse search_response;
milvus::SearchRequest search_request;
search_request.WithDatabaseName("my_database")
    .WithCollectionName("my_collection")
    .WithAnnsField("vector")
    .WithMetricType(milvus::MetricType::COSINE)
    .WithLimit(3)
    .WithOutputFields({"product_id", "title", "main_category", "price", "average_rating", "rating_number"})
    .AddFloatVector({0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f /* ...remaining dims */});
status = session->Search(search_request, search_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const session = client.session("inxx-xxxxxxxxxxxxx");

const queryVector = [
    0.3580376395471989,
    -0.6023495712049978,
    0.18414012509913835,
    -0.26286205330961354,
    0.9029438446296592 /* ...remaining dims */,
];

const res = await session.search({
    db_name: "my_database",
    collection_name: "my_collection",
    data: [queryVector],
    anns_field: "vector",
    limit: 3,
    output_fields: ["product_id", "title", "main_category", "price", "average_rating", "rating_number"],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
var session = client.Session("inxx-xxxxxxxxxxxxx");
var queryVector = new ReadOnlyMemory<float>(new[]
{
    0.3580376395471989f,
    -0.6023495712049978f,
    0.18414012509913835f,
    -0.26286205330961354f,
    0.9029438446296592f /* ...remaining dims */
});
var searchResp = await session.SearchAsync(new SearchReq
{
    DatabaseName = "my_database",
    CollectionName = "my_collection",
    VectorFieldName = "vector",
    Limit = 3,
    Parameters = new SearchParameters
    {
        OutputFields = { "product_id", "title", "main_category", "price", "average_rating", "rating_number" }
    },
    Vectors = [queryVector]
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${PROJECT_ENDPOINT}/v2/vectordb/entities/search?cluster_id=inxx-xxxxxxxxxxxxx" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "dbName": "my_database",
    "collectionName": "my_collection",
    "data": [
        [
            0.3580376395471989,
            -0.6023495712049978,
            0.18414012509913835,
            -0.26286205330961354,
            0.9029438446296592
        ]
    ],
    "annsField": "vector",
    "limit": 3,
    "outputFields": [
        "product_id",
        "title",
        "main_category",
        "price",
        "average_rating",
        "rating_number"
    ]
}'
```

</TabItem>
</Tabs>

Then, you can explore your data and find the most valuable subset. Then you can connect to a vector database, import the data into it, and serve it for production.
