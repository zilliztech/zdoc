---
title: "多向量混合搜索 | Cloud"
slug: /hybrid-search
sidebar_label: "多向量混合搜索"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在许多应用中，可以通过丰富的信息集来搜索对象，例如标题和描述，或者通过多种模态，如文本、图像和音频。例如，如果文本或图像与搜索查询的语义匹配，则应搜索包含一段文本和一张图像的推文。混合搜索通过结合跨这些不同字段的搜索来增强搜索体验。Zilliz Cloud 通过允许在多个向量字段上进行搜索，同时执行多个近似最近邻（ANN）搜索来支持这一点。如果您想同时搜索文本和图像、描述同一对象的多个文本字段，或者密集和稀疏向量以提高搜索质量，多向量混合搜索特别有用。 | Cloud"
type: origin
token: zh-hybrid-search
sidebar_position: 9
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/hybrid-search/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 多向量混合搜索

在许多应用中，可以通过丰富的信息集来搜索对象，例如标题和描述，或者通过多种模态，如文本、图像和音频。例如，如果文本或图像与搜索查询的语义匹配，则应搜索包含一段文本和一张图像的推文。混合搜索通过结合跨这些不同字段的搜索来增强搜索体验。Zilliz Cloud 通过允许在多个向量字段上进行搜索，同时执行多个近似最近邻（ANN）搜索来支持这一点。如果您想同时搜索文本和图像、描述同一对象的多个文本字段，或者密集和稀疏向量以提高搜索质量，多向量混合搜索特别有用。

![N5SKwwAIohqoa4b1KWpc7MeHny4](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/N5SKwwAIohqoa4b1KWpc7MeHny4.png)

多向量混合搜索整合了不同的搜索方法或跨多种模态的嵌入：

- **稀疏-密集向量搜索**：[稠密向量](./use-dense-vector)非常适合捕捉语义关系，而[稀疏向量](./use-sparse-vector)对于精确的关键字匹配非常有效。混合搜索结合了这些方法，提供了广泛的概念理解和准确的术语相关性，从而改善了搜索结果。通过利用每种方法的优势，混合搜索克服了不可分割方法的局限性，为复杂查询提供了更好的性能。这里有一个更详细的混合检索[指南](https://milvus.io/docs/full_text_search_with_milvus.md)，它将语义搜索与全文搜索相结合。

- **多模态向量搜索**：多模态向量搜索是一种强大的技术，它允许你跨多种数据类型进行搜索，包括文本、图像、音频等。这种方法的主要优势在于它能够将不同的模态统一成无缝且连贯的搜索体验。例如，在产品搜索中，用户可能输入文本查询来查找同时用文本和图像描述的产品。通过混合搜索方法结合这些模态，你可以提高搜索准确性或丰富搜索结果。

## 示例\{#example}

让我们考虑一个现实世界的用例，其中每个产品都包含文本描述和图像。根据可用数据，我们可以进行三种类型的搜索：

- **语义文本搜索**：这涉及使用密集向量查询产品的文本描述。文本嵌入可以使用 [BERT](https://zilliz.com/learn/explore-colbert-token-level-embedding-and-ranking-model-for-similarity-search?_gl=1*d243m9*_gcl_au*MjcyNTAwMzUyLjE3NDMxMzE1MjY.*_ga*MTQ3OTI4MDc5My4xNzQzMTMxNTI2*_ga_KKMVYG8YF2*MTc0NTkwODU0Mi45NC4xLjE3NDU5MDg4MzcuMC4wLjA.#A-Quick-Recap-of-BERT) 和[Transformers](https://zilliz.com/learn/NLP-essentials-understanding-transformers-in-AI?_gl=1*d243m9*_gcl_au*MjcyNTAwMzUyLjE3NDMxMzE1MjY.*_ga*MTQ3OTI4MDc5My4xNzQzMTMxNTI2*_ga_KKMVYG8YF2*MTc0NTkwODU0Mi45NC4xLjE3NDU5MDg4MzcuMC4wLjA.) 等模型或 [OpenAI](https://zilliz.com/learn/guide-to-using-openai-text-embedding-models) 等服务生成。

- **全文搜索**：在这里，我们使用与稀疏向量的关键词匹配来查询产品的文本描述。像 [BM25](https://zilliz.com/learn/mastering-bm25-a-deep-dive-into-the-algorithm-and-application-in-milvus) 这样的算法或 [BGE-M3](https://zilliz.com/learn/bge-m3-and-splade-two-machine-learning-models-for-generating-sparse-embeddings?_gl=1*1cde1oq*_gcl_au*MjcyNTAwMzUyLjE3NDMxMzE1MjY.*_ga*MTQ3OTI4MDc5My4xNzQzMTMxNTI2*_ga_KKMVYG8YF2*MTc0NTkwODU0Mi45NC4xLjE3NDU5MDg4MzcuMC4wLjA.#BGE-M3)、[SPLADE](https://zilliz.com/learn/bge-m3-and-splade-two-machine-learning-models-for-generating-sparse-embeddings?_gl=1*ov2die*_gcl_au*MjcyNTAwMzUyLjE3NDMxMzE1MjY.*_ga*MTQ3OTI4MDc5My4xNzQzMTMxNTI2*_ga_KKMVYG8YF2*MTc0NTkwODU0Mi45NC4xLjE3NDU5MDg4MzcuMC4wLjA.#SPLADE) 等稀疏嵌入模型可用于此目的。

- **多模态图像搜索**：此方法使用带有密集向量的文本查询对图像进行查询。图像嵌入可以使用 [CLIP](https://zilliz.com/learn/exploring-openai-clip-the-future-of-multimodal-ai-learning) 等模型生成。

本指南将结合产品的原始文本描述和图像嵌入，为您详细介绍一个结合上述搜索方法的多模态混合搜索示例。我们将展示如何存储多向量数据，并使用重排序策略执行混合搜索。

## 创建具有多个向量字段的集合\{#create-a-collection-with-multiple-vector-fields}

创建集合的过程涉及三个关键步骤：定义 Collection Schema、配置索引参数和创建 Collection。

### 定义 Schema\{#define-schema}

对于多向量混合搜索，我们应该在 Collection Schema 中定义多个向量字段。有关集合中允许的向量字段数量限制的详细信息，请参阅[使用限制](./limits)。

此示例将以下字段纳入架构中：

- `id`：用作存储文本 ID 的主键。该字段的数据类型为 `INT64`。

- `text`：用于存储文本内容。该字段的数据类型为`VARCHAR`，最大长度为1000字节。`enable_analyzer`选项设置为`True`，以方便进行全文搜索。

- `text_dense`：用于存储文本的密集向量。此字段的数据类型为`FLOAT_VECTOR`，向量维度为768。

- `text_sparse`：用于存储文本的稀疏向量。该字段的数据类型为`SPARSE_FLOAT_VECTOR`。

- `image_dense`: 用于存储产品图像的密集向量。该字段的数据类型为`FLOAT_VETOR`，向量维度为 512。

由于我们将使用内置的 BM25 算法对文本字段执行全文搜索，因此有必要在模式中添加 Milvus `函数`。有关更多详细信息，请参阅 [Full Text Search](./full-text-search)。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
from pymilvus import (
    MilvusClient, DataType, Function, FunctionType, AnnSearchRequest
)
import random

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Init schema with auto_id disabled
schema = client.create_schema(auto_id=False)

# Add fields to schema
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True, description="product id")
schema.add_field(field_name="text", datatype=DataType.VARCHAR, max_length=1000, enable_analyzer=True, description="raw text of product description")
schema.add_field(field_name="text_dense", datatype=DataType.FLOAT_VECTOR, dim=768, description="text dense embedding")
schema.add_field(field_name="text_sparse", datatype=DataType.SPARSE_FLOAT_VECTOR, description="text sparse embedding auto-generated by the built-in BM25 function")
schema.add_field(field_name="image_dense", datatype=DataType.FLOAT_VECTOR, dim=512, description="image dense embedding")

# Add function to schema
bm25_function = Function(
    name="text_bm25_emb",
    input_field_names=["text"],
    output_field_names=["text_sparse"],
    function_type=FunctionType.BM25,
)
schema.add_function(bm25_function)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.service.vector.request.AnnSearchReq;
import io.milvus.v2.service.vector.request.HybridSearchReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import io.milvus.v2.service.vector.response.InsertResp;
import io.milvus.v2.service.vector.response.SearchResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.*;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

CreateCollectionReq.CollectionSchema schema = client.createSchema();

schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .autoID(false)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(1000)
        .enableAnalyzer(true)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("text_dense")
        .dataType(DataType.FloatVector)
        .dimension(768)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("text_sparse")
        .dataType(DataType.SparseFloatVector)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("image_dense")
        .dataType(DataType.FloatVector)
        .dimension(512)
        .build());

schema.addFunction(Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25_emb")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("text_sparse"))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"
    "math/rand"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

function := entity.NewFunction().
    WithName("text_bm25_emb").
    WithInputFields("text").
    WithOutputFields("text_sparse").
    WithType(entity.FunctionTypeBM25)

schema := entity.NewSchema()

schema.WithField(entity.NewField().
    WithName("id").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true),
).WithField(entity.NewField().
    WithName("text").
    WithDataType(entity.FieldTypeVarChar).
    WithEnableAnalyzer(true).
    WithMaxLength(1000),
).WithField(entity.NewField().
    WithName("text_dense").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(768),
).WithField(entity.NewField().
    WithName("text_sparse").
    WithDataType(entity.FieldTypeSparseVector),
).WithField(entity.NewField().
    WithName("image_dense").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(512),
).WithFunction(function)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use rand::Rng;
use serde_json::json;
use std::collections::HashMap;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

// Init schema with auto_id disabled
let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true)
            .description("product id"),
    )
    .add_field(
        FieldSchema::new()
            .name("text")
            .data_type(DataType::VarChar)
            .max_length(1000)
            .enable_analyzer(true)
            .description("raw text of product description"),
    )
    .add_field(
        FieldSchema::new()
            .name("text_dense")
            .data_type(DataType::FloatVector)
            .dimension(768)
            .description("text dense embedding"),
    )
    .add_field(
        FieldSchema::new()
            .name("text_sparse")
            .data_type(DataType::SparseFloatVector)
            .description("text sparse embedding auto-generated by the built-in BM25 function"),
    )
    .add_field(
        FieldSchema::new()
            .name("image_dense")
            .data_type(DataType::FloatVector)
            .dimension(512)
            .description("image dense embedding"),
    )
    // Add function to schema
    .add_function(
        Function::new()
            .name("text_bm25_emb")
            .input_fields(["text"])
            .output_fields(["text_sparse"])
            .function_type(FunctionType::Bm25),
    );
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <random>
#include <vector>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::FunctionPtr function = std::make_shared<milvus::Function>("text_bm25_emb", milvus::FunctionType::BM25, "text bm25 function");
function->AddInputFieldName("text");
function->AddOutputFieldName("text_sparse");

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField({"id", milvus::DataType::INT64, "", true, false});
schema->AddField(milvus::FieldSchema("text", milvus::DataType::VARCHAR).WithMaxLength(1000).EnableAnalyzer(true));
schema->AddField(milvus::FieldSchema("text_dense", milvus::DataType::FLOAT_VECTOR).WithDimension(768));
schema->AddField(milvus::FieldSchema("text_sparse", milvus::DataType::SPARSE_FLOAT_VECTOR));
schema->AddField(milvus::FieldSchema("image_dense", milvus::DataType::FLOAT_VECTOR).WithDimension(512));
schema->AddFunction(function);
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType, FunctionType } from "@zilliz/milvus2-sdk-node";

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";
const client = new MilvusClient({address, token});

