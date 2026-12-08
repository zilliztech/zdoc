---
title: "FieldData | C++"
slug: /cpp/cpp/Vector-FieldData
sidebar_label: "FieldData"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`FieldData` 是用于基于列的字段载荷的模板类。它存储一个字段的值，以供插入、upsert、查询、搜索和迭代器操作使用。`FieldDataPtr` 是指向基础 `Field` 接口的 `std::shared_ptr`，也是承载一个或多个字段列的 API 所接受的类型。 | C++"
type: origin
token: shared-Vector-FieldData
displayed_sidebar: cppSidebar

---

# FieldData

`FieldData` 是用于基于列的字段载荷的模板类。它存储一个字段的值，以供插入、upsert、查询、搜索和迭代器操作使用。`FieldDataPtr` 是指向基础 `Field` 接口的 `std::shared_ptr`，也是承载一个或多个字段列的 API 所接受的类型。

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

**模板参数：**

- **T**（*C++ 值类型*）

    用于存储一个元素的 C++ 类型。对于数组和向量字段，它本身就是一个容器类型，如下面的别名表所示。

- **Dt**（*DataType*）

    此字段载荷所表示的 Milvus 逻辑数据类型。
    请参见 [DataType](./Collections-DataType)。

**方法：**

- `StatusCode Add(const T& element)` / `StatusCode Add(T&& element)`

    追加一个元素。如果该元素对于字段类型无效，则返回非成功状态。

- `StatusCode AddNull()`

    向可为空的字段追加一个 null 值。

- `StatusCode Append(const std::vector<T>& elements)`

    在一次调用中追加所有元素。

- `StatusCode Append(const std::vector<T>& elements, const std::vector<bool>& valid_data)`

    追加元素和有效性元数据。空 `valid_data` 表示每个元素均有效；否则，其大小必须等于 `elements.size()`，且 `false` 表示 null 值。

- `size_t Count() const`

    返回列中的元素数量。

- `void Reserve(size_t count)`

    为 `count` 个元素预分配存储空间。

- `const std::vector<T>& Data() const`

    返回存储的元素。

- `T Value(size_t i) const`

    返回位于 `i` 处的元素。

- `bool IsNull(size_t i) const`

    返回位于 `i` 处的元素是否为 null。

- `const std::vector<bool>& ValidData() const`

    返回所有元素的有效性元数据。

*继承的 `Field` 方法：*

- `Name()` 返回字段名称。
- `Type()` 返回字段的 `DataType`。
- `ElementType()` 返回 `ARRAY` 字段的元素 `DataType`。

## 标量、文本、JSON 和空间别名\{#scalar-text-json-and-spatial-aliases}

| 别名 | `DataType` | ElementT |
|---|---|---|
| `BoolFieldData` | `BOOL` | `bool` |
| `Int8FieldData` | `INT8` | `int8_t` |
| `Int16FieldData` | `INT16` | `int16_t` |
| `Int32FieldData` | `INT32` | `int32_t` |
| `Int64FieldData` | `INT64` | `int64_t` |
| `FloatFieldData` | `FLOAT` | `float` |
| `DoubleFieldData` | `DOUBLE` | `double` |
| `VarCharFieldData` | `VARCHAR` | `std::string` |
| `GeometryFieldData` | `GEOMETRY` | `std::string`（WKT） |
| `TextFieldData` | `TEXT` | `std::string` |
| `TimestamptzFieldData` | `TIMESTAMPTZ` | `std::string`（RFC 3339） |
| `JSONFieldData` | `JSON` | `nlohmann::json` |

## 向量别名\{#vector-aliases}

| 别名 | `DataType` | ElementT |
|---|---|---|
| `BinaryVecFieldData` | `BINARY_VECTOR` | `std::vector<uint8_t>` |
| `FloatVecFieldData` | `FLOAT_VECTOR` | `std::vector<float>` |
| `SparseFloatVecFieldData` | `SPARSE_FLOAT_VECTOR` | `std::map<uint32_t, float>` |
| `Float16VecFieldData` | `FLOAT16_VECTOR` | `std::vector<uint16_t>` |
| `BFloat16VecFieldData` | `BFLOAT16_VECTOR` | `std::vector<uint16_t>` |
| `Int8VecFieldData` | `INT8_VECTOR` | `std::vector<int8_t>` |

`BinaryVecFieldData` 是一个专用类，而不是简单的 `using` 别名。它还支持二进制字符串：

```cpp
std::vector<std::string> DataAsString() const;
StatusCode AddAsString(const std::string& element);
StatusCode AddAsString(std::string&& element);
```

## 数组别名\{#array-aliases}

数组字段使用 `ArrayFieldData<T, Et>`，它派生自 `FieldData<std::vector<T>, DataType::ARRAY>`。其 `ElementT` 为 `std::vector<T>`。

| 别名 | 元素类型 |
|---|---|
| `ArrayBoolFieldData` | `bool` |
| `ArrayInt8FieldData` | `int8_t` |
| `ArrayInt16FieldData` | `int16_t` |
| `ArrayInt32FieldData` | `int32_t` |
| `ArrayInt64FieldData` | `int64_t` |
| `ArrayFloatFieldData` | `float` |
| `ArrayDoubleFieldData` | `double` |
| `ArrayVarCharFieldData` | `std::string` |
| `ArrayTextFieldData` | `std::string`（文本数组） |
| `StructFieldData` | `nlohmann::json`（结构体字段） |

`ArrayFieldData` 提供 `Add(const ElementT&)` 和 `Add(ElementT&&)`，用于追加一个数组值。其他元素、计数、有效性和预留行为继承自 `FieldData`。

每个具体别名还都有一个对应的 `XxxFieldDataPtr` 别名，例如 `Int64FieldDataPtr` 和 `FloatVecFieldDataPtr`。

## 示例\{#example}

```cpp
#include <milvus/types/FieldData.h>
using namespace milvus;

auto id = Int64FieldData("id");
id.Add(1001);

auto vector = FloatVecFieldData("vector");
vector.Add({0.1f, 0.2f, 0.3f});

FieldDataPtr id_ptr = std::make_shared<Int64FieldData>(id);
```
