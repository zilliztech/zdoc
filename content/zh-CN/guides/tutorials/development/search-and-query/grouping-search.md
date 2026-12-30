---
title: "Grouping Search | Cloud"
slug: /grouping-search
sidebar_label: "Grouping Search"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "如果搜索结果中所有 Entity 在某个标量字段上的取值都相同时，搜索结果可能并不能真实反映与查询向量相似的所有向量在向量空间中的分布情况。为了提升召回结果的多样性，可以考虑使用 Grouping Search。本节将介绍如何使用 Grouping Search 以及与之相关的注意事项。 | Cloud"
type: origin
token: zh-grouping-search
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/grouping-search/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Grouping Search

如果搜索结果中所有 Entity 在某个标量字段上的取值都相同时，搜索结果可能并不能真实反映与查询向量相似的所有向量在向量空间中的分布情况。为了提升召回结果的多样性，可以考虑使用 Grouping Search。本节将介绍如何使用 Grouping Search 以及与之相关的注意事项。

<Admonition type="info" title="说明">

Milvus 3.0 还支持[搜索聚合](./search-aggregation)，该功能使用 `group_by=GroupBy(...)` 支持高级分组工作流。如果您只需要按一个标量字段对向量搜索结果进行分组，并返回每个分组中的代表性实体，请使用 Grouping Search。如果您需要分组级统计信息、多字段分组、分组排序、组内结果排序或嵌套分组，请使用搜索聚合。

</Admonition>

## 概述\{#overview}

当搜索结果中所有 Entity 在某个标量字段上的取值都相同时，表明这些 Entity 在某个属性上相似，可能会对搜索结果带来负面影响。

假设 Collection 中存放了很多文档（docId）。为了尽可能在将文档转换成向量表示后保留更多的语义信息，每篇文档都被拆分成大小合适的段落（chunk）作为单独的 Entity 存放。虽然文档被拆分成了更小的段落，用户关心的可能依然是哪些文档与自己的关注点有关。

![TROmwlRrDhlTlrbIHdqcQNHensh](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/TROmwlRrDhlTlrbIHdqcQNHensh.png)

如上图所示，在该 Collection 进行 ANN Search 时，搜索结果可能会包含多个来自同一篇文档的段落，导致部分文档被忽略。这并不符合用户的使用场景。

![XIDpwFc1VhUCQFbOtszclkFZn1g](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/XIDpwFc1VhUCQFbOtszclkFZn1g.png)

如果要提升搜索结果的多样性，可以考虑在 Search 请求中添加 `group_by_field` 参数，启用 Grouping Search。如上图所示，您可以将 `group_by_field` 设置为 `docId`。Zilliz Cloud 在收到该请求后，会执行如下流程：

- 根据请求中携带的查询向量进行 ANN Search，找出与查询向量最为相似的所有 Entity。

- 根据请求中指定的 `group_by_id`对搜索结果进行分组。

- 根据 `limit` 参数，返回符合条件的分组，并在每个分组中返回最相似的一个 Entity。

<Admonition type="info" title="说明">

在默认情况下，Grouping Search 仅为每个分组返回一条 Entity。如果希望增加每个分组返回的结果数量，可以使用 `group_size` 和 `strict_group_size` 参数进行控制。

</Admonition>

## 执行 Grouping Search \{#grouping-search}

本节将结合具体代码示例来介绍如何使用 Grouping Search。以下示例代码假设 Collection 中有 `id`、`vector`、`chunk` 和 `docId` 四个字段。