// Define fields
const fields = [
    {
        name: "id",
        data_type: DataType.Int64,
        is_primary_key: true,
        auto_id: false
    },
    {
        name: "text",
        data_type: DataType.VarChar,
        max_length: 1000,
        enable_analyzer: true
    },
    {
        name: "text_dense",
        data_type: DataType.FloatVector,
        dim: 768
    },
    {
        name: "text_sparse",
        data_type: DataType.SparseFloatVector
    },
    {
        name: "image_dense",
        data_type: DataType.FloatVector,
        dim: 512
    }
];

// define function
const functions = [
    {
      name: "text_bm25_emb",
      description: "text bm25 function",
      type: FunctionType.BM25,
      input_field_names: ["text"],
      output_field_names: ["text_sparse"],
      params: {},
    },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
using System;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;
using System.Collections.Generic;

CollectionSchema schema = new()
{
    Fields =
    {
        new FieldSchema("id", DataType.Int64, isPrimaryKey: true, description: "product id"),
        FieldSchema.CreateVarchar("text", 512, enableAnalyzer: true),
        new FieldSchema("text_dense", DataType.FloatVector) { Dimension = 768 },
        new FieldSchema("text_sparse", DataType.SparseFloatVector),
        new FieldSchema("image_dense", DataType.FloatVector) { Dimension = 512 }
    }
};
schema.Functions.Add(new Function("text_bm25_emb", FunctionType.Bm25, inputFieldNames: new[] { "text" }, outputFieldNames: new[] { "text_sparse" }));
```

</TabItem>

<TabItem value='bash'>

```bash
export bm25Function='{
    "name": "text_bm25_emb",
    "type": "BM25",
    "inputFieldNames": ["text"],
    "outputFieldNames": ["text_sparse"],
    "params": {}
}'

