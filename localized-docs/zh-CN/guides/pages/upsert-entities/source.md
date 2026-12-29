---
title: "Upsert Entity"
description: "使用 `upsert` 操作可以方便地在 Collection 中插入或更新 Entity。"
---

# Upsert Entity

使用 `upsert` 操作可以方便地在 Collection 中插入或更新 Entity。

## 概述\{#overview}

您可以使用 `upsert` 操作来插入新 Entity 或更新现有 Entity，具体取决于该请求中提供的主键是否存在于 Collection 中。如果未找到主键，则执行插入操作。否则，将执行更新操作。

Zilliz Cloud 中的插入更新操作可以在**覆盖**或**合并**模式下工作。

### 在覆盖模式下进行 Upsert\{#update-in-override-mode}

以覆盖模式工作的插入更新请求。当收到针对现有 Entity 的 `upsert` 请求时，Zilliz Cloud 会插入请求负载中携带的数据，同时删除数据中指定的具有原始主键的现有 Entity。

![Af76wmsgbh7C0cbfQ36cTbUonpe](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/Af76wmsgbh7C0cbfQ36cTbUonpe.png)

目标 Collection 的主键字段如果启用了 `autoID`，‎`upsert` 请求仍然必须包含目标 Entity 的主键。Zilliz Cloud 会使用请求中提供的主键定位要被替换的 Entity，并在插入前为请求负载中的新数据生成一个新的主键。

对于启用了允许为空的字段，如果不需要更新，则可以在 `upsert` 请求中省略它们。

### 在合并模式下进行 Upsert\{#update-in-merge-mode}

使用合并模式可以更新已有 Entity 的指定字段，同时保留其他字段的值。

![HM2awm23ShMHaBb3p1HcMtZnnU4](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/HM2awm23ShMHaBb3p1HcMtZnnU4.png)

设置 `partial_update=True`，并提供主键以及要更新的字段。

Zilliz Cloud 会通过强一致性查询获取已有 Entity，将您提供的字段值与已有数据合并，插入合并后的 Entity，再删除旧 Entity。

在合并模式下，更新已有 Entity 时会保留其主键，即使 Collection 启用了 `autoID`。如果主键不存在，Zilliz Cloud 会尝试插入一个新的 Entity。插入新 Entity 时，您必须提供所有字段，否则请求会因缺少字段而失败。

如果部分更新报缺少字段的错误，请检查目标 Entity 是否存在。没有已有 Entity，系统就无法获取您在请求中省略的字段值。

创建新 Entity 时，请使用 `insert` 或覆盖模式下的 `upsert`；之后需要更新个别字段时，再使用合并模式。

对于 `ARRAY` 字段，合并模式还支持两个操作符：`ARRAY_APPEND` 和 `ARRAY_REMOVE`。它们允许您直接向现有 `ARRAY` 字段追加元素，或从现有 `ARRAY` 字段中移除匹配的元素，而无需先查询 Entity 来获取当前字段值。有关详细信息和代码示例，请参阅[使用部分更新操作符对 ARRAY 字段执行 Upsert](./upsert-entities#upsert-array-fields-with-partial-update-operators)。

### 更新字段值\{#update-field-values}

如需更新已有 Entity 的字段值，请使用[合并模式下的 upsert](./upsert-entities#upsert-entities-in-merge-mode) 操作。在该模式下，仅请求中包含的字段会被更新，其余字段保持原值不变。 

### Upsert 的行为：特别说明\{#upsert-behaviors-special-notes}

在使用合并功能之前，您应该考虑以下几个特别注意事项。以下情况假设您有一个 Collection，其中包含两个标量字段，分别名为`标题`和`问题`，以及一个主键`id`和一个名为`向量`的向量字段。

- **对启用了** `nullable` **的字段执行 Upsert。**

    假设 `issue` 字段可以为空。当您 upsert 这些字段时，请注意：

    - 如果您在 `upsert` 请求中省略 `issue` 字段并禁用 `partial_update`，`issue` 字段将更新为 `null`，而不是保留其原始值。

    - 要保留 `issue` 字段的原始值，您需要启用 `partial_update` 并省略 `issue` 字段，或者在 `upsert` 请求中包含带有其原始值的 `issue` 字段。

- **在 Dynamic Field 中 upsert 键。**

    假设您已在示例 Collection 中启用 Dynamic Field，并且某个 Entity 的 Dynamic Field 中的键值对类似于 `{"author": "John", "year": 2020, "tags": ["fiction"]}`。

    当您使用诸如 `author`、`year` 或 `tags` 等键 upsert 该 Entity，或添加其他键时，请注意：

    - 如果在禁用 `partial_update` 的情况下进行 upsert，默认行为是**覆盖**。这意味着 Dynamic Field 的值将被请求中包含的所有非 Schema 定义的字段及其值覆盖。

        例如，如果请求中包含的数据是 `{"author": "Jane", "genre": "fantasy"}`，则目标 Entity 的 Dynamic Field 中的键值对将更新为该数据。

    - 如果在启用 `partial_update` 的情况下进行 upsert，默认行为是**合并**。这意味着 Dynamic Field 的值将与请求中包含的所有非 Schema 定义的字段及其值合并。

        例如，如果请求中包含的数据是 `{"author": "John", "year": 2020, "tags": ["fiction"]}`，则在 upsert 之后，目标 Entity 的 Dynamic Field 中的键值对将变为 `{"author": "John", "year": 2020, "tags": ["fiction"], "genre": "fantasy"}`。

- **Upsert JSON 字段。**

    假设示例 Collection 中有一个由 Schema 定义的、名为 `extras` 的 JSON 字段，并且某个 Entity 的该 JSON 字段中的键值对类似于 `{"author": "John", "year": 2020, "tags": ["fiction"]}`。

    当您使用修改后的 JSON 数据对某个 Entity 的 `extras` 字段执行 upsert 时，请注意，该 JSON 字段会被视为一个整体，您无法选择性地更新其中的单个键。换言之，该 JSON 字段**不支持**在**合并**模式下执行 upsert。

- **Upsert** `ARRAY` **字段。**

    默认情况下，`ARRAY` 字段在合并模式下遵循 **REPLACE** 语义：请求中携带的值会覆盖现有数组。如需进行更细粒度的更新，Zilliz Cloud 还支持两个操作符：

    - `ARRAY_APPEND` 会将请求载荷中的元素追加到现有数组中。

    - `ARRAY_REMOVE` 会从现有数组中移除与请求载荷中的值匹配的所有元素。

    有关操作符语法、支持的元素类型及其他限制，请参阅[在合并模式下 Upsert ARRAY 字段](./upsert-entities#upsert-array-fields-in-merge-mode)。

- **Upsert StructArray 字段。**

    对 Entity 中的 StructArray 字段执行 upsert 会覆盖该字段的值。为此，您需要提供一个字典列表，其中每个字典都包含 Struct Schema 中定义的所有子字段，即使在合并模式下执行 upsert 也是如此。在兼容 Milvus v3.0.x 的 Dedicated 集群上，您可以省略元素可为空的子字段；Zilliz Cloud 会在相应 Struct 元素中为其存储 null。对于包含 StructArray 字段的 Collection，On-Demand 集群目前尚不支持执行 upsert，bulk import 是写入 StructArray 数据的唯一路径。

    有关详情，请参阅[在合并模式下 Upsert StructArray 字段](./upsert-entities#upsert-structarray-field-in-merge-mode)。

### 限制与约束\{#limits-and-restrictions}

根据上述内容，有若干限制和约束需要遵循：

- `upsert` 请求必须始终包含目标 Entity 的主键，即使启用了 `autoID`。对于启用 `autoID` 的 Collection，主键的处理方式取决于 upsert 模式：

    - 在覆盖模式下，主键标识要被替换的已有 Entity，Zilliz Cloud 会为替换后的 Entity 生成一个新的主键。

    - 在合并模式下，更新已有 Entity 时会保留其主键。如果主键不存在，Zilliz Cloud 会尝试插入一个新的 Entity。插入新 Entity 时，您必须提供所有字段，否则请求会因缺少字段而失败。

- 目标 Collection 必须已加载且可用于查询。

- 请求中指定的所有字段必须存在于目标 Collection 的 Schema 中。

- 请求中指定的所有字段的值必须与 Schema 中定义的数据类型相匹配。

- 对于任何使用 Function 从其他字段派生而来的字段，Zilliz Cloud 将在 `upsert` 期间移除派生字段，以便重新计算。

## 在 Collection 中 Upsert Entity\{#upsert-entities-in-a-collection}

在本节中，我们将向名为`my_collection`的 Collection 中 Upsert Entity 。这个 Collection 只有两个字段，分别名为`id`、`vector`、`title`和`issue`。`id`字段是主键字段，而`title`和`issue`字段是标量字段。

如果 Collection 中存在这三个实体，它们将被包含在更新插入请求中的实体覆盖。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, FieldOp, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

data=[
    {
        "id": 0, 
        "vector": [-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911],
        "title": "Artificial Intelligence in Real Life", 
        "issue": "vol.12"
    }, {
        "id": 1, 
        "vector": [0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965], 
        "title": "Hollow Man", 
        "issue": "vol.19"
    }, {
        "id": 2, 
        "vector": [-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827], 
        "title": "Treasure Hunt in Missouri", 
        "issue": "vol.12"
    }
]

res = client.upsert(
    collection_name='my_collection',
    data=data
)

print(res)

# Output
# {'upsert_count': 3}
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.UpsertReq;
import io.milvus.v2.service.vector.response.UpsertResp;
import java.util.*;
import java.util.Arrays;
import java.util.List;
import java.util.Collections;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import com.google.gson.JsonArray;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());
Gson gson = new Gson();
List<JsonObject> data = Arrays.asList(
        gson.fromJson("{\"id\": 0, \"vector\": [-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911], \"title\": \"Artificial Intelligence in Real Life\", \"issue\": \"vol.12\"}", JsonObject.class),
        gson.fromJson("{\"id\": 1, \"vector\": [0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965], \"title\": \"Hollow Man\", \"issue\": \"vol.19\"}", JsonObject.class),
        gson.fromJson("{\"id\": 2, \"vector\": [-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827], \"title\": \"Treasure Hunt in Missouri\", \"issue\": \"vol.12\"}", JsonObject.class)
);
UpsertReq upsertReq = UpsertReq.builder()
        .collectionName("my_collection")
        .data(data)
        .build();
UpsertResp upsertResp = client.upsert(upsertReq);
System.out.println(upsertResp);

// Output:
//
// UpsertResp(upsertCnt=3)
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/column"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
)

ctx := context.Background()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: milvusAddr,
})

