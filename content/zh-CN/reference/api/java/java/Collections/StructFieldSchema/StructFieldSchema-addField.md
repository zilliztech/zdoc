---
title: "addField() | Java"
slug: /java/java/StructFieldSchema-addField
sidebar_label: "addField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作为结构体字段 Schema 添加子字段。使用此操作定义结构体类型的列的内部字段。 | Java"
type: origin
token: shared-StructFieldSchema-addField
displayed_sidebar: javaSidebar

---

# addField()

此操作为结构体字段 Schema 添加子字段。使用此操作定义结构体类型的列的内部字段。

```java
public StructFieldSchema addField(AddFieldReq addFieldReq)
```

**参数：**

- **addFieldReq** (*AddFieldReq*)

    AddFieldReq 对象，用于定义子字段属性。有关 `AddFieldReq` 构建器方法的完整列表，请参见 [addField()](./CollectionSchema-addField)。

**返回类型：**

*StructFieldSchema*

**返回：**

更新后的 **StructFieldSchema** 对象。请参见 [StructFieldSchema](./StructFieldSchema-StructFieldSchema)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
CreateCollectionReq.StructFieldSchema structField = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .build();
structField.addField(AddFieldReq.builder()
    .fieldName("key")
    .dataType(DataType.VarChar)
    .maxLength(128)
    .build());
```
