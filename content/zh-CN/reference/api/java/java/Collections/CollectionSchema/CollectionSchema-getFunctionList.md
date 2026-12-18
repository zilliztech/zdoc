---
title: "getFunctionList() | Java"
slug: /java/java/CollectionSchema-getFunctionList
sidebar_label: "getFunctionList()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回 Collection Schema 中定义的函数列表。 | Java"
type: docx
token: UJg8dnXiUoB6FnxanBicIzcLnsb
sidebar_position: 6
keywords: 
  - Embedding 模型
  - 图像相似度搜索
  - 上下文窗口
  - 自然语言搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - getFunctionList()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFunctionList()

此 getter 返回 Collection Schema 中定义的函数列表。

```java
public List<CreateCollectionReq.Function> getFunctionList()
```

**返回：**

*List&lt;CreateCollectionReq.Function&gt;*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.List;

// 2. Define a Collection Schema
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());

// 3. Get the list of functions
List<CreateCollectionReq.Function> functions = schema.getFunctionList();
```