```plaintext
[
        {"id": 0, "vector": [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592], "chunk": "pink_8682", "docId": 1},
        {"id": 1, "vector": [0.19886812562848388, 0.06023560599112088, 0.6976963061752597, 0.2614474506242501, 0.838729485096104], "chunk": "red_7025", "docId": 5},
        {"id": 2, "vector": [0.43742130801983836, -0.5597502546264526, 0.6457887650909682, 0.7894058910881185, 0.20785793220625592], "chunk": "orange_6781", "docId": 2},
        {"id": 3, "vector": [0.3172005263489739, 0.9719044792798428, -0.36981146090600725, -0.4860894583077995, 0.95791889146345], "chunk": "pink_9298", "docId": 3},
        {"id": 4, "vector": [0.4452349528804562, -0.8757026943054742, 0.8220779437047674, 0.46406290649483184, 0.30337481143159106], "chunk": "red_4794", "docId": 3},
        {"id": 5, "vector": [0.985825131989184, -0.8144651566660419, 0.6299267002202009, 0.1206906911183383, -0.1446277761879955], "chunk": "yellow_4222", "docId": 4},
        {"id": 6, "vector": [0.8371977790571115, -0.015764369584852833, -0.31062937026679327, -0.562666951622192, -0.8984947637863987], "chunk": "red_9392", "docId": 1},
        {"id": 7, "vector": [-0.33445148015177995, -0.2567135004164067, 0.8987539745369246, 0.9402995886420709, 0.5378064918413052], "chunk": "grey_8510", "docId": 2},
        {"id": 8, "vector": [0.39524717779832685, 0.4000257286739164, -0.5890507376891594, -0.8650502298996872, -0.6140360785406336], "chunk": "white_9381", "docId": 5},
        {"id": 9, "vector": [0.5718280481994695, 0.24070317428066512, -0.3737913482606834, -0.06726932177492717, -0.6980531615588608], "chunk": "purple_4976", "docId": 3},
]
```

在 Search 请求中，将 `group_by_field` 和 `output_fields` 都设置为 `docId`。 在收到请求后，Zilliz Cloud 会根据指定的字段对搜索结果分组并返回每组结果中最与查询向量最相似的一个 Entity，并在每个返回的 Entity 中携带该 Entity 在 docId 字段上的取值。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

query_vectors = [
    [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]]

# Group search results
res = client.search(
    collection_name="my_collection",
    data=query_vectors,
    limit=3,
    group_by_field="docId",
    output_fields=["docId"]
)

# Retrieve the values in the `docId` column
doc_ids = [result['entity']['docId'] for result in res[0]]

for result in res[0]:
    print(result)

# Output
# {'id': 1, 'distance': 0.7476718425750732, 'entity': {'docId': 5}}
# {'id': 7, 'distance': 0.6254269480705261, 'entity': {'docId': 2}}
# {'id': 3, 'distance': 0.3611898124217987, 'entity': {'docId': 3}}
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.aggregation.AggDirection;
import io.milvus.v2.service.vector.request.aggregation.OrderByField;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.*;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

FloatVec queryVector = new FloatVec(new float[]{0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f});
SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(queryVector))
        .topK(3)
        .groupByFieldName("docId")
        .outputFields(Collections.singletonList("docId"))
        .build();

SearchResp searchResp = client.search(searchReq);

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    System.out.println("TopK results:");
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}

// Output
// TopK results:
// {id: 1, Score: 0.74767184, OutputFields: {docId=5}}
// {id: 7, Score: 0.62542695, OutputFields: {docId=2}}
// {id: 3, Score: 0.3611898, OutputFields: {docId=3}}
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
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

queryVector := []float32{0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088}

resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", // collectionName
    3,               // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("vector").
    WithGroupByField("docId").
    WithOutputFields("docId"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

for _, resultSet := range resultSets {
    fmt.Println("IDs: ", resultSet.IDs.FieldData().GetScalars())
    fmt.Println("Scores: ", resultSet.Scores)
    fmt.Println("docId: ", resultSet.GetColumn("docId").FieldData().GetScalars())
}

// Output
// IDs:  long_data:{data:1  data:7  data:3}
// Scores:  [0.74767184 0.62542695 0.3611898]
// docId:  long_data:{data:5  data:2  data:3}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let query_vectors = vec![
    vec![0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088],
];

// Group search results
let res = client.search(SearchRequest::builder()
    .collection_name("my_collection")
    .vector_field("vector")
    .vectors(SearchVectors::Float(query_vectors))
    .limit(3)
    .group_by_field("docId")
    .output_fields(["docId"])
    .build()?)
    .await?;

// Retrieve the values in the `docId` column
let mut doc_ids = Vec::new();
for result in res.results() {
    for row in result.rows()? {
        doc_ids.push(row.get_i64("docId")?);
    }
}

println!("{:?}", doc_ids);