if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

titleColumn := column.NewColumnVarChar("title", []string{
    "Artificial Intelligence in Real Life", "Hollow Man", "Treasure Hunt in Missouri",
})

issueColumn := column.NewColumnVarChar("issue", []string{
    "vol.12", "vol.19", "vol.12",
})

_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("my_collection").
    WithInt64Column("id", []int64{0, 1, 2}).
    WithFloatVectorColumn("vector", 5, [][]float32{
        {-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911},
        {0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965},
        {-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827},
    }).
    WithColumns(titleColumn, issueColumn),
)

if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("my_collection")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "id".into(),
                            values: vec![0i64, 1, 2],
                        },
                        FieldData::FloatVector {
                            name: "vector".into(),
                            values: vec![
                                vec![-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911],
                                vec![0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965],
                                vec![-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827],
                            ],
                        },
                        FieldData::VarChar {
                            name: "title".into(),
                            values: vec![
                                "Artificial Intelligence in Real Life".into(),
                                "Hollow Man".into(),
                                "Treasure Hunt in Missouri".into(),
                            ],
                        },
                        FieldData::VarChar {
                            name: "issue".into(),
                            values: vec!["vol.12".into(), "vol.19".into(), "vol.12".into()],
                        },
                    ])
                    .build()?,
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::EntityRows data = {
    {{"id", 0}, {"vector", std::vector<float>{-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911}}, {"title", "Artificial Intelligence in Real Life"}, {"issue", "vol.12"}},
    {{"id", 1}, {"vector", std::vector<float>{0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965}}, {"title", "Hollow Man"}, {"issue", "vol.19"}},
    {{"id", 2}, {"vector", std::vector<float>{-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827}}, {"title", "Treasure Hunt in Missouri"}, {"issue", "vol.12"}}
};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest()
                            .WithCollectionName("my_collection")
                            .WithRowsData(std::move(data)),
                        resp_upsert);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";
const client = new MilvusClient({address, token});
const data = [
    {id: 0, vector: [-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911], title: "Artificial Intelligence in Real Life", issue: "vol.12"},
    {id: 1, vector: [0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965], title: "Hollow Man", issue: "vol.19"},
    {id: 2, vector: [-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827], title: "Treasure Hunt in Missouri", issue: "vol.12"},
]

const res = await client.upsert({
    collection_name: "my_collection",
    data: data,
})

console.log(res.upsert_cnt)

// Output
// 
// 3
// 
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"

export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "data": [
        {"id": 0, "vector": [-0.619954382375778, 0.4479436794798608, -0.17493894838751745, -0.4248030059917294, -0.8648452746018911], "title": "Artificial Intelligence in Real Life", "issue": "vol.12"},
        {"id": 1, "vector": [0.4762662251462588, -0.6942502138717026, -0.4490002642657902, -0.628696575798281, 0.9660395877041965], "title": "Hollow Man", "issue": "vol.19"},
        {"id": 2, "vector": [-0.8864122635045097, 0.9260170474445351, 0.801326976181461, 0.6383943392381306, 0.7563037341572827], "title": "Treasure Hunt in Missouri", "issue": "vol.12"}
    ],
    "collectionName": "my_collection"
}'

# {
#     "code": 0,
#     "data": {
#         "upsertCount": 3,
#         "upsertIds": [
#             0,
#             1,
#             2,
#         ]
#     }
# }
```

</TabItem>
</Tabs>

## 在 Partition 中 Upsert Entity\{#upsert-entities-in-a-partition}

您还可以将 Entity Upsert 到指定 Partition 中。以下代码片段假定您的 Collection 中有一个名为 **PartitionA** 的 Partition。

如果 Partition 中存在这三个 Entity，它们将被请求中包含的 Entity 覆盖。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
data=[
    {
        "id": 10, 
        "vector": [0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576], 
        "title": "Layour Design Reference", 
        "issue": "vol.34"
    },
    {
        "id": 11, 
        "vector": [0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531], 
        "title": "Doraemon and His Friends", 
        "issue": "vol.2"
    },
    {
        "id": 12, 
        "vector": [-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011], 
        "title": "Pikkachu and Pokemon", 
        "issue": "vol.12"
    },
]

res = client.upsert(
    collection_name="my_collection",
    data=data,
    partition_name="partitionA"
)

print(res)

# Output
# {'upsert_count': 3}
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();
List<JsonObject> data = Arrays.asList(
        gson.fromJson("{\"id\": 10, \"vector\": [0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576], \"title\": \"Layour Design Reference\", \"issue\": \"vol.34\"}", JsonObject.class),
        gson.fromJson("{\"id\": 11, \"vector\": [0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531], \"title\": \"Doraemon and His Friends\", \"issue\": \"vol.2\"}", JsonObject.class),
        gson.fromJson("{\"id\": 12, \"vector\": [-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011], \"title\": \"Pikkachu and Pokemon\", \"issue\": \"vol.12\"}", JsonObject.class)
);
UpsertReq upsertReq = UpsertReq.builder()
        .collectionName("my_collection")
        .partitionName("partitionA")
        .data(data)
        .build();
UpsertResp upsertResp = client.upsert(upsertReq);
System.out.println(upsertResp);

// Output:
//
// UpsertResp(upsertCnt=3)
```

