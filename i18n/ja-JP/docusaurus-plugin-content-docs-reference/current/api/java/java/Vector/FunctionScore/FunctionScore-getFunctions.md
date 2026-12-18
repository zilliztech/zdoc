---
title: "getFunctions() | Java"
slug: /java/java/FunctionScore-getFunctions
sidebar_label: "getFunctions()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、この FunctionScore オブジェクトで定義された関数のリストを返します。 | Java"
type: docx
token: RsqKdZaMnoHbaRxYr1fcqRbRnth
sidebar_position: 3
keywords: 
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - ベクトルデータベースチュートリアル
  - zilliz
  - zilliz cloud
  - クラウド
  - getFunctions()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFunctions()

このゲッターは、この [FunctionScore](./FunctionScore-FunctionScore) オブジェクトで定義された関数のリストを返します。

```java
public List<CreateCollectionReq.Function> getFunctions()
```

**戻り値：**

*List&lt;CreateCollectionReq.Function&gt;*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import java.util.List;

// Build a rerank function
CreateCollectionReq.Function func = CreateCollectionReq.Function.builder()
        .functionType(FunctionType.RERANK)
        .name("boost")
        .param("reranker", "boost")
        .param("weight", "0.5")
        .build();

// Add the function to a FunctionScore and retrieve the function list
FunctionScore score = FunctionScore.builder()
    .addFunction(func)
    .build();
List<CreateCollectionReq.Function> functions = score.getFunctions();
```
