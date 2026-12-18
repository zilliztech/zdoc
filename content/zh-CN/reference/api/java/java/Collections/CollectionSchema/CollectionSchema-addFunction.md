---
title: "addFunction() | Java"
slug: /java/java/CollectionSchema-addFunction
sidebar_label: "addFunction()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会添加一个函数，用于将原始数据转换为向量表示。 | Java"
type: docx
token: WI76dwejQosQWcxuhkccHOl7nXf
sidebar_position: 4
keywords: 
  - IVF
  - knn
  - 图像搜索
  - LLMs
  - zilliz
  - zilliz cloud
  - 云
  - addFunction()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFunction()

此操作会添加一个函数，用于将原始数据转换为向量表示。

```java
public CollectionSchema addFunction(Function function)
```

## 请求语法\{#request-syntax}

```java
addFunction(Function.builder()
        .functionType(FunctionType functionType)
        .name(String name)
        .inputFieldNames(List<String> inputFieldNames)
        .outputFieldNames(List<String> outputFieldNames)
        .description(String description)
        .build());
```

**构建器方法：**

- `functionType(FunctionType functionType)`

    用于处理原始数据的函数类型。可选值：

    - `FunctionType.BM25`：使用 BM25 算法从 `VARCHAR` 字段生成稀疏嵌入。请参见 [FunctionType](./Function-FunctionType)。

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `inputFieldNames(List<String> inputFieldNames)`

    包含需要转换为向量表示的原始数据的字段名称。对于使用 `FunctionType.BM25` 的函数，此参数仅接受一个字段名称。

- `outputFieldNames(List<String> outputFieldNames)`

    用于存储所生成嵌入的字段名称。此字段应与 Collection Schema 中定义的向量字段相对应。对于使用 `FunctionType.BM25` 的函数，此参数仅接受一个字段名称。

- `description(String description)`

    函数用途的简要说明。该说明可用于编写文档，或提高较大项目中的清晰度，其默认值为空字符串。

**返回类型：**

*Function*

**返回：**

一个 `Function` 对象，用于描述附加到 Collection Schema 的函数。请参见 [Function](./Function-Function)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

// 2. Define a Collection Schema with a "text" field and add a BM25 function
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.SparseFloatVector).build());

// 3. Add a BM25 function to the schema
schema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25_emb")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("vector"))
        .build());
```
