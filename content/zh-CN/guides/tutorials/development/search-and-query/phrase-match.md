---
title: "Phrase Match | Cloud"
slug: /phrase-match
sidebar_label: "Phrase Match"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "短语匹配允许您搜索包含查询词为精确短语的文档。默认情况下，这些词必须按相同顺序且彼此直接相邻出现。例如，查询 \"robotics machine learning\" 会匹配类似 \"…typical robotics machine learning models…\" 这样的文本，其中 \"robotics\"、\"machine\" 和 \"learning\" 按顺序出现，中间没有其他词。 | Cloud"
type: origin
token: zh-phrase-match
sidebar_position: 27
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/phrase-match/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Phrase Match

短语匹配允许您搜索包含查询词为精确短语的文档。默认情况下，这些词必须按相同顺序且彼此直接相邻出现。例如，查询 **"robotics machine learning"** 会匹配类似 *"…typical **robotics machine learning** models…"* 这样的文本，其中 **"robotics"**、**"machine"** 和 <strong>"learning"</strong> 按顺序出现，中间没有其他词。

然而，在现实场景中，严格的短语匹配可能过于死板。你可能希望匹配类似<em>"…machine learning models widely adopted in robotics…"</em>这样的文本。这里，相同的关键词存在，但并非相邻或按原始顺序排列。为处理这种情况，短语匹配支持 `slop` 参数，该参数引入了灵活性。`slop` 值定义了短语中各词项之间允许的位置偏移数量。例如，当`slop` 值为 1 时，对 <strong>"machine learning"</strong> 的查询可以匹配类似 *"...**machine** deep **learning**..."* 这样的文本，其中一个词（**"deep"**）分隔了原始词项。

## 概述\{#overview}

由 [Tantivy](https://github.com/quickwit-oss/tantivy) 搜索引擎库提供支持，短语匹配通过分析文档中单词的位置信息来工作。下图说明了该过程：

![HqFowmaDWhxrirbFPhRcd7fAnNe](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/HqFowmaDWhxrirbFPhRcd7fAnNe.png)

1. **文档分词**：当您将文档插入 Zilliz Cloud 时，文本会被 Analyzer 拆分为词元（单个单词或术语），并记录每个词元的位置信息。例如，**doc_1** 被分词为 **["machine" (pos=0), "learning" (pos=1), "boosts" (pos=2), "efficiency" (pos=3)]**。有关 Analyzer 的更多信息，请参阅[Analyzer 概述](./analyzer-overview)。

1. **创建倒排索引**：Zilliz Cloud 构建倒排索引，将每个词项映射到其出现的文档以及该词项在这些文档中的位置。

1. **短语匹配**：执行短语查询时，Zilliz Cloud 会在倒排索引中查找每个词元，并检查它们的位置，以确定它们是否按正确的顺序和邻近度出现。`slop` 参数控制匹配词元之间允许的最大位置数：

    - **slop = 0** 表示这些词项必须**按确切顺序且紧邻出现** （即，中间没有额外的词）。

        - 在示例中，只有**doc_1**（<strong>"machine"</strong>在**pos=0**，<strong>"learning"</strong>在**pos=1**）完全匹配。

    - **slop = 2**允许匹配的词元之间最多有两个位置的灵活性或重排。

        - 这允许反转顺序（**“学习机”**）或标记之间存在小间隙。

        - 因此，**doc_1**、**doc_2**（<strong>"learning"</strong>在**pos=0**，<strong>"machine"</strong>在**pos=1**）和**doc_3**（<strong>"learning"</strong>在**pos=1**，<strong>"machine"</strong>在**pos=2**）都匹配。

## 开启词组匹配\{#enable-phrase-match}

短语匹配适用于 `VARCHAR` 字段；在兼容 Milvus v3.0.x 的集群上，也适用于 `TEXT` 字段。

要启用短语匹配，请通过将 `enable_analyzer` 和 `enable_match` 参数都设置为 `True` 来配置 Collection Schema。此配置会对文本进行分词，并基于位置信息构建倒排索引，从而实现高效的短语匹配查询。

### 定义字段类型\{#define-schema-fields}

若要为特定的 `VARCHAR` 或 `TEXT` 字段启用短语匹配，请在定义字段 Schema 时将 `enable_analyzer` 和 `enable_match` 参数都设置为 `True`。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

# Set up a MilvusClient
CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT"
TOKEN = "YOUR_CLUSTER_TOKEN" 

client = MilvusClient(
    uri=CLUSTER_ENDPOINT,
    token=TOKEN 
)

# Create a schema for a new collection
schema = client.create_schema(enable_dynamic_field=False)

# Add a primary key field
schema.add_field(
    field_name="id",
    datatype=DataType.INT64,
    is_primary=True,
    auto_id=True
)

# Add a VARCHAR field configured for phrase matching
schema.add_field(
    field_name="text",                  # Name of the field
    # highlight-next-line
    datatype=DataType.VARCHAR,          # Field data type set as VARCHAR (string)
    max_length=1000,                    # Maximum string length
    # highlight-start
    enable_analyzer=True,               # Required. Enables text analysis
    enable_match=True,                  # Required. Enables inverted indexing for phrase matching
    # highlight-end
    # Optional: Use a custom analyzer for better phrase matching in specific languages.
    # analyzer_params = {"type": "english"}     # Example: English analyzer; uncomment to apply custom analyzer
)

# Add a vector field for embeddings
schema.add_field(
    field_name="embeddings",
    datatype=DataType.FLOAT_VECTOR,
    dim=5
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.HasCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.QueryResp;
import io.milvus.v2.service.vector.response.SearchResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.*;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .build();
schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .autoID(true)
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(1000)
        .enableAnalyzer(true)
        .enableMatch(true)
        // Optional: Use a custom analyzer for better phrase matching in specific languages.
        // .analyzerParams(Map.of("type", "english"))     // Example: English analyzer; uncomment to apply custom analyzer
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("embeddings")
        .dataType(DataType.FloatVector)
        .dimension(5)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"
APIKey := "YOUR_API_KEY"

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
    APIKey:  APIKey,
})

collectionName := "tech_articles" // Name your collection

schema := entity.NewSchema().WithName(collectionName).
        WithField(entity.NewField().WithName("id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true).WithIsAutoID(true)).
        WithField(entity.NewField().WithName("text").WithDataType(entity.FieldTypeVarChar).WithMaxLength(1000).WithEnableMatch(true).WithEnableAnalyzer(true)).
        WithField(entity.NewField().WithName("embeddings").WithDataType(entity.FieldTypeFloatVector).WithDim(5))
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;
use std::collections::HashMap;

// Set up a MilvusClient
let uri = "YOUR_CLUSTER_ENDPOINT";
let token = "YOUR_CLUSTER_TOKEN";

let client = ClientV2::new(
    &ConnectConfig::new().uri(uri).token(token),
)
.await?;

// Create a schema for a new collection
let schema = CollectionSchema::new()
    .enable_dynamic_field(false)
    // Add a primary key field
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true)
            .auto_id(true),
    )
    // Add a VARCHAR field configured for phrase matching
    .add_field(
        FieldSchema::new()
            .name("text")
            .data_type(DataType::VarChar)
            .max_length(1000)
            .enable_analyzer(true)
            .enable_match(true),
        // Optional: Use a custom analyzer for better phrase matching in specific languages.
        // .analyzer_params(serde_json::json!({"type": "english"}))  // Example: English analyzer; uncomment to apply custom analyzer
    )
    // Add a vector field for embeddings
    .add_field(
        FieldSchema::new()
            .name("embeddings")
            .data_type(DataType::FloatVector)
            .dimension(5),
    );
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

