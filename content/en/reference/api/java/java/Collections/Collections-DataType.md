---
title: "DataType | Java"
slug: /java/java/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "A DataType instance is an enumeration constant that sets the data type of a field in a collection schema. | Java"
type: docx
token: RZ8idPxaho5yMoxJzGdc7QAcnNf
sidebar_position: 9
keywords: 
  - Serverless vector database
  - milvus open source
  - how does milvus work
  - Zilliz vector database
  - zilliz
  - zilliz cloud
  - cloud
  - DataType
  - javaV230
displayed_sidebar: javaSidebar

---

# DataType

This is an enumeration that provides the following constants.
```java
public enum DataType
```


**Constants:**

- **None** (0)

    Sets the data type to **NoneType**.

- **Bool** (1)

    Sets the data type to **Boolean**.

- **Int8** (2)

    Sets the data type to **Int8**.

- **Int16** (3)

    Sets the data type to **Int16**.

- **Int32** (4)

    Sets the data type to **Int32**.

- **Int64** (5)

    Sets the data type to **Int64**.

- **Float** (10)

    Sets the data type to **Float**.

- **Double** (11)

    Sets the data type to **Double**.

- **VarChar** (21)

    Sets the data type to **VarChar**.

- **Array** (22)

    Sets the data type to **Array**.

- **JSON** (23)

    Sets the data type to **JSON**.

- **Geometry** (24)

    Sets the data type to **Geometry**.

- **Text** (25)

    Sets the data type to **Text**, which supports full-text search.

- **Timestamptz** (26)

    Sets the data type to **Timestamptz**.

- **BinaryVector** (100)

    Sets the data type to **Binary Vector**.

- **FloatVector** (101)

    Sets the data type to **Float Vector**.

- **Float16Vector** (102)

    Sets the data type to **Float16 Vector**.

- **BFloat16Vector** (103)

    Sets the data type to **BFloat16 Vector**.

- **SparseFloatVector** (104)

    Sets the data type to **Sparse Vector**.

- **Int8Vector** (105)

    Sets the data type to **Int8 Vector**.

- **Struct** (201)

    Sets the data type to **Struct**, which should be the element type of an **Array** field.

## Example\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
```
