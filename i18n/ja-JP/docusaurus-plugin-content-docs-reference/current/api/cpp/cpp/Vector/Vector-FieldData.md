---
title: "FieldData | C++"
slug: /cpp/cpp/Vector-FieldData
sidebar_label: "FieldData"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`FieldData` は、列ベースのフィールドペイロード用のテンプレートクラスです。挿入、アップサート、クエリ、検索、イテレーターの各操作で、1 つのフィールドの値を格納します。`FieldDataPtr` は基底の `Field` インターフェースへの `std::shared_ptr` であり、1 つ以上のフィールド列を扱う API が受け入れる型です。 | C++"
type: origin
token: shared-Vector-FieldData
displayed_sidebar: cppSidebar

---

# FieldData

`FieldData` は、列ベースのフィールドペイロード用のテンプレートクラスです。挿入、アップサート、クエリ、検索、イテレーターの各操作で、1 つのフィールドの値を格納します。`FieldDataPtr` は基底の `Field` インターフェースへの `std::shared_ptr` であり、1 つ以上のフィールド列を扱う API が受け入れる型です。

```cpp
class Field {
public:
    const std::string& Name() const;
    DataType Type() const;
    DataType ElementType() const;  // ARRAY fields only
    virtual size_t Count() const = 0;
    virtual void Reserve(size_t count) = 0;
};

using FieldDataPtr = std::shared_ptr<Field>;

template <typename T, DataType Dt>
class FieldData : public Field {
public:
    using ElementT = T;

    FieldData();
    explicit FieldData(std::string name);
    FieldData(std::string name, const std::vector<T>& data);
    FieldData(std::string name, const std::vector<T>& data,
              const std::vector<bool>& valid_data);
    FieldData(std::string name, std::vector<T>&& data);
    FieldData(std::string name, std::vector<T>&& data,
              std::vector<bool>&& valid_data);

    StatusCode Add(const T& element);
    StatusCode Add(T&& element);
    StatusCode AddNull();
    StatusCode Append(const std::vector<T>& elements);
    StatusCode Append(const std::vector<T>& elements,
                      const std::vector<bool>& valid_data);

    size_t Count() const final;
    void Reserve(size_t count) final;

    virtual const std::vector<T>& Data() const;
    virtual T Value(size_t i) const;
    virtual bool IsNull(size_t i) const;
    virtual const std::vector<bool>& ValidData() const;
};
```

**テンプレートパラメーター：**

- **T**（*C++ の値型*）

    1 つの要素を格納するために使用する C++ の型です。配列フィールドとベクトルフィールドの場合、この型自体が以下のエイリアステーブルに示すコンテナー型です。

- **Dt**（*DataType*）

    このフィールドペイロードが表す論理 Milvus データ型です。[DataType](./Collections-DataType) を参照してください。

**メソッド：**

- `StatusCode Add(const T& element)` / `StatusCode Add(T&& element)`

    要素を 1 つ追加します。要素がフィールド型に対して無効な場合は、成功以外のステータスを返します。

- `StatusCode AddNull()`

    null 値を許容するフィールドに null 値を追加します。

- `StatusCode Append(const std::vector<T>& elements)`

    1 回の呼び出しですべての要素を追加します。

- `StatusCode Append(const std::vector<T>& elements, const std::vector<bool>& valid_data)`

    要素と有効性メタデータを追加します。`valid_data` が空の場合、すべての要素が有効であることを意味します。それ以外の場合、サイズは `elements.size()` と等しくなければならず、`false` は null 値を示します。

- `size_t Count() const`

    列内の要素数を返します。

- `void Reserve(size_t count)`

    `count` 個の要素用のストレージを事前に割り当てます。

- `const std::vector<T>& Data() const`

    格納されている要素を返します。

- `T Value(size_t i) const`

    `i` にある要素を返します。

- `bool IsNull(size_t i) const`

    `i` にある要素が null かどうかを返します。

- `const std::vector<bool>& ValidData() const`

    すべての要素の有効性メタデータを返します。

