---
title: "FieldType | Go"
slug: /go/go/Collection-FieldType
sidebar_label: "FieldType"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FieldType インスタンスは、サポートされている Milvus のフィールドデータ型を列挙し、ベクトル型を識別するためのヘルパーを提供します。 | Go"
type: docx
token: V6aWdRUh3o1alDxmCo5c29hRnic
sidebar_position: 16
keywords: 
  - IVF
  - knn
  - 画像検索
  - LLMs
  - zilliz
  - Zilliz Cloud
  - クラウド
  - FieldType
  - gov230
displayed_sidebar: goSidebar

---

# FieldType

サポートされている Milvus のフィールドデータ型を列挙し、ベクトル型を識別するためのヘルパーを提供します。

```go
type FieldType int32
```

**定数：**

- **FieldTypeNone** = 0

    ゼロ値のプレースホルダーです。

- **FieldTypeBool** = 1

    Boolean フィールド型です。

- **FieldTypeInt8** = 2

    8 ビット符号付き整数です。

- **FieldTypeInt16** = 3

    16 ビット符号付き整数です。

- **FieldTypeInt32** = 4

    32 ビット符号付き整数です。

- **FieldTypeInt64** = 5

    64 ビット符号付き整数です。

- **FieldTypeFloat** = 10

    IEEE 754 32 ビット浮動小数点数です。

- **FieldTypeDouble** = 11

    IEEE 754 64 ビット浮動小数点数です。

- **FieldTypeString** = 20

    文字列フィールド型です。

- **FieldTypeVarChar** = 21

    指定された最大長を持つ可変長文字列です。

- **FieldTypeArray** = 22

    配列フィールド型です。

- **FieldTypeJSON** = 23

    JSON フィールド型です。

- **FieldTypeGeometry** = 24

    ジオメトリフィールド型です。

- **FieldTypeText** = 25

    max_length が必須ではない可変長文字列です。

- **FieldTypeTimestamptz** = 26

    タイムスタンプ付きのタイムゾーン対応フィールド型です。

- **FieldTypeBinaryVector** = 100

    バイナリベクトルフィールド型です。

- **FieldTypeFloatVector** = 101

    Float ベクトルフィールド型です。

- **FieldTypeFloat16Vector** = 102

    Float16 ベクトルフィールド型です。

- **FieldTypeBFloat16Vector** = 103

    BFloat16 ベクトルフィールド型です。

- **FieldTypeSparseVector** = 104

    スパースベクトルフィールド型です。

- **FieldTypeInt8Vector** = 105

    Int8 ベクトルフィールド型です。

- **FieldTypeStruct** = 201

    Struct フィールド型です。

## 例\{#example}

FieldType の使用例を示します。

```go
import (
	"fmt"

	"github.com/milvus-io/milvus/client/v3/entity"
)

fieldType := entity.FieldTypeFloatVector
fmt.Println(fieldType.Name())
fmt.Println(fieldType.IsVectorType())
```

## 注意\{#notes}

- `IsVectorType()` は、バイナリ、Float、Float16、BFloat16、スパース、Int8 のベクトルフィールド型に対して true を返します。
- `FieldTypeText` は、`max_length` が不要な可変長文字列型です。
