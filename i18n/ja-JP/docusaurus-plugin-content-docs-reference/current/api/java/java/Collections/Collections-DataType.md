---
title: "DataType | Java"
slug: /java/java/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "DataType のインスタンスは、コレクションスキーマのフィールドのデータ型を設定する列挙定数です。 | Java"
type: docx
token: RZ8idPxaho5yMoxJzGdc7QAcnNf
sidebar_position: 9
keywords: 
  - Serverless ベクトルデータベース
  - milvus オープンソース
  - milvus の仕組み
  - Zilliz ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - DataType
  - javaV230
displayed_sidebar: javaSidebar

---

# DataType

これは、以下の定数を提供する列挙型です。
```java
public enum DataType
```


**定数：**

- **None** (0)

    データ型を **NoneType** に設定します。

- **Bool** (1)

    データ型を **Boolean** に設定します。

- **Int8** (2)

    データ型を **Int8** に設定します。

- **Int16** (3)

    データ型を **Int16** に設定します。

- **Int32** (4)

    データ型を **Int32** に設定します。

- **Int64** (5)

    データ型を **Int64** に設定します。

- **Float** (10)

    データ型を **Float** に設定します。

- **Double** (11)

    データ型を **Double** に設定します。

- **VarChar** (21)

    データ型を **VarChar** に設定します。

- **Array** (22)

    データ型を **Array** に設定します。

- **JSON** (23)

    データ型を **JSON** に設定します。

- **Geometry** (24)

    データ型を **Geometry** に設定します。

- **Text** (25)

    データ型を、全文検索をサポートする **Text** に設定します。

- **Timestamptz** (26)

    データ型を **Timestamptz** に設定します。

- **BinaryVector** (100)

    データ型を **Binary ベクトル** に設定します。

- **FloatVector** (101)

    データ型を **Float ベクトル** に設定します。

- **Float16Vector** (102)

    データ型を **Float16 ベクトル** に設定します。

- **BFloat16Vector** (103)

    データ型を **BFloat16 ベクトル** に設定します。

- **SparseFloatVector** (104)

    データ型を **Sparse ベクトル** に設定します。

- **Int8Vector** (105)

    データ型を **Int8 ベクトル** に設定します。

- **Struct** (201)

    データ型を **Struct** に設定します。これは **Array** フィールドの要素型である必要があります。

## 例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
```
