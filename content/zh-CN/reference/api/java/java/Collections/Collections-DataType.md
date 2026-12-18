---
title: "DataType | Java"
slug: /java/java/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "DataType 实例是一种枚举常量，用于设置 Collection Schema 中字段的数据类型。 | Java"
type: docx
token: RZ8idPxaho5yMoxJzGdc7QAcnNf
sidebar_position: 9
keywords: 
  - Serverless 向量 Database
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - zilliz
  - Zilliz Cloud
  - 云
  - DataType
  - javaV230
displayed_sidebar: javaSidebar

---

# DataType

这是一个提供以下常量的枚举。
```java
public enum DataType
```


**常量：**

- **None**（0）

    将数据类型设置为 **NoneType**。

- **Bool**（1）

    将数据类型设置为 **Boolean**。

- **Int8**（2）

    将数据类型设置为 **Int8**。

- **Int16**（3）

    将数据类型设置为 **Int16**。

- **Int32**（4）

    将数据类型设置为 **Int32**。

- **Int64**（5）

    将数据类型设置为 **Int64**。

- **Float**（10）

    将数据类型设置为 **Float**。

- **Double**（11）

    将数据类型设置为 **Double**。

- **VarChar**（21）

    将数据类型设置为 **VarChar**。

- **Array**（22）

    将数据类型设置为 **Array**。

- **JSON**（23）

    将数据类型设置为 **JSON**。

- **Geometry**（24）

    将数据类型设置为 **Geometry**。

- **Text**（25）

    将数据类型设置为 **Text**，支持全文搜索。

- **Timestamptz**（26）

    将数据类型设置为 **Timestamptz**。

- **BinaryVector**（100）

    将数据类型设置为 **Binary Vector**。

- **FloatVector**（101）

    将数据类型设置为 **Float Vector**。

- **Float16Vector**（102）

    将数据类型设置为 **Float16 Vector**。

- **BFloat16Vector**（103）

    将数据类型设置为 **BFloat16 Vector**。

- **SparseFloatVector**（104）

    将数据类型设置为 **Sparse Vector**。

- **Int8Vector**（105）

    将数据类型设置为 **Int8 Vector**。

- **Struct**（201）

    将数据类型设置为 **Struct**，该类型应为 **Array** 字段的元素类型。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
```
