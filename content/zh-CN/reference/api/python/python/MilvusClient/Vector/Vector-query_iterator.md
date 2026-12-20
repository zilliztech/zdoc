---
title: "query_iterator() | Python"
slug: /python/python/Vector-query_iterator
sidebar_label: "query_iterator()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作使用指定的布尔表达式以迭代方式执行标量过滤。 | Python"
type: docx
token: L6i8dmvsBogcmIxtORsc1Mu0nhg
sidebar_position: 5
keywords: 
  - 检索增强生成
  - 自然语言处理
  - 神经网络
  - 深度学习
  - Zilliz
  - Zilliz Cloud
  - 云
  - query_iterator()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# query_iterator()

此操作使用指定的布尔表达式以迭代方式执行标量过滤。

## 请求语法\{#request-syntax}

```python
query_iterator(
    collection_name: str,
    batch_size: Optional[int] = 1000,
    limit: Optional[int] = UNLIMITED,
    filter: str,
    output_fields: Optional[List[str]] = None,
    timeout: Optional[float] = None,
    partition_names: Optional[List[str]] = None,
    **kwargs,
) -> List[dict]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    现有 Collection 的名称。

- **batch_size** （*int*）

    每次迭代返回的 Entity 数量。该值默认为 1000。

- **limit** （*int*）

    要返回的 Entity 总数。参数值应小于或等于 16,384。

- **filter** （*str*）

    **[必需]**

    用于筛选匹配 Entity 的标量过滤条件。

    您可以将此参数设置为空字符串以跳过标量过滤。要构建标量过滤条件，请参见 [布尔表达式规则](https://milvus.io/docs/boolean.md)。

- **output_fields** （*list[str]* | *None*）

    要在返回的每个 Entity 中包含的字段名称列表。

    该值默认为 **None**。

    <Admonition type="info" icon="📘" title="Notes">
    
    - 将其设置为 `output_fields=["\*"]` 将输出所有字段。
    
    - 将其设置为 `output_fields=["count(\*)"]` 将输出与 **filter** 参数指定条件匹配的已加载 Entity。
    
    </Admonition>

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **partition_names** （*list[str]* | *None*）

    Partition 名称列表。

    该值默认为 **None**。如果指定，则仅指定的 Partition 会参与查询。

    此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的更多信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

- **kwargs**

    - **consistency_level** （*str* | *int*）

        目标 Collection 的一致性级别。

        该值默认为创建当前 Collection 时指定的值，可选值为 **Strong**（**0**）、**Session**（**1**）、**Bounded**（**2**）和 **Eventually**（**3**）。

        <Admonition type="info" icon="📘" title="Notes">
        
        分布式 Database 中的一致性特指确保每个节点或副本在给定时间写入或读取数据时具有相同数据视图的属性。
        
        Milvus 支持四种一致性级别：**Strong**、**Bounded Staleness**、**Session** 和 **Eventually**。Milvus 中的默认一致性级别为 **Bounded Staleness**。
        
        在进行向量相似度搜索或查询时，您可以轻松调整一致性级别，使其最适合您的应用。

        </Admonition>

    - **guarantee_timestamp** （*int*）

        有效的时间戳。

        如果设置了此参数，则仅当在此时间戳之前插入的所有 Entity 对查询节点可见时，MilvusZilliz Cloud 才会执行查询。

        <Admonition type="info" icon="📘" title="Notes">
        
        此参数在应用默认一致性级别时有效。

        </Admonition>

    - **graceful_time** （*int*）

        以秒为单位的时间段。

        该值默认为 **5**。如果设置了此参数，则 MilvusZilliz Cloud 会通过从当前时间戳中减去此值来计算保证时间戳。

        <Admonition type="info" icon="📘" title="Notes">
        
        此参数在应用非默认一致性级别时有效。

        </Admonition>

    - **offset** （*int*）

        查询结果中要跳过的记录数。

        您可以将此参数与 `limit` 结合使用以启用分页。

        此值与 `limit` 的总和应小于或等于 16,384。

    - **limit** （*int*）

        查询结果中要返回的记录数。

        您可以将此参数与 `offset` 结合使用以启用分页。

        此值与 `offset` 的总和应小于或等于 16,384。

**返回类型：**

*QueryIterator*

**返回：**

一个提供以下方法的 **QueryIterator** 实例：

- `next()`

    此方法以迭代方式返回一批 Entity。每次调用时，都会返回一组新的 Entity，直到检索到最后一个 Entity。

- `close()`

    此方法会关闭当前的 **QueryIterator** 实例。

<Admonition type="info" icon="📘" title="Notes">

如果返回的 Entity 数量少于预期，您的 Collection 中可能存在重复的 Entity。

</Admonition>

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

- **DataTypeNotMatchException**

    如果参数值与所需的数据类型不匹配，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection and a partition
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

client.create_partition(
    collection_name="test_collection",
    partition_name="partitionA"
)

# 3. Insert data
client.insert(
    collection_name="test_collection",
    data=[
         {"id": 0, "vector": [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592], "color": "pink_8682"},
         {"id": 1, "vector": [0.19886812562848388, 0.06023560599112088, 0.6976963061752597, 0.2614474506242501, 0.838729485096104], "color": "red_7025"},
         {"id": 2, "vector": [0.43742130801983836, -0.5597502546264526, 0.6457887650909682, 0.7894058910881185, 0.20785793220625592], "color": "orange_6781"},
         {"id": 3, "vector": [0.3172005263489739, 0.9719044792798428, -0.36981146090600725, -0.4860894583077995, 0.95791889146345], "color": "pink_9298"},
         {"id": 4, "vector": [0.4452349528804562, -0.8757026943054742, 0.8220779437047674, 0.46406290649483184, 0.30337481143159106], "color": "red_4794"},
         {"id": 5, "vector": [0.985825131989184, -0.8144651566660419, 0.6299267002202009, 0.1206906911183383, -0.1446277761879955], "color": "yellow_4222"},
         {"id": 6, "vector": [0.8371977790571115, -0.015764369584852833, -0.31062937026679327, -0.562666951622192, -0.8984947637863987], "color": "red_9392"},
         {"id": 7, "vector": [-0.33445148015177995, -0.2567135004164067, 0.8987539745369246, 0.9402995886420709, 0.5378064918413052], "color": "grey_8510"},
         {"id": 8, "vector": [0.39524717779832685, 0.4000257286739164, -0.5890507376891594, -0.8650502298996872, -0.6140360785406336], "color": "white_9381"},
         {"id": 9, "vector": [0.5718280481994695, 0.24070317428066512, -0.3737913482606834, -0.06726932177492717, -0.6980531615588608], "color": "purple_4976"}
     ],
)

# {'insert_count': 10}

# 4. Conduct queries
#
# NOTE: Set the consistency level to Strong in the query below so that the
# entities inserted above are immediately visible and the example returns
# results. In production, choose a consistency level (for example, Bounded)
# that fits your scenario.

# Query with query iterator
iterator = client.query_iterator(
    collection_name="test_collection",
    batch_size=1000,
    filter="id in [6,7,8]",
    consistency_level="Strong",
)

results = []

while True:
    result = iterator.next()
    if not result:
        iterator.close()
        break
        
    for hit in result:
        results.append(hit)
    
```