// Output
// [5, 2, 3]
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <vector>
#include <stdexcept>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::vector<float> query_vector = {0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088};
auto request = milvus::SearchRequest()
                   .WithCollectionName("my_collection")
                   .AddFloatVector(query_vector)
                   .WithLimit(3)
                   .WithAnnsField("vector")
                   .WithGroupByField("docId")
                   .AddOutputField("docId");

milvus::SearchResponse response;
auto status = client->Search(request, response);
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

// Output
// TopK results:
// {"docId":5,"id":1,"score":0.7476718425750732}
// {"docId":2,"id":7,"score":0.6254269480705261}
// {"docId":3,"id":3,"score":0.3611898124217987}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";
const client = new MilvusClient({address, token});

var query_vector = [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]

const res = await client.search({
    collection_name: "my_collection",
    data: [query_vector],
    limit: 3,
    group_by_field: "docId",
    output_fields: ["docId"]
})

// Retrieve the values in the `docId` column
var docIds = res.results.map(result => result.docId)

console.log(docIds);

// Output
// [ '5', '2', '3' ]
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Types;

var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

float[] queryVectors = new[] { 0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f };

// Group search results
var res = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "vector",
    Vectors = new[] { new ReadOnlyMemory<float>(queryVectors) },
    Limit = 3,
    Parameters = new SearchParameters
    {
        GroupByField = "docId",
        OutputFields = { "docId" }
    }
});

foreach (var single in res.SingleResults!)
{
    for (int i = 0; i < single.Scores.Count; i++)
    {
        Console.WriteLine($"id={single.Ids.LongIds![i]}, score={single.Scores[i]}, docId={single.GetRow(i)["docId"]}");
    }
}

// Output
// id=1, score=0.74767184, docId=5
// id=7, score=0.62542695, docId=2
// id=3, score=0.3611898, docId=3
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]
    ],
    "annsField": "vector",
    "limit": 3,
    "groupingField": "docId",
    "outputFields": ["docId"]
}'

# Output
# {"code":0,"cost":0,"data":[{"distance":0.74767184,"docId":5,"id":1},{"distance":0.62542695,"docId":2,"id":7},{"distance":0.3611898,"docId":3,"id":3}],"topks":[3]}
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.
zilliz vector search \
  --collection my_collection \
  --body '{
  "data": [
    [
      0.14529211512077012,
      0.9147257273453546,
      0.7965055218724449,
      0.7009258593102812,
      0.5605206522382088
    ]
  ],
  "annsField": "vector",
  "limit": 3,
  "groupingField": "docId",
  "outputFields": [
    "docId"
  ]
}' \
  --output json
```

</TabItem>
</Tabs>

在以上请求中，`limit=3` 表示系统将返回最多 3 个分组，每个分组中包含一条与查询向量最相似的 Entity。

## 设置 Group Size\{#set-group-size}

在默认情况下，Grouping Search 仅为每个分组返回一条 Entity。如果希望每个分组中返回多个结果，可以通过设置 `group_size` 和 `strict_group_size` 参数实现。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Group search results

res = client.search(
    collection_name="my_collection", 
    data=query_vectors, # query vector
    limit=5, # number of groups to return
    group_by_field="docId", # grouping field
    group_size=2, # p to 2 entities to return from each group
    strict_group_size=True, # return exact 2 entities from each group
    output_fields=["docId"]
)

for result in res[0]:
    print(result)

# Output
# {'id': 1, 'distance': 0.7476718425750732, 'entity': {'docId': 5}}
# {'id': 8, 'distance': -0.4914870262145996, 'entity': {'docId': 5}}
# {'id': 7, 'distance': 0.6254269480705261, 'entity': {'docId': 2}}
# {'id': 2, 'distance': 0.3851557970046997, 'entity': {'docId': 2}}
# {'id': 3, 'distance': 0.3611898124217987, 'entity': {'docId': 3}}
# {'id': 4, 'distance': 0.19556210935115814, 'entity': {'docId': 3}}
# {'id': 0, 'distance': -0.016906820237636566, 'entity': {'docId': 1}}
# {'id': 6, 'distance': -0.49409809708595276, 'entity': {'docId': 1}}
# {'id': 5, 'distance': -0.04427973926067352, 'entity': {'docId': 4}}
```

