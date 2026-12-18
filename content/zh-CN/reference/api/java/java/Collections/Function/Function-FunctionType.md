---
title: "FunctionType | Java"
slug: /java/java/Function-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionType 实例表示所支持的服务端函数类型之一，并提供按名称或数字代码进行转换的功能。 | Java"
type: docx
token: HShjdZsU3oknh2x1ezkcRqGqn6b
sidebar_position: 2
keywords: 
  - 视频去重
  - 视频相似性搜索
  - 向量检索
  - 音频相似性搜索
  - zilliz
  - zilliz cloud
  - 云
  - FunctionType
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionType

表示所支持的服务端函数类型，并提供按名称或数字代码进行转换的功能。

```java
public enum FunctionType
```

**常量：**

- **UNKNOWN (0)**

    表示未知或不支持的函数类型。当未找到匹配项时，`fromName()` 和 `fromCode()` 返回此值。

- **BM25 (1)**

    表示 BM25 全文评分函数。

- **TEXTEMBEDDING (2)**

    表示文本嵌入函数。

- **RERANK (3)**

    表示重排序函数。

- **MINHASH (4)**

    表示 MinHash 函数。

- **MOLFINGERPRINT (5)**

    表示分子指纹函数。

**返回：**

*FunctionType*

描述服务端函数类型的枚举值。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;

FunctionType byName = FunctionType.fromName("BM25");
FunctionType byCode = FunctionType.fromCode(1);

int code = byName.getCode();
String name = byCode.getName();
```
