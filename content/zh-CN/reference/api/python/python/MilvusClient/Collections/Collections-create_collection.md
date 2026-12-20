---
title: "create_collection() | Python"
slug: /python/python/Collections-create_collection
sidebar_label: "create_collection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作支持以两种不同方式创建 Collection，即快速设置或自定义设置。 | Python"
type: docx
token: NbYidGUPcokra9xJ6IAcUNLEn9f
sidebar_position: 5
keywords: 
  - 图像相似度搜索
  - 上下文窗口
  - 自然语言搜索
  - 相似度搜索
  - zilliz
  - zilliz cloud
  - 云
  - create_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_collection()

此操作支持以两种不同方式创建 Collection：快速设置或自定义设置。

## 请求语法\{#request-syntax}

```python
create_collection(
    collection_name: str,
    dimension: Optional[int] = None,
    primary_field_name: str = "id",
    id_type: str = "int",
    vector_field_name: str = "vector",
    metric_type: str = "COSINE",
    auto_id: bool = False,
    timeout: Optional[float] = None,
    schema: Optional[CollectionSchema] = None, # Used for custom setup
    index_params: Optional[IndexParams] = None, # Used for custom setup
    **kwargs,
) -> None
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    要创建的 Collection 的名称。

- **dimension** （*int*）

    用于存储向量嵌入的 Collection 字段的维度。

    该值通常由用于生成向量嵌入的模型决定，应为大于 1 的整数。

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，且 Schema 中某个字段的 **dim** 设置为正整数，则会忽略此参数。

- **primary_field_name** （*str*）

    此 Collection 中主字段的名称。

    该值默认为 **id**。您可以根据需要使用其他名称。如果需要使用自定义 Schema 设置 Collection，请跳过此参数。

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，且 Schema 中某个字段的 **is_primary** 设置为 **True**，则会忽略此参数。

- **id_type** （*[DataType](./Collections-DataType)*）

    此 Collection 中主字段的数据类型。

    该值默认为 **DataType.INT64**。可选值为 **DataType.INT64** 和 **DataType.VARCHAR**。 

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，则会忽略此参数。

- **vector_field_name** （*str*）

    用于存储向量嵌入的 Collection 字段的名称。

    该值默认为 **vector**。您可以根据需要使用其他名称。 

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，则会忽略此参数。

- **metric_type** （*str*）

    此 Collection 用于衡量向量嵌入之间相似度的算法。

    该值默认为 **COSINE**。可选值为 **L2**、**IP** 和 **COSINE**。有关这些度量类型的详细信息，请参见 [相似度度量说明](https://milvus.io/docs/metric.md)。

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，则会忽略此参数。

- **auto_id** （*bool*）

    主字段在向此 Collection 插入数据时是否自动递增。

    该值默认为 **False**。将其设置为 **True** 后，主字段会自动递增。在这种情况下，待插入的数据中不应包含主字段，以免出错。自动生成的 ID 具有固定长度，且无法更改。

    此参数用于 Collection 的快速设置；如果 Schema 参数 **schema** 不为 **None**，则会忽略此参数。

- **timeout** （*float* | *None*）

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **schema** （*[CollectionSchema](./CollectionSchema-CollectionSchema)* | *None*）

    Schema 参数 **schema** 指定此 Collection 的 Schema。

    将此 Schema 参数设置为 **None** 表示将以快速设置方式创建此 Collection。 

    要使用自定义 Schema 设置 Collection，您需要创建一个 **[CollectionSchema](./CollectionSchema-CollectionSchema)** 对象并在此处引用它。在这种情况下，Milvus 会忽略请求中携带的所有其他与 Schema 相关的设置。

- **index_params** （*IndexParams* | *None*）

    用于为此 Collection 中的向量字段构建索引的参数。要使用自定义 Schema 设置 Collection 并自动将 Collection 加载到内存，您需要创建一个 **IndexParams** 对象并在此处引用它。 

    您至少应为该 Collection 中的向量字段添加一个索引。如果希望稍后设置索引参数，也可以跳过此参数。

- **kwargs**

    - **enable_dynamic_field** （*bool*）

        是否使用名为 **&#36;meta** 的保留 JSON 字段，以键值对形式存储未定义字段及其值。

        该值默认为 **True**，表示使用 **&#36;meta** 字段。

        如果 Schema 参数 **schema** 不为 **None**，则会忽略此参数。

    - **num_shards** （*int*）

        创建此 Collection 时同时创建的分片数量。 

        该值默认为 **1**，表示随此 Collection 一起创建一个分片。

        此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的详细信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

        <Admonition type="info" icon="📘" title="Notes">
        
        分片是指将写操作分发到不同节点，以充分利用 Milvus 集群在写入数据时的并行计算能力。
        
        默认情况下，一个 Collection 包含一个分片。

        </Admonition>

    - **partition_key_field** （*str*）

        作为 Partition 键的字段名称。每个 Collection 只能有一个 Partition 键。

        如果 Schema 参数 **schema** 不为 **None**，且 Schema 中某个字段的 **is_partition_key** 设置为 **True**，则会忽略此参数。

        此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的详细信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

        <Admonition type="info" icon="📘" title="Notes">
        
        为便于实现以 Partition 为导向的多租户，您可以将某个字段设置为 Partition 键字段，这样 Milvus 会对该字段值进行哈希处理，并相应地将 Entity 分发到指定数量的 Partition 中。
        
        检索 Entity 时，请确保在布尔表达式中使用 Partition 键字段，以筛选出特定字段值的 Entity。
        
        有关详细信息，请参见 [使用 Partition 键](https://milvus.io/docs/use-partition-key) 和 [多租户](https://milvus.io/docs/multi_tenancy.md)。

        </Admonition>

    - **partition_key_isolation** （*bool*）

        是否启用 Partition 键隔离，以进一步提升对 Partition 键进行标量过滤时的搜索性能。有关详细信息，请参见 [使用 Partition 键隔离](https://milvus.io/docs/use-partition-key.md#Use-Partition-Key-Isolation)。

    - **num_partitions** （*int*）

        为 Partition 键功能创建的 Partition 数量。

        该值默认为 **64**，表示随此 Collection 一起创建 64 个 Partition。当 **partition_key_field** 设置为字段名称时，此参数适用。

    - **consistency_level** （*int* | *str*）

        目标 Collection 的一致性级别。

        该值默认为 **Bounded**（**2**），可选值为 **Strong**（**0**）、**Session**（**1**）、**Bounded**（**2**）和 **Eventually**（**3**）。

        运行 Milvus Lite 时，此参数唯一有效的值为 **Strong**。有关 Milvus Lite 限制的详细信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

        <Admonition type="info" icon="📘" title="Notes">
        
        分布式 Database 中的一致性特指确保每个节点或副本在给定时间写入或读取数据时具有相同数据视图的属性。
        
        Milvus 支持四种一致性级别：**Strong**、**Bounded Staleness**、**Session** 和 **Eventually**。Milvus 中的默认一致性级别为 **Bounded Staleness**。
        
        在进行向量相似度搜索或查询时，您可以轻松调整一致性级别，使其最适合您的应用。

        </Admonition>

    - **properties** （*dict*）

        以键值对形式表示的其他属性。

        - **collection.ttl.seconds** （*int*）

            Collection 级生存时间（TTL），单位为秒。

        - **ttl_field** （*str*）

            用作 Entity 级 TTL 过期逻辑时间戳的 `TIMESTAMPTZ` 字段名称。

        - **mmap.enabled** （*bool*）

            是否为 Collection 中所有字段的原始数据和索引启用 mmap。

        - **partitionkey.isolation** （bool）

            是否启用 Partition 键隔离。有关详细信息，请参见 [使用 Partition 键](https://milvus.io/docs/use-partition-key.md)。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **PrimaryKeyException**

    如果主字段的数据类型不是整数或字符串，则会引发此异常。

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#examples}

### 设置 Milvus 客户端\{#set-up-a-milvus-client}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)
```