</TabItem>

<TabItem value='go'>

```go
titleColumn := column.NewColumnVarChar("title", []string{
    "Layour Design Reference", "Doraemon and His Friends", "Pikkachu and Pokemon",
})

issueColumn := column.NewColumnVarChar("issue", []string{
    "vol.34", "vol.2", "vol.12",
})

_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("my_collection").
    WithPartition("partitionA").
    WithInt64Column("id", []int64{10, 11, 12}).
    WithFloatVectorColumn("vector", 5, [][]float32{
        {0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576},
        {0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531},
        {-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011},
    }).
    WithColumns(titleColumn, issueColumn),
)

if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("my_collection")
                    .partition_name("partitionA")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "id".into(),
                            values: vec![10i64, 11, 12],
                        },
                        FieldData::FloatVector {
                            name: "vector".into(),
                            values: vec![
                                vec![0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576],
                                vec![0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531],
                                vec![-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011],
                            ],
                        },
                        FieldData::VarChar {
                            name: "title".into(),
                            values: vec![
                                "Layour Design Reference".into(),
                                "Doraemon and His Friends".into(),
                                "Pikkachu and Pokemon".into(),
                            ],
                        },
                        FieldData::VarChar {
                            name: "issue".into(),
                            values: vec!["vol.34".into(), "vol.2".into(), "vol.12".into()],
                        },
                    ])
                    .build()?,
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {
    {{"id", 10}, {"vector", std::vector<float>{0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576}}, {"title", "Layour Design Reference"}, {"issue", "vol.34"}},
    {{"id", 11}, {"vector", std::vector<float>{0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531}}, {"title", "Doraemon and His Friends"}, {"issue", "vol.2"}},
    {{"id", 12}, {"vector", std::vector<float>{-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011}}, {"title", "Pikkachu and Pokemon"}, {"issue", "vol.12"}}
};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest()
                            .WithCollectionName("my_collection")
                            .WithPartitionName("partitionA")
                            .WithRowsData(std::move(data)),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// 6. Upsert data in partitions
const data = [
    {id: 10, vector: [0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576], title: "Layour Design Reference", issue: "vol.34"},
    {id: 11, vector: [0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531], title: "Doraemon and His Friends", issue: "vol.2"},
    {id: 12, vector: [-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011], title: "Pikkachu and Pokemon", issue: "vol.12"},
]

const res = await client.upsert({
    collection_name: "my_collection",
    data: data,
    partition_name: "partitionA"
})

console.log(res.upsert_cnt)

// Output
// 
// 3
// 
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"

export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "data": [
        {"id": 10, "vector": [0.06998888224297328, 0.8582816610326578, -0.9657938677934292, 0.6527905683627726, -0.8668460657158576], "title": "Layour Design Reference", "issue": "vol.34"},
        {"id": 11, "vector": [0.6060703043917468, -0.3765080534566074, -0.7710758854987239, 0.36993888322346136, 0.5507513364206531], "title": "Doraemon and His Friends", "issue": "vol.2"},
        {"id": 12, "vector": [-0.9041813104515337, -0.9610546012461163, 0.20033003106083358, 0.11842506351635174, 0.8327356724591011], "title": "Pikkachu and Pokemon", "issue": "vol.12"}
    ],
    "collectionName": "my_collection",
    "partitionName": "partitionA"
}'

# {
#     "code": 0,
#     "data": {
#         "upsertCount": 3,
#         "upsertIds": [
#             10,
#             11,
#             12,
#         ]
#     }
# }
```

</TabItem>
</Tabs>

## 在合并模式下 Upsert Entity\{#upsert-entities-in-merge-mode}

以下示例仅更新 `my_collection` 中主键为 `1` 和 `2` 的 Entity 的 `issue` 字段。运行前，请确保这两个 Entity 已存在。它们的其他字段会保留原值。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
data=[
    {
        "id": 1,
        "issue": "vol.14"
    },
    {
        "id": 2, 
        "issue": "vol.7"
    }
]

res = client.upsert(
    collection_name="my_collection",
    data=data,
    partial_update=True
)

print(res)

# Output
# {'upsert_count': 2}
```

</TabItem>

<TabItem value='java'>

```java
JsonObject row1 = new JsonObject();
row1.addProperty("id", 1);
row1.addProperty("issue", "vol.14");
JsonObject row2 = new JsonObject();
row2.addProperty("id", 2);
row2.addProperty("issue", "vol.7");
UpsertReq upsertReq = UpsertReq.builder()
        .collectionName("my_collection")
        .data(Arrays.asList(row1, row2))
        .partialUpdate(true)
        .build();
UpsertResp upsertResp = client.upsert(upsertReq);
System.out.println(upsertResp);

// Output:
//
// UpsertResp(upsertCnt=2)
```

</TabItem>

<TabItem value='go'>

```go
pkColumn := column.NewColumnInt64("id", []int64{1, 2})

issueColumn := column.NewColumnVarChar("issue", []string{
    "vol.14", "vol.7",
})

_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("my_collection").
    WithColumns(pkColumn, issueColumn).
    WithPartialUpdate(true),
)

if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("my_collection")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "id".into(),
                            values: vec![1i64, 2],
                        },
                        FieldData::VarChar {
                            name: "issue".into(),
                            values: vec!["vol.14".into(), "vol.7".into()],
                        },
                    ])
                    .build()?,
            )
            .partial_update(true)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {{{"id", 1}, {"issue", "vol.14"}},
                           {{"id", 2}, {"issue", "vol.7"}}};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest()
                            .WithCollectionName("my_collection")
                            .WithRowsData(std::move(data))
                            .WithPartialUpdate(true),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const data=[
    {
        "id": 1,
        "issue": "vol.14"
    },
    {
        "id": 2, 
        "issue": "vol.7"
    }
];

const res = await client.upsert({
    collection_name: "my_collection",
    data,
    partial_update: true
});
console.log(res)

// Output
// 
// 2
// 
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

export COLLECTION_NAME="my_collection"
export UPSERT_DATA='[
  {
    "id": 1,
    "issue": "vol.14"
  },
  {
    "id": 2,
    "issue": "vol.7"
  }
]'

curl -X POST "YOUR_CLUSTER_ENDPOINT/v2/vectordb/entities/upsert" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Request-Timeout: 10" \
  -d "{
    \"collectionName\": \"${COLLECTION_NAME}\",
    \"data\": ${UPSERT_DATA},
    \"partialUpdate\": true
  }"

