---
title: "Voyage AI | Cloud"
slug: /voyage-ai
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This topic describes how to configure and use Voyage AI embedding functions in Milvus. | Cloud"
type: origin
displayed_sidebar: default
token: shared-voyage-ai
sidebar_label: "Voyage AI"
sidebar_position: 2
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/embeddings-reranking/embedding-function/voyage-ai.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Voyage AI

This topic describes how to configure and use Voyage AI embedding functions in Zilliz Cloud.

## Choose an embedding model\{#choose-an-embedding-model}

Zilliz Cloud supports embedding models provided by Voyage AI. Below are the currently available embedding models for quick reference:

<table>
   <tr>
     <th><p>Model Name</p></th>
     <th><p>Dimensions</p></th>
     <th><p>Max Tokens</p></th>
     <th><p>Description</p></th>
   </tr>
   <tr>
     <td><p>voyage-3-large</p></td>
     <td><p>1,024 (default), 256, 512, 2,048</p></td>
     <td><p>32,000</p></td>
     <td><p>The best general-purpose and multilingual retrieval quality.</p></td>
   </tr>
   <tr>
     <td><p>voyage-3</p></td>
     <td><p>1,024</p></td>
     <td><p>32,000</p></td>
     <td><p>Optimized for general-purpose and multilingual retrieval quality. Refer to <a href="https://blog.voyageai.com/2024/09/18/voyage-3/">blog post</a> for details.</p></td>
   </tr>
   <tr>
     <td><p>voyage-3-lite</p></td>
     <td><p>512</p></td>
     <td><p>32,000</p></td>
     <td><p>Optimized for latency and cost. Refer to <a href="https://blog.voyageai.com/2024/09/18/voyage-3/">blog post</a> for details.</p></td>
   </tr>
   <tr>
     <td><p>voyage-code-3</p></td>
     <td><p>1,024 (default), 256, 512, 2,048</p></td>
     <td><p>32,000</p></td>
     <td><p>Optimized for code retrieval. Refer to <a href="https://blog.voyageai.com/2024/12/04/voyage-code-3/">blog post</a> for details.</p></td>
   </tr>
   <tr>
     <td><p>voyage-finance-2</p></td>
     <td><p>1,024</p></td>
     <td><p>32,000</p></td>
     <td><p>Optimized for finance retrieval and RAG. Refer to <a href="https://blog.voyageai.com/2024/06/03/domain-specific-embeddings-finance-edition-voyage-finance-2/">blog post</a> for details.</p></td>
   </tr>
   <tr>
     <td><p>voyage-law-2</p></td>
     <td><p>1,024</p></td>
     <td><p>16,000</p></td>
     <td><p>Optimized for legal retrieval and RAG. Also improved performance across all domains. Refer to <a href="https://blog.voyageai.com/2024/04/15/domain-specific-embeddings-and-retrieval-legal-edition-voyage-law-2/">blog post</a> for details.</p></td>
   </tr>
   <tr>
     <td><p>voyage-code-2</p></td>
     <td><p>1,536</p></td>
     <td><p>16,000</p></td>
     <td><p>Optimized for code retrieval (17% better than alternatives) / Previous generation of code embeddings. Refer to <a href="https://blog.voyageai.com/2024/01/23/voyage-code-2-elevate-your-code-retrieval/">blog post</a> for details.</p></td>
   </tr>
</table>