export schema='{
        "autoId": false,
        "functions": [$bm25Function],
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
                    "enable_analyzer": true
                }
            },
            {
                "fieldName": "text_dense",
                "dataType": "FloatVector",
                "elementTypeParams": {
                    "dim": "768"
                }
            },
            {
                "fieldName": "text_sparse",
                "dataType": "SparseFloatVector"
            },
            {
                "fieldName": "image_dense",
                "dataType": "FloatVector",
                "elementTypeParams": {
                    "dim": "512"
                }
            }
        ]
    }'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run `zilliz login` and select your cluster with `zilliz context set`.
# Save the schema to a file and use it in the next step:
cat > schema.json << 'EOF'
{
  "autoId": false,
  "functions": [
    {
      "name": "text_bm25_emb",
      "type": "BM25",
      "inputFieldNames": ["text"],
      "outputFieldNames": ["text_sparse"],
      "params": {}
    }
  ],
  "fields": [
    {"fieldName": "id", "dataType": "Int64", "isPrimary": true},
    {"fieldName": "text", "dataType": "VarChar", "elementTypeParams": {"max_length": 1000, "enable_analyzer": true}},
    {"fieldName": "text_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "768"}},
    {"fieldName": "text_sparse", "dataType": "SparseFloatVector"},
    {"fieldName": "image_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "512"}}
  ]
}
EOF
```

</TabItem>
</Tabs>

### 创建索引\{#create-index}

定义 Collection Schema 后，下一步是配置向量索引并指定相似度类型。在给定示例中：

- `text_dense_index`：为文本稠密向量字段创建了一个类型为 `AUTOINDEX` 且度量类型为 `IP` 的索引。

- `text_sparse_index`：类型为 `SPARSE_INVERTED_INDEX` 且 `BM25` 度量类型的索引用于文本稀疏向量字段。

- `image_dense_index`：为图像密集向量字段创建了一个类型为 `AUTOINDEX`、度量类型为 `IP` 的索引。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Prepare index parameters
index_params = client.prepare_index_params()

# Add indexes
index_params.add_index(
    field_name="text_dense",
    index_name="text_dense_index",
    index_type="AUTOINDEX",
    metric_type="IP"
)

index_params.add_index(
    field_name="text_sparse",
    index_name="text_sparse_index",
    index_type="AUTOINDEX",
    metric_type="BM25"
)

index_params.add_index(
    field_name="image_dense",
    index_name="image_dense_index",
    index_type="AUTOINDEX",
    metric_type="IP"
)
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> denseParams = new HashMap<>();

IndexParam indexParamForTextDense = IndexParam.builder()
        .fieldName("text_dense")
        .indexName("text_dense_index")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.IP)
        .build();

Map<String, Object> sparseParams = new HashMap<>();
sparseParams.put("inverted_index_algo", "DAAT_MAXSCORE");
IndexParam indexParamForTextSparse = IndexParam.builder()
        .fieldName("text_sparse")
        .indexName("text_sparse_index")
        .indexType(IndexParam.IndexType.SPARSE_INVERTED_INDEX)
        .metricType(IndexParam.MetricType.BM25)
        .extraParams(sparseParams)
        .build();

IndexParam indexParamForImageDense = IndexParam.builder()
        .fieldName("image_dense")
        .indexName("image_dense_index")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.IP)
        .build();

List<IndexParam> indexParams = new ArrayList<>();
indexParams.add(indexParamForTextDense);
indexParams.add(indexParamForTextSparse);
indexParams.add(indexParamForImageDense);
```

</TabItem>

<TabItem value='go'>

```go
indexOption1 := milvusclient.NewCreateIndexOption("my_collection", "text_dense",
    index.NewAutoIndex(index.MetricType(entity.IP)))
indexOption2 := milvusclient.NewCreateIndexOption("my_collection", "text_sparse",
    index.NewSparseInvertedIndex(entity.BM25, 0.2))
indexOption3 := milvusclient.NewCreateIndexOption("my_collection", "image_dense",
    index.NewAutoIndex(index.MetricType(entity.IP)))
```

</TabItem>

<TabItem value='rust'>

```rust
// Prepare index parameters
let index_params = vec![
    IndexParam::new()
        .field_name("text_dense")
        .index_name("text_dense_index")
        .index_type(IndexType::AutoIndex)
        .metric_type(MetricType::Ip),
    IndexParam::new()
        .field_name("text_sparse")
        .index_name("text_sparse_index")
        .index_type(IndexType::SparseInvertedIndex)
        .metric_type(MetricType::Bm25)
        .extra_params(HashMap::from([("inverted_index_algo".to_owned(), "DAAT_MAXSCORE".to_owned())])), // or "DAAT_WAND" or "TAAT_NAIVE"
    IndexParam::new()
        .field_name("image_dense")
        .index_name("image_dense_index")
        .index_type(IndexType::AutoIndex)
        .metric_type(MetricType::Ip),
];
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<milvus::IndexDesc> indexes = {
    milvus::IndexDesc("text_dense", "text_dense_index", milvus::IndexType::AUTOINDEX, milvus::MetricType::IP),
    milvus::IndexDesc("text_sparse", "text_sparse_index", milvus::IndexType::SPARSE_INVERTED_INDEX, milvus::MetricType::BM25),
    milvus::IndexDesc("image_dense", "image_dense_index", milvus::IndexType::AUTOINDEX, milvus::MetricType::IP),
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const index_params = [{
    field_name: "text_dense",
    index_name: "text_dense_index",
    index_type: "AUTOINDEX",
    metric_type: "IP"
},{
    field_name: "text_sparse",
    index_name: "text_sparse_index",
    index_type: "SPARSE_INVERTED_INDEX",
    metric_type: "BM25",
    params: {
      inverted_index_algo: "DAAT_MAXSCORE",
    }
},{
    field_name: "image_dense",
    index_name: "image_dense_index",
    index_type: "AUTOINDEX",
    metric_type: "IP"
}]
```

</TabItem>

<TabItem value='csharp'>

```csharp
IndexParam[] indexes =
[
    new("text_dense", "text_dense_index", IndexType.AutoIndex, MetricType.Ip),
    new("text_sparse", "text_sparse_index", IndexType.SparseInvertedIndex, MetricType.Bm25) { ExtraParams = { ["inverted_index_algo"] = "DAAT_MAXSCORE" } },
    new("image_dense", "image_dense_index", IndexType.AutoIndex, MetricType.Ip)
];
```

</TabItem>

<TabItem value='bash'>

```bash
export indexParams='[
        {
            "fieldName": "text_dense",
            "metricType": "IP",
            "indexName": "text_dense_index",
            "indexType":"AUTOINDEX"
        },
        {
            "fieldName": "text_sparse",
            "metricType": "BM25",
            "indexName": "text_sparse_index",
            "indexType": "SPARSE_INVERTED_INDEX",
            "params":{"inverted_index_algo": "DAAT_MAXSCORE"}
        },
        {
            "fieldName": "image_dense",
            "metricType": "IP",
            "indexName": "image_dense_index",
            "indexType":"AUTOINDEX"
        }
    ]'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
cat > indexes.json << 'EOF'
[
  {"fieldName": "text_dense", "indexName": "text_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"},
  {"fieldName": "text_sparse", "indexName": "text_sparse_index", "indexType": "SPARSE_INVERTED_INDEX", "metricType": "BM25", "params": {"inverted_index_algo": "DAAT_MAXSCORE"}},
  {"fieldName": "image_dense", "indexName": "image_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"}
]
EOF
```

</TabItem>
</Tabs>

### 创建 Collection\{#create-collection}

创建一个名为`demo`的 Collection，其 Schema 和索引已在前面两个步骤中配置。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
client.create_collection(
    collection_name="my_collection",
    schema=schema,
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
CreateCollectionReq createCollectionReq = CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(schema)
        .indexParams(indexParams)
        .build();
client.createCollection(createCollectionReq);
```

</TabItem>

<TabItem value='go'>

```go
err = client.CreateCollection(ctx,
    milvusclient.NewCreateCollectionOption("my_collection", schema).
        WithIndexOptions(indexOption1, indexOption2, indexOption3))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
client.create_collection(
    CreateCollectionRequest::builder()
        .collection_name("my_collection")
        .schema(schema)
        .index_params(index_params)
        .build()?,
)
.await?;
```

</TabItem>

<TabItem value='c++'>

```c++
auto status = client->CreateCollection(milvus::CreateCollectionRequest()
                                        .WithCollectionName("my_collection")
                                        .WithCollectionSchema(schema)
                                        .WithIndexes(std::move(indexes)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const res = await client.createCollection({
    collection_name: "my_collection",
    fields: fields,
    functions: functions,
    index_params: index_params,
})
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = "my_collection",
    Schema = schema,
    Indexes = indexes
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d "{
    \"collectionName\": \"my_collection\",
    \"schema\": $schema,
    \"indexParams\": $indexParams
}"
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
cat > collection.json << 'EOF'
{
  "collectionName": "my_collection",
  "schema": {
    "autoId": false,
    "functions": [
      {"name": "text_bm25_emb", "type": "BM25", "inputFieldNames": ["text"], "outputFieldNames": ["text_sparse"], "params": {}}
    ],
    "fields": [
      {"fieldName": "id", "dataType": "Int64", "isPrimary": true},
      {"fieldName": "text", "dataType": "VarChar", "elementTypeParams": {"max_length": 1000, "enable_analyzer": true}},
      {"fieldName": "text_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "768"}},
      {"fieldName": "text_sparse", "dataType": "SparseFloatVector"},
      {"fieldName": "image_dense", "dataType": "FloatVector", "elementTypeParams": {"dim": "512"}}
    ]
  },
  "indexParams": [
    {"fieldName": "text_dense", "indexName": "text_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"},
    {"fieldName": "text_sparse", "indexName": "text_sparse_index", "indexType": "SPARSE_INVERTED_INDEX", "metricType": "BM25", "params": {"inverted_index_algo": "DAAT_MAXSCORE"}},
    {"fieldName": "image_dense", "indexName": "image_dense_index", "indexType": "AUTOINDEX", "metricType": "IP"}
  ]
}
EOF

zilliz collection create --body file://collection.json
```

</TabItem>
</Tabs>

## 插入数据\{#insert-data}

本节根据之前定义的 Schema 将数据插入到 `my_collection` 中。在插入过程中，请确保除了具有自动生成值的字段外，所有字段都以正确的格式提供了数据。在这个示例中：

- `id`：表示产品 ID 的整数

- `text`: 包含产品描述的字符串

- `text_dense`：一个包含 768 个浮点值的列表，代表文本描述的密集嵌入

- `image_dense`: 一个包含 512 个浮点值的列表，代表产品图像的密集嵌入

您可以使用相同或不同的模型为每个字段生成稠密向量。在这个示例中，两个稠密向量的维度不同，这表明它们是由不同的模型生成的。在后续定义每个搜索时，请务必使用相应的模型来生成合适的查询向量。

由于此示例使用内置的 BM25 函数从文本字段生成稀疏向量，因此您无需手动提供稀疏向量。但是，如果您选择不使用 BM25，则必须自行预先计算并提供稀疏嵌入。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Generate example vectors
def generate_dense_vector(dim):
    return [random.random() for _ in range(dim)]

data=[
    {
        "id": 0,
        "text": "Red cotton t-shirt with round neck",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    },
    {
        "id": 1,
        "text": "Wireless noise-cancelling over-ear headphones",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    },
    {
        "id": 2,
        "text": "Stainless steel water bottle, 500ml",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    }
]

res = client.insert(
    collection_name="my_collection",
    data=data
)
```

</TabItem>

<TabItem value='java'>

```java
java.util.function.IntFunction<float[]> generateFloatVector = dim -> {
    java.util.Random random = new java.util.Random();
    float[] vector = new float[dim];
    for (int i = 0; i < dim; i++) {
        vector[i] = random.nextFloat();
    }
    return vector;
};

float[] text_dense1 = generateFloatVector.apply(768);
float[] text_dense2 = generateFloatVector.apply(768);
float[] dense3 = generateFloatVector.apply(768);
float[] image_dense = generateFloatVector.apply(512);
float[] image_dense2 = generateFloatVector.apply(512);
float[] sparse3 = generateFloatVector.apply(512);

Gson gson = new Gson();
JsonObject row1 = new JsonObject();
row1.addProperty("id", 0);
row1.addProperty("text", "Red cotton t-shirt with round neck");
row1.add("text_dense", gson.toJsonTree(text_dense1));
row1.add("image_dense", gson.toJsonTree(image_dense));

JsonObject row2 = new JsonObject();
row2.addProperty("id", 1);
row2.addProperty("text", "Wireless noise-cancelling over-ear headphones");
row2.add("text_dense", gson.toJsonTree(text_dense2));
row2.add("image_dense", gson.toJsonTree(image_dense2));

JsonObject row3 = new JsonObject();
row3.addProperty("id", 2);
row3.addProperty("text", "Stainless steel water bottle, 500ml");
row3.add("text_dense", gson.toJsonTree(dense3));
row3.add("image_dense", gson.toJsonTree(sparse3));

List<JsonObject> data = Arrays.asList(row1, row2, row3);
InsertReq insertReq = InsertReq.builder()
        .collectionName("my_collection")
        .data(data)
        .build();

InsertResp insertResp = client.insert(insertReq);
```

</TabItem>

<TabItem value='go'>

```go
generateDenseVector := func(dim int) []float32 {
    vector := make([]float32, dim)
    for i := range vector {
        vector[i] = rand.Float32()
    }
    return vector
}

_, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption("my_collection").
    WithInt64Column("id", []int64{0, 1, 2}).
    WithVarcharColumn("text", []string{
        "Red cotton t-shirt with round neck",
        "Wireless noise-cancelling over-ear headphones",
        "Stainless steel water bottle, 500ml",
    }).
    WithFloatVectorColumn("text_dense", 768, [][]float32{
        generateDenseVector(768),
        generateDenseVector(768),
        generateDenseVector(768),
    }).
    WithFloatVectorColumn("image_dense", 512, [][]float32{
        generateDenseVector(512),
        generateDenseVector(512),
        generateDenseVector(512),
    }))
if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
// Generate example vectors
fn generate_dense_vector(dim: usize) -> Vec<f32> {
    let mut rng = rand::thread_rng();
    (0..dim).map(|_| rng.gen_range(0.0f32..1.0f32)).collect()
}

let data = vec![
    json!({
        "id": 0,
        "text": "Red cotton t-shirt with round neck",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    }),
    json!({
        "id": 1,
        "text": "Wireless noise-cancelling over-ear headphones",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    }),
    json!({
        "id": 2,
        "text": "Stainless steel water bottle, 500ml",
        "text_dense": generate_dense_vector(768),
        "image_dense": generate_dense_vector(512)
    }),
];

let res = client.insert(
    InsertRequest::builder()
        .collection_name("my_collection")
        .rows(data)
        .build()?,
)
.await?;
```

</TabItem>

<TabItem value='c++'>

```c++
auto GenerateFloatVector = [](int dimension) {
    std::random_device rd;
    std::mt19937 ran(rd());
    std::uniform_real_distribution<float> float_gen(0.0, 1.0);
    std::vector<float> vector(dimension);
    for (auto d = 0; d < dimension; ++d) {
        vector[d] = float_gen(ran);
    }
    return vector;
};

milvus::EntityRows data = {
    {{"id", 0}, {"text", "Red cotton t-shirt with round neck"}, {"text_dense", GenerateFloatVector(768)}, {"image_dense", GenerateFloatVector(512)}},
    {{"id", 1}, {"text", "Wireless noise-cancelling over-ear headphones"}, {"text_dense", GenerateFloatVector(768)}, {"image_dense", GenerateFloatVector(512)}},
    {{"id", 2}, {"text", "Stainless steel water bottle, 500ml"}, {"text_dense", GenerateFloatVector(768)}, {"image_dense", GenerateFloatVector(512)}}
};

milvus::InsertResponse response;
auto status = client->Insert(milvus::InsertRequest()
                                .WithCollectionName("my_collection")
                                .WithRowsData(std::move(data))
                                , response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const generateDenseVector = (dim) => Array.from({ length: dim }, () => Math.random());

var data = [
    {id: 0, text: "Red cotton t-shirt with round neck" , text_dense: generateDenseVector(768), image_dense: generateDenseVector(512)},
    {id: 1, text: "Wireless noise-cancelling over-ear headphones" , text_dense: generateDenseVector(768), image_dense: generateDenseVector(512)},
    {id: 2, text: "Stainless steel water bottle, 500ml" , text_dense: generateDenseVector(768), image_dense: generateDenseVector(512)}
]

var res = await client.insert({
    collection_name: "my_collection",
    data: data,
})
```

</TabItem>

<TabItem value='csharp'>

```csharp
float[] GenerateDenseVector(int dimension)
{
    var rnd = new Random();
    var vector = new float[dimension];
    for (int i = 0; i < dimension; i++) vector[i] = (float)rnd.NextDouble();
    return vector;
}

await client.InsertAsync(new InsertReq
{
    CollectionName = "my_collection",
    RowsData =
    [
        new Dictionary<string, object?> { ["id"] = 0L, ["text"] = "Red cotton t-shirt with round neck", ["text_dense"] = GenerateDenseVector(768), ["image_dense"] = GenerateDenseVector(512) },
        new Dictionary<string, object?> { ["id"] = 1L, ["text"] = "Wireless noise-cancelling over-ear headphones", ["text_dense"] = GenerateDenseVector(768), ["image_dense"] = GenerateDenseVector(512) },
        new Dictionary<string, object?> { ["id"] = 2L, ["text"] = "Stainless steel water bottle, 500ml", ["text_dense"] = GenerateDenseVector(768), ["image_dense"] = GenerateDenseVector(512) }
    ]
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "data": [
        {"id": 0, "text": "Red cotton t-shirt with round neck" , "text_dense": [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, ...], "image_dense": [0.6366019600530924, -0.09323198122475052, ...]},
        {"id": 1, "text": "Wireless noise-cancelling over-ear headphones" , "text_dense": [0.19886812562848388, 0.06023560599112088, 0.6976963061752597, ...], "image_dense": [0.6414180010301553, 0.8976979978567611, ...]},
        {"id": 2, "text": "Stainless steel water bottle, 500ml" , "text_dense": [0.43742130801983836, -0.5597502546264526, 0.6457887650909682, ...], "image_dense": [-0.6901259768402174, 0.6100500332193755, ...]}
    ],
    "collectionName": "my_collection"
}'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
zilliz vector insert --collection my_collection --body file://insert.json
```

</TabItem>
</Tabs>

## 执行混合搜索\{#perform-hybrid-search}

### 步骤 1：创建多个 AnnSearchRequest 实例\{#step-1-create-multiple-annsearchrequest}

混合搜索通过在 `hybrid_search()` 函数中创建多个 `AnnSearchRequest` 来实现，其中每个 `AnnSearchRequest` 代表针对特定向量字段的基本 ANN 搜索请求。因此，在进行混合搜索之前，有必要为每个向量字段创建一个 `AnnSearchRequest`。

此外，通过在 `AnnSearchRequest` 中配置 `expr` 参数，您可以为混合搜索设置过滤条件。请参考 [Filtered Search](./filtered-search) 和 [过滤表达式概览](./filtering-overview)。

<Admonition type="info" title="注释">

在混合搜索中，每个 `AnnSearchRequest` 可以包含一个或多个查询。同一个混合搜索中的所有 `AnnSearchRequest` 必须包含相同数量的查询。Zilliz Cloud 按位置配对各个请求中的查询，并针对每个位置分别返回合并后的结果。系统不会校验查询顺序，请在每个请求中保持一致的查询顺序；顺序不一致会将不同的逻辑查询配对，导致合并结果混乱。

</Admonition>

例如，要同时搜索降噪耳机和便携式蓝牙音箱，可以构造以下两个请求。第一个请求使用稠密向量，第二个请求使用原始文本。两个请求的第一项都对应耳机，第二项都对应音箱。

```python
from pymilvus import AnnSearchRequest

query_texts = ["noise-cancelling over-ear headphones", "portable bluetooth speaker"]
# 沿用上文的函数生成示例向量。实际搜索时，请按相同顺序将每条查询文本转换为向量。
query_dense_vectors = [generate_dense_vector(768) for _ in query_texts]

dense_request = AnnSearchRequest(
    data=query_dense_vectors,
    anns_field="text_dense",
    param={},
    limit=2,
)
sparse_request = AnnSearchRequest(
    data=query_texts,
    anns_field="text_sparse",
    param={},
    limit=2,
)
```

接下来的示例只搜索一条查询，并为以下三个向量字段分别创建一个 `AnnSearchRequest`：

- `text_dense` 用于语义文本搜索，支持基于含义的上下文理解和检索，而非直接的关键词匹配。

- `text_sparse` 稀疏用于全文搜索或关键词匹配，专注于文本中精确的单词或短语匹配。

- `image_dense` 用于多模态文本到图像搜索，根据查询的语义内容检索相关产品图像。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
query_text = "white headphones, quiet and comfortable"
query_dense_vector = generate_dense_vector(768)
query_multimodal_vector = generate_dense_vector(512)

# text semantic search (dense)
search_param_1 = {
    "data": [query_dense_vector],
    "anns_field": "text_dense",
    "param": {},
    "limit": 2
}
request_1 = AnnSearchRequest(**search_param_1)

# full-text search (sparse)
search_param_2 = {
    "data": [query_text],
    "anns_field": "text_sparse",
    "param": {},
    "limit": 2
}
request_2 = AnnSearchRequest(**search_param_2)

# text-to-image search (multimodal)
search_param_3 = {
    "data": [query_multimodal_vector],
    "anns_field": "image_dense",
    "param": {},
    "limit": 2
}
request_3 = AnnSearchRequest(**search_param_3)

reqs = [request_1, request_2, request_3]
```

</TabItem>

<TabItem value='java'>

```java
float[] queryDense = generateFloatVector.apply(768);
float[] queryMultimodal = generateFloatVector.apply(512);

List<BaseVector> queryTexts = Collections.singletonList(new EmbeddedText("white headphones, quiet and comfortable"));
List<BaseVector> queryDenseVectors = Collections.singletonList(new FloatVec(queryDense));
List<BaseVector> queryMultimodalVectors = Collections.singletonList(new FloatVec(queryMultimodal));

List<AnnSearchReq> searchRequests = new ArrayList<>();
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("text_dense")
        .vectors(queryDenseVectors)
        .topK(2)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("text_sparse")
        .vectors(queryTexts)
        .topK(2)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("image_dense")
        .vectors(queryMultimodalVectors)
        .topK(2)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
queryText := entity.Text("white headphones, quiet and comfortable")
queryVector := generateDenseVector(768)
queryMultimodalVector := generateDenseVector(512)

request1 := milvusclient.NewAnnRequest("text_dense", 2, entity.FloatVector(queryVector)).
    WithAnnParam(index.NewIvfAnnParam(10))

annParam := index.NewSparseAnnParam()
annParam.WithDropRatio(0.2)
request2 := milvusclient.NewAnnRequest("text_sparse", 2, queryText).
    WithAnnParam(annParam)

request3 := milvusclient.NewAnnRequest("image_dense", 2, entity.FloatVector(queryMultimodalVector)).
    WithAnnParam(index.NewIvfAnnParam(10))
```

</TabItem>

<TabItem value='rust'>

```rust
let query_text = "white headphones, quiet and comfortable";
let query_dense_vector = generate_dense_vector(768);
let query_multimodal_vector = generate_dense_vector(512);

// text semantic search (dense)
let request_1 = SubSearchRequest::builder()
    .vector_field("text_dense")
    .vectors(SearchVectors::Float(vec![query_dense_vector]))
    .limit(2)
    .build()?;

// full-text search (sparse)
let request_2 = SubSearchRequest::builder()
    .vector_field("text_sparse")
    .vectors(SearchVectors::EmbeddedText(vec![query_text.to_owned()]))
    .limit(2)
    .build()?;

// text-to-image search (multimodal)
let request_3 = SubSearchRequest::builder()
    .vector_field("image_dense")
    .vectors(SearchVectors::Float(vec![query_multimodal_vector]))
    .limit(2)
    .build()?;

let reqs = vec![request_1, request_2, request_3];
```

</TabItem>

<TabItem value='c++'>

```c++
auto query_text = "white headphones, quiet and comfortable";
auto query_dense_vector = GenerateFloatVector(768);
auto query_multimodal_vector = GenerateFloatVector(512);

auto sub_req1 = milvus::SubSearchRequest()
                    .AddFloatVector(query_dense_vector)
                    .WithAnnsField("text_dense")
                    .WithLimit(2);

auto sub_req2 = milvus::SubSearchRequest()
                    .AddEmbeddedText(query_text)
                    .WithAnnsField("text_sparse")
                    .WithLimit(2);

auto sub_req3 = milvus::SubSearchRequest()
                    .AddFloatVector(query_multimodal_vector)
                    .WithAnnsField("image_dense")
                    .WithLimit(2);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const query_text = "white headphones, quiet and comfortable"
const query_vector = generateDenseVector(768)
const query_multimodal_vector = generateDenseVector(512)

const search_param_1 = {
    "data": query_vector, 
    "anns_field": "text_dense", 
    "limit": 2
}

const search_param_2 = {
    "data": query_text, 
    "anns_field": "text_sparse", 
    "limit": 2
}

const search_param_3 = {
    "data": query_multimodal_vector, 
    "anns_field": "image_dense", 
    "limit": 2
}
```

</TabItem>

<TabItem value='csharp'>

```csharp
float[] queryDenseVector = GenerateDenseVector(768);
float[] queryMultimodalVector = GenerateDenseVector(512);

// text semantic search (dense)
AnnSearchReq req1 = new()
{
    VectorFieldName = "text_dense",
    Vectors = [queryDenseVector],
    Limit = 2
};

// text semantic search (sparse / BM25)
AnnSearchReq req2 = new()
{
    VectorFieldName = "text_sparse",
    Texts = ["white headphones, quiet and comfortable"],
    MetricType = MetricType.Bm25,
    Limit = 2
};

// multimodal semantic search (dense)
AnnSearchReq req3 = new()
{
    VectorFieldName = "image_dense",
    Vectors = [queryMultimodalVector],
    Limit = 2
};
```

</TabItem>

<TabItem value='bash'>

```bash
export req='[
    {
        "data": [[0.3580376395471989, -0.6023495712049978, 0.18414012509913835, ...]],
        "annsField": "text_dense",
        "limit": 2
    },
    {
        "data": ["white headphones, quiet and comfortable"],
        "annsField": "text_sparse",
        "limit": 2
    },
    {
        "data": [[0.015829865178701663, 0.5264158340734488, ...]],
        "annsField": "image_dense",
        "limit": 2
    }
 ]'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Each sub-request is a JSON object in the --search array. Save it to a file:
cat > search_requests.json << 'EOF'
[
  {"data": [[0.3580376395471989, -0.6023495712049978, 0.18414012509913835]], "annsField": "text_dense", "params": {"nprobe": 10}, "limit": 2},
  {"data": ["white headphones, quiet and comfortable"], "annsField": "text_sparse", "limit": 2},
  {"data": [[0.015829865178701663, 0.5264158340734488]], "annsField": "image_dense", "params": {"nprobe": 10}, "limit": 2}
]
EOF
```

</TabItem>
</Tabs>

在这个单查询示例中，每个请求的 `limit` 均为 `2`。三个请求最多返回 6 条候选结果，供后续重排序。

### 步骤 2：配置重排序策略\{#step-2-configure-a-reranking-strategy}

为了合并和重新排序 ANN 搜索结果集，选择合适的重排序策略至关重要。Zilliz Cloud 提供多种重排序策略。

在这个例子中，由于没有特别强调特定的搜索查询，我们将采用 RRFRanker 策略。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
ranker = Function(
    name="rrf",
    input_field_names=[], # Must be an empty list
    function_type=FunctionType.RERANK,
    params={
        "reranker": "rrf", 
        "k": 100  # Optional
    }
)
```

</TabItem>

<TabItem value='java'>

```java
Function ranker = Function.builder()
        .name("rrf")
        .functionType(FunctionType.RERANK)
        .param("reranker", "rrf")
        .param("k", "100")
        .build();
```

</TabItem>

<TabItem value='go'>

```go
ranker := milvusclient.NewRRFReranker().WithK(100)
```

</TabItem>

<TabItem value='rust'>

```rust
let ranker = RRFRerank::new().k(100);
```

</TabItem>

<TabItem value='c++'>

```c++
auto ranker = std::make_shared<milvus::RRFRerank>(100);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const ranker = {
  name: 'rrf',
  description: 'bm25 function',
  type: FunctionType.RERANK,
  input_field_names: [],
  params: {
      "reranker": "rrf", 
      "k": 100
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
RrfReranker ranker = new(100);
```

</TabItem>

<TabItem value='bash'>

```bash
# Restful
export ranker='{
    "functions": [
        {
            "name": "rrf",
            "type": "Rerank",
            "inputFieldNames": [],
            "params": {
                "reranker": "rrf",
                "k": 100
            }
        }
    ]
}'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
cat > rerank.json << 'EOF'
{"strategy": "rrf", "params": {"k": 100}}
EOF
```

</TabItem>
</Tabs>

### 步骤 3：执行混合搜索\{#step-3-perform-a-hybrid-search}

在启动混合搜索之前，请确保已加载 Collection。如果 Collection 中的任何向量字段缺少索引或未加载到内存中，则在执行混合搜索方法时将发生错误。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
res = client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=ranker,
    limit=2
)
for hits in res:
    print("TopK results:")
    for hit in hits:
        print(hit)
# Output:
# TopK results:
# {'id': 1, 'distance': 0.029508832842111588, 'entity': {}}
# {'id': 0, 'distance': 0.019801979884505272, 'entity': {}}
```

</TabItem>

<TabItem value='java'>

```java
HybridSearchReq hybridSearchReq = HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(searchRequests)
        .ranker(ranker)
        .topK(2)
        .build();

SearchResp searchResp = client.hybridSearch(hybridSearchReq);
// Output:
// [{id: 0, Score: 0.01980198, OutputFields: {}}, {id: 1, Score: 0.019704912, OutputFields: {}}]
```

</TabItem>

<TabItem value='go'>

```go
resultSets, err := client.HybridSearch(ctx, milvusclient.NewHybridSearchOption(
    "my_collection",
    2,
    request1,
    request2,
    request3,
).WithReranker(ranker))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

for _, resultSet := range resultSets {
    fmt.Println("IDs: ", resultSet.IDs.FieldData().GetScalars())
    fmt.Println("Scores: ", resultSet.Scores)
}
// Output:
// IDs:  long_data:{data:0 data:1}
// Scores:  [0.01980198 0.019704912]
```

</TabItem>

<TabItem value='rust'>

```rust
let res = client.hybrid_search(
    HybridSearchRequest::builder()
        .collection_name("my_collection")
        .sub_requests(reqs)
        .rerank(ranker)
        .limit(2)
        .build()?,
)
.await?;

for result in res.results() {
    println!("TopK results:");
    for row in result.rows()? {
        println!("{:?}", row.to_entity_row()?);
    }
}
// Output:
// TopK results:
// {"id": Number(1), "score": Number(0.029702968895435333)}
// {"id": Number(0), "score": Number(0.009803921915590763)}
```

</TabItem>

<TabItem value='c++'>

```c++
auto request = milvus::HybridSearchRequest()
                .WithCollectionName("my_collection")
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req1)))
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req2)))
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req3)))
                .WithRerank(ranker)
                .WithLimit(2);