### 创建 Collection\{#create-a-collection}

您可以按如下方式选择快速设置或自定义设置：

- **快速设置**

    快速设置的 Collection 有两个必填字段：主字段和向量字段。它还允许通过动态字段以键值对形式插入未定义字段及其值。

    ```python
    client.create_collection(
        collection_name="test_collection", 
        dimension=5
    )
    ```

    在上述设置中， 

    - 主字段和向量字段使用其默认名称（**id** 和 **vector**）。

    - 度量类型也设置为其默认值（**COSINE**）。

    - 主字段接受整数，且不会自动递增。

    - 名为 **&#36;meta** 的保留 JSON 字段用于存储未由 Schema 定义的字段及其值。

    您可以修改主字段和向量字段的名称，并更改度量类型。此外，还可以将主字段设置为自动递增。

    ```python
    client.create_collection(
        collection_name="quick_setup",
        dimension=5,
        primary_field_name="my_id",
        id_type="string",
        vector_field_name="my_vector",
        metric_type="L2",
        auto_id=True,
        max_length=512
    )
    ```

    在上述代码中，将创建 Collection、构建索引并将其加载到内存中。

- **使用索引参数的自定义设置**

    进行自定义设置时，请预先创建 Schema 和索引参数。 

    ```python
    from pymilvus import MilvusClient, DataType
    
    # 1. Create schema
    schema = MilvusClient.create_schema(
        auto_id=False,
        enable_dynamic_field=False,
    )
    
    # 2. Add fields to schema
    schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
    schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
    
    # 3. Prepare index parameters
    index_params = client.prepare_index_params()
    
    # 4. Add indexes
    index_params.add_index(
        field_name="my_id",
        index_type="STL_SORT"
    )
    
    index_params.add_index(
        field_name="my_vector", 
        index_type="AUTOINDEX",
        metric_type="L2",
        params={"nlist": 1024}
    )
    
    # 5. Create a collection
    client.create_collection(
        collection_name="customized_setup",
        schema=schema,
        index_params=index_params
    )
    ```

    在上述代码中，将创建 Collection、构建索引并将其加载到内存中。