# {
#     "code": 0,
#     "data": {
#         "upsertCount": 2,
#         "upsertIds": [
#              3,
#             12,
#         ]
#     }
# }
```

</TabItem>
</Tabs>

<NextChannel action="include">

## 条件 upsert\{#conditional-upserts}

条件 upsert 是一种部分更新，它仅在请求中携带的版本值与相应行已存储版本之间的比较通过时才写入该行。您可以使用它来处理可能乱序到达的更新：携带过期业务版本的行会被跳过，而不会覆盖较新的数据。

为 upsert 请求添加写入条件会将其转换为部分更新：请求中省略的字段会保留其已存储的值，因此您无需设置 `partial_update`（REST：`partialUpdate`）。

| 参数 | 说明 |
| --- | --- |
| `field` | 要比较的版本列：必须包含在请求中的普通整型字段（`INT8`、`INT16`、`INT32` 或 `INT64`）。主键、Partition Key、Clustering Key、动态字段和 struct 子字段会被拒绝。 |
| `op` | `gt` 会在传入版本大于已存储版本时写入该行。`gte` 也接受相等版本。 |
| `on_missing`（REST：`onMissing`） | 针对主键不存在的行的策略：`insert`（默认）会将其作为新 Entity 插入，`skip` 会将其视为成功的空操作，而 `error` 则会使请求失败。 |

`op` 和 `on_missing` 的值均不区分大小写。

已存在行的比较结果：

| 已存储版本 | `gt` | `gte` |
| --- | --- | --- |
| `NULL` | 已更新 | 已更新 |
| 低于传入版本 | 已更新 | 已更新 |
| 等于传入版本 | 跳过 | 已更新 |
| 高于传入版本 | 跳过 | 跳过 |

被跳过的行属于成功的空操作：它们不会被写入，也不会导致请求失败。

其他规则：

- 传入版本为 `NULL` 时，请求会失败，除非该字段有默认值。已存储的 `NULL` 版本在比较时会被视为比任何传入版本都旧，因此这类行会被更新。
- 版本列必须整体替换：不能对其使用 `ARRAY_APPEND` 或 `ARRAY_REMOVE` 操作符。使用 `gte` 时，请求中的每个字段都必须使用 `REPLACE`；使用 `gt` 时，其他字段也可以使用 [在合并模式下 Upsert ARRAY 字段](./upsert-entities#upsert-array-fields-in-merge-mode) 中所述的操作符。
- 请求中的所有行都必须携带相同的字段集合，与合并模式一样。
- 每个请求都必须包含唯一的主键。
- 在没有 Partition Key 的 Collection 上，比较仅覆盖请求所针对的 Partition：其他 Partition 中具有相同主键的行不受保护。在具有 Partition Key 的 Collection 上，版本查找会跨所有 Partition 进行，并且针对符合条件的更新发出的删除操作也会跨所有 Partition 进行：当同一主键在另一个 Partition 中已带有版本 10 时，`gt` 会跳过传入版本 5。
- 已删除的行会丢失其版本历史：之后插入相同主键时会接受任意版本。在默认的 `insert` 策略下，此类请求会重新创建已删除的行。重新创建要求请求包含插入所需的全部字段，并且在启用了 `autoID` 的 Collection 上，Zilliz Cloud 会为重新创建的行分配新的主键，而不是重用请求中的主键。如果已删除的行应保持删除状态，请将 `on_missing` 设置为 `skip`。

以下示例更新 `my_collection`，该 Collection 包含一个整数 `version` 列。运行前，Collection 中包含 `id=1`（`version=3`）和 `id=2`（`version=9`）。带有 `id=1` 的行版本更新，会被写入；带有 `id=2` 的行版本较旧，会被跳过。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
# Requires PyMilvus v3.0.4 or later
data = [
    {
        "id": 1,
        "vector": [0.1, 0.2, 0.3, 0.4, 0.5],
        "title": "What Is Milvus",
        "issue": "vol.15",
        "version": 4,
    },
    {
        "id": 2,
        "vector": [0.2, 0.3, 0.4, 0.5, 0.6],
        "title": "Hollow Man",
        "issue": "vol.7",
        "version": 2,
    },
]

res = client.upsert(
    collection_name="my_collection",
    data=data,
    write_condition={"field": "version", "op": "gt", "on_missing": "insert"},
)

print(res)

# Output
# {'upsert_count': 1, 'ids': [1], 'succ_index': [0]}
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        {"id": 1, "vector": [0.1, 0.2, 0.3, 0.4, 0.5], "title": "What Is Milvus", "issue": "vol.15", "version": 4},
        {"id": 2, "vector": [0.2, 0.3, 0.4, 0.5, 0.6], "title": "Hollow Man", "issue": "vol.7", "version": 2}
    ],
    "writeCondition": {"field": "version", "op": "gt", "onMissing": "insert"}
}'

# {
#     "code": 0,
#     "data": {
#         "succIndex": [
#             0
#         ],
#         "upsertCount": 1,
#         "upsertIds": [
#             1
#         ]
#     }
# }
```

</TabItem>

</Tabs>

响应仅报告已写入的行：`upsert_count` 和 `ids`（REST：`upsertCount` 和 `upsertIds`）统计实际写入的 Entity 数量，条件请求还会返回 `succ_index`（REST：`succIndex`），该字段按升序保存这些行在原始请求中的索引。所有行都被跳过的请求会以计数 `0` 以及空 ID 和索引列表成功完成。

### 失败处理\{#failure-handling}

- 无效的条件会在任何写入前失败（PyMilvus 中的客户端验证错误，或服务端错误码 `1100`（参数无效））：未知字段、被排除的字段或非整数字段、传入的 `NULL` 版本没有默认值、请求中缺少版本列、主键重复，或在不存在的主键上将 `on_missing`（REST：`onMissing`）设置为 `error`。
- 错误码 `112`（条件 Upsert 执行失败）表示请求可能已部分提交。请勿自动重放此类请求：请查询受影响的行以确认结果。如果在 `on_missing` 为 `insert` 时响应丢失，按原始主键查询可能返回空行，即使插入已成功，因为启用了 `autoID` 的 Collection 会将缺失行存储在新分配的主键下。在这种状态下重放请求会在另一个新主键下插入重复数据。

<Admonition type="warning" icon="🚧" title="警告">

发送条件 Upsert 前，所有正在提供服务的 Zilliz Cloud Proxy 都必须支持该功能：如果 Proxy 来自早于 Milvus v3.0.x 的引擎，它会静默忽略写入条件并执行无条件 Upsert，这可能会用旧数据覆盖新数据。混合版本升级期间请勿发送条件 Upsert，降级前也应停止发送。

在支持写入条件之前发布的客户端 SDK 同样不安全。PyMilvus 要求使用 **v3.0.4 或更高版本**；v3.0.3 及更早版本会接受并静默忽略 `write_condition` 关键字参数，并执行无条件 Upsert。对于尚未声明支持写入条件的其他 SDK，请使用 PyMilvus v3.0.4+ 或 RESTful v2 执行条件 Upsert，并在其他所有位置在客户端执行版本检查。

</Admonition>

</NextChannel>

<a id="upsert-array-fields-in-merge-mode"></a>

## 在合并模式下对 ARRAY 字段执行 Upsert\{#upsert-array-fields-in-merge-mode}

在引入部分更新操作符（`ARRAY_APPEND` 和 `ARRAY_REMOVE`）之前，如果您需要更新 `ARRAY` 字段中的部分元素，通常需要在客户端执行读取-修改-写入流程：先查询现有数组，在应用代码中修改数组，然后通过 Upsert 写入完整的新数组。部分更新操作符允许您只发送需要追加或移除的元素，从而减少客户端逻辑，并避免在 Upsert 前额外查询一次现有数组。

假设主键为 `1` 的 Entity 已有 `tags = ["new", "trial"]`。在没有部分更新操作符时，添加数组元素 `"premium"` 需要 Upsert 完整的新数组：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.upsert(
    collection_name="users",
    # highlight-start
    data=[{"pk": 1, "tags": ["new", "trial", "premium"]}],
    partial_update=True,
    # highlight-end
)
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();
List<JsonObject> replacementData = Collections.singletonList(
        gson.fromJson("{\"pk\": 1, \"tags\": [\"new\", \"trial\", \"premium\"]}", JsonObject.class)
);
client.upsert(UpsertReq.builder()
        .collectionName("users")
        // highlight-start
        .partialUpdate(true)
        .data(replacementData)
        // highlight-end
        .build());
```

</TabItem>

<TabItem value='go'>

```go
_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("users").
    WithInt64Column("pk", []int64{1}).
    WithColumns(column.NewColumnVarCharArray("tags", [][]string{{"new", "trial", "premium"}})).
    WithPartialUpdate(true),
)

