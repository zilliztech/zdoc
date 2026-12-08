---
title: "FunctionType | C++"
slug: /cpp/cpp/Collections-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Enumerates the function types supported by collection schema functions. | C++"
type: docx
token: InoydNBt1osec5xj0C6cPCsRnTd
sidebar_position: 38
keywords: 
  - llm eval
  - Sparse vs Dense
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - cloud
  - FunctionType
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionType

Defines the function types available to a Milvus collection schema.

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

**Constants:**

- **UNKNOWN** (0)

    No function type is set.

- **BM25** (1)

    Generates sparse vectors from text for full-text search.

- **TEXTEMBEDDING** (2)

    Generates dense text embeddings.

- **RERANK** (3)

    Reranks or combines results from multiple vector fields.

- **MINHASH** (4)

    Generates MinHash signatures for approximate set similarity.

- **MOLFINGERPRINT** (5)

    Generates molecular fingerprints for chemistry workloads.

## Example\{#example}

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