- **不使用索引参数的自定义设置**

    ```python
    from pymilvus import MilvusClient, DataType
    
    # 1. Create schema
    schema = MilvusClient.create_schema(
        auto_id=False,
        enable_dynamic_field=False,
    )
    
    # 2. Add fields to schema
    schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
    schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
    
    # 3. Create a collection
    client.create_collection(
        collection_name="customized_setup",
        schema=schema
    )
    ```

    在上述代码中，也会创建 Collection。但是，如果不提供 `index_param`，Collection 中的数据不会被索引，也不会加载到内存中。

- **创建外部 Collection**

    ```python
    from pymilvus import MilvusClient, DataType
    
    # connect the database
    client = MilvusClient(
        uri="YOUR_CLUSTER_ENDPOINT",
        token="YOUR_CLUSTER_TOKEN"
    )
    
    schema = MilvusClient.create_schema(
        external_source='s3://my_bucket/path/to/a/folder/',
        external_spec='{"format": "parquet"}'
    )
    
    schema.add_field(
        field_name="product_id",
        datatype=DataType.INT64,
        # highlight-next
        external_field="id" # field name in the external data file
    )
    schema.add_field(
        field_name="product_name",
        datatype=DataType.VARCHAR,
        max_length=512,
        # highlight-next
        external_field="name"
    )
    schema.add_field(
        field_name="embedding",
        datatype=DataType.FLOAT_VECTOR,
        dim=768,
        # highlight-next
        external_field="vector"
    )
    
    client.use_database(
        db_name="my_database"
    )
    # create the collection
    client.create_collection(
        collection_name="test_collection",
        schema=schema
    )
    
    index_params = client.prepare_index_params()
    # Add indexes
    index_params.add_index(
        field_name="embedding",
        index_type="AUTOINDEX",
        metric_type="COSINE"
    )
    index_params.add_index(
        field_name="product_name",
        index_type="AUTOINDEX"
    )
    client.create_index(
        db_name="my_database",
        collection_name="test_collection",
        index_params=index_params
    )
    
    job_id = client.refresh_external_collection(
        db_name="my_database",
        collection_name="test_collection"
    )
    while True:
        progress = client.get_refresh_external_collection_progress(job_id=job_id)
        print(f"  {progress.state}: {progress.progress}%")
        if progress.state == "RefreshCompleted":
            elapsed = progress.end_time - progress.start_time
            print(f"  Completed in {elapsed}ms")
            break
        elif progress.state == "RefreshFailed":
            print(f"  Failed: {progress.reason}")
            break
        time.sleep(2)
    ```
