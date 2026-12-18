---
title: "Function | Java"
slug: /java/java/Function-Function
sidebar_label: "Function"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Function インスタンスは、ユーザーが提供する生データからベクトル埋め込みを生成するため、または検索用のリランカーを構成するために使用されます。 | Java"
type: docx
token: FktXdVmoQoR9pcxSzlgcp3Iknjh
sidebar_position: 1
keywords: 
  - RAG
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - zilliz
  - zilliz cloud
  - クラウド
  - Function
  - javaV230
displayed_sidebar: javaSidebar

---

# Function

`Function` インスタンスは、ユーザーが提供する生データからベクトル埋め込みを生成するため、または検索用のリランカーを構成するために使用されます。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.Function
```

## コンストラクター\{#constructor}

このコンストラクターは、ユーザーの生データをベクトル埋め込みに変換するため、または検索用のリランカーを構成するために設計された新しい `Function` インスタンスを初期化します。これは、類似検索操作を簡素化する自動化プロセスによって実現されます。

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

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的の簡単な説明です。これは、ドキュメント化や大規模なプロジェクトでの明確化に役立ちます。デフォルト値は空の文字列です。

- `functionType(FunctionType functionType)`

    生データを処理する関数の種類です。指定可能な値は次のとおりです。

    - `FunctionType.BM25`：BM25 アルゴリズムを使用して、`VARCHAR` フィールドからスパース埋め込みを生成します。詳細は、[FunctionType](./Function-FunctionType) を参照してください。

- `inputFieldNames(List<String> inputFieldNames)`

    ベクトル表現に変換する必要がある生データを含むフィールドの名前です。`FunctionType.BM25` を使用する関数では、このパラメーターは 1つのフィールド名のみを受け付けます。

- `outputFieldNames(List<String> outputFieldNames)`

    生成された埋め込みが格納されるフィールドの名前です。これは、コレクションスキーマで定義されたベクトルフィールドに対応している必要があります。`FunctionType.BM25` を使用する関数では、このパラメーターは 1つのフィールド名のみを受け付けます。

- `params(Map<String, String> params)`

    関数のプロパティを構成するキーと値のペアのセットです。

**戻り値の型：**

*Function*

**戻り値：**

Milvus コレクションに登録できる `Function` オブジェクトで、データ挿入時の埋め込みの自動生成を容易にします。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
