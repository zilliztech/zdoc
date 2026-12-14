---
title: "Lake-Search のクイックスタート（外部コレクション） | Cloud"
slug: /quick-start-to-external-data-lake-search
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "外部データレイク検索では、コンピューティングリソースを継続的に稼働させることなく、外部ストレージ内のデータまたは Zilliz Cloud にインポートしたデータにゼロコピーでアクセスして、大規模なデータセットを検索できます。外部ボリュームまたはインポートしたファイルからコレクションを作成し、プロジェクトのデータプレーンエンドポイントを介してインデックスを構築してメタデータを更新し、検索またはクエリのワークロードを実行する必要がある場合にのみ Lake-Search を起動できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-quick-start-to-external-data-lake-search
sidebar_label: "Lake-Search のクイックスタート（外部コレクション）"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/quick-start-to-external-data-lake-search/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Lake-Search のクイックスタート（外部コレクション）

外部データレイク検索では、コンピューティングリソースを継続的に稼働させることなく、外部ストレージ内のデータまたは Zilliz Cloud にインポートしたデータにゼロコピーでアクセスして、大規模なデータセットを検索できます。外部ボリュームまたはインポートしたファイルからコレクションを作成し、プロジェクトのデータプレーンエンドポイントを介してインデックスを構築してメタデータを更新し、検索またはクエリのワークロードを実行する必要がある場合にのみ Lake-Search を起動できます。

そのための手順は次のとおりです。

## 事前準備\{#before-you-start}

- **ストレージ統合を作成すること。**

    ストレージ統合は、アクセス認証情報とともにデータの場所を記録するプロファイルです。ストレージ統合を設定するには、[AWS S3](./integrate-with-aws-s3)、[Google GCS](./integrate-with-gcp)、または [Azure](./integrate-with-azure-blob-storage) のストレージ統合を作成する手順に従い、ストレージ統合 ID を取得してください。