const std::string address = "YOUR_CLUSTER_ENDPOINT";
const std::string token = "YOUR_CLUSTER_TOKEN";

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{address, token};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField(milvus::FieldSchema("id", milvus::DataType::INT64, "", true, true));
schema->AddField(milvus::FieldSchema("text", milvus::DataType::VARCHAR).WithMaxLength(1000).EnableAnalyzer(true).EnableMatch(true));
schema->AddField(milvus::FieldSchema("embeddings", milvus::DataType::FLOAT_VECTOR).WithDimension(5));
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Set up a MilvusClient
const address = "YOUR_CLUSTER_ENDPOINT"
const token = "YOUR_CLUSTER_TOKEN"

const client = new MilvusClient({address, token})

const schema = {
  collection_name: 'tech_articles',
  fields: [
    {
      name: "id",
      description: "primary id",
      data_type: DataType.Int64,
      is_primary_key: true,
      autoID: true,
    },
    {
      name: "text",
      description: "text field for phrase matching",
      data_type: DataType.VarChar,
      max_length: 1000,
      enable_analyzer: true, // Enables text analysis
      enable_match: true,    // Enables inverted indexing for
    },
    {
      name: "embeddings",
      description: "vector field",
      data_type: DataType.FloatVector,
      dim: 5,
    },
  ],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Responses.Dql;
using Milvus.Client.V2.Types;
using System.Collections.Generic;

const string CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT";
const string TOKEN = "YOUR_CLUSTER_TOKEN";

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = CLUSTER_ENDPOINT,
    ApiKey = TOKEN
});

// Create a schema for a new collection
CollectionSchema schema = new()
{
    EnableDynamicFields = false,
    Fields =
    {
        // Add a primary key field
        new FieldSchema("id", DataType.Int64, isPrimaryKey: true, autoId: true),
        // Add a VARCHAR field configured for phrase matching
        FieldSchema.CreateVarchar("text", 1000, enableAnalyzer: true, enableMatch: true),
        new FieldSchema("embeddings", DataType.FloatVector) { Dimension = 5 }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
export idField='{
  "fieldName": "id",
  "dataType": "Int64",
  "isPrimary": true
}'

export textField='{
  "fieldName": "text",
  "dataType": "VarChar",
  "elementTypeParams": {
    "max_length": 1000,
    "enable_analyzer": true,
    "enable_match": true
  }
}'

export vectorField='{
  "fieldName": "embeddings",
  "dataType": "FloatVector",
  "elementTypeParams": {
    "dim": 5
  }
}'

export schema="{
  \"autoId\": true,
  \"enableDynamicField\": false,
  \"fields\": [
    $idField,
    $textField,
    $vectorField
  ]
}"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Create a collection with a VARCHAR field configured for phrase matching
zilliz collection create --collection-name tech_articles --schema '{
  "autoId": true,
  "enabledDynamicField": false,
  "fields": [
    {
      "fieldName": "id",
      "dataType": "Int64",
      "isPrimary": true
    },
    {
      "fieldName": "text",
      "dataType": "VarChar",
      "elementTypeParams": {
        "max_length": 1000,
        "enable_analyzer": true,
        "enable_match": true
      }
    },
    {
      "fieldName": "embeddings",
      "dataType": "FloatVector",
      "elementTypeParams": {
        "dim": 5
      }
    }
  ]
}' 
```

</TabItem>
</Tabs>

默认情况下，Zilliz Cloud 使用 [standard analyzer](./standard-analyzer)，该分析器会根据空格和标点对文本进行分词，并将文本转换为小写。

如果你的文本数据使用特定语言或格式，可以通过 `analyzer_params` 参数配置自定义分析器（例如 `{ "type": "english" }` 或 `{ "type": "jieba" }`）。

详细信息请参阅 [Analyzer 概述](./analyzer-overview)。

### 创建 Collection\{#create-collection}

字段定义完成后，参考如下代码创建 Collection：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Create the collection
COLLECTION_NAME = "tech_articles" # Name your collection

if client.has_collection(COLLECTION_NAME):
    client.drop_collection(COLLECTION_NAME)

client.create_collection(
    collection_name=COLLECTION_NAME,
    schema=schema
)
```

</TabItem>

<TabItem value='java'>

```java
String COLLECTION_NAME = "tech_articles"; // Name your collection

if (client.hasCollection(
        HasCollectionReq.builder()
            .collectionName(COLLECTION_NAME)
            .build()
    )) {
    client.dropCollection(
        DropCollectionReq.builder()
            .collectionName(COLLECTION_NAME)
            .build()
    );
}

client.createCollection(
    CreateCollectionReq.builder()
        .collectionName(COLLECTION_NAME)
        .collectionSchema(schema)
        .build()
);
```

</TabItem>

<TabItem value='go'>

```go
// Create the collection
client.DropCollection(ctx, milvusclient.NewDropCollectionOption(collectionName))

err = client.CreateCollection(ctx,
    milvusclient.NewCreateCollectionOption(collectionName, schema))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
// Create the collection
let collection_name = "tech_articles"; // Name your collection

if client
    .has_collection(
        HasCollectionRequest::builder()
            .collection_name(collection_name)
            .build()?,
    )
    .await?
    .exists()
{
    client
        .drop_collection(
            DropCollectionRequest::builder()
                .collection_name(collection_name)
                .build()?,
        )
        .await?;
}

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name(collection_name)
            .schema(schema)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
const auto collection_name = "tech_articles";

milvus::HasCollectionResponse response;
auto status = client->HasCollection(milvus::HasCollectionRequest().WithCollectionName(collection_name), response);
if (response.Has()) {
    status = client->DropCollection(milvus::DropCollectionRequest().WithCollectionName(collection_name));
}

status = client->CreateCollection(milvus::CreateCollectionRequest()
                                    .WithCollectionName(collection_name)
                                    .WithCollectionSchema(schema));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Create or recreate the collection if it already exists
const COLLECTION_NAME = "tech_articles"; // Name your collection

const hasCollection = await client.hasCollection({ collection_name: COLLECTION_NAME });

if (hasCollection.value) {
    await client.dropCollection({ collection_name: COLLECTION_NAME });
}

await client.createCollection(schema);
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Create the collection
const string COLLECTION_NAME = "tech_articles";

if (await client.HasCollectionAsync(new HasCollectionReq { CollectionName = COLLECTION_NAME }) is { Has: true })
{
    await client.DropCollectionAsync(new DropCollectionReq { CollectionName = COLLECTION_NAME });
}

await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = COLLECTION_NAME,
    Schema = schema
});
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
# check collection exist
export MILVUS_HOST="YOUR_CLUSTER_ENDPOINT"
export COLLECTION_NAME="tech_articles"
curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/collections/has" \
  -H "Content-Type: application/json" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"$COLLECTION_NAME\"
  }"

# drop existing collection
curl -X POST "http://${MILVUS_HOST}/v2/vectordb/collections/drop" \
  -H "Content-Type: application/json" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"${COLLECTION_NAME}\"
  }"

# create new collection
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
--data "{
    \"collectionName\": \"$COLLECTION_NAME\",
    \"schema\": $schema
}"  
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Create a collection with English analyzer for phrase matching
zilliz collection create --collection-name tech_articles --schema '{
  "autoId": true,
  "enabledDynamicField": false,
  "fields": [
    {
      "fieldName": "id",
      "dataType": "Int64",
      "isPrimary": true
    },
    {
      "fieldName": "text",
      "dataType": "VarChar",
      "elementTypeParams": {
        "max_length": 1000,
        "enable_analyzer": true,
        "enable_match": true,
        "analyzer_params": {
          "type": "english"
        }
      }
    },
    {
      "fieldName": "embeddings",
      "dataType": "FloatVector",
      "elementTypeParams": {
        "dim": 5
      }
    }
  ]
}' 
```

