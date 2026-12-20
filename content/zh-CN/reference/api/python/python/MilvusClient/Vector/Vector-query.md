---
title: "query() | Python"
slug: /python/python/Vector-query
sidebar_label: "query()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作使用指定的布尔表达式执行标量过滤。 | Python"
type: docx
token: ShzCdNgEGozKi3xa3lUcHpxQnaf
sidebar_position: 4
keywords: 
  - 问答系统
  - LLM 作为评判者
  - 混合向量搜索
  - 视频去重
  - Zilliz
  - Zilliz Cloud
  - 云
  - query()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# query()

此操作使用指定的布尔表达式执行标量过滤。

## 请求语法\{#request-syntax}

```python
query(
    collection_name: str,
    filter: str,
    output_fields: Optional[List[str]] = None,
    timeout: Optional[float] = None,
    ids: Optional[Union[List, str, int]] = None,
    partition_names: Optional[List[str]] = None,
    **kwargs,
) -> List[dict]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    现有 Collection 的名称。

- **filter** （*str*）

    **[必需]**

    用于筛选匹配 Entity 的标量过滤条件。 

    您可以将此参数设置为空字符串以跳过标量过滤。要构建标量过滤条件，请参见 [布尔表达式规则](https://milvus.io/docs/boolean.md)。 

- **output_fields** （*list[str]* | *None*）

    要在返回的每个 Entity 中包含的字段名列表。

    该值默认为 **None**。

    <Admonition type="info" icon="📘" title="Notes">
    
    - 将此参数设置为 `output_fields=["\*"]` 将输出所有字段。
    
    - 将此参数设置为 `output_fields=["count(\*)"]` 将输出与 **filter** 参数中指定条件匹配的已加载 Entity。
    
    - 与 `group_by_fields` 一起使用时，此列表还接受聚合表达式：`count(*)`、`count(<field>)`、`min(<field>)`、`max(<field>)`、`sum(<field>)` 和 `avg(<field>)`。聚合值按组计算，并与分组键一同返回。
    
    </Admonition>

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

- **ids** （*list* | *str* | *int* | *None*）

    要直接查询的 Entity 的主键值列表。

    此参数与 **filter** 互斥；设置后，将根据主键值而不是布尔表达式定位 Entity。

- **partition_names** （*list[str]* | *None*）

    Partition 名称列表。

    该值默认为 **None**。如果指定，则只有指定的 Partition 参与查询。

    此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的更多信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。 

- **kwargs**

    - **consistency_level** （*str* | *int*）

        目标 Collection 的一致性级别。

        该值默认为创建当前 Collection 时指定的值，可选值为 **Strong**（**0**）、**Session**（**1**）、**Bounded**（**2**）和 **Eventually**（**3**）。

        <Admonition type="info" icon="📘" title="Notes">
        
        分布式 Database 中的一致性具体指这样一项特性：在给定时间写入或读取数据时，确保每个节点或副本对数据具有相同的视图。
        
        Milvus 支持四种一致性级别：**Strong**、**Bounded Staleness**、**Session** 和 **Eventually**。Milvus 中的默认一致性级别为 **Bounded Staleness**。
        
        您可以在执行向量相似度搜索或查询时轻松调整一致性级别，使其最适合您的应用。

        </Admonition>

    - **guarantee_timestamp** （*int*）

        有效的时间戳。 

        如果设置了此参数，则仅当在此时间戳之前插入的所有 Entity 对查询节点可见时，MilvusZilliz Cloud 才会执行查询。 

        <Admonition type="info" icon="📘" title="Notes">
        
        此参数在应用默认一致性级别时有效。

        </Admonition>

    - **graceful_time** （*int*）

        以秒为单位的时间段。

        该值默认为 **5**。如果设置了此参数，MilvusZilliz Cloud 会从当前时间戳中减去此值，以计算保证时间戳。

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

    - **timezone** （*str*）

        通过设置 [IANA 标识符](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（例如，**Asia/Shanghai**, **America/Chicago**, 或 **UTC**），临时覆盖单个查询的 Collection 或 Database 默认时区。此设置仅在该操作期间控制如何解释、显示和比较 `TIMESTAMPTZ` 值；它不会修改已存储的数据或 Collection 设置。

        有关更多信息，请参见 [TIMESTAMPZ 字段](https://milvus.io/docs/timestamptz-field.md)。

    - **time_fields** （*str*）

        在查询或搜索操作期间，从 `TIMESTAMPTZ` 字段中提取特定的时间组成部分。使用逗号分隔的列表指定要提取的元素。支持的元素包括：`year`、`month`、`day`、`hour`、`minute`、`second` 和 `microsecond`。

        有关更多信息，请参见 TIMESTAMPZ 字段。

    - **order_by** （*list[str]*）

        用于对查询结果排序的字段列表。每个元素遵循 `"field_name:direction"` 格式，其中 direction 为 `asc`（升序）或 `desc`（降序）。请注意，`asc` 和 `desc` 区分大小写。

        支持的字段类型：INT8、INT16、INT32、INT64、FLOAT、DOUBLE 和 VARCHAR。不支持按向量、JSON 或 ARRAY 字段排序。

        此参数必须与 `limit` 一起使用。对可空字段排序时，升序排序会将 NULL 值放在末尾（NULLS LAST），降序排序会将 NULL 值放在开头（NULLS FIRST）。

    - **group_by_fields** （*list[str]*）

        用于对查询结果分组的标量字段列表。设置后，`query()` 会为指定字段值的每种唯一组合返回一行，并且 `output_fields` 中的任何聚合表达式（`count(*)`、`count(<f>)`、`min(<f>)`、`max(<f>)`、`sum(<f>)`、`avg(<f>)`）都会按组计算。

        支持的分组键字段类型：`INT8`、`INT16`、`INT32`、`INT64`、`VARCHAR` 和 `TIMESTAMPTZ`。按 `FLOAT`、`DOUBLE`、向量、`JSON` 或 `ARRAY` 字段分组会返回错误。

        您可以将 `group_by_fields` 与 `limit` 结合使用，以限制返回的组数。

        聚合输入类型规则：

        - `sum` 和 `avg` 仅接受数值字段，包括 `FLOAT` 和 `DOUBLE`。对 `VARCHAR` 字段应用其中任一函数都会返回错误。

        - `sum` 对整数输入返回 `INT64`，对 `FLOAT` 或 `DOUBLE` 输入返回 `DOUBLE`。`avg` 始终返回 `DOUBLE`；`count` 返回 `INT64`；`min` 和 `max` 则保留字段类型。

**返回类型：**

*list[dict]*

**返回：**

一个字典列表，其中每个字典表示一个查询到的 Entity。

<Admonition type="info" icon="📘" title="Notes">

如果返回的 Entity 数量少于预期，则您的 Collection 中可能存在重复的 Entity。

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
# NOTE: Set the consistency level to Strong in the queries below so that the
# entities inserted above are immediately visible and the example returns
# results. In production, choose a consistency level (for example, Bounded)
# that fits your scenario.

# Query without any scalar filtering condition
# This query returns entities with their ids from 0 to 4.
res = client.query(
    collection_name="test_collection",
    filter="",
    limit=5,
    consistency_level="Strong",
) 

print(res)

# [{'id': 0,
#   'vector': [0.35803765, -0.6023496, 0.18414013, -0.26286206, 0.90294385],
#   'color': 'pink_8682'},
#  {'id': 1,
#   'vector': [0.19886813, 0.060235605, 0.6976963, 0.26144746, 0.8387295],
#   'color': 'red_7025'},
#  {'id': 2,
#   'vector': [0.43742132, -0.55975026, 0.6457888, 0.7894059, 0.20785794],
#   'color': 'orange_6781'},
#  {'id': 3,
#   'vector': [0.3172005, 0.97190446, -0.36981148, -0.48608947, 0.9579189],
#   'color': 'pink_9298'},
#  {'id': 4,
#   'vector': [0.44523495, -0.8757027, 0.82207793, 0.4640629, 0.3033748],
#   'color': 'red_4794'}]

# Query with pagination
# This query returns entities with their ids from 5 to 9.
res = client.query(
    collection_name="test_collection",
    filter="",
    offset=5,
    limit=5,
    consistency_level="Strong",
)

print(res)

# [{'vector': [0.9858251, -0.81446517, 0.6299267, 0.12069069, -0.14462778],
#   'color': 'yellow_4222',
#   'id': 5},
#  {'vector': [0.8371978, -0.015764369, -0.31062937, -0.56266695, -0.8984948],
#   'color': 'red_9392',
#   'id': 6},
#  {'vector': [-0.33445147, -0.2567135, 0.898754, 0.9402996, 0.5378065],
#   'color': 'grey_8510',
#   'id': 7},
#  {'vector': [0.3952472, 0.40002573, -0.5890507, -0.86505026, -0.6140361],
#   'color': 'white_9381',
#   'id': 8},
#  {'vector': [0.57182807, 0.24070318, -0.37379134, -0.067269325, -0.6980532],
#   'color': 'purple_4976',
#   'id': 9}]

# Query with a scalar filtering condition
res = client.query(
    collection_name="test_collection",
    filter="id in [6,7,8]",
    consistency_level="Strong",
)

print(res)

# [{'vector': [0.8371978, -0.015764369, -0.31062937, -0.56266695, -0.8984948],
#   'color': 'red_9392',
#   'id': 6},
#  {'vector': [-0.33445147, -0.2567135, 0.898754, 0.9402996, 0.5378065],
#   'color': 'grey_8510',
#   'id': 7},
#  {'vector': [0.3952472, 0.40002573, -0.5890507, -0.86505026, -0.6140361],
#   'color': 'white_9381',
#   'id': 8}]

# Query within a partition
res = client.query(
    collection_name="test_collection",
    filter="id in [6,7,8]",
    partition_names=["partitionA"],
    consistency_level="Strong",
)

print(res)

# []

# Query with specified output fields
res = client.query(
    collection_name="test_collection",
    filter="id in [6,7,8]",
    output_fields=["id", "vector"],
    consistency_level="Strong",
)

print(res)

# [{'id': 6,
#   'vector': [0.8371978, -0.015764369, -0.31062937, -0.56266695, -0.8984948]},
#  {'id': 7,
#   'vector': [-0.33445147, -0.2567135, 0.898754, 0.9402996, 0.5378065]},
#  {'id': 8,
#   'vector': [0.3952472, 0.40002573, -0.5890507, -0.86505026, -0.6140361]}]

# Query with a customized consistency level
res = client.query(
    collection_name="test_collection",
    filter="",
    limit=5,
    consistency_level="Strong",
)

print(res)

# [{'color': 'pink_8682',
#   'id': 0,
#   'vector': [0.35803765, -0.6023496, 0.18414013, -0.26286206, 0.90294385]},
#  {'color': 'red_7025',
#   'id': 1,
#   'vector': [0.19886813, 0.060235605, 0.6976963, 0.26144746, 0.8387295]},
#  {'color': 'orange_6781',
#   'id': 2,
#   'vector': [0.43742132, -0.55975026, 0.6457888, 0.7894059, 0.20785794]},
#  {'color': 'pink_9298',
#   'id': 3,
#   'vector': [0.3172005, 0.97190446, -0.36981148, -0.48608947, 0.9579189]},
#  {'color': 'red_4794',
#   'id': 4,
#   'vector': [0.44523495, -0.8757027, 0.82207793, 0.4640629, 0.3033748]}]

# Query with outputting all fields
res = client.query(
    collection_name="test_collection",
    filter="id < 5",
    output_fields=["*"],
    consistency_level="Strong",
)

# [{'vector': [0.35803765, -0.6023496, 0.18414013, -0.26286206, 0.90294385],
#   'color': 'pink_8682',
#   'id': 0},
#  {'vector': [0.19886813, 0.060235605, 0.6976963, 0.26144746, 0.8387295],
#   'color': 'red_7025',
#   'id': 1},
#  {'vector': [0.43742132, -0.55975026, 0.6457888, 0.7894059, 0.20785794],
#   'color': 'orange_6781',
#   'id': 2},
#  {'vector': [0.3172005, 0.97190446, -0.36981148, -0.48608947, 0.9579189],
#   'color': 'pink_9298',
#   'id': 3},
#  {'vector': [0.44523495, -0.8757027, 0.82207793, 0.4640629, 0.3033748],
#   'color': 'red_4794',
#   'id': 4}]

# Count the loaded entities that match specific conditions
res = client.query(
    collection_name="test_collection",
    filter="color like \"red_%\"",
    output_fields=["count(*)"],
    consistency_level="Strong",
)

# [{'count(*)': 3}]
```

