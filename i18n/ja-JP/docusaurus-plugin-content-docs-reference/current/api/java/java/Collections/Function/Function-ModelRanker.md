---
title: "ModelRanker | Java"
slug: /java/java/Function-ModelRanker
sidebar_label: "ModelRanker"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A ModelRanker インスタンスは、言語モデルを使用してクエリとドキュメント間の関連性スコアを計算する再ランキング関数であり、追加のパラメーターで Function クラスを拡張します。 | Java"
type: docx
token: ZKj1dLHd2otxtAxRL33cxVZznDb
sidebar_position: 44
keywords: 
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - ModelRanker
  - javaV230
displayed_sidebar: javaSidebar

---

# ModelRanker

**ModelRanker** クラスは **[Function](./Function-Function)** クラスを継承し、追加のパラメーターを提供します。

```java
public class ModelRanker extends CreateCollectionReq.Function
```

## リクエスト構文\{#request-syntax}

```java
ModelRanker.builder()
    .name(String name)
    .description(String description)
    .inputFieldNames(List<String> inputFieldNames)
    .params(Map<String, String> params)
    .provider(String provider)
    .queries(List<String> queries)
    .endpoint(String endpoint)
    .build()
```

**ビルダーメソッド：**

- `name(String name)`

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `description(String description)`

    関数の目的の簡単な説明です。これは、ドキュメント化や大規模なプロジェクトでの明確化に役立ちます。デフォルト値は空の文字列です。

- `inputFieldNames(List<String> inputFieldNames)`

    ベクトル表現に変換する必要がある生データを含むフィールドの名前です。`FunctionType.RERANK` を使用する関数では、このパラメーターは 1つのフィールド名のみを受け付けます。

- `params(Map<String, String> params)`

    関数のプロパティを構成するキーと値のペアのセットです。

    - `max_client_batch_size`(int)

        1 回のバッチで処理するドキュメントの最大数です。値を大きくするとスループットが向上しますが、より多くのメモリが必要です。デフォルト値は `32` です。

- `provider(String provider)`

    再ランキングモデルのプロバイダーの名前です。指定可能な値については、[Choose a model provider for your needs](https://milvus.io/docs/model-ranker-overview.md#Choose-a-model-provider-for-your-needs) を参照してください。

- `queries(List<String> queries)`

    再ランキングモデルが関連性スコアを計算するために使用するクエリ文字列のリストです。クエリ文字列の数は、検索操作のクエリ数と正確に一致している必要があります（テキストではなくクエリベクトルを使用する場合も同様です）。一致しない場合は、エラーが報告されます。

- `endpoint(String endpoint)`

    モデルサービスの URL です。

**戻り値の型：**

*ModelRanker*

**戻り値：**

モデルランカーのインスタンスです。

## 例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq.Function;
import io.milvus.v2.service.vector.request.ranker.ModelRanker;
import io.milvus.common.clientenum.FunctionType;
import java.util.Arrays;
import java.util.Collections;

// use the ModelRanker class
ModelRanker.builder()
    .name("TEI ranker")
    .inputFieldNames(Collections.singletonList("document"))
    .provider("tei")
    .queries(Arrays.asList("machine learning for time series"))
    .endpoint("http://model-service:8080")
    .build();

// Instead, you can use the Function class as well
CreateCollectionReq.Function rr = CreateCollectionReq.Function.builder()
    .functionType(FunctionType.RERANK)
    .name("semantic_ranker")
    .description("semantic ranker")
    .inputFieldNames(Collections.singletonList("document"))
    .param("reranker", "model")
    .param("provider", "tei")
    .param("queries", "[\"machine learning for time series\"]")
    .param("endpoint", "http://model-service:8080")
    .build();
```