</TabItem>

<TabItem value='java'>

```java
FloatVec queryVector = new FloatVec(new float[]{0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f});
SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(queryVector))
        .topK(5)
        .groupByFieldName("docId")
        .groupSize(2)
        .strictGroupSize(true)
        .outputFields(Collections.singletonList("docId"))
        .build();

SearchResp searchResp = client.search(searchReq);

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    System.out.println("TopK results:");
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}

// Output
// TopK results:
// {id: 1, Score: 0.74767184, OutputFields: {docId=5}}
// {id: 8, Score: -0.49148703, OutputFields: {docId=5}}
// {id: 7, Score: 0.62542695, OutputFields: {docId=2}}
// {id: 2, Score: 0.3851558, OutputFields: {docId=2}}
// {id: 3, Score: 0.3611898, OutputFields: {docId=3}}
// {id: 4, Score: 0.19556211, OutputFields: {docId=3}}
// {id: 0, Score: -0.01690682, OutputFields: {docId=1}}
// {id: 6, Score: -0.4940981, OutputFields: {docId=1}}
// {id: 5, Score: -0.04427974, OutputFields: {docId=4}}
```

</TabItem>

<TabItem value='go'>

```go
queryVector := []float32{0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088}

resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", // collectionName
    5,               // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("vector").
    WithGroupByField("docId").
    WithStrictGroupSize(true).
    WithGroupSize(2).
    WithOutputFields("docId"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

for _, resultSet := range resultSets {
    fmt.Println("IDs: ", resultSet.IDs.FieldData().GetScalars())
    fmt.Println("Scores: ", resultSet.Scores)
    fmt.Println("docId: ", resultSet.GetColumn("docId").FieldData().GetScalars())
}

// Output
// IDs:  long_data:{data:1  data:8  data:7  data:2  data:3  data:4  data:0  data:6  data:5}
// Scores:  [0.74767184 -0.49148703 0.62542695 0.3851558 0.3611898 0.19556211 -0.01690682 -0.4940981 -0.04427974]
// docId:  long_data:{data:5  data:5  data:2  data:2  data:3  data:3  data:1  data:1  data:4}
```

</TabItem>

<TabItem value='rust'>

```rust
let query_vectors = vec![
    vec![0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088],
];

// Group search results
let res = client.search(SearchRequest::builder()
    .collection_name("my_collection")
    .vector_field("vector")
    .vectors(SearchVectors::Float(query_vectors)) // Query vector
    .limit(5) // Number of groups to return
    .group_by_field("docId") // Grouping field
    .group_size(2) // Up to 2 entities to return from each group
    .strict_group_size(true) // Return exactly 2 entities from each group
    .output_fields(["docId"])
    .build()?)
    .await?;

// Retrieve the values in the `docId` column
let mut doc_ids = Vec::new();
for result in res.results() {
    for row in result.rows()? {
        doc_ids.push(row.get_i64("docId")?);
    }
}

println!("{:?}", doc_ids);

// Output
// [5, 5, 2, 2, 3, 3, 1, 1, 4]
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<float> query_vector = {0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088};
auto request = milvus::SearchRequest()
                   .WithCollectionName("my_collection")
                   .AddFloatVector(query_vector)
                   .WithLimit(5)
                   .WithAnnsField("vector")
                   .WithGroupByField("docId")
                   .WithGroupSize(2)
                   .WithStrictGroupSize(true)
                   .AddOutputField("docId");

milvus::SearchResponse response;
auto status = client->Search(request, response);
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

// Output
// TopK results:
// {"docId":5,"id":1,"score":0.7476718425750732}
// {"docId":5,"id":8,"score":-0.4914870262145996}
// {"docId":2,"id":7,"score":0.6254269480705261}
// {"docId":2,"id":2,"score":0.3851557970046997}
// {"docId":3,"id":3,"score":0.3611898124217987}
// {"docId":3,"id":4,"score":0.19556210935115814}
// {"docId":1,"id":0,"score":-0.016906820237636566}
// {"docId":1,"id":6,"score":-0.49409809708595276}
// {"docId":4,"id":5,"score":-0.04427973926067352}
```

