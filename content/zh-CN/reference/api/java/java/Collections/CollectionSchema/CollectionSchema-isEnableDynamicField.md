---
title: "isEnableDynamicField() | Java"
slug: /java/java/CollectionSchema-isEnableDynamicField
sidebar_label: "isEnableDynamicField()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回 Collection Schema 的动态字段是否已启用。 | Java"
type: docx
token: XoUqdHpskoe2mOxPtITcHpPUnHg
sidebar_position: 9
keywords: 
  - Agentic RAG
  - RAG LLM 架构
  - 私有 LLM
  - 最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - isEnableDynamicField()
  - javaV230
displayed_sidebar: javaSidebar

---

# isEnableDynamicField()

此 getter 返回 Collection Schema 的动态字段是否已启用。

```java
public boolean isEnableDynamicField()
```

**返回类型：**

*boolean*

**返回：**

如果 Collection Schema 的动态字段已启用，则返回 **true**，否则返回 **false**。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作过程中发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 2. Define a Collection Schema with dynamic field enabled
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.setEnableDynamicField(true);

// 3. Check whether dynamic field is enabled
boolean enabled = schema.isEnableDynamicField(); // true
```
