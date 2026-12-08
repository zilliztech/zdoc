---
title: "FunctionType | C++"
slug: /cpp/cpp/Collections-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "枚举 Collection Schema 函数支持的函数类型。 | C++"
type: docx
token: InoydNBt1osec5xj0C6cPCsRnTd
sidebar_position: 38
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionType
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionType

定义 Milvus Collection Schema 可用的函数类型。

```cpp
enum class FunctionType {
    UNKNOWN = 0,
    BM25 = 1,
    TEXTEMBEDDING = 2,
    RERANK = 3,
    MINHASH = 4,
    MOLFINGERPRINT = 5,
};
```

**常量：**

- **UNKNOWN** (0)

    未设置函数类型。

- **BM25** (1)

    从文本生成稀疏向量，用于全文搜索。

- **TEXTEMBEDDING** (2)

    生成稠密文本嵌入。

- **RERANK** (3)

    对来自多个向量字段的结果进行重排或合并。

- **MINHASH** (4)

    为近似集合相似度生成 MinHash 签名。

- **MOLFINGERPRINT** (5)

    为化学工作负载生成分子指纹。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/types/Function.h>
using namespace milvus;

// Add a BM25 full-text-search function to the collection schema
Function bm25("text_bm25", FunctionType::BM25, "Full-text search over the title field");
bm25.AddInputFieldName("title");
bm25.AddOutputFieldName("title_bm25");

CollectionSchema schema("my_collection");
schema.AddFunction(std::make_shared<Function>(bm25));
```