</TabItem>

<TabItem value='javascript'>

```javascript
var query_vector = [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]

const res = await client.search({
    collection_name: "my_collection",
    data: [query_vector],
    limit: 5,
    group_by_field: "docId",
    output_fields: ["docId"],
    // highlight-start
    group_size: 2,
    strict_group_size: true
    // highlight-end
})

// Retrieve the values in the `docId` column
var docIds = res.results.map(result => result.docId)

console.log(docIds);

// Output
// [ '5', '5', '2', '2', '3', '3', '1', '1', '4' ]
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Group search results
var res = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "vector",
    Vectors = new[] { new ReadOnlyMemory<float>(queryVectors) },  // Query vector
    Limit = 5,                               // Number of groups to return
    Parameters = new SearchParameters
    {
        GroupByField = "docId",              // Grouping field
        GroupSize = 2,                       // Up to 2 entities to return from each group
        StrictGroupSize = true,              // Return exactly 2 entities from each group
        OutputFields = { "docId" }
    }
});

foreach (var single in res.SingleResults!)
{
    for (int i = 0; i < single.Scores.Count; i++)
    {
        Console.WriteLine($"id={single.Ids.LongIds![i]}, score={single.Scores[i]}, docId={single.GetRow(i)["docId"]}");
    }
}

// Output
// id=1, score=0.74767184, docId=5
// id=8, score=-0.49148703, docId=5
// id=7, score=0.62542695, docId=2
// id=2, score=0.3851558, docId=2
// id=3, score=0.3611898, docId=3
// id=4, score=0.19556211, docId=3
// id=0, score=-0.01690682, docId=1
// id=6, score=-0.4940981, docId=1
// id=5, score=-0.04427974, docId=4
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]
    ],
    "annsField": "vector",
    "limit": 5,
    "groupingField": "docId",
    "groupSize":2,
    "strictGroupSize":true,
    "outputFields": ["docId"]
}'

# Output
# {"code":0,"cost":0,"data":[{"distance":0.74767184,"docId":5,"id":1},{"distance":-0.49148703,"docId":5,"id":8},{"distance":0.62542695,"docId":2,"id":7},{"distance":0.3851558,"docId":2,"id":2},{"distance":0.3611898,"docId":3,"id":3},{"distance":0.19556211,"docId":3,"id":4},{"distance":-0.01690682,"docId":1,"id":0},{"distance":-0.4940981,"docId":1,"id":6},{"distance":-0.04427974,"docId":4,"id":5}],"topks":[9]}
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.
zilliz vector search \
  --collection my_collection \
  --body '{
  "data": [
    [
      0.14529211512077012,
      0.9147257273453546,
      0.7965055218724449,
      0.7009258593102812,
      0.5605206522382088
    ]
  ],
  "annsField": "vector",
  "limit": 5,
  "groupingField": "docId",
  "outputFields": [
    "docId"
  ],
  "groupSize": 2,
  "strictGroupSize": true
}' \
  --output json
```

</TabItem>
</Tabs>

在以上示例中：

- `group_size`：该参数决定了每个分组返回的理想 Entity 数量。例如，`group_size=2` 意味着每个分组（即每个 `docId`）应返回 2 条最相似的段落（`chunk`）。若不设置 `group_size`，系统默认每个分组返回 1 个结果。

- `strict_group_size`：布尔参数，控制是否严格执行 `group_size` 设定的数量。当 `strict_group_size=True` 时，系统会尽量使每个分组都包含 `group_size` 指定的数量（如 2 个段落），除非该分组中没有足够的数据。默认设置下（`strict_group_size=False`），系统将优先保证满足 `limit` 参数指定的分组数量，而不强求每个分组内达到 `group_size`，这在数据分布不均的情况下更为高效。

有关更多参数信息，请参考 [search()](/reference/python/python/Vector-search)。

<NextChannel action="include">

## 按多个字段或 JSON 路径分组\{#group-by-multiple-fields-or-json-paths}

除单个标量字段外，您还可以按标量字段的组合或 JSON 字段中的某个路径对搜索结果进行分组。使用 `group_by_fields`（字段名列表）按复合键分组，并使用带方括号的路径作为分组字段，按 JSON 值进行分组。