*継承された `Field` メソッド：*

- `Name()` はフィールド名を返します。
- `Type()` はフィールドの `DataType` を返します。
- `ElementType()` は `ARRAY` フィールドの要素の `DataType` を返します。

## スカラー、テキスト、JSON、および空間エイリアス\{#scalar-text-json-and-spatial-aliases}

| エイリアス | `DataType` | ElementT |
|---|---|---|
| `BoolFieldData` | `BOOL` | `bool` |
| `Int8FieldData` | `INT8` | `int8_t` |
| `Int16FieldData` | `INT16` | `int16_t` |
| `Int32FieldData` | `INT32` | `int32_t` |
| `Int64FieldData` | `INT64` | `int64_t` |
| `FloatFieldData` | `FLOAT` | `float` |
| `DoubleFieldData` | `DOUBLE` | `double` |
| `VarCharFieldData` | `VARCHAR` | `std::string` |
| `GeometryFieldData` | `GEOMETRY` | `std::string` (WKT) |
| `TextFieldData` | `TEXT` | `std::string` |
| `TimestamptzFieldData` | `TIMESTAMPTZ` | `std::string` (RFC 3339) |
| `JSONFieldData` | `JSON` | `nlohmann::json` |

## ベクトルエイリアス\{#vector-aliases}

| エイリアス | `DataType` | ElementT |
|---|---|---|
| `BinaryVecFieldData` | `BINARY_VECTOR` | `std::vector<uint8_t>` |
| `FloatVecFieldData` | `FLOAT_VECTOR` | `std::vector<float>` |
| `SparseFloatVecFieldData` | `SPARSE_FLOAT_VECTOR` | `std::map<uint32_t, float>` |
| `Float16VecFieldData` | `FLOAT16_VECTOR` | `std::vector<uint16_t>` |
| `BFloat16VecFieldData` | `BFLOAT16_VECTOR` | `std::vector<uint16_t>` |
| `Int8VecFieldData` | `INT8_VECTOR` | `std::vector<int8_t>` |

`BinaryVecFieldData` は単純な `using` エイリアスではなく、特殊化されたクラスです。バイナリ文字列もサポートします：

```cpp
std::vector<std::string> DataAsString() const;
StatusCode AddAsString(const std::string& element);
StatusCode AddAsString(std::string&& element);
```

## 配列エイリアス\{#array-aliases}

配列フィールドでは `ArrayFieldData<T, Et>` を使用します。これは `FieldData<std::vector<T>, DataType::ARRAY>` から派生します。`ElementT` は `std::vector<T>` です。

| エイリアス | 要素型 |
|---|---|
| `ArrayBoolFieldData` | `bool` |
| `ArrayInt8FieldData` | `int8_t` |
| `ArrayInt16FieldData` | `int16_t` |
| `ArrayInt32FieldData` | `int32_t` |
| `ArrayInt64FieldData` | `int64_t` |
| `ArrayFloatFieldData` | `float` |
| `ArrayDoubleFieldData` | `double` |
| `ArrayVarCharFieldData` | `std::string` |
| `ArrayTextFieldData` | `std::string`（テキスト配列） |
| `StructFieldData` | `nlohmann::json`（構造体フィールド） |

`ArrayFieldData` は、配列値を 1 つ追加するための `Add(const ElementT&)` と `Add(ElementT&&)` を提供します。要素、カウント、有効性、および予約に関するその他の動作は、`FieldData` から継承されます。

各具象エイリアスには、`Int64FieldDataPtr` や `FloatVecFieldDataPtr` など、対応する `XxxFieldDataPtr` エイリアスもあります。

## 例\{#example}

```cpp
#include <milvus/types/FieldData.h>
using namespace milvus;

auto id = Int64FieldData("id");
id.Add(1001);

auto vector = FloatVecFieldData("vector");
vector.Add({0.1f, 0.2f, 0.3f});

FieldDataPtr id_ptr = std::make_shared<Int64FieldData>(id);
```
