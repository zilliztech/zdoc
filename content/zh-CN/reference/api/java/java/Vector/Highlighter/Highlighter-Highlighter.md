---
title: "Highlighter | Java"
slug: /java/java/Highlighter-Highlighter
sidebar_label: "Highlighter"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "`Highlighter` 实例用于配置搜索结果中文本字段的后处理术语高亮。高亮器有两种类型，即词法高亮器和语义高亮器。 | Java"
type: docx
token: XzmYdQU59oMUagxiKVicyG8zn6f
sidebar_position: 1
keywords: 
  - 推荐系统
  - 信息检索
  - 降维
  - hnsw 算法
  - zilliz
  - zilliz cloud
  - 云
  - Highlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# Highlighter

`Highlighter` 实例用于配置搜索结果中文本字段的后处理术语高亮。高亮器有两种类型，即词法高亮器和语义高亮器。

```java
io.milvus.v2.service.vector.request.highlighter.Highlighter
```

## 方法\{#methods}

`Highlighter` 接口的方法如下：

- `highlightType()`

    返回高亮器的类型。

- `getParams()`

    以键值对形式返回高亮器的参数。

## 相关操作\{#related-operations}

- [LexicalHighlighter](./Highlighter-LexicalHighlighter)

- [SemanticHighlighter](./Highlighter-SemanticHighlighter)

## 示例\{#example}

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