- **外部ボリュームを作成すること。**

    外部ボリュームは、ストレージ統合内のパスです。生データがそのパス上にあることを確認してください。同じストレージ統合から複数の外部ボリュームを作成できます。外部ボリュームを作成するには、[External Volumes](./external-volume#create-an-external-volume) を参照してください。

## ステップ 1: プロジェクトエンドポイントに接続する\{#step-1-connect-to-a-project-endpoint}

データベースを操作する前に、プロジェクトエンドポイントに接続します。Zilliz Cloud コンソールで Lake-Search を有効にすると、クイックスタートページでプロジェクトエンドポイントを取得できます。

<Admonition type="info" title="Notes">

外部コレクションの操作では、認証に **API key** が必要です。このフローは `username:password` 認証をサポートしていません。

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

## ステップ 2: データベースを作成する（任意）\{#step-2-optional-create-a-database}

Zilliz Cloud にはデフォルトデータベースが付属しています。デフォルトデータベースを使用する場合は、このステップをスキップしてください。次のようにデータベースを作成することもできます。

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

## ステップ 3: 外部コレクションを作成する\{#step-3-create-an-external-collection}

データベースの準備ができたら、その中に外部コレクションを作成できます。外部コレクションは、その列を指定したデータファイルにマッピングし、そのコレクションでの検索用に Lake-Search リソースをアタッチします。

生データをコレクションにインポートする必要があるマネージドコレクションとは異なり、外部コレクションは 1 秒未満のリフレッシュ操作を通じて生データからメタデータを生成します。

次の例は、コレクションフィールドとデータファイルの間のマッピング関係を設定する方法を示します。スキーマを作成するときに、ボリュームパスとデータ形式を指定します。このクイックスタートでは Iceberg テーブルを使用します。サポートされているデータソースと形式の完全な一覧については、[Supported data sources and formats](./create-external-collection#support-data-sources) を参照してください。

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

次に、上記のスキーマを使用してコレクションを作成できます。デフォルトデータベースを使用する場合は、`db_name` パラメーターを問題なく省略できます。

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


### 専用クラスターのコレクションをデータソースとして使用する\{#use-a-collection-from-a-dedicated-cluster-as-the-data-source}

上記の手順では、外部ボリューム上のデータファイルから外部コレクションを作成します。別の専用クラスター上のコレクションをデータソースとして使用することもできます。その場合は、スキーマの作成時に `external_source` をソースコレクションの `milvus://` URI に設定します。

Zilliz Cloud では、`external_source` は `volume://<volume_name>/<path>` と `milvus://<instance_id>/<db_name>/<collection_name>` の 2 つのスキームを受け入れます。`milvus://` スキームは、同じプロジェクトおよびリージョン内にある Milvus v3.0.x と互換性のある別の専用クラスター上のコレクションを指します。スキームは小文字である必要があり、3 つのセグメントはすべて必須です（データベース名として `default` を使用する場合も含む）。末尾のスラッシュは 1 つまで許容されます。

- ソースは、ターゲットと**同じプロジェクトおよびリージョン**内にある **Milvus v3.0.x と互換性のある専用クラスター**上の通常のコレクション（別の外部コレクションではない）です。

- API キーとクエリクラスター ID を使用してプロジェクトエンドポイントに接続します（Python の場合、`option={"cluster_id": "<query cluster id>"}`）。

- クロスクラスターソース（`milvus://`）は、現行リリースでは SDK と RESTful API を通じてのみ利用できます。コンソールはこのソースタイプをサポートしていません。クラウドプロバイダー：**AWS リージョンがサポートされています。**

通常どおり、スキーマを使用してコレクションを作成します。各フィールドについて、`external_field` をソースコレクション内の対応するフィールド名に設定します。`milvus://` ソースの形式はデフォルトで `milvus-table` になるため、`external_spec` は省略できます。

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

ステップ 4 の説明に従ってインデックスを作成し、コレクションをリフレッシュします。別の専用クラスター上のコレクションから作成した外部コレクション（`milvus://`）の場合：

リフレッシュすると、外部コレクションがリクエストで渡された `external_source` に再バインドされ、最新のデータが同期されます。`external_source` を省略すると、永続化されたソースが再利用され、そのソースから最新のデータが引き続き同期されます。

リフレッシュジョブは `RefreshInProgress` から `RefreshCompleted` または `RefreshFailed` に遷移します。進行中に送信された 2 回目のリフレッシュは拒否されます。リフレッシュはインデックスの構築完了を待機するため、その所要時間はデータサイズに応じて変わり、大規模なコレクションでは数秒から数時間に及ぶことがあります。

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

リフレッシュが完了したら、ステップ 5 とステップ 6 の説明に従って Lake-Search を作成し、検索を実行します。詳細は、[Use a コレクション from a Serving クラスター as Data Source](./use-collection-from-a-dedicated-cluster-as-data-source) を参照してください。


## ステップ 4: インデックスを作成してコレクションをリフレッシュする\{#step-4-create-indexes-and-refresh-the-collection}

外部データベースでは、マネージドコレクションの場合と同じようにインデックスを作成できます。すべてのベクトルフィールドにインデックスを作成する必要があります。また、高速なメタデータフィルタリングのために、一部のスカラーフィールドを選択してインデックスを作成できます。ただし、インデックスを構築するには refresh を呼び出す必要があります。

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

次に、外部コレクションをリフレッシュします。`externalSource` と `externalSpec` を省略するとコレクションスキーマを再利用でき、両方を指定すると新しいソースからコレクションスキーマをリフレッシュできます。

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

次に、進捗監視の呼び出しをラップするループを作成し、リフレッシュ操作の進捗を追跡できます。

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

## ステップ 5: Lake-Search を作成する\{#step-5-create-a-lake-search}

外部コレクションの準備ができたら、検索に使用する Lake-Search にアタッチする必要があります。次のコマンドはクラスターを作成し、その ID を返します。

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

デフォルトでは、クラスターは最後のリクエストから 60 秒後に自動的にサスペンドされます。この値はユースケースに合わせて設定できます。

## ステップ 6: 検索を実行する\{#step-6-conduct-searches}

検索、クエリ、またはハイブリッド検索を実行する必要がある場合は、セッションを介して前のステップで作成した Lake-Search にアタッチできます。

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

その後、データを探索し、最も価値の高いサブセットを見つけることができます。次に、ベクトルデータベースに接続し、データをインポートして、本番環境で提供できます。