</TabItem>
</Tabs>

创建 Collection 后，在使用 Phrase Match 之前，请确保完成以下必要步骤：

- 向 Collection 中插入 Entity；

- 为每个向量字段创建索引；

- 将 Collection 加载到内存中。

<details>

<summary>Show example code</summary>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Insert sample data with text containing "machine learning" phrases
sample_data = [
    {
        "text": "Machine learning is a subset of artificial intelligence that focuses on algorithms.",
        "embeddings": [0.1, 0.2, 0.3, 0.4, 0.5]
    },
    {
        "text": "Deep learning machine algorithms require large datasets for training.",
        "embeddings": [0.2, 0.3, 0.4, 0.5, 0.6]
    },
    {
        "text": "The machine learning model showed excellent performance on the test set.",
        "embeddings": [0.3, 0.4, 0.5, 0.6, 0.7]
    },
    {
        "text": "Natural language processing and machine learning go hand in hand.",
        "embeddings": [0.4, 0.5, 0.6, 0.7, 0.8]
    },
    {
        "text": "This article discusses various learning machine techniques and applications.",
        "embeddings": [0.5, 0.6, 0.7, 0.8, 0.9]
    }
]

# Insert the data
client.insert(
    collection_name=COLLECTION_NAME,
    data=sample_data
)

# Index the vector field and load the collection
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embeddings",
    index_type="AUTOINDEX",
    index_name="embeddings_index",
    metric_type="COSINE"
)

client.create_index(collection_name=COLLECTION_NAME, index_params=index_params)

client.load_collection(collection_name=COLLECTION_NAME)
```

</TabItem>

<TabItem value='java'>

```java
// Insert sample data with text containing "machine learning" phrases
String COLLECTION_NAME = "tech_articles";

Gson gson = new Gson();
List<JsonObject> data = new ArrayList<>();

JsonObject row1 = new JsonObject();
row1.addProperty("text", "Machine learning is a subset of artificial intelligence that focuses on algorithms.");
row1.add("embeddings", gson.toJsonTree(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f, 0.5f)));
data.add(row1);

JsonObject row2 = new JsonObject();
row2.addProperty("text", "Deep learning machine algorithms require large datasets for training.");
row2.add("embeddings", gson.toJsonTree(Arrays.asList(0.2f, 0.3f, 0.4f, 0.5f, 0.6f)));
data.add(row2);

JsonObject row3 = new JsonObject();
row3.addProperty("text", "The machine learning model showed excellent performance on the test set.");
row3.add("embeddings", gson.toJsonTree(Arrays.asList(0.3f, 0.4f, 0.5f, 0.6f, 0.7f)));
data.add(row3);

JsonObject row4 = new JsonObject();
row4.addProperty("text", "Natural language processing and machine learning go hand in hand.");
row4.add("embeddings", gson.toJsonTree(Arrays.asList(0.4f, 0.5f, 0.6f, 0.7f, 0.8f)));
data.add(row4);

JsonObject row5 = new JsonObject();
row5.addProperty("text", "This article discusses various learning machine techniques and applications.");
row5.add("embeddings", gson.toJsonTree(Arrays.asList(0.5f, 0.6f, 0.7f, 0.8f, 0.9f)));
data.add(row5);
client.insert(InsertReq.builder().collectionName(COLLECTION_NAME).data(data).build());

client.createIndex(CreateIndexReq.builder()
        .collectionName(COLLECTION_NAME)
        .indexParams(Collections.singletonList(IndexParam.builder()
                .fieldName("embeddings")
                .indexName("embeddings_index")
                .indexType(IndexParam.IndexType.AUTOINDEX)
                .metricType(IndexParam.MetricType.COSINE)
                .build()))
        .build());
client.loadCollection(LoadCollectionReq.builder()
        .collectionName(COLLECTION_NAME)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
// Insert sample data with text containing "machine learning" phrases
_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption(collectionName).
    WithVarcharColumn("text", []string{
        "Machine learning is a subset of artificial intelligence that focuses on algorithms.",
        "Deep learning machine algorithms require large datasets for training.",
        "The machine learning model showed excellent performance on the test set.",
        "Natural language processing and machine learning go hand in hand.",
        "This article discusses various learning machine techniques and applications.",
    }).
    WithFloatVectorColumn("embeddings", 5, [][]float32{
        {0.1, 0.2, 0.3, 0.4, 0.5},
        {0.2, 0.3, 0.4, 0.5, 0.6},
        {0.3, 0.4, 0.5, 0.6, 0.7},
        {0.4, 0.5, 0.6, 0.7, 0.8},
        {0.5, 0.6, 0.7, 0.8, 0.9},
    }))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

// Index the vector field and load the collection
_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption(collectionName, "embeddings",
    index.NewAutoIndex(index.MetricType(entity.COSINE))))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

_, err = client.LoadCollection(ctx, milvusclient.NewLoadCollectionOption(collectionName))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let collection_name = "tech_articles";

// Insert sample data with text containing "machine learning" phrases
let data = vec![
    json!({"text": "Machine learning is a subset of artificial intelligence that focuses on algorithms.", "embeddings": [0.1, 0.2, 0.3, 0.4, 0.5]}),
    json!({"text": "Deep learning machine algorithms require large datasets for training.", "embeddings": [0.2, 0.3, 0.4, 0.5, 0.6]}),
    json!({"text": "The machine learning model showed excellent performance on the test set.", "embeddings": [0.3, 0.4, 0.5, 0.6, 0.7]}),
    json!({"text": "Natural language processing and machine learning go hand in hand.", "embeddings": [0.4, 0.5, 0.6, 0.7, 0.8]}),
    json!({"text": "This article discusses various learning machine techniques and applications.", "embeddings": [0.5, 0.6, 0.7, 0.8, 0.9]}),
];

// Insert the data
client
    .insert(
        InsertRequest::builder()
            .collection_name(collection_name)
            .rows(data)
            .build()?,
    )
    .await?;

// Index the vector field and load the collection
client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name(collection_name)
            .index_param(
                IndexParam::new()
                    .field_name("embeddings")
                    .index_name("embeddings_index")
                    .index_type(IndexType::AutoIndex)
                    .metric_type(MetricType::Cosine),
            )
            .build()?,
    )
    .await?;

