---
title: "Highlighter | Java"
slug: /java/java/Highlighter-Highlighter
sidebar_label: "Highlighter"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "A `Highlighter` instance configures post-processing term highlighting for text fields in search results. There are two types of highlighters, namely lexical highlighters and semantic highlighters. | Java"
type: docx
token: XzmYdQU59oMUagxiKVicyG8zn6f
sidebar_position: 1
keywords: 
  - Recommender systems
  - information retrieval
  - dimension reduction
  - hnsw algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - Highlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# Highlighter

A `Highlighter` instance configures post-processing term highlighting for text fields in search results. There are two types of highlighters, namely lexical highlighters and semantic highlighters.

```java
io.milvus.v2.service.vector.request.highlighter.Highlighter
```

## Methods\{#methods}

The following are the methods of the `Highlighter` interface:

- `highlightType()`

    Returns the type of the highlighter.

- `getParams()`

    Returns the parameters of the highlighter as key-value pairs.

## Related operations\{#related-operations}

- [LexicalHighlighter](./Highlighter-LexicalHighlighter)

- [SemanticHighlighter](./Highlighter-SemanticHighlighter)

## Example\{#example}

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.Highlighter;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import java.util.Arrays;
import java.util.Collections;

Highlighter highlighter = LexicalHighlighter.builder()
        .highlightSearchText(true)
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new EmbeddedText("test")))
        .annsField("sparse_vector")
        .topK(10)
        .highlighter(highlighter)
        .build();
```
