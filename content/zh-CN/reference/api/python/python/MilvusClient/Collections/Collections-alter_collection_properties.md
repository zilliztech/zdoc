---
title: "alter_collection_properties() | Python"
slug: /python/python/Collections-alter_collection_properties
sidebar_label: "alter_collection_properties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改指定的 Collection 属性。 | Python"
type: docx
token: SJ1FdUQQnohtObxhNgpcHalMnUc
sidebar_position: 3
keywords: 
  - 什么是向量数据库
  - 向量数据库是什么
  - 向量数据库对比
  - Faiss
  - Zilliz
  - Zilliz Cloud
  - 云
  - alter_collection_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_collection_properties()

此操作会更改指定的 Collection 属性。

<Admonition type="info" icon="📘" title="Notes">

此操作不适用于外部 Collection。

</Admonition>

## 请求语法\{#request-syntax}

```python
alter_collection_properties(
    self, 
    collection_name: str, 
    properties: dict, 
    timeout: Optional[float] = None, 
    **kwargs
)
```

**参数：**

<NextChannel action="exclude">

- **collection_name**（*str*）

    目标 Collection 的名称。

- **properties**（*dict*）

    以字典形式表示的属性及其新值。可能的字典键如下：

    - **collection.ttl.seconds**（*int*）

        Collection 的生存时间（TTL），以秒为单位。

    - **ttl_field**（*str*）

        作为 Entity 级 TTL 过期逻辑时间戳使用的 `TIMESTAMPTZ` 字段名称。

    - **mmap.enabled**（*bool*）

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。有关详细信息，请参见 [支持 Mmap 的数据存储](https://milvus.io/docs/mmap.md)。

    - **partitionkey.isolation**（bool）

        是否启用 Partition 键隔离。有关详细信息，请参见 [使用 Partition 键](https://milvus.io/docs/use-partition-key.md)。

    - **dynamicfield.enabled**（bool）

        是否启用动态字段。有关详细信息，请参见 [动态字段](https://milvus.io/docs/enable-dynamic-field.md)。

    - **allow_insert_auto_id**（*str*）

        当 Collection 已启用 AutoID 时，是否允许该 Collection 接受用户提供的主键值。

        - 当设置为 **"true"** 时：插入、upsert 和批量导入会使用用户提供的主键（如果存在）；否则，主键值将自动生成。

        - 当设置为 **"false"** 时：用户提供的主键值会被拒绝或忽略，且主键值始终自动生成。该值默认为 **"false"**。

    - **timezone**（*str*）

        为您的 Collection 设置默认时区。该值必须是有效的 [IANA 时区标识符](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（例如，**Asia/Shanghai**, **America/Chicago**, 或 **UTC**）。有关详细信息，请参见 [TIMESTAMPZ 字段](https://milvus.io/docs/timestamptz-field.md) 和 [查询](https://milvus.io/docs/get-and-scalar-query.md)。

- **timeout**（*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **collection_name**（*str*）

    目标 Collection 的名称。

- **properties**（*dict*）

    以字典形式表示的属性及其新值。可能的字典键如下：

    - **collection.ttl.seconds**（*int*）

        Collection 的生存时间（TTL），以秒为单位。

    - **ttl_field**（*str*）

        作为 Entity 级 TTL 过期逻辑时间戳使用的 `TIMESTAMPTZ` 字段名称。

    - **mmap.enabled**（*bool*）

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。有关详细信息，请参见 [支持 Mmap 的数据存储](https://milvus.io/docs/mmap.md)。

    - **partitionkey.isolation**（bool）

        是否启用 Partition 键隔离。有关详细信息，请参见 [使用 Partition 键](https://milvus.io/docs/use-partition-key.md)。

    - **dynamicfield.enabled**（bool）

        是否启用动态字段。有关详细信息，请参见 [动态字段](https://milvus.io/docs/enable-dynamic-field.md)。

    - **allow_insert_auto_id**（*str*）

        当 Collection 已启用 AutoID 时，是否允许该 Collection 接受用户提供的主键值。

        - 当设置为 **"true"** 时：插入、upsert 和批量导入会使用用户提供的主键（如果存在）；否则，主键值将自动生成。

        - 当设置为 **"false"** 时：用户提供的主键值会被拒绝或忽略，且主键值始终自动生成。该值默认为 **"false"**。

    - **timezone**（*str*）

        为您的 Collection 设置默认时区。该值必须是有效的 [IANA 时区标识符](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（例如，**Asia/Shanghai**, **America/Chicago**, 或 **UTC**）。有关详细信息，请参见 [TIMESTAMPZ 字段](https://milvus.io/docs/timestamptz-field.md) 和 [查询](https://milvus.io/docs/get-and-scalar-query.md)。

    - **collection.replica.number** (*int*)

        Collection 的副本数。加载该 Collection 时，Milvus 会将该值作为默认副本数；在已加载的 Collection 上修改此值会原地调整该 Collection 的副本数，而无需释放并重新加载该 Collection。

    - **collection.resource_groups** (*str*)

        承载该 Collection 副本的资源组，格式为不含空格的逗号分隔字符串（例如 **rg1,rg2**）。Milvus 会将副本加载到这些资源组中；在已加载的 Collection 上修改此属性，会在指定的资源组之间原地重新分配该 Collection 的副本。有关详细信息，请参见 [管理资源组](https://milvus.io/docs/resource_group.md)。

- **timeout**（*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

</NextChannel>

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果在此操作期间发生任何错误，特别是当指定的别名不存在时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.release_collection(collection_name="my_collection")

# upsert properties
properties = {"collection.ttl.seconds": 500, "mmap.enabled": True}

client.alter_collection_properties(
    collection_name="my_collection", 
    properties = properties
)
```

<NextChannel action="include">

以下示例将已加载的 Collection 扩展到两个副本，这些副本由资源组 **rg1** 和 **rg2** 承载。在 Milvus 调整并重新分配该 Collection 的副本时，Collection 会保持加载状态，因此进行中的查询不会中断。

```python
# alter load properties of a loaded collection
properties = {"collection.replica.number": 2, "collection.resource_groups": "rg1,rg2"}

client.alter_collection_properties(
    collection_name="my_collection", 
    properties = properties
)
```

</NextChannel>