milvus::SearchResponse response;
auto status = client->HybridSearch(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

for (auto& result : response.Results().Results()) {
    std::cout << "TopK results:" << std::endl;
    milvus::EntityRows output_rows;
    status = result.OutputRows(output_rows);
    for (const auto& row : output_rows) {
        std::cout << "\t" << row << std::endl;
    }
}
// Output:
// TopK results:
// 	{"id":1,"score":0.02960590273141861}
// 	{"id":2,"score":0.0197049118578434}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.loadCollection({
    collection_name: "my_collection"
})

const search = await client.search({
  collection_name: "my_collection",
  data: [search_param_1, search_param_2, search_param_3],
  limit: 2,
  rerank: ranker
});
// Output:
// [{"id":"2","score":0.019801979884505272},{"id":"0","score":0.019607843831181526}]
```

</TabItem>

<TabItem value='csharp'>

```csharp
SearchResp res = await client.HybridSearchAsync(new HybridSearchReq
{
    CollectionName = "my_collection",
    SearchRequests = [req1, req2, req3],
    Reranker = ranker,
    Limit = 2
});

foreach (long id in res.Ids.LongIds ?? [])
{
    Console.WriteLine(id);
}
// Output:
// 1
// 0
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/hybrid_search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d "{
    \"collectionName\": \"my_collection\",
    \"search\": ${req},
    \"rerank\": {
        \"strategy\":\"rrf\",
        \"params\": ${ranker}
    },
    \"limit\": 2
}"
# Output:
# {"code":0,"cost":0,"data":[{"distance":0.032786883,"id":0},{"distance":0.032522473,"id":1}],"topks":[2]}
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
zilliz vector hybrid-search --collection my_collection --body file://hybrid.json
```

</TabItem>
</Tabs>

以下是输出内容：

```plaintext
["['id: 1, distance: 0.006047376897186041, entity: {}', 'id: 2, distance: 0.006422005593776703, entity: {}']"]
```

在为混合搜索指定了 `limit=2` 参数的情况下，Zilliz Cloud 将对从三次搜索中获得的六个结果进行重新排序。最终，它们将只返回最相似的前两个结果。

## 高级用法\{#advanced-usage}

### 为混合搜索临时设置时区\{#temporarily-set-a-timezone-for-a-hybrid-search}

如果你的 Collection 包含一个 `TIMESTAMPTZ` 字段，你可以在混合搜索调用中设置 `timezone` 参数，从而在单次操作中临时覆盖数据库或 Collection 的默认时区。该参数会控制在该操作期间 `TIMESTAMPTZ` 值的显示与比较方式。

timezone 的值必须是有效的 **IANA 时区标识符**（例如 Asia/Shanghai、America/Chicago 或 UTC）。

关于如何使用 TIMESTAMPTZ 字段的更多信息，请参考 [TIMESTAMPTZ 类型](./use-timestamptz-field)。

下面的示例展示了如何在一次混合搜索操作中临时指定时区：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
res = client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=ranker,
    limit=2,
    # highlight-next-line
    timezone="America/Havana",
)
for hits in res:
    for hit in hits:
        print(hit)
# Output:
# {'id': 1, 'distance': 0.019801979884505272, 'entity': {}}
# {'id': 0, 'distance': 0.0197049118578434, 'entity': {}}
```

