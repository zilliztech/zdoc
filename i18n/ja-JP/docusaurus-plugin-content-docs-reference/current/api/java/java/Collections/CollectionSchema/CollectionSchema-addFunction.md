---
title: "addFunction() | Java"
slug: /java/java/CollectionSchema-addFunction
sidebar_label: "addFunction()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、生データをベクトル表現に変換する関数を追加します。 | Java"
type: docx
token: WI76dwejQosQWcxuhkccHOl7nXf
sidebar_position: 4
keywords: 
  - IVF
  - knn
  - 画像検索
  - LLMs
  - zilliz
  - zilliz cloud
  - クラウド
  - addFunction()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFunction()

この操作は、生データをベクトル表現に変換する関数を追加します。

```java
public CollectionSchema addFunction(Function function)
```

## リクエスト構文\{#request-syntax}

```java
addFunction(Function.builder()
        .functionType(FunctionType functionType)
        .name(String name)
        .inputFieldNames(List<String> inputFieldNames)
        .outputFieldNames(List<String> outputFieldNames)
        .description(String description)
        .build());
```

**ビルダーメソッド：**

- `functionType(FunctionType functionType)`

    生データを処理する関数の型です。指定可能な値：

    - `FunctionType.BM25`: BM25 アルゴリズムを使用して、`VARCHAR` フィールドからスパース埋め込みを生成します。詳細については、[FunctionType](./Function-FunctionType) を参照してください。

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `inputFieldNames(List<String> inputFieldNames)`

    ベクトル表現に変換する必要がある生データを含むフィールドの名前です。`FunctionType.BM25` を使用する関数では、このパラメーターは 1 つのフィールド名のみを受け付けます。

- `outputFieldNames(List<String> outputFieldNames)`

    生成された埋め込みが格納されるフィールドの名前です。これは、コレクションスキーマで定義されたベクトルフィールドに対応している必要があります。`FunctionType.BM25` を使用する関数では、このパラメーターは 1 つのフィールド名のみを受け付けます。

- `description(String description)`

    関数の目的の簡単な説明です。これはドキュメント化や大規模プロジェクトでの明確化に役立ち、既定では空の文字列になります。

**戻り値の型：**

*Function*

**戻り値：**

コレクションスキーマにアタッチされた関数を表す `Function` オブジェクトです。詳細については、[Function](./Function-Function) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

// 2. Define a Collection Schema with a "text" field and add a BM25 function
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.SparseFloatVector).build());

// 3. Add a BM25 function to the schema
schema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25_emb")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("vector"))
        .build());
```