if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("users")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "pk".into(),
                            values: vec![1i64],
                        },
                        FieldData::ArrayVarChar {
                            name: "tags".into(),
                            values: vec![vec!["new".to_string(), "trial".to_string(), "premium".to_string()]],
                        },
                    ])
                    .build()?,
            )
            .partial_update(true)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {{{"pk", 1}, {"tags", std::vector<std::string>{"new", "trial", "premium"}}}};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest()
                            .WithCollectionName("users")
                            .WithRowsData(std::move(data))
                            .WithPartialUpdate(true),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.upsert({
    collection_name: "users",
    data: [{pk: 1, tags: ["new", "trial", "premium"]}],
    partial_update: true,
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"

export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "users",
    "data": [
        {"pk": 1, "tags": ["new", "trial", "premium"]}
    ],
    "partialUpdate": true
}'

# {
#     "code": 0,
#     "data": {
#         "upsertCount": 1,
#         "upsertIds": [
#             1
#         ]
#     }
# }
```

</TabItem>
</Tabs>

如果使用部分更新操作符 `ARRAY_APPEND`，只需发送要追加的元素：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.upsert(
    collection_name="users",
    data=[{"pk": 1, "tags": ["premium"]}],
    field_ops={"tags": FieldOp.array_append()},
)
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();
List<JsonObject> appendData = Collections.singletonList(
        gson.fromJson("{\"pk\": 1, \"tags\": [\"premium\"]}", JsonObject.class)
);
UpsertReq.FieldPartialUpdateOp appendTags = UpsertReq.FieldPartialUpdateOp.builder()
        .fieldName("tags")
        .opType(UpsertReq.FieldPartialUpdateOp.OpType.ARRAY_APPEND)
        .build();
client.upsert(UpsertReq.builder()
        .collectionName("users")
        // highlight-start
        .data(appendData)
        .fieldOps(Collections.singletonList(appendTags))
        // highlight-end
        .build());
```

</TabItem>

<TabItem value='go'>

```go
_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("users").
    WithInt64Column("pk", []int64{1}).
    WithColumns(column.NewColumnVarCharArray("tags", [][]string{{"premium"}})).
    WithArrayAppend("tags"),
)

if err != nil {
    fmt.Println(err.Error())
    // handle err
}
```

</TabItem>

<TabItem value='rust'>

```rust
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("users")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "pk".into(),
                            values: vec![1i64],
                        },
                        FieldData::ArrayVarChar {
                            name: "tags".into(),
                            values: vec![vec!["premium".to_string()]],
                        },
                    ])
                    .build()?,
            )
            .field_ops(vec![
                FieldPartialUpdateOp::new()
                    .field_name("tags")
                    .op_type(FieldPartialUpdateOpType::ArrayAppend),
            ])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRows data = {{{"pk", 1}, {"tags", std::vector<std::string>{"premium"}}}};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest()
                            .WithCollectionName("users")
                            .WithRowsData(std::move(data))
                            .AddFieldOp(milvus::FieldPartialUpdateOp("tags", milvus::FieldPartialUpdateOp::OpType::ARRAY_APPEND)),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.upsert({
    collection_name: "users",
    data: [{pk: 1, tags: ["premium"]}],
    field_ops: [{field_name: "tags", op: "ARRAY_APPEND"}],
});
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The REST API does not expose the field_ops parameter as of v3.0.x.
# Use the gRPC SDKs to apply ARRAY_APPEND / ARRAY_REMOVE operators.
```

</TabItem>
</Tabs>

<Admonition type="info" title="说明">

通过 `field_ops` 为字段指定任一操作符时，会隐式启用部分更新语义。您无需同时传入 `partial_update=True`。

</Admonition>

### 使用限制\{#limits}

- 请求载荷中的值必须与目标 `ARRAY` 字段的 `element_type` 匹配。例如，如果目标字段为 `ARRAY<VARCHAR>`，请求载荷必须包含字符串值。

- 在当前版本中，`ARRAY_APPEND` 和 `ARRAY_REMOVE` 支持 `element_type` 为 `BOOL`、`INT8`、`INT16`、`INT32`、`INT64`、`FLOAT`、`DOUBLE` 或 `VARCHAR` 的 `ARRAY` 字段。

- 执行 `ARRAY_APPEND` 后，最终数组长度不得超过该字段的 `max_capacity`。

- 对同一 Entity 的并发 Upsert 请求不会跨请求保持原子性。如果两个请求同时更新同一个 `ARRAY` 字段，后写入的请求可能会覆盖先写入的结果。如果您需要保留所有并发变更，请在应用层进行协调。

### 示例\{#example}

以下示例使用一个简单的 `users` Collection，其中包含主键字段 `pk`、类型为 `ARRAY<VARCHAR>` 的 `tags` 字段，以及 `embedding` 向量字段。示例先插入两个带有初始 `tags` 值的 Entity，然后使用 `ARRAY_APPEND` 和 `ARRAY_REMOVE` 展示每个操作符如何修改已存储的数组。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# 1. Create a collection with an ARRAY<VARCHAR> field
schema = client.create_schema(enable_dynamic_field=False)
schema.add_field("pk", DataType.INT64, is_primary=True)
schema.add_field("embedding", DataType.FLOAT_VECTOR, dim=5)
schema.add_field(
    "tags",
    DataType.ARRAY,
    element_type=DataType.VARCHAR,
    max_capacity=8,
    max_length=32,
)

index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="L2",
)

client.create_collection(
    collection_name="users",
    schema=schema,
    index_params=index_params
)

# 2. Seed two entities
client.insert(
    collection_name="users",
    data=[
        {"pk": 1, "embedding": [0.1, 0.2, 0.3, 0.4, 0.5], "tags": ["new"]},
        {"pk": 2, "embedding": [0.6, 0.7, 0.8, 0.9, 1.0], "tags": ["new", "trial"]},
    ],
)

# 3. Append tags without reading the existing ARRAY values
client.upsert(
    collection_name="users",
    # highlight-start
    data=[
        {"pk": 1, "tags": ["premium", "vip"]},
        {"pk": 2, "tags": ["premium"]},
    ],
    field_ops={"tags": FieldOp.array_append()},
    # highlight-end
)

res = client.query(
    collection_name="users",
    filter="pk in [1, 2]",
    output_fields=["pk", "tags"],
)
print(res)

# Example output:
# data: [
#   "{'pk': 1, 'tags': ['new', 'premium', 'vip']}",
#   "{'pk': 2, 'tags': ['new', 'trial', 'premium']}"
# ]

# 4. Remove matching tags without replacing the full ARRAY field
client.upsert(
    collection_name="users",
    # highlight-start
    data=[
        {"pk": 1, "tags": ["new"]},
        {"pk": 2, "tags": ["trial"]},
    ],
    field_ops={"tags": FieldOp.array_remove()},
    # highlight-end
)

res = client.query(
    collection_name="users",
    filter="pk in [1, 2]",
    output_fields=["pk", "tags"],
)
print(res)

# Example output:
# data: [
#   "{'pk': 1, 'tags': ['premium', 'vip']}",
#   "{'pk': 2, 'tags': ['new', 'premium']}"
# ]
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();

// 1. Create a collection with an ARRAY<VARCHAR> field
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .enableDynamicField(false)
        .build();
schema.addField(AddFieldReq.builder()
        .fieldName("pk")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(5)
        .build());
schema.addField(AddFieldReq.builder()
        .fieldName("tags")
        .dataType(DataType.Array)
        .elementType(DataType.VarChar)
        .maxCapacity(8)
        .maxLength(32)
        .build());
List<IndexParam> indexParams = Collections.singletonList(IndexParam.builder()
        .fieldName("embedding")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.L2)
        .build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("users")
        .collectionSchema(schema)
        .indexParams(indexParams)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

// 2. Seed two entities
List<JsonObject> data = Arrays.asList(
        gson.fromJson("{\"pk\": 1, \"embedding\": [0.1, 0.2, 0.3, 0.4, 0.5], \"tags\": [\"new\"]}", JsonObject.class),
        gson.fromJson("{\"pk\": 2, \"embedding\": [0.6, 0.7, 0.8, 0.9, 1.0], \"tags\": [\"new\", \"trial\"]}", JsonObject.class)
);
client.insert(InsertReq.builder()
        .collectionName("users")
        .data(data)
        .build());

