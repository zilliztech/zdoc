---
title: "getExternalField() | Java"
slug: /java/java/StructFieldSchema-getExternalField
sidebar_label: "getExternalField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回结构体数组字段映射到的外部字段名称。 | Java"
type: origin
token: shared-StructFieldSchema-getExternalField
displayed_sidebar: javaSidebar

---

# getExternalField()

此操作返回结构体数组字段映射到的外部字段名称。

```java
public String getExternalField()
```

## 请求语法\{#request-syntax}

```java
getExternalField()
```

**返回类型：**

*String*

**返回：**

返回该结构体数组字段映射到的外部源字段名称；如果未设置外部映射，则返回空字符串。

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Build a StructFieldSchema instance that represents an Array of Struct field
CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("struct_field")
    .externalField("source_struct_column")
    .build();

String externalField = structFieldSchema.getExternalField();
```
