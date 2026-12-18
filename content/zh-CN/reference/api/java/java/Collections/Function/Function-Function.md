---
title: "Function | Java"
slug: /java/java/Function-Function
sidebar_label: "Function"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Function 实例用于根据用户提供的原始数据生成向量嵌入，或为搜索配置重排器。 | Java"
type: docx
token: FktXdVmoQoR9pcxSzlgcp3Iknjh
sidebar_position: 1
keywords: 
  - RAG
  - NLP
  - 神经网络
  - 深度学习
  - Zilliz
  - Zilliz Cloud
  - 云
  - 函数
  - javaV230
displayed_sidebar: javaSidebar

---

# Function

用于根据用户提供的原始数据生成向量嵌入，或为搜索配置重排器的 `Function` 实例。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.Function
```

## 构造函数\{#constructor}

此构造函数初始化一个新的 `Function` 实例，用于将用户的原始数据转换为向量嵌入，或为搜索配置重排器。此过程通过自动化流程实现，可简化相似度搜索操作。

```java
CreateCollectionReq.Function.builder()
    .name(String name)
    .description(String description)
    .functionType(FunctionType functionType)
    .inputFieldNames(List<String> inputFieldNames)
    .outputFieldNames(List<String> outputFieldNames)
    .params(Map<String, String> params)
    .build()
```

**构建器方法：**

- `name(String name)`

    函数的名称。此标识符用于在查询和 Collection 中引用该函数。

- `description(String description)`

    函数用途的简要说明。该说明可用于编写文档，或提高较大项目中的清晰度，其默认值为空字符串。

- `functionType(FunctionType functionType)`

    用于处理原始数据的函数类型。可选值：

    - `FunctionType.BM25`：使用 BM25 算法从 `VARCHAR` 字段生成稀疏嵌入。请参见 [FunctionType](./Function-FunctionType)。

- `inputFieldNames(List<String> inputFieldNames)`

    包含需要转换为向量表示的原始数据的字段名称。对于使用 `FunctionType.BM25` 的函数，此参数仅接受一个字段名称。

- `outputFieldNames(List<String> outputFieldNames)`

    用于存储所生成嵌入的字段名称。此字段应与 Collection Schema 中定义的向量字段相对应。对于使用 `FunctionType.BM25` 的函数，此参数仅接受一个字段名称。

- `params(Map<String, String> params)`

    一组用于配置函数属性的键值对。

**返回类型：**

*Function*

**返回：**

一个可注册到 Milvus Collection 的 `Function` 对象，便于在插入数据期间自动生成嵌入。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import java.util.Collections;

CreateCollectionReq.Function.builder()
    .functionType(FunctionType.BM25)
    .name("text_bm25_emb")
    .inputFieldNames(Collections.singletonList("text"))
    .outputFieldNames(Collections.singletonList("vector"))
    .build();
```
