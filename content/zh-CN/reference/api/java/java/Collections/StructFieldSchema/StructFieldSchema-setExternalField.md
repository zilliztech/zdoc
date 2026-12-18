---
title: "setExternalField() | Java"
slug: /java/java/StructFieldSchema-setExternalField
sidebar_label: "setExternalField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作设置结构体数组字段映射到的外部字段名称。 | Java"
type: origin
token: shared-StructFieldSchema-setExternalField
displayed_sidebar: javaSidebar

---

# setExternalField()

此操作设置结构体数组字段映射到的外部字段名称。

```java
public void setExternalField(String externalField)
```

## 请求语法\{#request-syntax}

```java
setExternalField(String externalField)
```

**参数：**

- **externalField** (*String*)

    该结构体数组字段映射到的外部源字段名称。在外部 Collection 上，此操作会将结构体数组字段映射到该 Collection 外部源中的源结构体列，服务器会在该映射列中匹配结构体子字段名称。仅当 Collection 声明了外部源时适用。

**返回：**

*void*

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .build();

structFieldSchema.setExternalField("source_struct_column");
```
