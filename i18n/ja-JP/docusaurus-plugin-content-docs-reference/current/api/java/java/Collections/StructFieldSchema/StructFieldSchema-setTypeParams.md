---
title: "setTypeParams() | Java"
slug: /java/java/StructFieldSchema-setTypeParams
sidebar_label: "setTypeParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Array of Structs フィールドの型パラメーターを設定します。 | Java"
type: origin
token: shared-StructFieldSchema-setTypeParams
displayed_sidebar: javaSidebar

---

# setTypeParams()

この操作は、Array of Structs フィールドの型パラメーターを設定します。

```java
public void setTypeParams(Map<String, String> typeParams)
```

## リクエスト構文\{#request-syntax}

```java
setTypeParams(Map<String, String> typeParams)
```

**パラメーター：**

- **typeParams**（*Map&lt;String, String&gt;*）

    構造体フィールドの型パラメーターのマップです。サポートされているキーには、`mmap.enabled` と `warmup` があります。

**戻り値：**

*void*

## 例\{#example}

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