要按多个标量字段分组，请将字段名一起传入。以下示例按 `category` 和 `brand` 的组合值对结果进行分组，使每个分组代表一个唯一的类别-品牌对：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
res = client.search(
    collection_name="product_catalog",
    data=query_vectors,
    anns_field="embedding",
    limit=10,
    # highlight-start
    group_by_fields=["category", "brand"],
    # highlight-end
    output_fields=["category", "brand"]
)
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "product_catalog",
    "data": [[0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]],
    "annsField": "embedding",
    "limit": 10,
    "searchParams": {"group_by_fields": "category,brand"},
    "outputFields": ["category", "brand"]
}'
```

</TabItem>

</Tabs>

要按嵌套在 JSON 字段内的值分组，请传入路径，而不是普通字段名。该路径可以引用 JSON 字段，例如 `metadata["category"]`（包括 `metadata["product"]["category"]` 等多级路径），也可以引用存储在[动态字段](./enable-dynamic-field) 中的键，例如 `$meta["label"]`。Zilliz Cloud 首先按精确的 Schema 字段名解析分组字段；前缀为 JSON 字段的方括号引用会被视为 JSON 路径，任何其他未匹配的名称则会针对动态字段进行解析。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
# Group by a path inside a JSON field
res = client.search(
    collection_name="product_catalog",
    data=query_vectors,
    anns_field="embedding",
    limit=10,
    # highlight-start
    group_by_field='metadata["category"]',
    # highlight-end
    output_fields=['metadata["category"]']
)
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "product_catalog",
    "data": [[0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]],
    "annsField": "embedding",
    "limit": 10,
    "searchParams": {"group_by_field": "metadata[\"category\"]"},
    "outputFields": ["metadata[\"category\"]"]
}'
```

</TabItem>

</Tabs>

请注意以下约束：