// 3. Append tags without reading the existing ARRAY values
List<JsonObject> appendData = Arrays.asList(
        gson.fromJson("{\"pk\": 1, \"tags\": [\"premium\", \"vip\"]}", JsonObject.class),
        gson.fromJson("{\"pk\": 2, \"tags\": [\"premium\"]}", JsonObject.class)
);
UpsertReq.FieldPartialUpdateOp appendTags = UpsertReq.FieldPartialUpdateOp.builder()
        .fieldName("tags")
        .opType(UpsertReq.FieldPartialUpdateOp.OpType.ARRAY_APPEND)
        .build();
client.upsert(UpsertReq.builder()
        .collectionName("users")
        // highlight-start
        .data(appendData)
        .fieldOps(Collections.singletonList(appendTags))
        // highlight-end
        .build());
QueryResp res = client.query(QueryReq.builder()
        .collectionName("users")
        .filter("pk in [1, 2]")
        .outputFields(Arrays.asList("pk", "tags"))
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
System.out.println(res);

// Example output:
// [
//   {"pk": 1, "tags": ["new", "premium", "vip"]},
//   {"pk": 2, "tags": ["new", "trial", "premium"]}
// ]
// 4. Remove matching tags without replacing the full ARRAY field
List<JsonObject> removeData = Arrays.asList(
        gson.fromJson("{\"pk\": 1, \"tags\": [\"new\"]}", JsonObject.class),
        gson.fromJson("{\"pk\": 2, \"tags\": [\"trial\"]}", JsonObject.class)
);
UpsertReq.FieldPartialUpdateOp removeTags = UpsertReq.FieldPartialUpdateOp.builder()
        .fieldName("tags")
        .opType(UpsertReq.FieldPartialUpdateOp.OpType.ARRAY_REMOVE)
        .build();
client.upsert(UpsertReq.builder()
        .collectionName("users")
        // highlight-start
        .data(removeData)
        .fieldOps(Collections.singletonList(removeTags))
        // highlight-end
        .build());
res = client.query(QueryReq.builder()
        .collectionName("users")
        .filter("pk in [1, 2]")
        .outputFields(Arrays.asList("pk", "tags"))
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
System.out.println(res);

// Example output:
// [
//   {"pk": 1, "tags": ["premium", "vip"]},
//   {"pk": 2, "tags": ["new", "premium"]}
// ]
```

</TabItem>

<TabItem value='go'>

```go
// 1. Create a collection with an ARRAY<VARCHAR> field

schema := entity.NewSchema().WithDynamicFieldEnabled(false).
    WithField(entity.NewField().WithName("pk").WithIsPrimaryKey(true).WithDataType(entity.FieldTypeInt64)).
    WithField(entity.NewField().WithName("embedding").WithDataType(entity.FieldTypeFloatVector).WithDim(5)).
    WithField(entity.NewField().WithName("tags").WithDataType(entity.FieldTypeArray).
        WithElementType(entity.FieldTypeVarChar).WithMaxCapacity(8).WithMaxLength(32))

if err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("users", schema).WithIndexOptions(
    milvusclient.NewCreateIndexOption("users", "embedding", index.NewAutoIndex(entity.L2)))); err != nil {
    fmt.Println(err.Error())
    // handle error
}

// 2. Seed two entities

if _, err = client.Insert(ctx, milvusclient.NewColumnBasedInsertOption("users").
    WithInt64Column("pk", []int64{1, 2}).
    WithFloatVectorColumn("embedding", 5, [][]float32{{0.1, 0.2, 0.3, 0.4, 0.5}, {0.6, 0.7, 0.8, 0.9, 1.0}}).
    WithColumns(column.NewColumnVarCharArray("tags", [][]string{{"new"}, {"new", "trial"}}))); err != nil {
    fmt.Println(err.Error())
    // handle error
}

// 3. Append tags without reading the existing ARRAY values

if _, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("users").
    WithInt64Column("pk", []int64{1, 2}).
    WithColumns(column.NewColumnVarCharArray("tags", [][]string{{"premium", "vip"}, {"premium"}})).
    WithArrayAppend("tags")); err != nil {
    fmt.Println(err.Error())
    // handle error
}
client.LoadCollection(ctx, milvusclient.NewLoadCollectionOption("users"))

res, err := client.Query(ctx, milvusclient.NewQueryOption("users").WithFilter("pk in [1, 2]").WithOutputFields("pk", "tags"))

if err != nil {
    fmt.Println(err.Error())
    // handle error
}
fmt.Println(res)

// Example output:
// pk 1: tags [new premium vip]
// pk 2: tags [new trial premium]
// 4. Remove matching tags without replacing the full ARRAY field

if _, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("users").
    WithInt64Column("pk", []int64{1, 2}).
    WithColumns(column.NewColumnVarCharArray("tags", [][]string{{"new"}, {"trial"}})).
    WithArrayRemove("tags")); err != nil {
    fmt.Println(err.Error())
    // handle error
}
res, err = client.Query(ctx, milvusclient.NewQueryOption("users").WithFilter("pk in [1, 2]").WithOutputFields("pk", "tags"))

if err != nil {
    fmt.Println(err.Error())
    // handle error
}
fmt.Println(res)

// Example output:
// pk 1: tags [premium vip]
// pk 2: tags [new premium]
```

</TabItem>

<TabItem value='rust'>

```rust
// 1. Create a collection with an ARRAY<VARCHAR> field

let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("pk").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(5))
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(8)
            .max_length(32),
    );
client
    .create_collection(
        CreateCollectionRequest::builder().collection_name("users").schema(schema).build()?,
    )
    .await?;
client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("users")
            .index_param(
                IndexParam::new()
                    .field_name("embedding")
                    .index_type(IndexType::AutoIndex)
                    .metric_type(MetricType::L2),
            )
            .build()?,
    )
    .await?;
client
    .load_collection(LoadCollectionRequest::builder().collection_name("users").build()?)
    .await?;

// 2. Seed two entities

client
    .insert(
        InsertRequest::builder()
            .collection_name("users")
            .columns(vec![
                FieldData::Int64 {
                    name: "pk".into(),
                    values: vec![1i64, 2],
                },
                FieldData::FloatVector {
                    name: "embedding".into(),
                    values: vec![vec![0.1, 0.2, 0.3, 0.4, 0.5], vec![0.6, 0.7, 0.8, 0.9, 1.0]],
                },
                FieldData::ArrayVarChar {
                    name: "tags".into(),
                    values: vec![vec!["new".to_string()], vec!["new".to_string(), "trial".to_string()]],
                },
            ])
            .build()?,
    )
    .await?;

// 3. Append tags without reading the existing ARRAY values

client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("users")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "pk".into(),
                            values: vec![1i64, 2],
                        },
                        FieldData::ArrayVarChar {
                            name: "tags".into(),
                            values: vec![
                                vec!["premium".to_string(), "vip".to_string()],
                                vec!["premium".to_string()],
                            ],
                        },
                    ])
                    .build()?,
            )
            .field_ops(vec![
                FieldPartialUpdateOp::new()
                    .field_name("tags")
                    .op_type(FieldPartialUpdateOpType::ArrayAppend),
            ])
            .build()?,
    )
    .await?;
let res = client
    .query(
        QueryRequest::builder()
            .collection_name("users")
            .filter("pk in [1, 2]")
            .output_fields(vec!["pk".to_string(), "tags".to_string()])
            .build()?,
    )
    .await?;
println!("{res:?}");

// Example output:
// pk 1: tags [new premium vip]
// pk 2: tags [new trial premium]
// 4. Remove matching tags without replacing the full ARRAY field

client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("users")
                    .columns(vec![
                        FieldData::Int64 {
                            name: "pk".into(),
                            values: vec![1i64, 2],
                        },
                        FieldData::ArrayVarChar {
                            name: "tags".into(),
                            values: vec![vec!["new".to_string()], vec!["trial".to_string()]],
                        },
                    ])
                    .build()?,
            )
            .field_ops(vec![
                FieldPartialUpdateOp::new()
                    .field_name("tags")
                    .op_type(FieldPartialUpdateOpType::ArrayRemove),
            ])
            .build()?,
    )
    .await?;
