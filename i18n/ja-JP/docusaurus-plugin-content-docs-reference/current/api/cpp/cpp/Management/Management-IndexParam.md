---
title: "IndexParam | C++"
slug: /cpp/cpp/Management-IndexParam
sidebar_label: "IndexParam"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのフィールドに作成するインデックスについて説明します。これは、`CreateIndex()` およびコレクション作成に推奨されるリクエスト入力です。`IndexDesc` は、レガシー作成用の入力と、`DescribeIndex()` から返されるインデックス記述にのみ残されています。 | C++"
type: origin
token: shared-Management-IndexParam
displayed_sidebar: cppSidebar

---

# IndexParam

コレクションのフィールドに作成するインデックスについて説明します。これは、`CreateIndex()` およびコレクション作成に推奨されるリクエスト入力です。`IndexDesc` は、レガシー作成用の入力と、`DescribeIndex()` から返されるインデックス記述にのみ残されています。

```cpp
IndexParam();
IndexParam(std::string field_name, std::string index_name,
           milvus::IndexType index_type,
           milvus::MetricType metric_type = milvus::MetricType::INVALID);
```

**パラメーター：**

- **field_name** (*std::string*)

    インデックスを作成するフィールドの名前です。

- **index_name** (*std::string*)

    インデックスの名前です。Milvus で自動生成する場合は、空の文字列を使用します。

- **index_type** (*milvus::IndexType*)

    インデックスのアルゴリズムです。
    [IndexType](./Management-IndexType) を参照してください。

- **metric_type** (*milvus::MetricType*)

    ベクトルインデックスの距離メトリックです。スカラーインデックスの場合は省略します。
    [MetricType](./Management-MetricType) を参照してください。

**メソッド：**

- `const std::string& FieldName() const` / `Status SetFieldName(std::string field_name)`

    インデックス対象のフィールド名を取得または設定します。

- `const std::string& IndexName() const` / `Status SetIndexName(std::string index_name)`

    インデックスの名前を取得または設定します。

- `milvus::MetricType MetricType() const` / `Status SetMetricType(milvus::MetricType metric_type)`

    ベクトルのメトリックタイプを取得または設定します。

- `milvus::IndexType IndexType() const` / `Status SetIndexType(milvus::IndexType index_type)`

    インデックスタイプを取得または設定します。

- `Status AddExtraParam(const std::string& key, const std::string& value)`

    `M` や `efConstruction` など、インデックス固有のパラメーターを1つ追加します。

- `const std::unordered_map<std::string, std::string>& ExtraParams() const`

    インデックス固有のすべてのパラメーターを返します。

- `Status ExtraParamsFromJson(std::string json)`

    JSON オブジェクトを解析し、そのエントリを `ExtraParams()` にマージします。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

IndexParam param("embedding", "embedding_idx", IndexType::HNSW, MetricType::COSINE);
param.AddExtraParam("M", "16");
param.AddExtraParam("efConstruction", "200");
```