</TabItem>

<TabItem value='java'>

```java
List<AnnSearchReq> searchRequests = new ArrayList<>();
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("text_dense")
        .vectors(queryDenseVectors)
        .topK(2)
        .timezone("America/Havana")
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("text_sparse")
        .vectors(queryTexts)
        .topK(2)
        .timezone("America/Havana")
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("image_dense")
        .vectors(queryMultimodalVectors)
        .topK(2)
        .timezone("America/Havana")
        .build());

HybridSearchReq hybridSearchReq = HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(searchRequests)
        .ranker(ranker)
        .topK(2)
        .build();

SearchResp searchResp = client.hybridSearch(hybridSearchReq);
System.out.println(searchResp.getSearchResults());
// Output:
// [{id: 0, Score: 0.01980198, OutputFields: {}}, {id: 1, Score: 0.019704912, OutputFields: {}}]
```

</TabItem>

<TabItem value='go'>

```go
// Note: Setting a timezone on a hybrid search is not supported in milvus-sdk-go
// as of v3.0.0. Use the generic WithSearchParam passthrough if the server
// accepts the "timezone" search param.
```

</TabItem>

<TabItem value='rust'>

```rust
// Note: the Rust SDK sets the timezone on each sub-search request.
let query_text = "white headphones, quiet and comfortable";
let query_dense_vector = generate_dense_vector(768);
let query_multimodal_vector = generate_dense_vector(512);

let request_1 = SubSearchRequest::builder()
    .vector_field("text_dense")
    .vectors(SearchVectors::Float(vec![query_dense_vector]))
    .limit(2)
    .timezone("America/Havana")
    .build()?;
let request_2 = SubSearchRequest::builder()
    .vector_field("text_sparse")
    .vectors(SearchVectors::EmbeddedText(vec![query_text.to_owned()]))
    .limit(2)
    .timezone("America/Havana")
    .build()?;
let request_3 = SubSearchRequest::builder()
    .vector_field("image_dense")
    .vectors(SearchVectors::Float(vec![query_multimodal_vector]))
    .limit(2)
    .timezone("America/Havana")
    .build()?;

let res = client.hybrid_search(
    HybridSearchRequest::builder()
        .collection_name("my_collection")
        .sub_requests(vec![request_1, request_2, request_3])
        .rerank(RRFRerank::new().k(100))
        .limit(2)
        .build()?,
)
.await?;

for result in res.results() {
    for row in result.rows()? {
        println!("{:?}", row.to_entity_row()?);
    }
}
// Output:
// {"id": Number(1), "score": Number(0.029702968895435333)}
// {"id": Number(0), "score": Number(0.009803921915590763)}
```

