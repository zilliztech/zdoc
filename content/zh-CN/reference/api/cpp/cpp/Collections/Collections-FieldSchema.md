---
title: "FieldSchema | C++"
slug: /cpp/cpp/Collections-FieldSchema
sidebar_label: "FieldSchema"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此类描述 Collection Schema 中的单个字段。定义 Collection 的结构时，将 `FieldSchema` 实例传递给 `CollectionSchema:AddField()`。`FieldSchema` 支持采用 With&ast; 的流畅构建器 API，因此定义可以在单行中链式编写。 | C++"
type: docx
token: CmVxdb9mxoe1UixZ3nxc2fmCnOg
sidebar_position: 24
keywords: 
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - Zilliz
  - Zilliz Cloud
  - 云
  - FieldSchema
  - cppv30
displayed_sidebar: cppSidebar

---

# FieldSchema

此类描述 Collection Schema 中的单个字段。定义 Collection 的结构时，将 `FieldSchema` 实例传递给 `CollectionSchema::AddField()`。`FieldSchema` 支持流畅的 With* 构建器 API，因此定义可以在单行中链式编写。

```cpp
FieldSchema();
FieldSchema(std::string name, DataType data_type,
            std::string description = "",
            bool is_primary_key = false,
            bool auto_id = false);
```

**参数：**

- **name**（*std::string*）

    设置字段名称。在 Collection 中必须唯一。

- **data_type** (*DataType*)

    设置字段的数据类型。有关所有支持的值，请参见 `DataType`。
    请参见 [DataType](./Collections-DataType)。

- **description**（*std::string*）

    设置可选的人类可读描述。该值默认为 `""`。

- **is_primary_key**（*bool*）

    当为 `true` 时，此字段为主键。每个 Collection 必须恰好有一个主键字段。主键类型仅支持 `INT64` 和 `VARCHAR`。该值默认为 `false`。

- **auto_id**（*bool*）

    当为 `true` 时，服务器会在插入时自动生成主键值。仅在 `is_primary_key` 为 `true` 时有效。该值默认为 `false`。

**方法：**

- `FieldSchema& WithName(std::string name)`

    设置字段名称。

- `void SetName(std::string name)`

    设置字段名称。

- `const std::string& Name() const`

    返回字段名称。

- `FieldSchema& WithDataType(DataType data_type)`

    设置字段的逻辑类型。请参见 [DataType](./Collections-DataType)。

- `void SetDataType(DataType dt)`

    设置字段的逻辑类型。请参见 [DataType](./Collections-DataType)。

- `DataType FieldDataType() const`

    返回字段的逻辑类型。

- `FieldSchema& WithDescription(std::string description)`

    设置可选的字段描述。

- `void SetDescription(std::string description)`

    设置可选的字段描述。

- `const std::string& Description() const`

    返回字段描述。

- `WithPrimaryKey(bool is_primary_key)`

    将此字段标记为主键。只有 `INT64` 和 `VARCHAR` 字段可以作为主键。

- `void SetPrimaryKey(bool is_primary_key)`

    将此字段标记为主键。

- `bool IsPrimaryKey() const`

    返回此字段是否为主键。

- `WithAutoID(bool auto_id)`

    启用插入时在服务器端自动生成主键值。仅在同时设置 `WithPrimaryKey(true)` 时有效。

- `void SetAutoID(bool auto_id)`

    启用插入时在服务器端自动生成主键值。

- `bool AutoID() const`

    返回插入时是否自动生成主键值。

- `WithDimension(uint32_t dimension)`

    设置向量维度。对于 `FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR` 和 `INT8_VECTOR` 字段为**必需**。对于 `BINARY_VECTOR`，维度必须是 8 的倍数。

- `bool SetDimension(uint32_t dimension)`

    设置向量维度，并返回该维度是否已应用。

- `uint32_t Dimension() const`

    返回向量维度。

- `WithMaxLength(uint32_t length)`

    设置 `VARCHAR` 字段的最大字节长度。对于 `VARCHAR` 字段为**必需**。最大值为 65535。

- `void SetMaxLength(uint32_t length)`

    设置 `VARCHAR` 字段的最大字节长度。

- `uint32_t MaxLength() const`

    返回 `VARCHAR` 字段的最大字节长度。

- `WithElementType(DataType dt)`

    设置 `ARRAY` 字段的元素类型。对于 `ARRAY` 字段为**必需**。支持的元素类型：除 `JSON` 外的所有标量类型。

- `void SetElementType(DataType dt)`

    设置 `ARRAY` 字段的元素类型。

- `DataType ElementType() const`

    返回 `ARRAY` 字段的元素类型。

- `WithMaxCapacity(uint32_t capacity)`

    设置 `ARRAY` 字段中元素的最大数量。对于 `ARRAY` 字段为**必需**。

- `void SetMaxCapacity(uint32_t capacity)`

    设置 `ARRAY` 字段中元素的最大数量。

- `uint32_t MaxCapacity() const`

    返回 `ARRAY` 字段中元素的最大数量。

- `WithPartitionKey(bool partition_key)`

    将此字段指定为 Partition 键。每个 Collection 最多只有一个字段可以作为 Partition 键。

- `void SetPartitionKey(bool partition_key)`

    将此字段指定为 Partition 键。

- `bool IsPartitionKey() const`

    返回此字段是否为 Partition 键。

- `WithClusteringKey(bool clustering_key)`

    将此字段指定为用于数据聚类的聚类键。每个 Collection 最多只有一个字段。

