---
title: "setTypeParams() | Java"
slug: /java/java/StructFieldSchema-setTypeParams
sidebar_label: "setTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作设置 Array of Structs 字段的类型参数。 | Java"
type: origin
token: shared-StructFieldSchema-setTypeParams
displayed_sidebar: javaSidebar

---

# setTypeParams()

此操作设置 Array of Structs 字段的类型参数。

```java
public void setTypeParams(Map<String, String> typeParams)
```

## 请求语法\{#request-syntax}

```java
setTypeParams(Map<String, String> typeParams)
```

**参数：**

- **typeParams** （*Map&lt;String, String&gt;*）

    结构体字段类型参数的映射。支持的键包括 `mmap.enabled` 和 `warmup`。

**返回：**

*void*

## 示例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Map;

CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .maxCapacity(100)
    .fields(Collections.emptyList())
    .build();

structFieldSchema.setTypeParams(Map.of(
    "mmap.enabled", "true",
    "warmup", "sync"
));
```
