---
title: "search() | Python"
slug: /python/python/Vector-search
sidebar_label: "search()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作执行向量相似度搜索，并支持可选的标量过滤表达式。 | Python"
type: docx
token: DvaZdhYnyoo7lOxNIBwc5eKEn7d
sidebar_position: 6
keywords: 
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - search()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# search()

此操作执行向量相似度搜索，并支持可选的标量过滤表达式。

## 请求语法\{#request-syntax}

```python
search(
    self,
    collection_name: str,
    data: Optional[Union[List[list], list]] = None,
    filter: str = "",
    limit: int = 10,
    output_fields: Optional[List[str]] = None,
    search_params: Optional[dict] = None,
    timeout: Optional[float] = None,
    partition_names: Optional[List[str]] = None,
    anns_field: Optional[str] = None,
    ranker: Optional[Union[Function, FunctionScore]] = None,
    function_chains: Optional[Union[FunctionChain, List[FunctionChain]]] = None,
    highlighter: Optional[Highlighter] = None,
    ids: Optional[Union[List[int], List[str], str, int]] = None,
    search_aggregation: Optional[SearchAggregation] = None,
    **kwargs,
) -> List[List[dict]]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    现有 Collection 的名称。

- **data** （*List[list], list]*）

    **[必需]**

    向量嵌入列表。

    Milvus 会搜索与指定向量嵌入最相似的向量嵌入。

    此参数与 **ids** 互斥。

- **ids** （*Union[List[str], List[int]]*）

    主键列表。

    Milvus 会搜索与指定 Entity 中向量嵌入最相似的向量嵌入。

    此参数与 **data** 互斥。

- **anns_field** （*str*）

    当前搜索的目标向量字段名称。

- **filter** （*str*）

    用于筛选匹配 Entity 的标量过滤条件。

    该值默认为空字符串，表示不应用任何条件。

    您可以将此参数设置为空字符串以跳过标量过滤。要构建标量过滤条件，请参见 [布尔表达式规则](https://milvus.io/docs/boolean.md)。

- **filter_params** （*dict*）

    如果您选择使用 `filter` 中的占位符，如 [过滤模板](https://milvus.io/docs/filtering-templating.md) 所述，则可以将这些占位符的实际值以键值对的形式指定为此参数的值。

- **limit** （*int*）

    要返回的 Entity 总数。

    您可以将此参数与 **param** 中的 **offset** 结合使用以启用分页。

    此值与 **param** 中 **offset** 的总和应小于或等于 16,384。

    不过，在分组搜索中，`limit` 指定的是要返回的最大分组数，而不是单个 Entity 数。每个分组均根据指定的 `group_by_field` 构成。

    <Admonition type="info" icon="📘" title="Notes">
    
    指定 `search_aggregation` 时，请勿显式设置 `limit`。使用根级 `SearchAggregation.size` 值控制要返回的顶层桶数量。

    </Admonition>

- **output_fields** （*list[str]*）

    返回结果中每个 Entity 要包含的字段名称列表。

    该值默认为 **None**。如果未指定，则仅包含主字段。

- **search_params** （*dict*）

    此操作专用的参数设置。

    - **radius** （float）

        确定最低相似度阈值。当 Collection 的度量类型设置为 L2 时，请确保此值大于 **range_filter**。否则，此值应小于 **range_filter** 的值。

    - **range_filter**  （float）

        将搜索范围细化到特定相似度范围内的向量。当 Collection 的度量类型设置为 `IP` 或 `COSINE` 时，请确保此值大于 **radius** 的值。否则，此值应小于 **radius** 的值。

    - **max_empty_result_buckets** （*int*）

        此参数仅用于 IVF 系列索引的范围搜索，包括 **BIN_IVF_FLAT**、**IVF_FLAT**、**IVF_SQ8**、**IVF_PQ** 和 **SCANN**。该值默认为 1，范围为 1 到 65536。

        在范围搜索期间，如果没有有效范围搜索结果的桶数量达到指定值，搜索过程会提前终止。增大此参数可提高范围搜索的召回率。

    - **params** （dict）

        其他参数。

        <Admonition type="info" icon="📘" title="Notes">
        
        所有其他参数均已移至上一级 `search_params`，且 `params` 参数很快将被弃用。

        </Admonition>

        - **radius** （float）

            确定最低相似度阈值。当 Collection 的度量类型设置为 `L2` 时，请确保此值大于 **range_filter** 的值。否则，此值应小于 **range_filter** 的值。

        - **range_filter**  （float）

            将搜索范围细化到特定相似度范围内的向量。当 Collection 的度量类型设置为 `IP` 或 `COSINE` 时，请确保此值大于 **radius** 的值。否则，此值应小于 **radius** 的值。

        - **max_empty_result_buckets** （*int*）

            此参数仅用于 IVF 系列索引的范围搜索，包括 **BIN_IVF_FLAT**、**IVF_FLAT**、**IVF_SQ8**、**IVF_PQ** 和 **SCANN**。该值默认为 1，范围为 1 到 65536。

            在范围搜索期间，如果没有有效范围搜索结果的桶数量达到指定值，搜索过程会提前终止。增大此参数可提高范围搜索的召回率。

    - **ignore_growing** （*str*）

        设置此选项后，搜索将排除增长中 Segment 的数据。使用此设置可以仅关注已建立索引且已完全处理的数据，从而可能提高搜索性能。

    有关其他适用搜索参数的详细信息，请参见 [内存索引](https://milvus.io/docs/index.md) 和 [磁盘索引](https://milvus.io/docs/disk_index.md)。

- **group_by_field** （*str*）

    按指定字段对搜索结果进行分组，以确保多样性并避免返回同一分组中的多个结果。

    此参数供分组搜索使用。在 PyMilvus 3.0.1 或更高版本中，请勿将此参数与 `search_aggregation` 一起使用。

- **group_size** （*int*）

    分组搜索中每个分组要返回的目标 Entity 数。例如，设置 `group_size=2` 会指示系统在每个分组中最多返回 2 个最相似的 Entity（例如文档段落或向量表示）。如果不设置 `group_size`，系统默认每个分组仅返回 1 个 Entity。

- **strict_group_size** （*bool*）

    此布尔参数决定是否严格强制执行 `group_size`。当 `strict_group_size=True` 时，只要每个分组中存在足够的数据，系统就会尝试用恰好 `group_size` 个结果填充每个分组。如果分组中的 Entity 数量不足，则仅返回可用的 Entity，从而确保数据充足的分组满足指定的 `group_size`。

- **order_by_fields** （*list[dict] | None*）

    用于按支持的标量字段对搜索结果进行排序的排序规范列表。

    列表中的每个字典均包含以下键：

    - **field** （*str*）

        用于排序的标量字段名称。

    - **order** （*str*）

        排序方向。可选值为 `"asc"` 和 `"desc"`。如果省略此键，Milvus 会按升序对该字段排序。

    Milvus 会按照您指定的顺序应用多个排序字段。对于所有指定排序字段值均相同的 Entity，Milvus 会保留原来的相似度分数顺序。

    在分组搜索中，Milvus 会根据每个分组中排名最靠前的 Entity 的指定标量字段值对分组排序。`limit` 参数仍控制分组数量，`group_size` 控制每个分组中的 Entity 数量。

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **partition_names** （*list*）

    Partition 名称列表。

    该值默认为 **None**。如果指定，则仅指定的 Partition 参与查询。

    此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的更多信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

- **ranker** （*[Function](./Function-Function)* | *[FunctionScore](./Vector-FunctionScore)*）

    用于搜索的排序器。

    有关详细信息，请参见 [衰减排序器概述](https://milvus.io/docs/decay-ranker-overview.md) 和 [模型排序器概述](https://milvus.io/docs/model-ranker-overview.md)。

- **function_chains** （*[FunctionChain](./Vector-FunctionChain)* | *list[[FunctionChain](./Vector-FunctionChain)]*）

    要应用于搜索的函数链。此参数与 **ranker** 互斥。

- **highlighter** （*Highlighter*）

    用于在搜索操作中高亮匹配词项的高亮器。有关详细信息，请参见 [词法高亮器](https://milvus.io/docs/text-highlighter.md)。

- **search_aggregation** （*Optional[[SearchAggregation](./Vector-SearchAggregation)]*）

    在 PyMilvus 3.0.1 或更高版本中可用。定义分层桶聚合。请勿将此参数与 `group_by_field` 一起使用。设置后，将忽略 `limit`，并由根级 `SearchAggregation.size` 控制顶层桶的数量。

- **kwargs**

    - **offset** （int）

        搜索结果中要跳过的记录数。

        您可以将此参数与 `limit` 结合使用以启用分页。

        此值与 `limit` 的总和应小于或等于 16,384。

    - **round_decimal** （int）

        Milvus 将计算出的距离舍入到的小数位数。

        该值默认为 **-1**，表示 Milvus 会跳过对计算距离的舍入并返回原始值。

    - **timezone** （*str*）

        通过设置 [IANA 标识符](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（例如 **Asia/Shanghai**, **America/Chicago**, 或 **UTC**），可为单次查询临时覆盖 Collection 或 Database 的默认时区。这仅控制该操作期间如何解释、显示和比较 `TIMESTAMPTZ` 值；不会修改存储的数据或 Collection 设置。

        有关详细信息，请参见 [TIMESTAMPZ 字段](https://milvus.io/docs/timestamptz-field.md)。

    - **time_fields** （*str*）

        在查询或搜索操作期间从 `TIMESTAMPTZ` 字段中提取特定的时间组成部分。使用以逗号分隔的列表指定要提取的元素。支持的元素包括：`year`、`month`、`day`、`hour`、`minute`、`second` 和 `microsecond`。

        有关详细信息，请参见 TIMESTAMPZ 字段。

**返回类型：**

*list[dict]*

**返回：**
包含搜索到的 Entity 和指定输出字段的字典列表。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#examples}

**分组搜索**

以下重点示例省略了客户端设置、Collection 创建和数据插入。该示例假定 `product_catalog` 具有一个 5 维向量字段和一个名为 `brand` 的标量字段。

```python
res = client.search(
    collection_name="product_catalog",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=10,
    group_by_field="brand",
    group_size=2,
    strict_group_size=True,
    output_fields=["brand"],
)
```

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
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

# 4. Conduct a search
#
# NOTE: Set the consistency level to Strong in the searches below so that the
# entities inserted above are immediately visible and the example returns
# results. In production, choose a consistency level (for example, Bounded)
# that fits your scenario.

search_params = {
    "params": {}
}

# Search with limit
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7, 'distance': 0.6179510354995728, 'entity': {}},
#   {'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 2, 'distance': 0.4810235798358917, 'entity': {}}]]

# Search with filter
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    filter='color like "red%"',
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 4, 'distance': 0.17158332467079163, 'entity': {}},
#   {'id': 6, 'distance': -0.4822116494178772, 'entity': {}}]]

# Search with an offset
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    offset=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 4, 'distance': 0.17158332467079163, 'entity': {}},
#   {'id': 3, 'distance': 0.14759507775306702, 'entity': {}},
#   {'id': 5, 'distance': -0.0768386647105217, 'entity': {}}]]

# Search with output fields
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    output_fields=["vector", "color"],
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7,
#    'distance': 0.6179510354995728,
#    'entity': {'color': 'grey_8510',
#     'vector': [-0.33445146679878235,
#      -0.25671350955963135,
#      0.8987540006637573,
#      0.9402995705604553,
#      0.537806510925293]}},
#   {'id': 1,
#    'distance': 0.4960489273071289,
#    'entity': {'color': 'red_7025',
#     'vector': [0.19886812567710876,
#      0.060235604643821716,
#      0.697696328163147,
#      0.2614474594593048,
#      0.8387295007705688]}},
#   {'id': 2,
#    'distance': 0.4810235798358917,
#    'entity': {'color': 'orange_6781',
#     'vector': [0.4374213218688965,
#      -0.5597502589225769,
#      0.6457887887954712,
#      0.789405882358551,
#      0.20785793662071228]}}]]

# Conduct a range search
search_params = {
    "metric_type": "COSINE",
    "params": {
        "radius": 0.1,
        "range_filter": 0.8
    }
}

res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7, 'distance': 0.6179510354995728, 'entity': {}},
#   {'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 2, 'distance': 0.4810235798358917, 'entity': {}}]]
```
