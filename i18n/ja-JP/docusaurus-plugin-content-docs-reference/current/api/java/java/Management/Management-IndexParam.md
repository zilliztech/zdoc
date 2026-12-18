---
title: "IndexParam | Java"
slug: /java/java/Management-IndexParam
sidebar_label: "IndexParam"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "IndexParam インスタンスは、コレクションのフィールドにインデックスを構成するためのパラメーターを保持します。 | Java"
type: docx
token: PpTcd5ptzoYJjZxRPdMcQvSjnDc
sidebar_position: 10
keywords: 
  - Milvus データベース
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - IndexParam
  - javaV230
displayed_sidebar: javaSidebar

---

# IndexParam

IndexParam は、コレクションのフィールドにインデックスを構成するためのパラメーターを定義します。

```java
IndexParam.builder()
    .fieldName(String fieldName)
    .indexType(IndexType indexType)
    .metricType(MetricType metricType)
    .extraParams(Map<String, Object> extraParams)
    .build()
```

**ビルダーメソッド：**

- `fieldName(String fieldName)`

    インデックスを作成するフィールドの名前です。

- `indexType(IndexType indexType)`

    フィールドに作成するインデックスのタイプです。利用可能なインデックスタイプについては、IndexType を参照してください。詳細は、[IndexType](./Management-IndexType) を参照してください。

- `metricType(MetricType metricType)`

    ベクトル類似度を測定するためのメトリクスタイプです。利用可能なメトリクスタイプについては、MetricType を参照してください。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `extraParams(Map<String, Object> extraParams)`

    キーと値のペアとして指定する、インデックス固有の追加パラメーターです。たとえば、HNSW インデックスの場合は `{"M": 16, "efConstruction": 256}` です。

**戻り値：**

*IndexParam*

**例外：**

**[MilvusClientException](./Client-MilvusClientException)**

この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.common.IndexParam;
import java.util.Collections;

IndexParam indexParam = IndexParam.builder()
    .fieldName("vector")
    .indexType(IndexParam.IndexType.HNSW)
    .metricType(IndexParam.MetricType.COSINE)
    .extraParams(Collections.singletonMap("M", "16"))
    .build();
```
