---
title: "DataType | C++"
slug: /cpp/cpp/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この Enum は、コレクションのフィールドのデータ型を指定します。`FieldSchema` を構築するとき、または `FieldSchema:WithDataType()` を呼び出すときに、`DataType` の値を渡します。 | C++"
type: docx
token: JzFlderJdofWMTxKLpOcTyfon6d
sidebar_position: 16
keywords: 
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - zilliz
  - zilliz cloud
  - cloud
  - DataType
  - cppv30
displayed_sidebar: cppSidebar

---

# DataType

この Enum は、コレクションのフィールドのデータ型を指定します。`FieldSchema` を構築するとき、または `FieldSchema::WithDataType()` を呼び出すときに、`DataType` の値を渡します。

```cpp
enum class DataType {
    UNKNOWN = 0,
    BOOL = 1,
    INT8 = 2,
    INT16 = 3,
    INT32 = 4,
    INT64 = 5,
    FLOAT = 10,
    DOUBLE = 11,
    VARCHAR = 21,
    ARRAY = 22,
    JSON = 23,
    GEOMETRY = 24,
    TEXT = 25,
    TIMESTAMPTZ = 26,
    BINARY_VECTOR = 100,
    FLOAT_VECTOR = 101,
    FLOAT16_VECTOR = 102,
    BFLOAT16_VECTOR = 103,
    SPARSE_FLOAT_VECTOR = 104,
    INT8_VECTOR = 105,
    STRUCT = 201,
};
```

**定数：**

*スカラー型：*

- **BOOL** (1)

    ブール値（`true` / `false`）です。

- **INT8** (2)

    8 ビット符号付き整数（−128～127）です。

- **INT16** (3)

    16 ビット符号付き整数です。

- **INT32** (4)

    32 ビット符号付き整数です。

- **INT64** (5)

    64 ビット符号付き整数です。主キーとしてサポートされる唯一のスカラー型です。

- **FLOAT** (10)

    32 ビット単精度浮動小数点数です。

- **DOUBLE** (11)

    64 ビット倍精度浮動小数点数です。

- **VARCHAR** (21)

    可変長 UTF-8 文字列です。`WithMaxLength()` が必要です（最大 65535 バイト）。

- **ARRAY** (22)

    単一の型のスカラー要素からなる配列です。`WithElementType()` と `WithMaxCapacity()` が必要です。

- **JSON** (23)

    非構造化 JSON ドキュメントです。任意のネストされたキーパスに対する動的フィルタリングをサポートします。

- **GEOMETRY** (24)

    Well-Known Binary（WKB）形式で格納される Geometric/spatial データです。

- **TEXT** (25)

    全文検索用のテキストデータ型です。トークン化のためにテキスト分析インデックスでインデックス化されます。

- **TIMESTAMPTZ** (26)

    タイムゾーン付きタイムスタンプ（RFC 3339 文字列）です。

*ベクトル型：*

- **BINARY_VECTOR** (100)

    ビットパックされたバイナリベクトルです。次元は 8 の倍数である必要があります。`WithDimension()` が必要です。通常、`MetricType::HAMMING` または `MetricType::JACCARD` と組み合わせて使用されます。

- **FLOAT_VECTOR** (101)

    32 ビット浮動小数点の密ベクトルです。`WithDimension()` が必要です。最も一般的なベクトル型です。

- **FLOAT16_VECTOR** (102)

    16 ビット半精度（FP16）浮動小数点ベクトルです。`WithDimension()` が必要です。再現率の低下を最小限に抑えながら、`FLOAT_VECTOR` の半分のメモリを使用します。

- **BFLOAT16_VECTOR** (103)

    Brain Float 16（BF16）ベクトルです。`WithDimension()` が必要です。FP16 よりも優れた数値範囲を持ち、ML モデルの出力で広く使用されています。

- **SPARSE_FLOAT_VECTOR** (104)

    ほとんどの次元が 0 であるスパース浮動小数点ベクトルです。固定次元はありません。`MetricType::BM25` を使用するキーワード検索で使用されます。

- **INT8_VECTOR** (105)

    INT8 で量子化された密ベクトルです。`WithDimension()` が必要です。密ベクトル型の中で最小のメモリ使用量です。

*マルチベクトル型：*

- **STRUCT** (201)

    複数の名前付きサブベクトルを含むマルチベクトル構造体フィールドです。`StructFieldSchema` と組み合わせて使用されます。

*内部型：*

- **UNKNOWN** (0)

    初期化されていない、または認識されない型です。直接使用しないでください。

### スキーマ型とカラムペイロード\{#schema-type-and-column-payloads}

`DataType` は、コレクションのスキーマに格納される論理型を識別します。これは `Insert()` と `Upsert()` で共有されますが、DML リクエストで渡される C++ コンテナーではありません。これらのメソッドは、各スキーマ型を具体的な `XxxFieldData` コンテナーにマッピングし、`FieldDataPtr` を介してそれを受け取ります。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/MilvusClientV2.h>
#include <milvus/types/DataType.h>
using namespace milvus;

CollectionSchemaPtr schema = std::make_shared<CollectionSchema>();

// Scalar fields
schema->AddField(FieldSchema("id",   DataType::INT64,   "primary key").WithPrimaryKey(true));
schema->AddField(FieldSchema("name", DataType::VARCHAR, "user name").WithMaxLength(200));
schema->AddField(FieldSchema("age",  DataType::INT8,    "user age"));
schema->AddField(FieldSchema("tags", DataType::ARRAY,   "tag list")
                    .WithElementType(DataType::VARCHAR).WithMaxCapacity(10));
schema->AddField(FieldSchema("meta", DataType::JSON,    "extra metadata"));

// Vector field
schema->AddField(FieldSchema("vec", DataType::FLOAT_VECTOR, "embedding").WithDimension(128));

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
client->CreateCollection(
    CreateCollectionRequest()
        .WithCollectionName("my_collection")
        .WithCollectionSchema(schema));
```
