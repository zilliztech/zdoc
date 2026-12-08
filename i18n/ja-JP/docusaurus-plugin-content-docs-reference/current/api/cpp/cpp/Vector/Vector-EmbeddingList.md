---
title: "EmbeddingList | C++"
slug: /cpp/cpp/Vector-EmbeddingList
sidebar_label: "EmbeddingList"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、同じ型の 1 つ以上のクエリベクトルを保持し、`SearchRequest`、`SubSearchRequest`、または `AddEmbeddingList()` を介した構造体フィールド ANN 検索のターゲットベクトルとして使用されます。Add*/Set* メソッドを呼び出して `EmbeddingList` を構築し、`SearchRequestBase::AddEmbeddingList()` に渡します。 | C++"
type: origin
token: shared-Vector-EmbeddingList
displayed_sidebar: cppSidebar

---

# EmbeddingList

このクラスは、同じ型の 1 つ以上のクエリベクトルを保持し、`SearchRequest`、`SubSearchRequest`、または `AddEmbeddingList()` を介した構造体フィールド ANN 検索のターゲットベクトルとして使用されます。Add*/Set* メソッドを呼び出して `EmbeddingList` を構築してから、`SearchRequestBase::AddEmbeddingList()` に渡します。

```cpp
EmbeddingList list;
```

**メソッド:**

**読み取りメソッド:**

- `FieldDataPtr TargetVectors() const`

    すべてのベクトルを含む基になるフィールドデータを返します。

- `size_t Count() const`

    追加されたベクトルの数を返します。

- `int64_t Dim() const`

    ベクトルの次元を返します。埋め込みテキストモードでは、値は `0` です。

**単一ベクトル追加メソッド:**

- `Status AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    密な float ベクトルを 1 つ追加します。

- `Status AddBinaryVector(const std::string& vector)`

    バイナリベクトルを 1 つ追加します。文字列のオーバーロードは、文字列をバイナリバイトに変換します。

- `Status AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    バイナリベクトルを 1 つ追加します。文字列のオーバーロードは、文字列をバイナリバイトに変換します。

- `Status AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    インデックスと値のデータ、またはサポートされている JSON 表現から、スパースベクトルを 1 つ追加します。

- `Status AddSparseVector(const nlohmann::json& vector)`

    インデックスと値のデータ、またはサポートされている JSON 表現から、スパースベクトルを 1 つ追加します。

- `Status AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    float16 ベクトルを 1 つ追加します。float ベクトルのオーバーロードは、値を float16 に変換します。

- `Status AddFloat16Vector(const std::vector<float>& vector)`

    float16 ベクトルを 1 つ追加します。float ベクトルのオーバーロードは、値を float16 に変換します。

- `Status AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    bfloat16 ベクトルを 1 つ追加します。float ベクトルのオーバーロードは、値を bfloat16 に変換します。

- `Status AddBFloat16Vector(const std::vector<float>& vector)`

    bfloat16 ベクトルを 1 つ追加します。float ベクトルのオーバーロードは、値を bfloat16 に変換します。

- `Status AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    密な int8 ベクトルを 1 つ追加します。

- `Status AddEmbeddedText(const std::string& text)`

    BM25 などのサポートされているテキスト埋め込み関数にテキストを追加します。

**バッチ設定メソッド（リストをリセット）:**

- `Status SetFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    現在のリストを密な float ベクトルに置き換えます。

- `Status SetBinaryVectors(const std::vector<std::string>& vectors)`

    現在のリストをバイナリベクトルに置き換えます。

- `Status SetBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    現在のリストをバイナリベクトルに置き換えます。

- `Status SetSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    現在のリストをスパースベクトルに置き換えます。

- `Status SetSparseVectors(const std::vector<nlohmann::json>& vectors)`

    現在のリストをスパースベクトルに置き換えます。

- `Status SetFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    現在のリストを float16 ベクトルに置き換えます。float 入力は、該当する場合に変換されます。

- `Status SetFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    現在のリストを float16 ベクトルに置き換えます。float 入力は、該当する場合に変換されます。

- `Status SetBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    現在のリストを bfloat16 ベクトルに置き換えます。float 入力は、該当する場合に変換されます。

- `Status SetBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    現在のリストを bfloat16 ベクトルに置き換えます。float 入力は、該当する場合に変換されます。

- `Status SetInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    現在のリストを密な int8 ベクトルに置き換えます。

- `Status SetEmbeddedTexts(std::vector<std::string>&& texts)`

    現在のリストを、サポートされている埋め込み関数のテキスト入力に置き換えます。

## 例\{#example}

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