let res = client
    .query(
        QueryRequest::builder()
            .collection_name("users")
            .filter("pk in [1, 2]")
            .output_fields(vec!["pk".to_string(), "tags".to_string()])
            .build()?,
    )
    .await?;
println!("{res:?}");

// Example output:
// pk 1: tags [premium vip]
// pk 2: tags [new premium]
```

</TabItem>

<TabItem value='c++'>

```c++
// 1. Create a collection with an ARRAY<VARCHAR> field

milvus::CollectionSchema schema;
schema.AddField(milvus::FieldSchema("pk", milvus::DataType::INT64, "", true, false));
schema.AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR).WithDimension(5));
schema.AddField(milvus::FieldSchema("tags", milvus::DataType::ARRAY).WithElementType(milvus::DataType::VARCHAR).WithMaxCapacity(8).WithMaxLength(32));
status = client->CreateCollection(milvus::CreateCollectionRequest().WithCollectionName("users").WithCollectionSchema(std::make_shared<milvus::CollectionSchema>(schema)));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
status = client->CreateIndex(milvus::CreateIndexRequest().WithCollectionName("users").AddIndex(milvus::IndexDesc("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::L2)));

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
status = client->LoadCollection(milvus::LoadCollectionRequest().WithCollectionName("users"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// 2. Seed two entities

milvus::EntityRows seed = {
    {{"pk", 1}, {"embedding", std::vector<float>{0.1, 0.2, 0.3, 0.4, 0.5}}, {"tags", std::vector<std::string>{"new"}}},
    {{"pk", 2}, {"embedding", std::vector<float>{0.6, 0.7, 0.8, 0.9, 1.0}}, {"tags", std::vector<std::string>{"new", "trial"}}},
};
milvus::InsertResponse insert_resp;
status = client->Insert(milvus::InsertRequest().WithCollectionName("users").WithRowsData(std::move(seed)), insert_resp);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// 3. Append tags without reading the existing ARRAY values

milvus::EntityRows append_data = {
    {{"pk", 1}, {"tags", std::vector<std::string>{"premium", "vip"}}},
    {{"pk", 2}, {"tags", std::vector<std::string>{"premium"}}},
};
milvus::UpsertResponse resp_upsert;
status = client->Upsert(milvus::UpsertRequest().WithCollectionName("users").WithRowsData(std::move(append_data))
                            .AddFieldOp(milvus::FieldPartialUpdateOp("tags", milvus::FieldPartialUpdateOp::OpType::ARRAY_APPEND)),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
milvus::QueryResponse query_resp;
status = client->Query(milvus::QueryRequest().WithCollectionName("users").WithFilter("pk in [1, 2]").WithOutputFields({"pk", "tags"}), query_resp);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << query_resp << std::endl;

// 4. Remove matching tags without replacing the full ARRAY field

milvus::EntityRows remove_data = {
    {{"pk", 1}, {"tags", std::vector<std::string>{"new"}}},
    {{"pk", 2}, {"tags", std::vector<std::string>{"trial"}}},
};
status = client->Upsert(milvus::UpsertRequest().WithCollectionName("users").WithRowsData(std::move(remove_data))
                            .AddFieldOp(milvus::FieldPartialUpdateOp("tags", milvus::FieldPartialUpdateOp::OpType::ARRAY_REMOVE)),
                        resp_upsert);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
status = client->Query(milvus::QueryRequest().WithCollectionName("users").WithFilter("pk in [1, 2]").WithOutputFields({"pk", "tags"}), query_resp);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << query_resp << std::endl;
```

</TabItem>

<TabItem value='javascript'>

```javascript
// 1. Create a collection with an ARRAY<VARCHAR> field

await client.createCollection({
    collection_name: "users",
    schema: [
        { name: "pk", data_type: DataType.Int64, is_primary_key: true },
        { name: "embedding", data_type: DataType.FloatVector, dim: 5 },
        { name: "tags", data_type: DataType.Array, element_type: DataType.VarChar, max_capacity: 8, max_length: 32 },
    ],
    index_params: [{ field_name: "embedding", index_type: "AUTOINDEX", metric_type: "L2" }],
});

// 2. Seed two entities

await client.insert({
    collection_name: "users",
    data: [
        { pk: 1, embedding: [0.1, 0.2, 0.3, 0.4, 0.5], tags: ["new"] },
        { pk: 2, embedding: [0.6, 0.7, 0.8, 0.9, 1.0], tags: ["new", "trial"] },
    ],
});

// 3. Append tags without reading the existing ARRAY values

await client.upsert({
    collection_name: "users",
    data: [
        { pk: 1, tags: ["premium", "vip"] },
        { pk: 2, tags: ["premium"] },
    ],
    field_ops: [{ field_name: "tags", op: "ARRAY_APPEND" }],
});
let res = await client.query({ collection_name: "users", filter: "pk in [1, 2]", output_fields: ["pk", "tags"] });
console.log(res.data);

// Example output:
// [{ pk: 1, tags: ['new', 'premium', 'vip'] },
//  { pk: 2, tags: ['new', 'trial', 'premium'] }]
// 4. Remove matching tags without replacing the full ARRAY field

await client.upsert({
    collection_name: "users",
    data: [
        { pk: 1, tags: ["new"] },
        { pk: 2, tags: ["trial"] },
    ],
    field_ops: [{ field_name: "tags", op: "ARRAY_REMOVE" }],
});
res = await client.query({ collection_name: "users", filter: "pk in [1, 2]", output_fields: ["pk", "tags"] });
console.log(res.data);

// Example output:
// [{ pk: 1, tags: ['premium', 'vip'] },
//  { pk: 2, tags: ['new', 'premium'] }]
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The REST API does not expose the field_ops parameter as of v3.0.x.
# ARRAY_APPEND / ARRAY_REMOVE operators are available via the gRPC SDKs only.
```

</TabItem>
</Tabs>

## 在合并模式下 Upsert StructArray 字段 \{#upsert-structarray-field-in-merge-mode}

对 StructArray 字段执行 upsert 会覆盖该字段的字段值。也就是说，在 upsert StructArray 字段时，请求中必须包含 Struct schema 中定义的所有子字段。Struct 元素中的 element-nullable 子字段可以省略或设置为 `None`，Zilliz Cloud 会为其存储 null。请求中若仍携带已被删除的子字段，将被拒绝。包含 StructArray 字段的 Collection 暂不支持在湖检索型上执行 upsert，bulk import 是唯一的 StructArray 数据写入路径。

pymilvus 还可以部分替换 StructArray 值。调用 `upsert()` 时通过 `field_ops` 传入 `FieldOp.path_replace()`：形如 `[1][lang]` 的路径会替换某个 Struct 元素中的一个子字段，并保留其余 Struct 元素和子字段；形如 `[1]` 的路径会替换整个 Struct 元素。子路径只携带被选中的子字段，且每个操作数都必须显式包含其键。整元素路径必须携带所有非 element-nullable 的子字段，被省略的 element-nullable 子字段将置为 null。

```python
from pymilvus import FieldOp

client.upsert(
    collection_name="tech_articles",
    data=[
        {
            "doc_id": 1,
            "chunks": [{"lang": "zh"}],
        }
    ],
    field_ops={"chunks": FieldOp.path_replace("[1][lang]")},
)
```

以下示例演示如何在合并模式下 upsert `chunks` 字段（一个包含 6 个子字段的 StructArray 字段）。操作完成后，id 为 1 的 Entity 的 `chunks` 字段将被设置为请求中提供的双元素 Struct 数组。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.upsert(<br/>    collection_name="books",<br/>    # highlight-start<br/>    data=[{<br/>        "id": 1,<br/>        "chunks": [<br/>            {<br/>              "text": "Use HNSW efSearch to trade recall for latency.",<br/>              "section": "index",<br/>              "page": 1,<br/>              "quality_score": 0.92,<br/>              "has_code": True,<br/>              "emb_list_vector": [0.11, 0.21, 0.31, 0.41]<br/>            },<br/>            {<br/>              "text": "Range search returns vectors within a distance boundary.",<br/>              "section": "search",<br/>              "page": 2,<br/>              "quality_score": 0.86,<br/>              "has_code": False,<br/>              "emb_list_vector": [0.18, 0.23, 0.29, 0.36]<br/>            }<br/>        ]<br/>    }],<br/>    # highlight-end<br/>    partial_update=True<br/>)
```

</TabItem>

<TabItem value='java'>

```java
Gson gson = new Gson();<br/>// Build the StructArray value with all subfields<br/>JsonObject chunk1 = new JsonObject();<br/>chunk1.addProperty("text", "Use HNSW efSearch to trade recall for latency.");<br/>chunk1.addProperty("section", "index");<br/>chunk1.addProperty("page", 1);<br/>chunk1.addProperty("quality_score", 0.92);<br/>chunk1.addProperty("has_code", true);<br/>chunk1.add("emb_list_vector", gson.toJsonTree(new float[]{0.11f, 0.21f, 0.31f, 0.41f}));<br/>JsonObject chunk2 = new JsonObject();<br/>chunk2.addProperty("text", "Range search returns vectors within a distance boundary.");<br/>chunk2.addProperty("section", "search");<br/>chunk2.addProperty("page", 2);<br/>chunk2.addProperty("quality_score", 0.86);<br/>chunk2.addProperty("has_code", false);<br/>chunk2.add("emb_list_vector", gson.toJsonTree(new float[]{0.18f, 0.23f, 0.29f, 0.36f}));<br/>JsonArray chunks = new JsonArray();<br/>chunks.add(chunk1);<br/>chunks.add(chunk2);<br/>JsonObject row = new JsonObject();<br/>row.addProperty("id", 1);<br/>row.add("chunks", chunks);<br/>client.upsert(UpsertReq.builder()<br/>        .collectionName("books")<br/>        .data(Collections.singletonList(row))<br/>        .partialUpdate(true)<br/>        .build());
```

</TabItem>

<TabItem value='go'>

```go
// Build the StructArray column with all subfields<br/>chunksColumn := column.NewColumnStructArray("chunks", []column.Column{<br/>    column.NewColumnVarCharArray("text", [][]string{{"Use HNSW efSearch to trade recall for latency.", "Range search returns vectors within a distance boundary."}}),<br/>    column.NewColumnVarCharArray("section", [][]string{{"index", "search"}}),<br/>    column.NewColumnInt64Array("page", [][]int64{{1, 2}}),<br/>    column.NewColumnDoubleArray("quality_score", [][]float64{{0.92, 0.86}}),<br/>    column.NewColumnBoolArray("has_code", [][]bool{{true, false}}),<br/>    column.NewColumnFloatVectorArray("emb_list_vector", 4, [][][]float32{{{0.11, 0.21, 0.31, 0.41}, {0.18, 0.23, 0.29, 0.36}}}),<br/>})<br/>_, err = client.Upsert(ctx, milvusclient.NewColumnBasedInsertOption("books").<br/>    WithInt64Column("id", []int64{1}).<br/>    WithColumns(chunksColumn).<br/>    WithPartialUpdate(true),<br/>)<br/>if err != nil {<br/>    fmt.Println(err.Error())<br/>    // handle err<br/>}
```

</TabItem>

<TabItem value='rust'>

```rust
let chunks: Vec<Vec<StructValue>> = vec![vec![<br/>    serde_json::from_value::<StructValue>(serde_json::json!({<br/>        "text": "Use HNSW efSearch to trade recall for latency.",<br/>        "section": "index",<br/>        "page": 1,<br/>        "quality_score": 0.92,<br/>        "has_code": true,<br/>        "emb_list_vector": [0.11, 0.21, 0.31, 0.41]<br/>    })).unwrap(),<br/>    serde_json::from_value::<StructValue>(serde_json::json!({<br/>        "text": "Range search returns vectors within a distance boundary.",<br/>        "section": "search",<br/>        "page": 2,<br/>        "quality_score": 0.86,<br/>        "has_code": false,<br/>        "emb_list_vector": [0.18, 0.23, 0.29, 0.36]<br/>    })).unwrap(),<br/>]];<br/>client<br/>    .upsert(<br/>        UpsertRequest::builder()<br/>            .insert(<br/>                InsertRequest::builder()<br/>                    .collection_name("books")<br/>                    .columns(vec![<br/>                        FieldData::Int64 {<br/>                            name: "id".into(),<br/>                            values: vec![1i64],<br/>                        },<br/>                        FieldData::Struct {<br/>                            name: "chunks".into(),<br/>                            values: chunks,<br/>                        },<br/>                    ])<br/>                    .build()?,<br/>            )<br/>            .partial_update(true)<br/>            .build()?,<br/>    )<br/>    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
// Build the StructArray value with all subfields<br/>milvus::EntityRows data = {<br/>    {{"id", 1},<br/>     {"chunks", std::vector<milvus::EntityRow>{<br/>         {{"text", "Use HNSW efSearch to trade recall for latency."}, {"section", "index"}, {"page", 1}, {"quality_score", 0.92}, {"has_code", true}, {"emb_list_vector", std::vector<float>{0.11, 0.21, 0.31, 0.41}}},<br/>         {{"text", "Range search returns vectors within a distance boundary."}, {"section", "search"}, {"page", 2}, {"quality_score", 0.86}, {"has_code", false}, {"emb_list_vector", std::vector<float>{0.18, 0.23, 0.29, 0.36}}}<br/>     }}}<br/>};<br/>milvus::UpsertResponse resp_upsert;<br/>status = client->Upsert(milvus::UpsertRequest()<br/>                            .WithCollectionName("books")<br/>                            .WithRowsData(std::move(data))<br/>                            .WithPartialUpdate(true),<br/>                        resp_upsert);<br/>if (!status.IsOk()) {<br/>    std::cout << status.Message() << std::endl;<br/>}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.upsert({<br/>    collection_name: "books",<br/>    data: [<br/>        {<br/>            id: 1,<br/>            chunks: [<br/>                {text: "Use HNSW efSearch to trade recall for latency.", section: "index", page: 1, quality_score: 0.92, has_code: true, emb_list_vector: [0.11, 0.21, 0.31, 0.41]},<br/>                {text: "Range search returns vectors within a distance boundary.", section: "search", page: 2, quality_score: 0.86, has_code: false, emb_list_vector: [0.18, 0.23, 0.29, 0.36]},<br/>            ],<br/>        },<br/>    ],<br/>    partial_update: true,<br/>});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"<br/>export TOKEN="YOUR_CLUSTER_TOKEN"<br/>curl --request POST \<br/>--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \<br/>--header "Authorization: Bearer ${TOKEN}" \<br/>--header "Content-Type: application/json" \<br/>--header "Request-Timeout: 10" \<br/>-d '{<br/>    "collectionName": "books",<br/>    "data": [<br/>        {<br/>            "id": 1,<br/>            "chunks": [<br/>                {"text": "Use HNSW efSearch to trade recall for latency.", "section": "index", "page": 1, "quality_score": 0.92, "has_code": true, "emb_list_vector": [0.11, 0.21, 0.31, 0.41]},<br/>                {"text": "Range search returns vectors within a distance boundary.", "section": "search", "page": 2, "quality_score": 0.86, "has_code": false, "emb_list_vector": [0.18, 0.23, 0.29, 0.36]}<br/>            ]<br/>        }<br/>    ],<br/>    "partialUpdate": true<br/>}'<br/># {<br/>#     "code": 0,<br/>#     "data": {<br/>#         "upsertCount": 1,<br/>#         "upsertIds": [<br/>#             1<br/>#         ]<br/>#     }<br/># }
```

</TabItem>
</Tabs>