- **JSON 路径仅支持单字段。** JSON 路径或动态字段路径不能在同一请求中与其他分组字段组合使用。在分组字段中，最多只能有一个是 JSON 字段（无论是否带路径）。
- **路径解析。** 路径前缀必须是 Schema 中的 JSON 字段或动态字段。当 Collection 没有动态字段时，任何既未匹配 Schema 字段也未匹配动态字段的名称都会报错。
- **可分组的数据类型。** ANN 搜索可以按 `BOOL`、`INT8`–`INT64`、`VARCHAR`、`TIMESTAMPTZ` 和 `JSON` 字段（整个字段或路径）进行分组。按浮点型、数组或二进制向量字段分组会返回错误。
- **单复数拼写。** 如果同时提供 `group_by_field`（单数）和 `group_by_fields`（复数），Zilliz Cloud 会使用单数值并忽略复数列表。在 RESTful API 中，请勿在 `searchParams` 中将顶层 `groupingField` 与 `group_by_field`/`group_by_fields` 混用；此类请求会因歧义而被拒绝。
- **标量查询聚合有所不同。** [聚合查询](./get-and-scalar-query#aggregate-query-results)（`query()` 与 `group_by_fields` 以及聚合表达式）中的分组支持多个字段，但仅支持 `INT8`–`INT64`、`VARCHAR` 和 `TIMESTAMPTZ`，且不接受 JSON 字段或 JSON 路径。

</NextChannel>

## 通过标量字段对分组结果进行排序\{#order-groups-by-a-scalar-field}

在使用 Grouping Search 时，你可以配合使用 `order_by_fields`，按照某个标量字段对各个分组进行排序。这样既能保证不同分组之间结果的多样性，又能让分组整体遵循价格、评分等与业务相关的排序规则。

下面的示例按 `category` 字段对搜索结果进行分组，每个分组最多返回 3 条 Entity，并按照 `price` 字段从低到高对返回的分组进行排序。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
res = client.search(
    collection_name="product_catalog",
    data=query_vectors,
    anns_field="embedding",
    limit=20,
    group_by_field="category",
    group_size=3,
    strict_group_size=True,
    output_fields=["category", "price", "rating"],
    # highlight-start
    order_by_fields=[
        {"field": "price", "order": "asc"}
    ],
    # highlight-end
)

for result in res[0]:
    print(result)
```

</TabItem>

<TabItem value='java'>

```java
// Prerequisite: client is connected to the project endpoint;
// clusterId identifies the on-demand cluster containing product_catalog.
var session = client.session(clusterId);
FloatVec queryVector = new FloatVec(new float[]{0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f});
SearchReq request = SearchReq.builder()
    .collectionName("product_catalog")
    .data(List.of(queryVector))
    .annsField("embedding")
    .topK(20)
    .groupByFieldName("category")
    .groupSize(3)
    .strictGroupSize(true)
    .outputFields(List.of("category", "price", "rating"))
    .orderByFields(List.of(OrderByField.builder()
        .fieldName("price").direction(AggDirection.ASC).build()))
    .build();
SearchResp response = session.search(request);
System.out.println(response.getSearchResults());
```

</TabItem>

<TabItem value='go'>

```go
// Prerequisite: client is connected to the project endpoint;
// clusterID identifies the on-demand cluster containing product_catalog.
queryVector := []float32{0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088}
results, err := client.Search(ctx, milvusclient.NewSearchOption(
    "product_catalog", 20, []entity.Vector{entity.FloatVector(queryVector)},
).
    WithANNSField("embedding").
    WithGroupByField("category").
    WithGroupSize(3).
    WithStrictGroupSize(true).
    WithOutputFields("category", "price", "rating").
    WithSearchParam("order_by_fields", "price:asc").
    WithSearchParam("cluster_id", clusterID))
if err != nil {
    panic(err)
}
for _, result := range results {
    fmt.Println(result.IDs, result.Scores)
    fmt.Println(result.GetColumn("category"), result.GetColumn("price"), result.GetColumn("rating"))
}
```

</TabItem>

<TabItem value='rust'>

```rust
// Prerequisite: client is connected to the project endpoint;
// cluster_id identifies the on-demand cluster containing product_catalog.
let cluster_id = "YOUR_CLUSTER_ID";
let session = client.session(cluster_id)?;

let query_vectors = vec![
    vec![0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088],
];

let res = session.search(SearchRequest::builder()
    .collection_name("product_catalog")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(query_vectors))
    .limit(20)
    .group_by_field("category")
    .group_size(3)
    .strict_group_size(true)
    .output_fields(["category", "price", "rating"])
    .order_by_fields([OrderByField::new()
        .field_name("price")
        .direction(AggDirection::Asc)])
    .build()?)
    .await?;

for result in res.results() {
    for row in result.rows()? {
        println!("{:?}", row.to_entity_row()?);
    }
}
```

</TabItem>

<TabItem value='c++'>

```c++
// Prerequisite: client is connected to the project endpoint;
// cluster_id identifies the on-demand cluster containing product_catalog.
milvus::MilvusClientV2SessionPtr session;
auto status = client->Session(cluster_id, session);
if (!status.IsOk()) { throw std::runtime_error(status.Message()); }
std::vector<float> query_vector = {0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f};
auto request = milvus::SearchRequest()
    .WithCollectionName("product_catalog")
    .AddFloatVector(query_vector)
    .WithAnnsField("embedding")
    .WithLimit(20)
    .WithGroupByField("category")
    .WithGroupSize(3)
    .WithStrictGroupSize(true)
    .AddOutputField("category")
    .AddOutputField("price")
    .AddOutputField("rating")
    .AddOrderByField(milvus::OrderByField("price", milvus::AggregationDirection::ASC));