client
    .load_collection(
        LoadCollectionRequest::builder()
            .collection_name(collection_name)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {
    {{"text", "Machine learning is a subset of artificial intelligence that focuses on algorithms."}, {"embeddings", std::vector<float>{0.1, 0.2, 0.3, 0.4, 0.5}}},
    {{"text", "Deep learning machine algorithms require large datasets for training."}, {"embeddings", std::vector<float>{0.2, 0.3, 0.4, 0.5, 0.6}}},
    {{"text", "The machine learning model showed excellent performance on the test set.", std::vector<float>{0.3, 0.4, 0.5, 0.6, 0.7}}},
    {{"text", "Natural language processing and machine learning go hand in hand."}, {"embeddings", std::vector<float>{0.4, 0.5, 0.6, 0.7, 0.8}}},
    {{"text", "This article discusses various learning machine techniques and applications."}, {"embeddings", std::vector<float>{0.5, 0.6, 0.7, 0.8, 0.9}}}
};

milvus::InsertResponse response;
auto status = client->Insert(milvus::InsertRequest()
                                .WithCollectionName(collection_name)
                                .WithRowsData(std::move(data))
                                , response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::IndexDesc index_vector("embeddings", "embeddings_index", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE);
status = client->CreateIndex(milvus::CreateIndexRequest()
                                    .WithCollectionName(collection_name)
                                    .AddIndex(std::move(index_vector)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadCollection(milvus::LoadCollectionRequest().WithCollectionName(collection_name));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Format and insert sample data for "machine learning" phrase matching
const COLLECTION_NAME = "tech_articles";

const sampleData = [
    {
        text: "Machine learning is a subset of artificial intelligence that focuses on algorithms.",
        embeddings: [0.1, 0.2, 0.3, 0.4, 0.5],
    },
    {
        text: "Deep learning machine algorithms require large datasets for training.",
        embeddings: [0.2, 0.3, 0.4, 0.5, 0.6],
    },
    {
        text: "The machine learning model showed excellent performance on the test set.",
        embeddings: [0.3, 0.4, 0.5, 0.6, 0.7],
    },
    {
        text: "Natural language processing and machine learning go hand in hand.",
        embeddings: [0.4, 0.5, 0.6, 0.7, 0.8],
    },
    {
        text: "This article discusses various learning machine techniques and applications.",
        embeddings: [0.5, 0.6, 0.7, 0.8, 0.9],
    },
];

// Insert the data into the collection
await client.insert({
    collection_name: COLLECTION_NAME,
    data: sampleData,
});

// Create an index on the vector field and load the collection
await client.createIndex({
    collection_name: COLLECTION_NAME,
    field_name: "embeddings",
    index_type: "AUTOINDEX",
    index_name: "embeddings_index",
    metric_type: "COSINE",
});

await client.loadCollection({
    collection_name: COLLECTION_NAME,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Insert sample data with text containing "machine learning" phrases
const string COLLECTION_NAME = "tech_articles";

await client.InsertAsync(new InsertReq
{
    CollectionName = COLLECTION_NAME,
    RowsData =
    [
        new Dictionary<string, object?> { ["text"] = "Machine learning is a subset of artificial intelligence that focuses on algorithms.", ["embeddings"] = new[] { 0.1f, 0.2f, 0.3f, 0.4f, 0.5f } },
        new Dictionary<string, object?> { ["text"] = "Deep learning machine algorithms require large datasets for training.", ["embeddings"] = new[] { 0.2f, 0.3f, 0.4f, 0.5f, 0.6f } },
        new Dictionary<string, object?> { ["text"] = "The machine learning model showed excellent performance on the test set.", ["embeddings"] = new[] { 0.3f, 0.4f, 0.5f, 0.6f, 0.7f } },
        new Dictionary<string, object?> { ["text"] = "Natural language processing and machine learning go hand in hand.", ["embeddings"] = new[] { 0.4f, 0.5f, 0.6f, 0.7f, 0.8f } },
        new Dictionary<string, object?> { ["text"] = "This article discusses various learning machine techniques and applications.", ["embeddings"] = new[] { 0.5f, 0.6f, 0.7f, 0.8f, 0.9f } }
    ]
});

await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = COLLECTION_NAME,
    Indexes = [ new IndexParam("embeddings", "embeddings_index", IndexType.AutoIndex, MetricType.Cosine) ]
});

await client.LoadCollectionAsync(new LoadCollectionReq { CollectionName = COLLECTION_NAME });
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
# Insert the data into the collection
curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/insert" \
  -H "Content-Type: application/json" \
  -H "Request-Timeout: 10" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "collectionName": "tech_articles",
    "data": [
      {
        "text": "Machine learning is a subset of artificial intelligence that focuses on algorithms.",
        "embeddings": [0.1, 0.2, 0.3, 0.4, 0.5]
      },
      {
        "text": "Deep learning machine algorithms require large datasets for training.",
        "embeddings": [0.2, 0.3, 0.4, 0.5, 0.6]
      },
      {
        "text": "The machine learning model showed excellent performance on the test set.",
        "embeddings": [0.3, 0.4, 0.5, 0.6, 0.7]
      },
      {
        "text": "Natural language processing and machine learning go hand in hand.",
        "embeddings": [0.4, 0.5, 0.6, 0.7, 0.8]
      },
      {
        "text": "This article discusses various learning machine techniques and applications.",
        "embeddings": [0.5, 0.6, 0.7, 0.8, 0.9]
      }
    ]
  }'
# Create an index on the vector field and load the collection
curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/indexes/create" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -H "Request-Timeout: 10" \
  -d '{
    "collectionName": "tech_articles",
    "indexParams": [
      {
        "fieldName": "embeddings",
        "indexName": "embeddings_index",
        "metricType": "COSINE",
        "indexType": "AUTOINDEX"
      }
    ]
  }'
    
curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/collections/load" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -H "Request-Timeout: 10" \
  -d '{
    "collectionName": "tech_articles"
  }'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Use PHRASE_MATCH in a query to filter documents
zilliz collection query --collection-name tech_articles --filter "PHRASE_MATCH(text, 'machine learning')" --output-fields "id,text"
```

</TabItem>
</Tabs>

</details>

## 使用词组匹配\{#use-phrase-match}

在 Collection Schema 中为 `VARCHAR` 或 `TEXT` 字段启用匹配后，您可以使用 `PHRASE_MATCH` 表达式执行短语匹配。

<Admonition type="info" title="注释">

`PHRASE_MATCH` 表达式不区分大小写。您可以使用 `PHRASE_MATCH` 或 `phrase_match`。

</Admonition>

### PHRASE_MATCH 表达式语法\{#phrase_match-expression-syntax}

使用 `PHRASE_MATCH` 表达式在搜索时指定字段、短语和可选的灵活性（`slop`）。语法如下：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
PHRASE_MATCH(field_name, phrase, slop)
```

</TabItem>

<TabItem value='java'>

```java
String filter = "PHRASE_MATCH(text, 'machine learning')";
```

</TabItem>

<TabItem value='go'>

```go
PHRASE_MATCH(field_name, phrase, slop)
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = "PHRASE_MATCH(text, 'machine learning')";
```

</TabItem>

<TabItem value='c++'>

```c++
const auto filter = R"(PHRASE_MATCH(text, 'machine learning'))";
```

</TabItem>

<TabItem value='javascript'>

```javascript
PHRASE_MATCH(field_name, phrase, slop)
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "PHRASE_MATCH(text, 'machine learning')";
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
export filter = "PHRASE_MATCH(field_name, phrase, slop)"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Query documents containing exactly "machine learning"
zilliz collection query --collection-name tech_articles --filter "PHRASE_MATCH(text, 'machine learning')" --output-fields "id,text" 
```

</TabItem>
</Tabs>

- `field_name`：您执行短语匹配的`VARCHAR`或`TEXT`字段的名称。

- `phrase`：要搜索的确切短语。

- `slop` (可选)：一个整数，指定匹配标记中允许的最大位置数。

    - `0`（默认）：仅匹配精确短语。示例：匹配目标为 **"machine learning"** 的过滤表达式将精确匹配 **"machine learning"**，但不匹配 <strong>"machine boosts learning"</strong> 或 **"learning machine"**。

    - `1`：允许细微变化，例如多一个词或位置稍有偏移。示例：匹配目标为 <strong>"machine learning"</strong> 的过滤表达式将匹配 **"machine boosts learning"**（<strong>"machine"</strong> 和 <strong>"learning"</strong> 之间有一个词），但不匹配 **"learning machine"**（词序颠倒）。

    - `2`：允许更多灵活性，包括颠倒词序或中间最多两个词。示例：匹配目标为 <strong>"machine learning"</strong> 的过滤表达式将匹配 **"learning machine"**（词序颠倒）或 **"machine quickly boosts learning"**（<strong>"machine"</strong> 和 <strong>"learning"</strong> 之间有两个词）。

### 短语匹配查询\{#query-with-phrase-match}

使用 `query()` 方法时，**PHRASE_MATCH** 用作标量过滤条件。此时，查询仅返回包含指定短语（允许有一定的间隔）的文档。

#### 示例：slop = 0（完全匹配）\{#example-slop-0-exact-match}

此示例返回包含确切短语 <strong>"machine learning"</strong> 且中间没有任何额外内容的文档。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Match documents containing exactly "machine learning"
filter = "PHRASE_MATCH(text, 'machine learning')"

result = client.query(
    collection_name=COLLECTION_NAME,
    # highlight-next-line
    filter=filter,
    output_fields=["id", "text"]
)

print("Query result: ", result)

# Expected output:
# Query result:  data: ["{'id': 461366973343948097, 'text': 'Machine learning is a subset of artificial intelligence that focuses on algorithms.'}", "{'id': 461366973343948099, 'text': 'The machine learning model showed excellent performance on the test set.'}", "{'id': 461366973343948100, 'text': 'Natural language processing and machine learning go hand in hand.'}"]
```

</TabItem>

<TabItem value='java'>

```java
String COLLECTION_NAME = "tech_articles";
String filter = "PHRASE_MATCH(text, 'machine learning')";
QueryResp result = client.query(QueryReq.builder()
        .collectionName(COLLECTION_NAME)
        .filter(filter)
        .outputFields(Arrays.asList("id", "text"))
        .build());

System.out.println("Query result: " + result);
// Output:
// QueryResp{queryResults=[QueryResult{entity={id=470744148279337632, text=Machine learning is a subset of artificial intelligence that focuses on algorithms.}}, QueryResult{entity={id=470744148279337634, text=The machine learning model showed excellent performance on the test set.}}, QueryResult{entity={id=470744148279337635, text=Natural language processing and machine learning go hand in hand.}}]}
```

</TabItem>

<TabItem value='go'>

```go
// Match documents containing exactly "machine learning"
filter := "PHRASE_MATCH(text, 'machine learning')"

resultSet, err := client.Query(ctx, milvusclient.NewQueryOption("tech_articles").
    WithFilter(filter).
    WithOutputFields("id", "text"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("Query result: ", resultSet)
// Output:
// Query result:  3 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
```

</TabItem>

<TabItem value='rust'>

```rust
// Match documents containing exactly "machine learning"
let filter = "PHRASE_MATCH(text, 'machine learning')";

let result = client
    .query(
        QueryRequest::builder()
            .collection_name("tech_articles")
            .filter(filter)
            .output_fields(["id", "text"])
            .build()?,
    )
    .await?;

println!("Query result: {:?}", result);
// Output:
// Query result: 3 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
```

</TabItem>

<TabItem value='c++'>

```c++
const auto filter = R"(PHRASE_MATCH(text, 'machine learning'))";

auto request = milvus::QueryRequest()
                       .WithCollectionName(collection_name)
                       .WithFilter(filter)
                       .AddOutputField("id")
                       .AddOutputField("text")
                       .WithLimit(100);

milvus::QueryResponse response;
auto status = client->Query(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::cout << "Query result: " << std::endl;
for (const auto& row : response.Rows()) {
    std::cout << row << std::endl;
}
// Output:
// Query result:
//   {"text": "Machine learning is a subset of artificial intelligence that focuses on algorithms.", "id": ...}
//   {"text": "The machine learning model showed excellent performance on the test set.", "id": ...}
//   {"text": "Natural language processing and machine learning go hand in hand.", "id": ...}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const COLLECTION_NAME = "tech_articles";
const filter = "PHRASE_MATCH(text, 'machine learning')";

const result = await client.query({
    collection_name: COLLECTION_NAME,
    filter: filter,
    output_fields: ["id", "text"]
});

console.log("Query result:", result.data);
// Output:
// Query result: [{"id": "1", "text": "Machine learning is a subset of artificial intelligence that focuses on algorithms."}, {"id": "3", "text": "The machine learning model showed excellent performance on the test set."}, {"id": "4", "text": "Natural language processing and machine learning go hand in hand."}]
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Match documents containing exactly "machine learning"
string filter = "PHRASE_MATCH(text, 'machine learning')";

QueryResp result = await client.QueryAsync(new QueryReq
{
    CollectionName = "tech_articles",
    Expression = filter,
    Parameters = new QueryParameters { OutputFields = { "id", "text" } }
});

Console.WriteLine("Query result: " + result);
// Output:
// Query result: 3 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/query" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -H "Request-Timeout: 10" \
  -d '{
    "collectionName": "tech_articles",
    "filter": "PHRASE_MATCH(text, '\''machine learning'\'')",
    "outputFields": ["id", "text"],
    "limit": 100
  }'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Search documents containing "learning machine" with slop=1
zilliz collection search --collection-name tech_articles --vector-field embeddings --vectors '[[0.1,0.2,0.3,0.4,0.5]]' --filter "PHRASE_MATCH(text, 'learning machine', 1)" --limit 10 --output-fields "id,text" 
```

</TabItem>
</Tabs>

### 按短语匹配搜索\{#search-with-phrase-match}

在搜索操作中，**PHRASE_MATCH** 用于在应用向量相似度排序之前对文档进行预过滤。这种两步法首先通过文本匹配缩小候选集，然后根据向量嵌入对这些候选进行重新排序。

#### 示例：slop = 1\{#example-slop-1}

在这里，我们允许有1的容差。该过滤器应用于包含短语 <strong>"learning machine"</strong> 的文档，具有一定的灵活性。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Example: Filter documents containing "learning machine" with slop=1
filter_slop1 = "PHRASE_MATCH(text, 'learning machine', 1)"

result_slop1 = client.search(
    collection_name=COLLECTION_NAME,
    anns_field="embeddings",
    data=[[0.1, 0.2, 0.3, 0.4, 0.5]],
    # highlight-next-line
    filter=filter_slop1,
    search_params={},
    limit=10,
    output_fields=["id", "text"]
)

print("Slop 1 result: ", result_slop1)

# Expected output:
# Slop 1 result:  data: [[{'id': 461366973343948098, 'distance': 0.9949367046356201, 'entity': {'text': 'Deep learning machine algorithms require large datasets for training.', 'id': 461366973343948098}}, {'id': 461366973343948101, 'distance': 0.9710607528686523, 'entity': {'text': 'This article discusses various learning machine techniques and applications.', 'id': 461366973343948101}}]]
```

</TabItem>

<TabItem value='java'>

```java
String COLLECTION_NAME = "tech_articles";
String filterSlop1 = "PHRASE_MATCH(text, 'learning machine', 1)";
List<Float> queryVector = Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f, 0.5f);
SearchResp resultSlop1 = client.search(SearchReq.builder()
        .collectionName(COLLECTION_NAME)
        .annsField("embeddings")
        .data(Collections.singletonList(queryVector))
        .filter(filterSlop1)
        .searchParams(Collections.emptyMap())
        .topK(10)
        .outputFields(Arrays.asList("id", "text"))
        .build());

System.out.println("Slop 1 result: " + resultSlop1);

System.out.println("Slop 1 result: " + resultSlop1);
// Output:
// Slop 1 result: 2 docs
//   {id: 470744148279337633, Score: 0.99493676, text: Deep learning machine algorithms require large datasets for training.}
//   {id: 470744148279337636, Score: 0.97106075, text: This article discusses various learning machine techniques and applications.}
```

</TabItem>

<TabItem value='go'>

```go
// Example: Filter documents containing "learning machine" with slop=1
filterSlop1 := "PHRASE_MATCH(text, 'learning machine', 1)"
queryVector := []float32{0.1, 0.2, 0.3, 0.4, 0.5}

resultSetsSlop1, err := client.Search(ctx, milvusclient.NewSearchOption(
    "tech_articles", // collectionName
    10,              // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("embeddings").
    WithFilter(filterSlop1).
    WithSearchParam("nprobe", "10").
    WithOutputFields("id", "text"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("resultSetsSlop1:", resultSetsSlop1)
// Output:
// resultSetsSlop1: 2 docs
//   Deep learning machine algorithms require large datasets for training.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='rust'>

```rust
// Example: Filter documents containing "learning machine" with slop=1
let filter = "PHRASE_MATCH(text, 'learning machine', 1)";

let result = client
    .search(
        SearchRequest::builder()
            .collection_name("tech_articles")
            .vector_field("embeddings")
            .vectors(SearchVectors::Float(vec![vec![0.1f32, 0.2, 0.3, 0.4, 0.5]]))
            .filter(filter)
            .output_fields(["id", "text"])
            .limit(10)
            .build()?,
    )
    .await?;

println!("Slop 1 result: {:?}", result);
// Output:
// Slop 1 result: 2 docs
//   Deep learning machine algorithms require large datasets for training.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='c++'>

```c++
const auto filter = R"(PHRASE_MATCH(text, 'learning machine', 1))";

std::vector<float> query_vector = {0.1, 0.2, 0.3, 0.4, 0.5};
auto request = milvus::SearchRequest()
                   .WithCollectionName(collection_name)
                   .WithAnnsField("embeddings")
                   .WithFilter(filter)
                   .WithLimit(10)
                   .AddOutputField("id")
                   .AddOutputField("text")
                   .AddFloatVector(query_vector);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::cout << "Slop 1 result:" << std::endl;
for (auto& result : response.Results().Results()) {
    milvus::EntityRows output_rows;
    result.OutputRows(output_rows);
    for (const auto& row : output_rows) {
        std::cout << row << std::endl;
    }
}
// Output:
// Slop 1 result: 2 docs
//   Deep learning machine algorithms require large datasets for training.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='javascript'>

```javascript
const COLLECTION_NAME = "tech_articles";
const filter_slop1 = "PHRASE_MATCH(text, 'learning machine', 1)";

const result_slop1 = await client.search({
  collection_name: COLLECTION_NAME,
  anns_field: "embeddings",
  data: [0.1, 0.2, 0.3, 0.4, 0.5],
  filter: filter_slop1,
  limit: 10,
  output_fields: ["id", "text"],
});

console.log("Slop 1 result:", result_slop1);
// Output:
// Slop 1 result: 2 docs
//   Deep learning machine algorithms require large datasets for training.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Example: Filter documents containing "learning machine" with slop=1
string filter = "PHRASE_MATCH(text, 'learning machine', 1)";

SearchResp result = await client.SearchAsync(new SearchReq
{
    CollectionName = "tech_articles",
    VectorFieldName = "embeddings",
    Vectors = [new[] { 0.1f, 0.2f, 0.3f, 0.4f, 0.5f }],
    Limit = 10,
    Parameters = new SearchParameters
    {
        Expression = filter,
        OutputFields = { "id", "text" }
    }
});

Console.WriteLine("Slop 1 result: " + result);
// Output:
// Slop 1 result: 2 docs
//   Deep learning machine algorithms require large datasets for training.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
export MILVUS_HOST="YOUR_CLUSTER_ENDPOINT"
export COLLECTION_NAME="tech_articles"
export AUTH_TOKEN="your_token_here"

# Search data
echo "Searching with PHRASE_MATCH filter (slop=1)..."
curl -X POST "http://${MILVUS_HOST}/v2/vectordb/entities/search" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"${COLLECTION_NAME}\",
    \"annsField\": \"embeddings\",
    \"data\": [[0.1, 0.2, 0.3, 0.4, 0.5]],
    \"filter\": \"PHRASE_MATCH(text, 'learning machine', 1)\",
    \"searchParams\": {},
    \"limit\": 10,
    \"outputFields\": [\"id\", \"text\"]
  }"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Search documents containing "machine learning" with slop=2
zilliz collection search --collection-name tech_articles --vector-field embeddings --vectors '[[0.1,0.2,0.3,0.4,0.5]]' --filter "PHRASE_MATCH(text, 'machine learning', 2)" --limit 10 --output-fields "id,text" 
```

</TabItem>
</Tabs>

#### 示例：slop = 2\{#example-slop-2}

此示例允许有 2 的容差，这意味着在 <strong>"machine"</strong> 和 <strong>"learning"</strong> 这两个词之间最多允许有两个额外的内容（或位置变换的词）。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Example: Filter documents containing "machine learning" with slop=2
filter_slop2 = "PHRASE_MATCH(text, 'machine learning', 2)"

result_slop2 = client.search(
    collection_name=COLLECTION_NAME,
    anns_field="embeddings",             # Vector field name
    data=[[0.1, 0.2, 0.3, 0.4, 0.5]],                 # Query vector
    # highlight-next-line
    filter=filter_slop2,                 # Filter expression
    search_params={},
    limit=10,                            # Maximum results to return
    output_fields=["id", "text"]
)

print("Slop 2 result: ", result_slop2)

# Expected output:
# Slop 2 result:  data: [[{'id': 461366973343948097, 'distance': 0.9999999403953552, 'entity': {'text': 'Machine learning is a subset of artificial intelligence that focuses on algorithms.', 'id': 461366973343948097}}, {'id': 461366973343948098, 'distance': 0.9949367046356201, 'entity': {'text': 'Deep learning machine algorithms require large datasets for training.', 'id': 461366973343948098}}, {'id': 461366973343948099, 'distance': 0.9864400029182434, 'entity': {'text': 'The machine learning model showed excellent performance on the test set.', 'id': 461366973343948099}}, {'id': 461366973343948100, 'distance': 0.9782319068908691, 'entity': {'text': 'Natural language processing and machine learning go hand in hand.', 'id': 461366973343948100}}, {'id': 461366973343948101, 'distance': 0.9710607528686523, 'entity': {'text': 'This article discusses various learning machine techniques and applications.', 'id': 461366973343948101}}]]
```

</TabItem>

<TabItem value='java'>

```java
// Example: Filter documents containing "machine learning" with slop=2
String filter_slop2 = "PHRASE_MATCH(text, 'machine learning', 2)";
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("tech_articles")
        .annsField("embeddings")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f})))
        .filter(filter_slop2)
        .searchParams(Collections.singletonMap("nprobe", "10"))
        .limit(10)
        .outputFields(Arrays.asList("id", "text"))
        .build());

System.out.println("Slop 2 result: " + resultSlop2);
// Output:
// Slop 2 result: 5 docs
//   {id: 470744148279337632, Score: 0.9999999, text: Machine learning is a subset of artificial intelligence that focuses on algorithms.}
//   {id: 470744148279337633, Score: 0.99493676, text: Deep learning machine algorithms require large datasets for training.}
//   {id: 470744148279337634, Score: 0.98644, text: The machine learning model showed excellent performance on the test set.}
//   {id: 470744148279337635, Score: 0.9782319, text: Natural language processing and machine learning go hand in hand.}
//   {id: 470744148279337636, Score: 0.97106075, text: This article discusses various learning machine techniques and applications.}
```

</TabItem>

<TabItem value='go'>

```go
// Example: Filter documents containing "machine learning" with slop=2
filterSlop2 := "PHRASE_MATCH(text, 'machine learning', 2)"
queryVector := []float32{0.1, 0.2, 0.3, 0.4, 0.5}

resultSetsSlop2, err := client.Search(ctx, milvusclient.NewSearchOption(
    "tech_articles", // collectionName
    10,              // limit, maximum results to return
    []entity.Vector{entity.FloatVector(queryVector)}, // query vector
).WithANNSField("embeddings"). // vector field name
    WithFilter(filterSlop2).    // filter expression
    WithSearchParam("nprobe", "10").
    WithOutputFields("id", "text"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("resultSetsSlop2:", resultSetsSlop2)
// Output:
// resultSetsSlop2: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='rust'>

```rust
// Example: Filter documents containing "machine learning" with slop=2
let filter = "PHRASE_MATCH(text, 'machine learning', 2)";

let result = client
    .search(
        SearchRequest::builder()
            .collection_name("tech_articles")
            .vector_field("embeddings")
            .vectors(SearchVectors::Float(vec![vec![0.1f32, 0.2, 0.3, 0.4, 0.5]]))
            .filter(filter)
            .output_fields(["id", "text"])
            .limit(10)
            .build()?,
    )
    .await?;

println!("Slop 2 result: {:?}", result);
// Output:
// Slop 2 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='c++'>

```c++
const auto filter = R"(PHRASE_MATCH(text, 'machine learning', 2))";

std::vector<float> query_vector = {0.1, 0.2, 0.3, 0.4, 0.5};
auto request = milvus::SearchRequest()
                   .WithCollectionName(collection_name)
                   .WithAnnsField("embeddings")
                   .WithFilter(filter)
                   .WithLimit(10)
                   .AddOutputField("id")
                   .AddOutputField("text")
                   .AddFloatVector(query_vector);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::cout << "Slop 2 result:" << std::endl;
for (auto& result : response.Results().Results()) {
    milvus::EntityRows output_rows;
    result.OutputRows(output_rows);
    for (const auto& row : output_rows) {
        std::cout << row << std::endl;
    }
}
// Output:
// Slop 2 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='javascript'>

```javascript
const COLLECTION_NAME = "tech_articles";
const filter_slop2 = "PHRASE_MATCH(text, 'machine learning', 2)";

const result_slop2 = await client.search({
  collection_name: COLLECTION_NAME,
  anns_field: "embeddings",
  data: [0.1, 0.2, 0.3, 0.4, 0.5],
  filter: filter_slop2,
  limit: 10,
  output_fields: ["id", "text"],
});

console.log("Slop 2 result:", result_slop2);
// Output:
// Slop 2 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Example: Filter documents containing "machine learning" with slop=2
string filter = "PHRASE_MATCH(text, 'machine learning', 2)";

SearchResp result = await client.SearchAsync(new SearchReq
{
    CollectionName = "tech_articles",
    VectorFieldName = "embeddings",
    Vectors = [new[] { 0.1f, 0.2f, 0.3f, 0.4f, 0.5f }],
    Limit = 10,
    Parameters = new SearchParameters
    {
        Expression = filter,
        OutputFields = { "id", "text" }
    }
});

Console.WriteLine("Slop 2 result: " + result);
// Output:
// Slop 2 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='bash'>

```bash
#restful
curl -X POST "http://${MILVUS_HOST}/v2/vectordb/entities/search" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"${COLLECTION_NAME}\",
    \"annsField\": \"embeddings\",
    \"data\": [[0.1, 0.2, 0.3, 0.4, 0.5]],
    \"filter\": \"PHRASE_MATCH(text, 'machine learning', 2)\",
    \"searchParams\": {},
    \"limit\": 10,
    \"outputFields\": [\"id\", \"text\"]
  }"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Search documents containing "machine learning" with slop=3
zilliz collection search --collection-name tech_articles --vector-field embeddings --vectors '[[0.1,0.2,0.3,0.4,0.5]]' --filter "PHRASE_MATCH(text, 'machine learning', 3)" --limit 10 --output-fields "id,text" 
```

</TabItem>
</Tabs>

#### 示例：slop = 3\{#example-slop-3}

在这个例子中，slop 为 3 提供了更大的灵活性。过滤器搜索**"机器学习"**，允许单词之间最多有三个词元位置。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Example: Filter documents containing "machine learning" with slop=3
filter_slop3 = "PHRASE_MATCH(text, 'machine learning', 3)"

result_slop3 = client.search(
    collection_name=COLLECTION_NAME,
    anns_field="embeddings",             # Vector field name
    data=[[0.1, 0.2, 0.3, 0.4, 0.5]],                 # Query vector
    # highlight-next-line
    filter=filter_slop3,                 # Filter expression
    search_params={},
    limit=10,                            # Maximum results to return
    output_fields=["id", "text"]
)

print("Slop 3 result: ", result_slop3)

# Expected output:
# Slop 3 result:  data: [[{'id': 461366973343948097, 'distance': 0.9999999403953552, 'entity': {'text': 'Machine learning is a subset of artificial intelligence that focuses on algorithms.', 'id': 461366973343948097}}, {'id': 461366973343948098, 'distance': 0.9949367046356201, 'entity': {'text': 'Deep learning machine algorithms require large datasets for training.', 'id': 461366973343948098}}, {'id': 461366973343948099, 'distance': 0.9864400029182434, 'entity': {'text': 'The machine learning model showed excellent performance on the test set.', 'id': 461366973343948099}}, {'id': 461366973343948100, 'distance': 0.9782319068908691, 'entity': {'text': 'Natural language processing and machine learning go hand in hand.', 'id': 461366973343948100}}, {'id': 461366973343948101, 'distance': 0.9710607528686523, 'entity': {'text': 'This article discusses various learning machine techniques and applications.', 'id': 461366973343948101}}]]
```

</TabItem>

<TabItem value='java'>

```java
// Example: Filter documents containing "machine learning" with slop=3
String filter_slop3 = "PHRASE_MATCH(text, 'machine learning', 3)";
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("tech_articles")
        .annsField("embeddings")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f})))
        .filter(filter_slop3)
        .searchParams(Collections.singletonMap("nprobe", "10"))
        .limit(10)
        .outputFields(Arrays.asList("id", "text"))
        .build());

