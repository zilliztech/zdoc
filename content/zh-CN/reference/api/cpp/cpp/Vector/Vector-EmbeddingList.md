---
title: "EmbeddingList | C++"
slug: /cpp/cpp/Vector-EmbeddingList
sidebar_label: "EmbeddingList"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类保存一个或多个同类型的查询向量，这些向量用作 `SearchRequest`、`SubSearchRequest` 或通过 `AddEmbeddingList()` 进行的 struct-field ANN 搜索的目标向量。通过调用 Add*/Set* 方法构建 `EmbeddingList`，然后将其传递给 `SearchRequestBase::AddEmbeddingList()`。 | C++"
type: origin
token: shared-Vector-EmbeddingList
displayed_sidebar: cppSidebar

---

# EmbeddingList

此类保存一个或多个同类型的查询向量，这些向量用作 `SearchRequest`、`SubSearchRequest` 或通过 `AddEmbeddingList()` 进行的 struct-field ANN 搜索的目标向量。通过调用 Add*/Set* 方法构建 `EmbeddingList`，然后将其传递给 `SearchRequestBase::AddEmbeddingList()`。

```cpp
EmbeddingList list;
```

**方法：**

**读取方法：**

- `FieldDataPtr TargetVectors() const`

    返回包含所有向量的底层字段数据。

- `size_t Count() const`

    返回已添加的向量数量。

- `int64_t Dim() const`

    返回向量维度。在嵌入文本模式下，该值为 `0`。

**单向量添加方法：**

- `Status AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    追加一个稠密浮点向量。

- `Status AddBinaryVector(const std::string& vector)`

    追加一个二进制向量。字符串重载会将字符串转换为二进制字节。

- `Status AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    追加一个二进制向量。字符串重载会将字符串转换为二进制字节。

- `Status AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    基于索引-值数据或受支持的 JSON 表示形式追加一个稀疏向量。

- `Status AddSparseVector(const nlohmann::json& vector)`

    基于索引-值数据或受支持的 JSON 表示形式追加一个稀疏向量。

- `Status AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    追加一个 float16 向量。浮点向量重载会将值转换为 float16。

- `Status AddFloat16Vector(const std::vector<float>& vector)`

    追加一个 float16 向量。浮点向量重载会将值转换为 float16。

- `Status AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    追加一个 bfloat16 向量。浮点向量重载会将值转换为 bfloat16。

- `Status AddBFloat16Vector(const std::vector<float>& vector)`

    追加一个 bfloat16 向量。浮点向量重载会将值转换为 bfloat16。

- `Status AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    追加一个稠密 int8 向量。

- `Status AddEmbeddedText(const std::string& text)`

    为 BM25 等受支持的文本嵌入函数追加文本。

**批量设置方法（重置列表）：**

- `Status SetFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    用稠密浮点向量替换当前列表。

- `Status SetBinaryVectors(const std::vector<std::string>& vectors)`

    用二进制向量替换当前列表。

- `Status SetBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    用二进制向量替换当前列表。

- `Status SetSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    用稀疏向量替换当前列表。

- `Status SetSparseVectors(const std::vector<nlohmann::json>& vectors)`

    用稀疏向量替换当前列表。

- `Status SetFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    用 float16 向量替换当前列表；在适用时，浮点输入会被转换。

- `Status SetFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    用 float16 向量替换当前列表；在适用时，浮点输入会被转换。

- `Status SetBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    用 bfloat16 向量替换当前列表；在适用时，浮点输入会被转换。

- `Status SetBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    用 bfloat16 向量替换当前列表；在适用时，浮点输入会被转换。

- `Status SetInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    用稠密 int8 向量替换当前列表。

- `Status SetEmbeddedTexts(std::vector<std::string>&& texts)`

    用受支持嵌入函数的文本输入替换当前列表。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build an EmbeddingList with one dense float query vector
EmbeddingList emb_list;
emb_list.AddFloatVector({0.1f, 0.2f, 0.3f});

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

auto status = client->Search(
    SearchRequest()
        .WithCollectionName("my_collection")
        .WithAnnsField("vector")
        .AddEmbeddingList(std::move(emb_list))
        .WithLimit(1),
    SearchResponse());
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