- `void SetClusteringKey(bool clustering_key)`

    将此字段指定为用于数据聚类的聚类键。

- `bool IsClusteringKey() const`

    返回此字段是否为聚类键。

- `WithNullable(bool nullable)`

    允许此字段包含 `null` 值。除主键外的所有标量字段均支持此设置。该值默认为 `false`。

- `void SetNullable(bool nullable)`

    允许此字段使用 `null` 值。

- `bool IsNullable() const`

    返回此字段是否允许 `null` 值。

- `WithElementNullable(bool element_nullable)`

    设置嵌套 Array 子字段的内部值（叶子）是否可以为 null。仅适用于用作 struct 子字段的嵌套 Array 子字段：`true` 允许内部 Array 中的值为 null，而内部 Array 本身是否为 null 由该子字段的 nullable 标志控制。普通 scalar/vector 子字段通过 `WithNullable` 表示元素级 null；在非 Array 子字段上设置此标志会在 create/add. 时被拒绝。该值默认为 `false`。

- `void SetElementNullable(bool element_nullable)`

    设置嵌套 Array 子字段的内部值（叶子）是否可以为 null。

- `bool IsElementNullable() const`

    返回内部 Array 的叶子是否可以为 null。仅适用于用作 struct 子字段的嵌套 Array 子字段。

- `WithDefaultValue(const nlohmann::json& val)`

    设置当 Entity 未为此字段提供值时使用的默认值。`JSON` 和 `ARRAY` 字段不支持此设置。

- `void SetDefaultValue(const nlohmann::json& val)`

    设置当 Entity 未为此字段提供值时使用的默认值。

- `nlohmann::json DefaultValue() const`

    返回字段的默认值。

- `EnableAnalyzer(bool enable)`

    为 `VARCHAR` 字段启用分词/text 分析。文本匹配和全文搜索功能要求启用此设置。

- `bool IsEnableAnalyzer() const`

    返回是否为此字段启用了文本分析。

- `EnableMatch(bool enable)`

    在 `VARCHAR` 字段上启用 `TEXT_MATCH` 过滤。需要设置 `EnableAnalyzer(true)`。

- `bool IsEnableMatch() const`

    返回是否为此字段启用了 `TEXT_MATCH` 过滤。

- `WithAnalyzerParams(const nlohmann::json& params)`

    设置 `VARCHAR` 字段的文本 Analyzer 配置（分词器、过滤器等）。不能与 `WithMultiAnalyzerParams()` 一起使用。

- `void SetAnalyzerParams(const nlohmann::json& params)`

    设置 `VARCHAR` 字段的文本 Analyzer 配置。

- `nlohmann::json AnalyzerParams() const`

    返回字段的文本 Analyzer 配置。

- `WithMultiAnalyzerParams(const nlohmann::json& params)`

    设置多语言文本字段的按语言 Analyzer 配置。不能与 `WithAnalyzerParams()` 一起使用。

- `void SetMultiAnalyzerParams(const nlohmann::json& params)`

    设置多语言文本字段的按语言 Analyzer 配置。

- `nlohmann::json MultiAnalyzerParams() const`

    返回字段的按语言 Analyzer 配置。

- `void SetTypeParams(const std::map<std::string, std::string>& params)`

    将额外的键值设置合并到字段中。通过 `SetDimension`/`SetMaxLength`/`SetMaxCapacity` 设置的值会以映射形式存储在类型参数中。

- `void SetTypeParams(std::map<std::string, std::string>&& params)`

    将额外的键值设置合并到字段中。该映射通过右值引用传递。

- `const std::map<std::string, std::string>& TypeParams() const`

    返回字段的额外键值设置。

- `FieldSchema& AddTypeParam(const std::string& key, const std::string& val)`

    向字段添加一项额外的键值设置。

- `FieldSchema& WithExternalField(std::string field_name)`

    将此 Schema 字段映射到外部源中的对应字段。用于外部 Collection。

- `void SetExternalField(std::string external_field)`

    将此 Schema 字段映射到外部源中的对应字段。

- `const std::string& ExternalField() const`

    返回映射的外部源字段名称。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/MilvusClientV2.h>
using namespace milvus;

CollectionSchemaPtr schema = std::make_shared<CollectionSchema>();

// INT64 primary key with auto-generated IDs
schema->AddField(FieldSchema("id", DataType::INT64, "primary key")
                     .WithPrimaryKey(true).WithAutoID(true));

// VARCHAR field with text search enabled
schema->AddField(FieldSchema("title", DataType::VARCHAR, "article title")
                     .WithMaxLength(512)
                     .EnableAnalyzer(true)
                     .EnableMatch(true));

// Nullable INT32 field with a default value
schema->AddField(FieldSchema("views", DataType::INT32, "view count")
                     .WithNullable(true)
                     .WithDefaultValue(0));

// ARRAY of up to 5 VARCHAR tags
schema->AddField(FieldSchema("tags", DataType::ARRAY, "tag list")
                     .WithElementType(DataType::VARCHAR)
                     .WithMaxCapacity(5));

// 128-dim float vector
schema->AddField(FieldSchema("vec", DataType::FLOAT_VECTOR, "embedding")
                     .WithDimension(128));

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
client->CreateCollection(
    CreateCollectionRequest()
        .WithCollectionName("my_collection")
        .WithCollectionSchema(schema)
        .AddIndex(IndexDesc("vec", "", IndexType::HNSW, MetricType::COSINE)));
```
