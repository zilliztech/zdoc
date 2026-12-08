---
title: "IndexParam | C++"
slug: /cpp/cpp/Management-IndexParam
sidebar_label: "IndexParam"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述要在 Collection 字段上创建的索引。这是 `CreateIndex()` 和创建 Collection 时的首选请求输入；`IndexDesc` 仅保留用于旧版创建输入，以及 `DescribeIndex()` 返回的索引描述。 | C++"
type: origin
token: shared-Management-IndexParam
displayed_sidebar: cppSidebar

---

# IndexParam

描述要在 Collection 字段上创建的索引。这是 `CreateIndex()` 和创建 Collection 时的首选请求输入；`IndexDesc` 仅保留用于旧版创建输入，以及 `DescribeIndex()` 返回的索引描述。

```cpp
IndexParam();
IndexParam(std::string field_name, std::string index_name,
           milvus::IndexType index_type,
           milvus::MetricType metric_type = milvus::MetricType::INVALID);
```

**参数：**

- **field_name** （*std::string*）

    要建立索引的字段名称。

- **index_name** （*std::string*）

    索引名称。使用空字符串让 Milvus 生成一个名称。

- **index_type** （*milvus::IndexType*）

    索引算法。
    请参见 [IndexType](./Management-IndexType)。

- **metric_type** （*milvus::MetricType*）

    向量索引的距离度量。标量索引请省略此参数。
    请参见 [MetricType](./Management-MetricType)。

**方法：**

- `const std::string& FieldName() const` / `Status SetFieldName(std::string field_name)`

    返回或设置建立索引的字段名称。

- `const std::string& IndexName() const` / `Status SetIndexName(std::string index_name)`

    返回或设置索引名称。

- `milvus::MetricType MetricType() const` / `Status SetMetricType(milvus::MetricType metric_type)`

    返回或设置向量度量类型。

- `milvus::IndexType IndexType() const` / `Status SetIndexType(milvus::IndexType index_type)`

    返回或设置索引类型。

- `Status AddExtraParam(const std::string& key, const std::string& value)`

    添加一个索引专用参数，例如 `M` 或 `efConstruction`。

- `const std::unordered_map<std::string, std::string>& ExtraParams() const`

    返回所有索引专用参数。

- `Status ExtraParamsFromJson(std::string json)`

    解析 JSON 对象，并将其条目合并到 `ExtraParams()` 中。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

IndexParam param("embedding", "embedding_idx", IndexType::HNSW, MetricType::COSINE);
param.AddExtraParam("M", "16");
param.AddExtraParam("efConstruction", "200");
```
