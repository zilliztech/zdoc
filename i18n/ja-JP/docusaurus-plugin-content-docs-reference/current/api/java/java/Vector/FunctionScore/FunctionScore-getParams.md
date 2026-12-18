---
title: "getParams() | Java"
slug: /java/java/FunctionScore-getParams
sidebar_label: "getParams()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、この FunctionScore オブジェクトのパラメーターマップを返します。 | Java"
type: docx
token: DUJsdflImor0joxV14ecSwpnnDb
sidebar_position: 4
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - zilliz
  - zilliz cloud
  - クラウド
  - getParams()
  - javaV230
displayed_sidebar: javaSidebar

---

# getParams()

このゲッターは、この [FunctionScore](./FunctionScore-FunctionScore) オブジェクトのパラメーターマップを返します。

```java
public Map<String, String> getParams()
```

**戻り値：**

*Map&lt;String, String&gt;*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionScore;
import java.util.Collections;
import java.util.Map;

// Build a FunctionScore with parameters
FunctionScore score = FunctionScore.builder()
    .params(Collections.singletonMap("weight", "0.8"))
    .build();
Map<String, String> params = score.getParams();
```
