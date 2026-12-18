---
title: "add() | Java"
slug: /java/java/EmbeddingList-add
sidebar_label: "add()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、EmbeddingList インスタンスにベクトル埋め込みを追加します。 | Java"
type: docx
token: CJcWdpdqLoZiEExhfagc9A0jnag
sidebar_position: 36
keywords: 
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - add()
  - javaV230
displayed_sidebar: javaSidebar

---

# add()

この操作は、**[EmbeddingList](./EmbeddingList-EmbeddingList)** インスタンスにベクトル埋め込みを追加します。

```java
public void add(BaseVector vector)
```

**パラメーター：**

- **ベクトル** (*[BaseVector](./BaseVector-BaseVector)*)

    現在の [EmbeddingList](./EmbeddingList-EmbeddingList) に追加するベクトル埋め込みです。このパラメーターは、`FloatVec`、`Int8Vec`、`BinaryVec` などの **BaseVector** の任意の実装を受け入れます。詳細については、[BaseVector](./BaseVector-BaseVector) を参照してください。

**戻り値の型：**

*EmbeddingList*

**戻り値：**

他の `add()` メソッドをチェーンするために再利用できる **EmbeddingList** インスタンスです。詳細については、[EmbeddingList](./EmbeddingList-EmbeddingList) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    異なる型のベクトル埋め込みが指定された場合に、この例外が発生します。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.data.EmbeddingList;
import io.milvus.v2.service.vector.request.data.FloatVec;

// 1. Initialize an EmbeddingList
EmbeddingList embeddingList = new EmbeddingList();

// 2. Add vector embedding
embeddingList.add(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f, 0.5f}));
```
