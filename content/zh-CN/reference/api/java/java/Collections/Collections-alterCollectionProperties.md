---
title: "alterCollectionProperties() | Java"
slug: /java/java/Collections-alterCollectionProperties
sidebar_label: "alterCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会修改指定 Collection 的属性。 | Java"
type: docx
token: NzCuda5k8oJHOOxVLk0cg7HInMg
sidebar_position: 3
keywords: 
  - 向量索引
  - 开源向量 Database
  - 开源向量 DB
  - 向量 Database 示例
  - zilliz
  - zilliz cloud
  - 云
  - alterCollectionProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterCollectionProperties()

此操作会修改指定 Collection 的属性。

```java
public Void alterCollectionProperties(AlterCollectionPropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
alterCollectionProperties(AlterCollectionPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

<NextChannel action="exclude">

- `databaseName(String databaseName)`

    包含目标 Collection 的 Database 的名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `properties(Map<String, String> properties)`

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **collection.ttl.seconds**

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled**

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

- `property(String key, String value)`

    为 Collection 添加单个属性。

</NextChannel>

<NextChannel action="include">

- `databaseName(String databaseName)`

    包含目标 Collection 的 Database 的名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `properties(Map<String, String> properties)`

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Collection 属性如下：

    - **collection.ttl.seconds**

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled**

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

    - **collection.replica.number**

        Collection 的副本数。加载 Collection 时，Milvus 会使用此值作为默认副本数；在已加载的 Collection 上修改此属性会就地调整副本数，而无需释放并重新加载 Collection。SDK 还提供此键作为常量 `Constant.COLLECTION_REPLICA_NUMBER`。

    - **collection.resource_groups**

        承载 Collection 副本的资源组，格式为不含空格的逗号分隔字符串（例如 **rg1,rg2**）。Milvus 会将副本加载到这些资源组中，而在已加载的 Collection 上修改此属性，会就地重新分配副本到指定的资源组。有关详细信息，请参见 [管理资源组](https://milvus.io/docs/resource_group.md)。SDK 还提供此键作为常量 `Constant.COLLECTION_RESOURCE_GROUPS`。

- `property(String key, String value)`

    为 Collection 添加单个属性。

</NextChannel>

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

<NextChannel action="exclude">

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.AlterCollectionPropertiesReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Alter the `collection.ttl.seconds` property
Map<String, String> properties = new HashMap<>();
properties.put("collection.ttl.seconds", "86400");

AlterCollectionPropertiesReq alterCollectionFieldReq = AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(properties)
        .build();
client.alterCollectionProperties(alterCollectionFieldReq);
```

</NextChannel>

<NextChannel action="include">

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.AlterCollectionPropertiesReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Alter the `collection.ttl.seconds` property
Map<String, String> properties = new HashMap<>();
properties.put("collection.ttl.seconds", "86400");

AlterCollectionPropertiesReq alterCollectionFieldReq = AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(properties)
        .build();
client.alterCollectionProperties(alterCollectionFieldReq);

// 4. Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it
Map<String, String> loadProperties = new HashMap<>();
loadProperties.put("collection.replica.number", "2");
loadProperties.put("collection.resource_groups", "rg1,rg2");

client.alterCollectionProperties(AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(loadProperties)
        .build());
```

</NextChannel>
