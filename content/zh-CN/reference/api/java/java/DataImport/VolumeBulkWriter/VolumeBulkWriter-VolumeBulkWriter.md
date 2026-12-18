---
title: "VolumeBulkWriter | Java"
slug: /java/java/VolumeBulkWriter-VolumeBulkWriter
sidebar_label: "VolumeBulkWriter"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "VolumeBulkWriter 实例包含 Collection Schema、输出路径，以及用于将数据写入 Zilliz Cloud Volume 的 Volume 连接。 | Java"
type: docx
token: NtxedWgOpof2Qtx8BU2ckktunWc
sidebar_position: 7
keywords: 
  - 向量搜索
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - zilliz
  - zilliz cloud
  - 云
  - VolumeBulkWriter
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# VolumeBulkWriter

配置 VolumeBulkWriter，包括其 Collection Schema、输出路径和 Volume 连接。

```java
public class VolumeBulkWriter
```

<Admonition type="info" icon="📘" title="Notes">

**VolumeBulkWriter** 对象旨在以 Milvus 可理解的格式，将您的原始数据重写至 Zilliz Cloud Volume。

</Admonition>

**构建器方法：**

- `withCollectionSchema(CollectionSchemaParam collectionSchema)`

    目标 Collection 的 Schema，使用 `CollectionSchemaParam` 定义。构建器会在内部将其转换为 v2 Collection Schema。

- `withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)`

    目标 Collection 的 Schema，使用 [CollectionSchema](./CollectionSchema-CollectionSchema) 定义。

- `withRemotePath(String remotePath)`

    目标 Volume 中用于存储重写后数据文件的路径。

- `withChunkSize(long chunkSize)`

    每个生成文件 Segment 的最大大小，单位为字节。该值默认为 **134,217,728** 字节（**128 MB**）。

- `withFileType(BulkFileType fileType)`

    输出文件格式。可用值请参见 [`BulkFileType`](./DataImport-BulkFileType)。

- `withConfig(String key, Object value)`

    用于处理输出文件的可选键值配置。对于 `CSV` 输出，使用 `sep` 设置分隔符，并使用 `nullkey` 设置表示 null 值的字符串。

- `withCloudEndpoint(String cloudEndpoint)`

    Zilliz Cloud 公共 API Endpoint。请将此值设置为 `https://api.cloud.zilliz.com`。

- `withApiKey(String apiKey)`

    用于对请求进行身份验证的 Zilliz Cloud API key。

- `withVolumeName(String volumeName)`

    目标 Zilliz Cloud Volume 的名称。

- `withConnectType(ConnectType connectType)`

    用于访问 Volume 的连接策略。该值默认为 `ConnectType.AUTO`。可选值：

    - **AUTO**

        自动在内部连接和公共连接之间进行选择。

    - **INTERNAL**

        使用内部连接，该连接通常位于与服务相同的私有网络中。

    - **PUBLIC**

        通过互联网使用公共连接。

## 示例\{#example}

配置 VolumeBulkWriter，包括其 Collection Schema、输出路径和 Volume 连接。

```java
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.VolumeBulkWriter;
import io.milvus.bulkwriter.VolumeBulkWriterParam;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema
CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder().build();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());

// 2. Configure the VolumeBulkWriter (requires a Zilliz Cloud volume)
VolumeBulkWriterParam config = VolumeBulkWriterParam.newBuilder()
    .withCollectionSchema(collectionSchema)
    .withRemotePath("imports/books")
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("your-api-key")
    .withVolumeName("bulk-data")
    .build();

VolumeBulkWriter writer = new VolumeBulkWriter(config);

```