milvus::SearchResponse response;
status = session->Search(request, response);
if (!status.IsOk()) { throw std::runtime_error(status.Message()); }
for (const auto& result : response.Results().Results()) {
    milvus::EntityRows rows;
    status = result.OutputRows(rows);
    if (!status.IsOk()) { throw std::runtime_error(status.Message()); }
    std::cout << rows << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Prerequisite: client is connected to the project endpoint;
// clusterId identifies the on-demand cluster containing product_catalog.
const session = client.session(clusterId);
const queryVector = [0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088];
const response = await session.search({
  collection_name: "product_catalog",
  data: [queryVector],
  anns_field: "embedding",
  limit: 20,
  group_by_field: "category",
  group_size: 3,
  strict_group_size: true,
  output_fields: ["category", "price", "rating"],
  order_by_fields: [{ field: "price", order: "asc" }],
});
console.log(response.results);
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Prerequisite: client is connected to the project endpoint;
// clusterId identifies the on-demand cluster containing product_catalog.
var session = client.Session(clusterId);
var queryVector = new ReadOnlyMemory<float>(new float[] { 0.14529211512077012f, 0.9147257273453546f, 0.7965055218724449f, 0.7009258593102812f, 0.5605206522382088f });
SearchResp response = await session.SearchAsync(new SearchReq
{
    CollectionName = "product_catalog",
    Vectors = [queryVector],
    VectorFieldName = "embedding",
    Limit = 20,
    Parameters = new SearchParameters
    {
        OutputFields = { "category", "price", "rating" },
        GroupByField = "category",
        GroupSize = 3,
        StrictGroupSize = true,
        OrderByFields = { new OrderByField("price", AggregationDirection.Asc) }
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Prerequisite: set PROJECT_ENDPOINT, TOKEN, and CLUSTER_ID for your on-demand cluster.
curl --request POST \
  --url "${PROJECT_ENDPOINT}/v2/vectordb/entities/search?cluster_id=${CLUSTER_ID}" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "product_catalog",
    "data": [[0.14529211512077012, 0.9147257273453546, 0.7965055218724449, 0.7009258593102812, 0.5605206522382088]],
    "annsField": "embedding",
    "limit": 20,
    "groupingField": "category",
    "groupSize": 3,
    "strictGroupSize": true,
    "outputFields": ["category", "price", "rating"],
    "orderByFields": ["price:asc"]
  }'
```

</TabItem>

<TabItem value='shell'>

```shell
# Zilliz CLI
# Prerequisite: run zilliz login and select your cluster with zilliz context set.
# Select an on-demand cluster containing product_catalog.
zilliz vector search \
  --collection product_catalog \
  --body '{
  "data": [
    [
      0.14529211512077012,
      0.9147257273453546,
      0.7965055218724449,
      0.7009258593102812,
      0.5605206522382088
    ]
  ],
  "annsField": "embedding",
  "limit": 20,
  "groupingField": "category",
  "groupSize": 3,
  "strictGroupSize": true,
  "outputFields": [
    "category",
    "price",
    "rating"
  ],
  "orderByFields": [
    "price:asc"
  ]
}' \
  --output json
```

</TabItem>
</Tabs>

在上述请求中，`limit=20` 表示 Zilliz Cloud 最多会选出 20 个分组，而不是 20 个 Entity。由于 `group_size=3`，最终展开后的结果列表中最多可以包含 60 个 Entity。

当你同时使用 `order_by_fields` 和 `group_by_field` 时，Zilliz Cloud 会根据每个分组中「最高排名 Entity」在指定标量字段上的取值，对各个分组进行排序。而在每个具体分组内部，Entity 仍然按照它们与查询向量的相似度得分从高到低排序。

## 注意事项\{#considerations}

- **分组数量**：`limit` 参数决定了返回的分组数量，而不是每组中的具体 Entity 数量。设置合理的 `limit` 值可以帮助控制搜索结果的多样性和查询效率。如果数据分布集中或查询性能要求较高，可适当减少 `limit` 值，以减少计算开销。

- **分组内 Entity 数量**：`group_size` 决定了每个分组内返回的 Entity 数量。根据使用场景，适当调整 `group_size` 可以有效提升搜索结果的丰富性。但在数据分布不均的情况下，部分分组可能会返回少于 `group_size` 个 Entity，特别是在数量有限的场景下。

- **严格分组大小**：`strict_group_size=True` 时，系统会尽量保证每个分组中返回 `group_size` 个 Entity，除非分组内数据本身不足。此设置可以确保每个分组的 Entity 数量一致，但在数据分布不均或资源受限时可能会导致性能下降。若不需要严格的 Entity 数量，可以将 `strict_group_size` 设置为 `False`，提高查询速度。

- 如果查询向量已经在目标 Collection 中存在，可以考虑使用 `ids` 参数，从而让 Milvus 在搜索前从 Collection 中自动获取查询向量。更多内容，可以阅读 [Primary Key Search](./primary-key-search)。