System.out.println("Slop 3 result: " + resultSlop3);
// Output:
// Slop 3 result: 5 docs
//   {id: 470744148279337632, Score: 0.9999999, text: Machine learning is a subset of artificial intelligence that focuses on algorithms.}
//   {id: 470744148279337633, Score: 0.99493676, text: Deep learning machine algorithms require large datasets for training.}
//   {id: 470744148279337634, Score: 0.98644, text: The machine learning model showed excellent performance on the test set.}
//   {id: 470744148279337635, Score: 0.9782319, text: Natural language processing and machine learning go hand in hand.}
//   {id: 470744148279337636, Score: 0.97106075, text: This article discusses various learning machine techniques and applications.}
```

</TabItem>

<TabItem value='go'>

```go
// Example: Filter documents containing "machine learning" with slop=3
filterSlop3 := "PHRASE_MATCH(text, 'machine learning', 3)"
queryVector := []float32{0.1, 0.2, 0.3, 0.4, 0.5}

resultSetsSlop3, err := client.Search(ctx, milvusclient.NewSearchOption(
    "tech_articles", // collectionName
    10,              // limit, maximum results to return
    []entity.Vector{entity.FloatVector(queryVector)}, // query vector
).WithANNSField("embeddings"). // vector field name
    WithFilter(filterSlop3).    // filter expression
    WithSearchParam("nprobe", "10").
    WithOutputFields("id", "text"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println("resultSetsSlop3:", resultSetsSlop3)
// Output:
// resultSetsSlop3: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='rust'>

```rust
// Example: Filter documents containing "machine learning" with slop=3
let filter = "PHRASE_MATCH(text, 'machine learning', 3)";

let result = client
    .search(
        SearchRequest::builder()
            .collection_name("tech_articles")
            .vector_field("embeddings")
            .vectors(SearchVectors::Float(vec![vec![0.1f32, 0.2, 0.3, 0.4, 0.5]]))
            .filter(filter)
            .output_fields(["id", "text"])
            .limit(10)
            .build()?,
    )
    .await?;

println!("Slop 3 result: {:?}", result);
// Output:
// Slop 3 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='c++'>

```c++
const auto filter = R"(PHRASE_MATCH(text, 'machine learning', 3))";

std::vector<float> query_vector = {0.1, 0.2, 0.3, 0.4, 0.5};
auto request = milvus::SearchRequest()
                   .WithCollectionName(collection_name)
                   .WithAnnsField("embeddings")
                   .WithFilter(filter)
                   .WithLimit(10)
                   .AddOutputField("id")
                   .AddOutputField("text")
                   .AddFloatVector(query_vector);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::cout << "Slop 3 result:" << std::endl;
for (auto& result : response.Results().Results()) {
    milvus::EntityRows output_rows;
    result.OutputRows(output_rows);
    for (const auto& row : output_rows) {
        std::cout << row << std::endl;
    }
}
// Output:
// Slop 3 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='javascript'>

```javascript
const COLLECTION_NAME = "tech_articles";
const filter_slop3 = "PHRASE_MATCH(text, 'machine learning', 3)";

const result_slop3 = await client.search({
  collection_name: COLLECTION_NAME,
  anns_field: "embeddings",
  data: [0.1, 0.2, 0.3, 0.4, 0.5],
  filter: filter_slop3,
  limit: 10,
  output_fields: ["id", "text"],
});

console.log("Slop 3 result:", result_slop3);
// Output:
// Slop 3 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Example: Filter documents containing "machine learning" with slop=3
string filter = "PHRASE_MATCH(text, 'machine learning', 3)";

SearchResp result = await client.SearchAsync(new SearchReq
{
    CollectionName = "tech_articles",
    VectorFieldName = "embeddings",
    Vectors = [new[] { 0.1f, 0.2f, 0.3f, 0.4f, 0.5f }],
    Limit = 10,
    Parameters = new SearchParameters
    {
        Expression = filter,
        OutputFields = { "id", "text" }
    }
});

Console.WriteLine("Slop 3 result: " + result);
// Output:
// Slop 3 result: 5 docs
//   Machine learning is a subset of artificial intelligence that focuses on algorithms.
//   Deep learning machine algorithms require large datasets for training.
//   The machine learning model showed excellent performance on the test set.
//   Natural language processing and machine learning go hand in hand.
//   This article discusses various learning machine techniques and applications.
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl -X POST "http://${MILVUS_HOST}/v2/vectordb/entities/search" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"${COLLECTION_NAME}\",
    \"annsField\": \"embeddings\",
    \"data\": [[0.1, 0.2, 0.3, 0.4, 0.5]],
    \"filter\": \"PHRASE_MATCH(text, 'machine learning', 3)\",
    \"searchParams\": {},
    \"limit\": 10,
    \"outputFields\": [\"id\", \"text\"]
  }"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.

# Search documents containing "machine learning" with slop=3
zilliz collection search --collection-name tech_articles --vector-field embeddings --vectors '[[0.1,0.2,0.3,0.4,0.5]]' --filter "PHRASE_MATCH(text, 'machine learning', 3)" --limit 10 --output-fields "id,text"
```

</TabItem>
</Tabs>

## 注意事项\{#considerations}

- 为字段启用短语匹配会触发倒排索引的创建，这会消耗存储资源。在决定启用此功能时，请考虑对存储的影响，因为存储空间的占用会根据文本大小、唯一词元以及所使用的分析器而有所不同。

- 在 Schema 中定义 Analyzer 后，其设置将对该 Collection 永久生效。如果您认为不同的 Analyzer 更适合您的需求，可以考虑删除现有集合，并使用所需的 Analyzer 配置创建一个新 Collection。

- 短语匹配性能取决于文本的分词方式。在将 Analyzer 应用于整个 Collection 之前，请使用 `run_analyzer` 方法查看分词输出。有关更多信息，请参阅[Analyzer 概述](./analyzer-overview)。

- 过滤 `filter` 中的转义规则：

    - 表达式中用双引号或单引号括起来的字符被解释为字符串常量。如果字符串常量包含转义字符，则转义字符必须用转义序列表示。例如，使用`\\`来表示`\`，`\\t`来表示制表符`\t`，以及`\\n`来表示换行符。

    - 如果字符串常量用单引号括起来，常量内的单引号应表示为`\\'`，而双引号可以表示为`"`或`\\"`。示例：`'It\\'s milvus'`。

    - 如果一个字符串常量用双引号括起来，那么常量中的双引号应该表示为 `\\"` ，而单引号可以表示为`'` 或 `\\'` 。示例： `"He said \\"Hi\\""` 。

