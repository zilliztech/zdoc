---
title: "Field | Go"
slug: /go/go/Collection-Field
sidebar_label: "Field"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Field インスタンスは、データ型、制約、インデックスプロパティを含む、コレクションスキーマ内のフィールドを定義します。 | Go"
type: docx
token: DPcJdZceFoes0sxeRVKcKhaunq9
sidebar_position: 15
keywords: 
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - 最近傍検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - Field
  - gov230
displayed_sidebar: goSidebar

---

# Field

データ型、制約、インデックスプロパティを含む、コレクションスキーマ内のフィールドを定義します。

```go
type Field struct {
    ID int64
    Name string
    PrimaryKey bool
    AutoID bool
    Description string
    DataType FieldType
    TypeParams map[string]string
    IndexParams map[string]string
    IsDynamic bool
    IsPartitionKey bool
    IsClusteringKey bool
    ElementType FieldType
    DefaultValue *schemapb.ValueField
    Nullable bool
    StructSchema *StructSchema
}
```

## コンストラクター\{#constructor}

```go
entity.NewField().
    WithName(name).
    WithDescription(desc).
    WithDataType(dataType).
    WithIsPrimaryKey(isPrimaryKey).
    // ...
```

**ビルダーメソッド：**

- `WithName(name string)`

    フィールドの名前を設定します。

- `WithDescription(desc string)`

    フィールドの説明を設定します。

- `WithDataType(dataType [FieldType](FieldType.md))`

    フィールドのデータ型（Int64、VarChar、FloatVector など）を設定します。

- `WithIsPrimaryKey(isPrimaryKey bool)`

    このフィールドが主キーかどうかを設定します。

- `WithIsAutoID(isAutoID bool)`

    このフィールドの自動 ID 生成を有効にします。

- `WithIsDynamic(isDynamic bool)`

    これを動的フィールドとしてマークします。

- `WithIsPartitionKey(isPartitionKey bool)`

    データルーティング用のパーティションキーとしてこのフィールドを設定します。

- `WithIsClusteringKey(isClusteringKey bool)`

    データ編成用のクラスタリングキーとしてこのフィールドを設定します。

- `WithNullable(nullable bool)`

    このフィールドで null 値を使用できるかどうかを設定します。

- `WithDefaultValueBool(defaultValue bool)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueInt(defaultValue int32)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueLong(defaultValue int64)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueFloat(defaultValue float32)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueDouble(defaultValue float64)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueTimestamptz(defaultValue int64)`

    フィールドのデフォルト値を設定します。

- `WithDefaultValueString(defaultValue string)`

    フィールドのデフォルト値を設定します。

- `WithTypeParams(key string, value string)`

    フィールドの型パラメーターのキーと値のペアを設定します。

- `WithDim(dim int64)`

    このフィールドのベクトル次元を設定します。

- `WithMaxLength(maxLen int64)`

    varchar フィールドの最大文字長を設定します。

- `WithElementType(eleType [FieldType](FieldType.md))`

    配列フィールドの要素型を設定します。

- `WithMaxCapacity(maxCap int64)`

    配列フィールドの最大容量を設定します。

- `WithEnableAnalyzer(enable bool)`

    このフィールドの全文検索用テキストアナライザーを有効にします。

- `WithAnalyzerParams(params map[string]any)`

    テキスト処理用のアナライザーパラメーターを設定します。

- `WithMultiAnalyzerParams(params map[string]any)`

    フィールドの複数のアナライザー構成を設定します。

- `WithEnableMatch(enable bool)`

    このフィールドのテキストマッチングを有効にします。

- `WithStructSchema(schema *StructSchema)`

    構造体型フィールドの構造体スキーマを設定します。

- `WithExternalField(externalField string)`

    現在のフィールドのマッピング先である、外部データファイル内のフィールド名を設定します。

**メソッド：**

- `GetDim() int64, error`

    次元を取得します。

## 例\{#example}

```go
import (
    "github.com/milvus-io/milvus/client/v3/entity"
)

// Primary key field
pkField := entity.NewField().
    WithName("id").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true)

// Vector field
vectorField := entity.NewField().
    WithName("embedding").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(768)

// Scalar field with max length
varcharField := entity.NewField().
    WithName("category").
    WithDataType(entity.FieldTypeVarChar).
    WithMaxLength(256)
```