</TabItem>

<TabItem value='c++'>

```c++
auto sub_req1 = milvus::SubSearchRequest()
                    .AddFloatVector(query_dense_vector)
                    .WithAnnsField("text_dense")
                    .WithLimit(2)
                    .WithTimezone("America/Havana");

auto sub_req2 = milvus::SubSearchRequest()
                    .AddEmbeddedText(query_text)
                    .WithAnnsField("text_sparse")
                    .WithLimit(2)
                    .WithTimezone("America/Havana");

auto sub_req3 = milvus::SubSearchRequest()
                    .AddFloatVector(query_multimodal_vector)
                    .WithAnnsField("image_dense")
                    .WithLimit(2)
                    .WithTimezone("America/Havana");

auto request = milvus::HybridSearchRequest()
                .WithCollectionName("my_collection")
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req1)))
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req2)))
                .AddSubRequest(std::make_shared<milvus::SubSearchRequest>(std::move(sub_req3)))
                .WithRerank(ranker)
                .WithLimit(2);

milvus::SearchResponse response;
auto status = client->HybridSearch(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

for (auto& result : response.Results().Results()) {
    std::cout << "TopK results:" << std::endl;
    milvus::EntityRows output_rows;
    status = result.OutputRows(output_rows);
    for (const auto& row : output_rows) {
        std::cout << "\t" << row << std::endl;
    }
}
// Output:
// TopK results:
// 	{"id":1,"score":0.02960590273141861}
// 	{"id":2,"score":0.0197049118578434}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Note: Setting a timezone on a search/hybrid search is not supported in the
// Node.js SDK as of v3.0.x. Use the generic params passthrough if the server
// accepts the "timezone" search param.
```

</TabItem>

<TabItem value='csharp'>

```csharp
SearchResp res = await client.HybridSearchAsync(new HybridSearchReq
{
    CollectionName = "my_collection",
    SearchRequests = [req1, req2, req3],
    Reranker = ranker,
    Limit = 2,
    Parameters = new SearchParameters { Timezone = "America/Havana" }
});

foreach (long id in res.Ids.LongIds ?? [])
{
    Console.WriteLine(id);
}
// Output:
// 1
// 0
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
cat > search_requests_tz.json << 'EOF'
[
  {"data": [[0.3580376395471989, -0.6023495712049978, 0.18414012509913835]], "annsField": "text_dense", "params": {"nprobe": 10, "timezone": "America/Havana"}, "limit": 2},
  {"data": ["white headphones, quiet and comfortable"], "annsField": "text_sparse", "params": {"timezone": "America/Havana"}, "limit": 2},
  {"data": [[0.015829865178701663, 0.5264158340734488]], "annsField": "image_dense", "params": {"nprobe": 10, "timezone": "America/Havana"}, "limit": 2}
]
EOF

zilliz vector hybrid-search --collection my_collection --body file://hybrid_tz.json
```

</TabItem>
</Tabs>