For details, refer to [Text embedding models](https://docs.voyageai.com/reference/embeddings-api).

## Before you start\{#before-you-start}

Before using a text embedding function, make sure the following prerequisites are met:

- **Choose an embedding model**

    Decide which embedding model to use, as this choice determines the embedding behavior and output format. See [Choose an embedding model](#choose-an-embedding-model) for details.

- **Integrate with Voyage AI and get your integration ID**

    You must create a model provider integration with Voyage AI and get your integration ID before using any embedding models provided by it. See [Integrate with Model Providers](./integrate-with-model-providers) for details.

- **Design a compatible collection schema**

    Plan your collection schema to include:

    - A text field (`VARCHAR`) for raw input text

    - A dense vector field whose data type and dimension match the selected embedding model

- **Prepare to work with raw text at insert and search time**

    With a text embedding function enabled, you insert and query raw text directly. Embeddings are generated automatically by the system.

## Step 1: Create a collection with a text embedding function\{#step-1-create-a-collection-with-a-text-embedding-function}

### Define schema fields\{#define-schema-fields}

To use an embedding function, create a collection with a specific schema. This schema must include at least three necessary fields:

- The primary field that uniquely identifies each entity in a collection.

- A `VARCHAR` field that stores raw data to be embedded.

- A vector field reserved to store dense vector embeddings that the text embedding function will generate for the `VARCHAR` field.

The following example defines a schema with one `VARCHAR` field `"document"` for storing text data and one vector field `"dense"` for storing dense embeddings to be generated by the text embedding function. Remember to set the vector dimension (`dim`) to match the output of your chosen embedding model.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType, Function, FunctionType

# Initialize client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a new schema for the collection
schema = client.create_schema()

# Add primary field "id"
schema.add_field("id", DataType.INT64, is_primary=True, auto_id=False)

# Add scalar field "document" for storing textual data
schema.add_field("document", DataType.VARCHAR, max_length=9000)

# Add vector field "dense" for storing embeddings.
# IMPORTANT: Set dim to match the exact output dimension of the embedding model.
schema.add_field("dense", DataType.FLOAT_VECTOR, dim=1024)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import java.util.Collections;

String CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT";
String TOKEN = "YOUR_CLUSTER_TOKEN";

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri(CLUSTER_ENDPOINT)
        .token(TOKEN)
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

CreateCollectionReq.CollectionSchema schema = client.createSchema();

schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .autoID(false)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("document")
        .dataType(DataType.VarChar)
        .maxLength(9000)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("dense")
        .dataType(DataType.FloatVector)
        .dimension(1024)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
// go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

schema := entity.NewSchema()
schema.WithField(entity.NewField().
    WithName("id").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true).
    WithIsAutoID(false),
).WithField(entity.NewField().
    WithName("document").
    WithDataType(entity.FieldTypeVarChar).
    WithMaxLength(9000),
).WithField(entity.NewField().
    WithName("dense").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(1024),
)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("document")
            .data_type(DataType::VarChar)
            .max_length(9000),
    )
    .add_field(
        FieldSchema::new()
            .name("dense")
            .data_type(DataType::FloatVector)
            .dimension(1024),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <memory>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField({"id", milvus::DataType::INT64, "", true, false});
schema->AddField(milvus::FieldSchema("document", milvus::DataType::VARCHAR).WithMaxLength(9000));
schema->AddField(milvus::FieldSchema("dense", milvus::DataType::FLOAT_VECTOR).WithDimension(1024));
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType, FunctionType } from "@zilliz/milvus2-sdk-node";

// nodejs

const client = new MilvusClient({
  address: 'YOUR_CLUSTER_ENDPOINT',
  token: 'YOUR_CLUSTER_TOKEN'
});

