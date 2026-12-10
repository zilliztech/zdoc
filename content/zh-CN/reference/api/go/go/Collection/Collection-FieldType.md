---
title: "FieldType | Go"
slug: /go/go/Collection-FieldType
sidebar_label: "FieldType"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FieldType 实例枚举受支持的 Milvus 字段数据类型，并提供用于识别向量类型的辅助方法。 | Go"
type: docx
token: V6aWdRUh3o1alDxmCo5c29hRnic
sidebar_position: 16
keywords: 
  - IVF
  - knn
  - 图像搜索
  - LLMs
  - zilliz
  - zilliz cloud
  - 云
  - FieldType
  - gov230
displayed_sidebar: goSidebar

---

# FieldType

枚举受支持的 Milvus 字段数据类型，并提供用于识别向量类型的辅助方法。

```go
type FieldType int32
```

**常量：**

- **FieldTypeNone** = 0

    零值占位符。

- **FieldTypeBool** = 1

    布尔字段类型。

- **FieldTypeInt8** = 2

    8 位有符号整数。

- **FieldTypeInt16** = 3

    16 位有符号整数。

- **FieldTypeInt32** = 4

    32 位有符号整数。

- **FieldTypeInt64** = 5

    64 位有符号整数。

- **FieldTypeFloat** = 10

    IEEE 754 32 位浮点数。

- **FieldTypeDouble** = 11

    IEEE 754 64 位浮点数。

- **FieldTypeString** = 20

    字符串字段类型。

- **FieldTypeVarChar** = 21

    具有指定最大长度的可变长度字符串。

- **FieldTypeArray** = 22

    数组字段类型。

- **FieldTypeJSON** = 23

    JSON 字段类型。

- **FieldTypeGeometry** = 24

    Geometry 字段类型。

- **FieldTypeText** = 25

    无需指定 max_length 的可变长度字符串。

- **FieldTypeTimestamptz** = 26

    带时间戳的时区感知字段类型。

- **FieldTypeBinaryVector** = 100

    二进制向量字段类型。

- **FieldTypeFloatVector** = 101

    Float 向量字段类型。

- **FieldTypeFloat16Vector** = 102

    Float16 向量字段类型。

- **FieldTypeBFloat16Vector** = 103

    BFloat16 向量字段类型。

- **FieldTypeSparseVector** = 104

    稀疏向量字段类型。

- **FieldTypeInt8Vector** = 105

    Int8 向量字段类型。

- **FieldTypeStruct** = 201

    Struct 字段类型。

## 示例\{#example}

演示 FieldType 的用法。

```go
import (
	"fmt"

	"github.com/milvus-io/milvus/client/v3/entity"
)

fieldType := entity.FieldTypeFloatVector
fmt.Println(fieldType.Name())
fmt.Println(fieldType.IsVectorType())
```

## 说明\{#notes}

- `IsVectorType()` 对二进制、float、float16、bfloat16、sparse 和 int8 向量字段类型返回 true。
- `FieldTypeText` 是一种可变长度字符串类型，不需要 `max_length`。