const schema = [
  {
    name: 'id',
    data_type: DataType.Int64,
    is_primary_key: true,
    autoID: false
  },
  {
    name: 'document',
    data_type: DataType.VarChar,
    max_length: 9000
  },
  {
    name: 'dense',
    data_type: DataType.FloatVector,
    dim: 1024
  }
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Types;

// Initialize client
MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

// Create a new schema for the collection
CollectionSchema schema = new()
{
    Fields =
    {
        // Add primary field "id"
        new FieldSchema("id", DataType.Int64, isPrimaryKey: true),
        // Add scalar field "document" for storing textual data
        FieldSchema.CreateVarchar("document", 9000),
        // Add vector field "dense" for storing embeddings.
        // IMPORTANT: Set dim to match the exact output dimension of the embedding model.
        new FieldSchema("dense", DataType.FloatVector) { Dimension = 1024 }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
export schema='{
  "autoID": false,
  "fields": [
    {
      "fieldName": "id",
      "dataType": "Int64",
      "isPrimary": true
    },
    {
      "fieldName": "document",
      "dataType": "VarChar",
      "elementTypeParams": {
        "max_length": 9000
      }
    },
    {
      "fieldName": "dense",
      "dataType": "FloatVector",
      "elementTypeParams": {
        "dim": 1024
      }
    }
  ]
}'
```

</TabItem>

</Tabs>

### Define the text embedding function\{#define-the-text-embedding-function}

The text embedding function automatically converts raw data stored in a `VARCHAR` field into embeddings and stores them into the explicitly defined vector field.

The example below adds a Function module (`voya`) that converts the scalar field `"document"` into embeddings, storing the resulting vectors in the `"dense"` vector field defined earlier.

Once you have defined your embedding function, add it to your collection schema. This instructs Zilliz Cloud to use the specified embedding function to process and store embeddings from your text data.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Define embedding function specifically for embedding model provider
text_embedding_function = Function(
    name="voya",                                  # Unique identifier for this embedding function
    function_type=FunctionType.TEXTEMBEDDING,     # Indicates a text embedding function
    input_field_names=["document"],               # Scalar field(s) containing text data to embed
    output_field_names=["dense"],                 # Vector field(s) for storing embeddings
    params={                                      # Provider-specific embedding parameters (function-level)
        "provider": "voyageai",                   # Must be set to "voyageai"
        "model_name": "voyage-3-large",                 # Specifies the embedding model to use
        # Zilliz Cloud only: "integration_id": "YOUR_INTEGRATION_ID"
        # "url": "https://api.voyageai.com/v1/embeddings",     # Defaults to the official endpoint if omitted
        # "dim": "1024",                           # Output dimension of the vector embeddings after truncation
        # "truncation": "true",                    # Whether to truncate the input texts to fit within the context length. Defaults to true.
    }
)

# Add the configured embedding function to your existing collection schema
schema.add_function(text_embedding_function)
```

</TabItem>

<TabItem value='java'>

```java
Function function = Function.builder()
        .functionType(FunctionType.TEXTEMBEDDING)
        .name("voya")
        .inputFieldNames(Collections.singletonList("document"))
        .outputFieldNames(Collections.singletonList("dense"))
        .param("provider", "voyageai")
        .param("model_name", "voyage-3-large")
        // Zilliz Cloud only: .param("integration_id", "YOUR_INTEGRATION_ID")
        .build();
schema.addFunction(function);
```

</TabItem>

<TabItem value='go'>

```go
// go

function := entity.NewFunction().
    WithName("voya").
    WithType(entity.FunctionTypeTextEmbedding).
    WithInputFields("document").
    WithOutputFields("dense").
    WithParam("provider", "voyageai").
    WithParam("model_name", "voyage-3-large")
// Zilliz Cloud only: function.WithParam("integration_id", "YOUR_INTEGRATION_ID")

schema.WithFunction(function)
```

</TabItem>

<TabItem value='rust'>

```rust
let function = Function::new()
    .name("voya")
    .function_type(FunctionType::TextEmbedding)
    .input_fields(["document"])
    .output_fields(["dense"])
    .param("provider", "voyageai")
    .param("model_name", "voyage-3-large");
// Zilliz Cloud only: function.param("integration_id", "YOUR_INTEGRATION_ID")

let schema = schema.add_function(function);
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::FunctionPtr function = std::make_shared<milvus::Function>("voya", milvus::FunctionType::TEXTEMBEDDING);
function->AddInputFieldName("document");
function->AddOutputFieldName("dense");
function->AddParam("provider", "voyageai");
function->AddParam("model_name", "voyage-3-large");
// Zilliz Cloud only: function->AddParam("integration_id", "YOUR_INTEGRATION_ID")

schema->AddFunction(function);
```

</TabItem>

<TabItem value='javascript'>

```javascript
// nodejs

const functions = [{
  name: 'voya',
  type: FunctionType.TEXTEMBEDDING,
  input_field_names: ['document'],
  output_field_names: ['dense'],
  params: {
    'provider': 'voyageai',
    'model_name': 'voyage-3-large'
    // Zilliz Cloud only: 'integration_id': 'YOUR_INTEGRATION_ID'
  }
}];
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Define embedding function specifically for embedding model provider
var textEmbeddingFunction = new Function(
    "voya",
    FunctionType.TextEmbedding,
    inputFieldNames: new[] { "document" },
    outputFieldNames: new[] { "dense" })
{
    Params = new Dictionary<string, string>
    {
        ["provider"] = "voyageai",
        ["model_name"] = "voyage-3-large"
    }
};

// Add the configured embedding function to your existing collection schema
schema.Functions.Add(textEmbeddingFunction);
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
export functionSchema='{
  "name": "voya",
  "type": "TEXTEMBEDDING",
  "inputFieldNames": [
    "document"
  ],
  "outputFieldNames": [
    "dense"
  ],
  "params": {
    "provider": "voyageai",
    "model_name": "voyage-3-large"
  }
}'
```

</TabItem>

</Tabs>

### Configure the index\{#configure-the-index}

After defining the schema with necessary fields and the built-in function, set up the index for your collection. To simplify this process, use `AUTOINDEX` as the `index_type`, an option that allows Zilliz Cloud to choose and configure the most suitable index type based on the structure of your data.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Prepare index parameters
index_params = client.prepare_index_params()

# Add AUTOINDEX to automatically select optimal indexing method
index_params.add_index(
    field_name="dense",
    index_type="AUTOINDEX",
    metric_type="COSINE"
)
```

</TabItem>

<TabItem value='java'>

```java
List<IndexParam> indexes = new ArrayList<>();
indexes.add(IndexParam.builder()
        .fieldName("dense")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
indexOption := milvusclient.NewCreateIndexOption("demo", "dense", index.NewAutoIndex(entity.COSINE))
```

</TabItem>

<TabItem value='rust'>

```rust
let index_params = vec![
    IndexParam::new()
        .field_name("dense")
        .index_type(IndexType::AutoIndex)
        .metric_type(MetricType::Cosine),
];
```

</TabItem>

<TabItem value='c++'>

```cpp
std::vector<milvus::IndexDesc> indexes = {
    milvus::IndexDesc("dense", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE)
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Prepare index parameters
const indexParams = {
  field_name: 'dense',
  index_type: 'AUTOINDEX',
  metric_type: 'COSINE',
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Prepare index parameters
var indexParams = new[]
{
    new IndexParam("dense", null, IndexType.AutoIndex, MetricType.Cosine)
};
```

</TabItem>

<TabItem value='bash'>

```bash
# Define the index parameters
indexParams='{
  "fieldName": "dense",
  "indexName": "dense_index",
  "indexType": "AUTOINDEX",
  "metricType": "COSINE"
}'
```

</TabItem>

</Tabs>

### Create the collection\{#create-the-collection}

Now create the collection using the schema and index parameters defined.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Create collection named "demo"
client.create_collection(
    collection_name='demo',
    schema=schema,
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
CreateCollectionReq requestCreate = CreateCollectionReq.builder()
        .collectionName("demo")
        .collectionSchema(schema)
        .indexParams(indexes)
        .build();
client.createCollection(requestCreate);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "log"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("demo", schema).WithIndexOptions(indexOption))
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use std::collections::HashMap;
use serde_json::json;

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name("demo")
            .schema(schema)
            .index_params(index_params)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
status = client->CreateCollection(milvus::CreateCollectionRequest()
                                .WithCollectionName("demo")
                                .WithIndexes(std::move(indexes))
                                .WithCollectionSchema(schema));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createCollection({
  collection_name: 'demo',
  fields: schema.fields,
  functions: [openaiFunc],
});

// Create the index on the dense vector field
await client.createIndex({
  collection_name: 'demo',
  ...indexParams,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Create collection named "demo"
await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = "demo",
    Schema = schema,
    Indexes = indexParams
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/collections/create" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "demo",
    "schema": {
      "fields": [
        { "fieldName": "id", "dataType": "Int64", "isPrimary": true },
        { "fieldName": "document", "dataType": "VarChar", "elementTypeParams": { "max_length": "9000" } },
        { "fieldName": "dense", "dataType": "FloatVector", "elementTypeParams": { "dim": "1536" } }
      ],
      "functions": [
        {
          "name": "openai_embedding",
          "type": "TextEmbedding",
          "inputFieldNames": ["document"],
          "outputFieldNames": ["dense"],
          "params": {
            "provider": "openai",
            "model_name": "text-embedding-3-small"
          }
        }
      ]
    },
    "indexParams": [
      {
        "fieldName": "dense",
        "indexName": "dense_index",
        "indexType": "AUTOINDEX",
        "metricType": "COSINE"
      }
    ]
  }'
```

</TabItem>

</Tabs>

## Step 2: Insert data\{#step-2-insert-data}

After setting up your collection and index, you're ready to insert your raw data. In this process, you need only to provide the raw text. The Function module we defined earlier automatically generates the corresponding sparse vector for each text entry.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Insert sample documents
client.insert('demo', [
    {'id': 1, 'document': 'Zilliz Cloud simplifies semantic search through embeddings.'},
    {'id': 2, 'document': 'Vector embeddings convert text into searchable numeric data.'},
    {'id': 3, 'document': 'Semantic search helps users find relevant information quickly.'},
])
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();
List<JsonObject> rows = Arrays.asList(
        gson.fromJson("{\"id\": 1, \"document\": \"Zilliz Cloud simplifies semantic search through embeddings.\"}", JsonObject.class),
        gson.fromJson("{\"id\": 2, \"document\": \"Vector embeddings convert text into searchable numeric data.\"}", JsonObject.class),
        gson.fromJson("{\"id\": 3, \"document\": \"Semantic search helps users find relevant information quickly.\"}", JsonObject.class)
);

client.insert(InsertReq.builder()
        .collectionName("demo")
        .data(rows)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
_, err = client.Insert(ctx, milvusclient.NewRowBasedInsertOption("demo",
    map[string]any{"id": int64(1), "document": "Zilliz Cloud simplifies semantic search through embeddings."},
    map[string]any{"id": int64(2), "document": "Vector embeddings convert text into searchable numeric data."},
    map[string]any{"id": int64(3), "document": "Semantic search helps users find relevant information quickly."},
))
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let rows = vec![
    json!({"id": 1, "document": "Zilliz Cloud simplifies semantic search through embeddings."}),
    json!({"id": 2, "document": "Vector embeddings convert text into searchable numeric data."}),
    json!({"id": 3, "document": "Semantic search helps users find relevant information quickly."}),
];

client
    .insert(
        InsertRequest::builder()
            .collection_name("demo")
            .rows(rows)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::EntityRows data = {
    {{"id", 1}, {"document", "Zilliz Cloud simplifies semantic search through embeddings."}},
    {{"id", 2}, {"document", "Vector embeddings convert text into searchable numeric data."}},
    {{"id", 3}, {"document", "Semantic search helps users find relevant information quickly."}}
};

milvus::InsertResponse insert_response;
status = client->Insert(milvus::InsertRequest()
                            .WithCollectionName("demo")
                            .WithRowsData(std::move(data)),
                        insert_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.insert({
  collection_name: 'demo',
  fields_data: [
    { id: 1, document: 'Zilliz Cloud simplifies semantic search through embeddings.' },
    { id: 2, document: 'Vector embeddings convert text into searchable numeric data.' },
    { id: 3, document: 'Semantic search helps users find relevant information quickly.' },
  ],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Insert sample documents
var rows = new List<IDictionary<string, object?>>
{
    new Dictionary<string, object?> { ["id"] = 1L, ["document"] = "Zilliz Cloud simplifies semantic search through embeddings." },
    new Dictionary<string, object?> { ["id"] = 2L, ["document"] = "Vector embeddings convert text into searchable numeric data." },
    new Dictionary<string, object?> { ["id"] = 3L, ["document"] = "Semantic search helps users find relevant information quickly." },
};

await client.InsertAsync(new InsertReq
{
    CollectionName = "demo",
    RowsData = rows
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/insert" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "demo",
    "data": [
      { "id": 1, "document": "Zilliz Cloud simplifies semantic search through embeddings." },
      { "id": 2, "document": "Vector embeddings convert text into searchable numeric data." },
      { "id": 3, "document": "Semantic search helps users find relevant information quickly." }
    ]
  }'
```

</TabItem>

</Tabs>

## Step 3: Search with text\{#step-3-search-with-text}

After data insertion, perform a semantic search using raw query text. Zilliz Cloud automatically converts your query into an embedding vector, retrieves relevant documents based on similarity, and returns the top-matching results.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Perform semantic search
results = client.search(
    collection_name='demo',
    data=['How does Zilliz Cloud handle semantic search?'], # Use text query rather than query vector
    anns_field='dense',   # Use the vector field that stores embeddings
    limit=1,
    output_fields=['document'],
)

print(results)
```

</TabItem>

<TabItem value='java'>

```java
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("demo")
        .data(Collections.singletonList(new EmbeddedText("How does Zilliz Cloud handle semantic search?")))
        .limit(1)
        .outputFields(Collections.singletonList("document"))
        .build());
List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}
```

</TabItem>

<TabItem value='go'>

```go
searchResults, err := client.Search(ctx, milvusclient.NewSearchOption(
    "demo",
    1,
    []entity.Vector{entity.Text("How does Zilliz Cloud handle semantic search?")},
).
    WithANNSField("dense").
    WithOutputFields("document"))
if err != nil {
    log.Fatal(err)
}
for _, rs := range searchResults {
    fmt.Println(rs.Fields)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let response = client
    .search(
        SearchRequest::builder()
            .collection_name("demo")
            .vector_field("dense")
            .vectors(SearchVectors::EmbeddedText(vec!["How does Zilliz Cloud handle semantic search?".into()]))
            .limit(1)
            .output_fields(["document"])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
auto request = milvus::SearchRequest()
               .WithCollectionName("demo")
               .AddEmbeddedText("How does Zilliz Cloud handle semantic search?")
               .WithLimit(1)
               .WithAnnsField("dense")
               .AddOutputField("document");

milvus::SearchResponse search_response;
status = client->Search(request, search_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const results = await client.search({
  collection_name: 'demo',
  data: ['How does Zilliz Cloud handle semantic search?'],
  anns_field: 'dense',
  limit: 1,
  output_fields: ['document'],
});
console.log(results);
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Perform semantic search
var results = await client.SearchAsync(new SearchReq
{
    CollectionName = "demo",
    VectorFieldName = "dense",
    Texts = new[] { "How does Zilliz Cloud handle semantic search?" }, // Use text query rather than query vector
    Limit = 1,
    Parameters = new SearchParameters { OutputFields = { "document" } }
});

Console.WriteLine(results);
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/search" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "demo",
    "data": ["How does Zilliz Cloud handle semantic search?"],
    "annsField": "dense",
    "limit": 1,
    "outputFields": ["document"]
  }'
```

</TabItem>

</Tabs>

## Next steps\{#next-steps}

After configuring the embedding function, refer to the [Function Overview](./function-and-model-inference-overview) for additional guidance on index configuration, data insertion examples, and semantic search operations.
