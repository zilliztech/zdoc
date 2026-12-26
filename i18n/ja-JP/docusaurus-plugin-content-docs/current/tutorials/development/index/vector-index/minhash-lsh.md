---
title: "MINHASH_LSH | Cloud"
slug: /minhash-lsh
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "MinHash LSH インデックスを使用して、大規模なテキストデータセットでの近似重複検出と Jaccard 類似度検索を高速化します。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-minhash-lsh
sidebar_label: "MINHASH_LSH"
sidebar_position: 1
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/indexes/binary/minhash-lsh.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# MINHASH_LSH

大規模な機械学習データセット、特に大規模言語モデル（LLM）のトレーニングコーパスをクリーンアップするタスクでは、効率的な重複排除と類似検索が不可欠です。数百万または数十億のドキュメントを扱う場合、従来の完全一致は遅すぎてコストが高くなります。

Zilliz Cloud の **MINHASH_LSH** インデックスは、2つの強力な技術を組み合わせることで、高速でスケーラブルかつ正確な近似重複排除を実現します。

- [MinHash](https://en.wikipedia.org/wiki/MinHash)：ドキュメントの類似度を見積もるために、コンパクトなシグネチャ（「フィンガープリント」）をすばやく生成します。

- [局所性鋭敏型ハッシュ（LSH）](https://en.wikipedia.org/wiki/Locality-sensitive_hashing)：MinHash シグネチャに基づいて、類似ドキュメントのグループを迅速に見つけます。

このガイドでは、Zilliz Cloud で MINHASH_LSH を使用するための概念、事前準備、セットアップ、ベストプラクティスについて説明します。

## 概要\{#overview}

### Jaccard 類似度\{#jaccard-similarity}

Jaccard 類似度は、2つの集合 A と B の重なりを測定し、次のように正式に定義されます：

$$
J(A, B) = \frac{|A \cap B|}{|A \cup B|}
$$

値の範囲は 0（完全に重複しない）から 1（同一）です。

ただし、大規模データセット内のすべてのドキュメントペア間で Jaccard 類似度を正確に計算するには、計算コストが高くなります。**n** が大きい場合、時間とメモリの両方で **O(n²)** になります。このため、LLM トレーニングコーパスのクリーンアップやウェブ規模のドキュメント分析などのユースケースには適していません。

### MinHash シグネチャ：近似 Jaccard 類似度\{#minhash-signatures-approximate-jaccard-similarity}

[MinHash](https://en.wikipedia.org/wiki/MinHash) は、Jaccard 類似度を効率的に見積もるための確率的な手法です。各集合をコンパクトな**シグネチャベクトル**に変換し、集合の類似度を効率的に近似するのに十分な情報を保持します。

**基本的な考え方**：

2つの集合が類似しているほど、MinHash シグネチャが同じ位置で一致する可能性が高くなります。この特性により、MinHash は集合間の Jaccard 類似度を近似できます。

この特性により、MinHash は集合全体を直接比較することなく、集合間の **Jaccard 類似度を近似**できます。

MinHash の処理は次のとおりです：

1. **シングリング**：ドキュメントを、重複するトークンシーケンス（shingle）の集合に変換します

1. **ハッシュ化**：各 shingle に複数の独立したハッシュ関数を適用します

1. **最小値の選択**：各ハッシュ関数について、すべての shingle にわたる**最小**ハッシュ値を記録します

プロセス全体を以下の図に示します：

![MinHash ワークフロー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/d0c3d1f5fe6f8f44a4a3acc88269f842cb33e7c0fbbe6ffad3874c253b532a72.png)

<Admonition type="info" icon="📘" title="Notes">

使用するハッシュ関数の数により、MinHash シグネチャの次元が決まります。次元が高いほど近似精度は向上しますが、ストレージと計算のコストが増加します。

</Admonition>

### MinHash 向け LSH\{#lsh-for-minhash}

MinHash シグネチャはドキュメント間の正確な Jaccard 類似度を計算するコストを大幅に削減しますが、すべてのシグネチャベクトルペアを網羅的に比較することは、大規模環境では依然として非効率的です。

この問題を解決するために、[LSH](https://zilliz.com/learn/Local-Sensitivity-Hashing-A-Comprehensive-Guide) を使用します。LSH は、類似したアイテムが高い確率で同じ「バケット」にハッシュ化されることを保証することで、すべてのペアを直接比較する必要をなくし、高速な近似類似検索を可能にします。

処理は次のとおりです：

1. **シグネチャの分割：**

    *n* 次元の MinHash シグネチャは *b* 個のバンドに分割されます。各バンドには *r* 個の連続したハッシュ値が含まれるため、シグネチャの全長は *n = b × r* を満たします。

    例えば、128 次元の MinHash シグネチャ（*n = 128*）を 32 個のバンド（*b = 32*）に分割すると、各バンドには 4 個のハッシュ値（*r = 4*）が含まれます。

1. **バンドレベルのハッシュ化：**

    分割後、各バンドは標準のハッシュ関数を使用して個別に処理され、バケットに割り当てられます。2つのシグネチャがバンド内で同じハッシュ値を生成した場合、つまり同じバケットに入った場合、それらは一致候補と見なされます。

1. **候補の選択：**

    少なくとも 1つのバンドで衝突するペアが、類似候補として選択されます。

<Admonition type="info" icon="📘" title="Notes">

なぜ機能するのでしょうか。

数学的には、2つのシグネチャの Jaccard 類似度が $s$ の場合、

- 1 行（ハッシュ位置）で同一になる確率は $s$ です。

- バンド内のすべての $r$ 行で一致する確率は $s^r$ です。

- **少なくとも 1つのバンド**で一致する確率は &#36;1 - (1 - s^r)^b$ です。

詳細については、[局所性鋭敏型ハッシュ](https://en.wikipedia.org/wiki/Locality-sensitive_hashing) を参照してください。

</Admonition>

128 次元の MinHash シグネチャを持つ 3つのドキュメントを考えます：

![LSH ワークフロー 1](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4875071d651ef08b5c06188c92ee7a7e7c43e6a2aba5430d21867c140b44b4b8.png)

まず、LSH は 128 次元のシグネチャを、それぞれ 4 個の連続した値を持つ 32 個のバンドに分割します：

![LSH ワークフロー 2](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/b4e9830ba4fd1111ef6dd18a996cf2a6c4794a7e3f46d28ae6db0b01fa908367.png)

次に、各バンドはハッシュ関数を使用して異なるバケットにハッシュ化されます。バケットを共有するドキュメントペアは、類似候補として選択されます。以下の例では、ドキュメント A とドキュメント B のハッシュ結果が **Band 0** で衝突するため、この 2つが類似候補として選択されます：

![LSH ワークフロー 3](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/b254828dc054c879cd81c71db6cad050c6be8ec59c95283ddf9df2ee61593629.png)

<Admonition type="info" icon="📘" title="Notes">

バンド数は `mh_lsh_band` パラメーターで制御されます。詳細については、[インデックス構築パラメーター](./minhash-lsh#index-building-params) を参照してください。

</Admonition>

### MHJACCARD：MinHash シグネチャの比較\{#mhjaccard-comparing-minhash-signatures}

MinHash シグネチャは、固定長のバイナリベクトルを使用して集合間の Jaccard 類似度を近似します。ただし、これらのシグネチャは元の集合を保持しないため、`JACCARD`、`L2`、`COSINE` などの標準メトリクスを直接適用して比較することはできません。

この問題に対処するため、Zilliz Cloud では、MinHash シグネチャの比較専用に設計された `MHJACCARD` という特殊なメトリクスタイプを導入しています。

Zilliz Cloud で MinHash を使用する場合：

- ベクトルフィールドの型は `BINARY_VECTOR` である必要があります。

- `index_type` は `MINHASH_LSH`（または `BIN_FLAT`）である必要があります。

- `metric_type` は `MHJACCARD` に設定する必要があります。

他のメトリクスを使用すると、無効になるか、誤った結果が返されます。

このメトリクスタイプの詳細については、[MHJACCARD](./search-metrics-explained#mhjaccard) を参照してください。

### 重複排除ワークフロー\{#deduplication-workflow}

MinHash LSH を活用した重複排除プロセスにより、Zilliz Cloud は、テキストや構造化レコードをコレクションに挿入する前に、ほぼ重複するデータを効率的に特定して除外できます。

![It9wwbcfwhft0rbwosacgltzneb](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9f6cccdbfdd517320d6d4746b59e4f71029f9038db47d9d2a5f9e2ae138e884a.png)

1. **チャンク化と前処理**：受信したテキストデータまたは構造化データ（レコード、フィールドなど）をチャンクに分割し、テキストを正規化して（小文字化、句読点の削除）、必要に応じてストップワードを削除します。

1. **特徴量の構築**：MinHash に使用するトークンセットを構築します（例：テキストからの shingle、構造化データの連結されたフィールドトークン）。

1. **MinHash シグネチャの生成**：各チャンクまたはレコードの MinHash シグネチャを計算します。

1. **バイナリベクトル変換**：シグネチャを Zilliz Cloud と互換性のあるバイナリベクトルに変換します。

1. **挿入前の検索**：MinHash LSH インデックスを使用して、受信アイテムの近似重複をターゲットコレクションで検索します。

1. **挿入と保存**：一意のアイテムのみをコレクションに挿入します。これらのアイテムは、今後の重複チェックで検索可能になります。

## 事前準備\{#prerequisites}

Zilliz Cloud で MinHash LSH を使用するには、まず **MinHash シグネチャ**を生成する必要があります。これらのコンパクトなバイナリシグネチャは集合間の Jaccard 類似度を近似し、Zilliz Cloud で `MHJACCARD` ベースの検索を行うために必要です。

<Admonition type="info" icon="📘" title="Notes">

`MINHASH_LSH` インデックス用の MinHash シグネチャは、次の 2つの方法で準備できます：

- 外部ツールを使用してシグネチャを自身で生成し、BINARY_VECTOR フィールドに挿入します。

- 組み込みの MinHash 関数を使用して、テキストから互換性のあるバイナリベクトルを自動生成します。MinHash 関数のエンドツーエンドワークフローと設定オプションについては、[MinHash 関数](./minhash-function) を参照してください。

</Admonition>

### MinHash シグネチャの生成方法を選択する\{#choose-a-method-to-generate-minhash-signatures}

ワークロードに応じて、次のいずれかを選択できます：

- シンプルさを優先して Python の [`datasketch`](https://ekzhu.github.io/datasketch/) を使用します（プロトタイピングに推奨）。

- 大規模データセットには分散ツール（Spark、Ray など）を使用します。

- パフォーマンスチューニングが重要な場合はカスタムロジック（NumPy、C++ など）を実装します。

このガイドでは、シンプルさと Zilliz Cloud の入力形式との互換性のために `datasketch` を使用します。

### 必要なライブラリをインストールする\{#install-required-libraries}

この例に必要なパッケージをインストールします：

```bash
pip install pymilvus datasketch numpy
```

### MinHash シグネチャを生成する\{#generate-minhash-signatures}

256 次元の MinHash シグネチャを生成します。各ハッシュ値は 64 ビット整数で表されます。これは、`MINHASH_LSH` で想定されるベクトル形式と一致します。

```python
from datasketch import MinHash
import numpy as np

MINHASH_DIM = 256
HASH_BIT_WIDTH = 64

def generate_minhash_signature(text, num_perm=MINHASH_DIM) -> bytes:
    m = MinHash(num_perm=num_perm)
    for token in text.lower().split():
        m.update(token.encode("utf8"))
    return m.hashvalues.astype('>u8').tobytes()  # Returns 2048 bytes
```

各シグネチャは 256 × 64 ビット = 2048 バイトです。このバイト文字列は、`BINARY_VECTOR` フィールドに直接挿入できます。Zilliz Cloud で使用されるバイナリベクトルの詳細については、[バイナリベクトル](./use-binary-vector) を参照してください。

### （任意）生のトークンセットを準備する（絞り込み検索用）\{#optional-prepare-raw-token-sets-for-refined-search}

デフォルトでは、Zilliz Cloud は MinHash シグネチャと LSH インデックスのみを使用して近似近傍を検索します。これは高速ですが、誤検出が返される場合や、近い一致が見逃される場合があります。

**正確な Jaccard 類似度**が必要な場合、Zilliz Cloud は元のトークンセットを使用する絞り込み検索をサポートしています。有効にするには：

- トークンセットを別の `VARCHAR` フィールドとして保存します。

- [インデックスパラメーターを構築する](./minhash-lsh#build-index-parameters-and-create-collection) ときに `"with_raw_data": True` を設定します。

- [類似検索を実行する](./minhash-lsh#perform-similarity-search) ときに `"mh_search_with_jaccard": True` を有効にします。

**トークンセットの抽出例**：

```python
def extract_token_set(text: str) -> str:
    tokens = set(text.lower().split())
    return " ".join(tokens)
```

## MinHash LSH を使用する\{#use-minhash-lsh}

MinHash ベクトルと元のトークンセットを準備したら、`MINHASH_LSH` を指定して Zilliz Cloud で保存、インデックス作成、検索を行えます。

### クラスターに接続する\{#connect-to-your-cluster}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType
from datasketch import MinHash
import numpy as np

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")  # Update if your URI is different
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.BinaryVec;
import io.milvus.v2.service.vector.response.SearchResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Collections;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .build();
MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"

    "github.com/milvus-io/milvus/client/v3/column"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
    log.Fatal(err)
}
defer client.Close(ctx)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;
use std::collections::HashMap;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({ address: 'YOUR_CLUSTER_ENDPOINT' });
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT", // Update if your URI is different
    Username = "root",
    Password = "Milvus"
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"
```

</TabItem>

</Tabs>

### コレクションスキーマを定義する\{#define-collection-schema}

スキーマは次の内容で定義します：

- 主キー

- MinHash シグネチャ用の `BINARY_VECTOR` フィールド

- 元のトークンセット用の `VARCHAR` フィールド（絞り込み検索を有効にする場合）

- 任意で、元のテキスト用の `document` フィールド

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
VECTOR_DIM = MINHASH_DIM * HASH_BIT_WIDTH  # 256 × 64 = 16384 bits

schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field("doc_id", DataType.INT64, is_primary=True)
schema.add_field("minhash_signature", DataType.BINARY_VECTOR, dim=VECTOR_DIM)
schema.add_field("token_set", DataType.VARCHAR, max_length=1000)  # required for refinement
schema.add_field("document", DataType.VARCHAR, max_length=1000)
```

</TabItem>

<TabItem value='java'>

```java
int VECTOR_DIM = 256 * 64;  // 256 × 64 = 16384 bits

CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .enableDynamicField(false)
        .build();
schema.addField(AddFieldReq.builder()
        .fieldName("doc_id").dataType(DataType.Int64).isPrimaryKey(true).build());
schema.addField(AddFieldReq.builder()
        .fieldName("minhash_signature").dataType(DataType.BinaryVector).dimension(VECTOR_DIM).build());
schema.addField(AddFieldReq.builder()
        .fieldName("token_set").dataType(DataType.VarChar).maxLength(1000).build());
schema.addField(AddFieldReq.builder()
        .fieldName("document").dataType(DataType.VarChar).maxLength(1000).build());
```

</TabItem>

<TabItem value='go'>

```go
// 256 × 64 = 16384 bits
schema := entity.NewSchema().
    WithField(entity.NewField().WithName("doc_id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true)).
    WithField(entity.NewField().WithName("minhash_signature").WithDataType(entity.FieldTypeBinaryVector).WithDim(256 * 64)).
    WithField(entity.NewField().WithName("token_set").WithDataType(entity.FieldTypeVarChar).WithMaxLength(1000)).
    WithField(entity.NewField().WithName("document").WithDataType(entity.FieldTypeVarChar).WithMaxLength(1000))
```

</TabItem>

<TabItem value='rust'>

```rust
// 256 × 64 = 16384 bits
let schema = CollectionSchema::new()
    .enable_dynamic_field(false)
    .add_field(FieldSchema::new().name("doc_id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("minhash_signature").data_type(DataType::BinaryVector).dimension(256 * 64))
    .add_field(FieldSchema::new().name("token_set").data_type(DataType::VarChar).max_length(1000))
    .add_field(FieldSchema::new().name("document").data_type(DataType::VarChar).max_length(1000));
```

</TabItem>

<TabItem value='c++'>

```cpp
const int VECTOR_DIM = 256 * 64;  // 256 × 64 = 16384 bits

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField({"doc_id", milvus::DataType::INT64, "", true, false});
schema->AddField(milvus::FieldSchema("minhash_signature", milvus::DataType::BINARY_VECTOR).WithDimension(VECTOR_DIM));
schema->AddField(milvus::FieldSchema("token_set", milvus::DataType::VARCHAR).WithMaxLength(1000));
schema->AddField(milvus::FieldSchema("document", milvus::DataType::VARCHAR).WithMaxLength(1000));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const VECTOR_DIM = 256 * 64; // 256 × 64 = 16384 bits

const schema = [
  { name: 'doc_id', data_type: DataType.Int64, is_primary_key: true },
  { name: 'minhash_signature', data_type: DataType.BinaryVector, dim: VECTOR_DIM },
  { name: 'token_set', data_type: DataType.VarChar, max_length: 1000 },
  { name: 'document', data_type: DataType.VarChar, max_length: 1000 },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
// 256 × 64 = 16384 bits
int vectorDim = 256 * 64;

CollectionSchema schema = new()
{
    Fields =
    {
        new FieldSchema("doc_id", DataType.Int64, isPrimaryKey: true),
        new FieldSchema("minhash_signature", DataType.BinaryVector) { Dimension = vectorDim },
        FieldSchema.CreateVarchar("token_set", 1000), // required for refinement
        FieldSchema.CreateVarchar("document", 1000)
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
SCHEMA='{
  "autoId": false,
  "enableDynamicField": false,
  "fields": [
    {"fieldName": "doc_id", "dataType": "Int64", "isPrimary": true},
    {"fieldName": "minhash_signature", "dataType": "BinaryVector", "elementTypeParams": {"dim": "16384"}},
    {"fieldName": "token_set", "dataType": "VarChar", "elementTypeParams": {"max_length": "1000"}},
    {"fieldName": "document", "dataType": "VarChar", "elementTypeParams": {"max_length": "1000"}}
  ]
}'
```

</TabItem>

</Tabs>

### インデックスパラメーターを構築してコレクションを作成する\{#build-index-parameters-and-create-collection}

Jaccard 絞り込みを有効にした `MINHASH_LSH` インデックスを構築します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="minhash_signature",
    index_type="MINHASH_LSH",
    metric_type="MHJACCARD",
    params={
        "mh_element_bit_width": HASH_BIT_WIDTH,  # Must match signature bit width
        "mh_lsh_band": 16,                       # Band count (256/16 = 16 hashes per band)
        "with_raw_data": True                    # Required for Jaccard refinement
    }
)

client.create_collection("minhash_demo", schema=schema, index_params=index_params)
```

</TabItem>

<TabItem value='java'>

```java
IndexParam indexParam = IndexParam.builder()
        .fieldName("minhash_signature")
        .indexType(IndexParam.IndexType.MINHASH_LSH)
        .metricType(IndexParam.MetricType.MHJACCARD)
        .extraParams(new java.util.HashMap<String, Object>() {{
            put("mh_element_bit_width", 64);
            put("mh_lsh_band", 16);
            put("with_raw_data", true);
        }})
        .build();

client.createCollection(CreateCollectionReq.builder()
        .collectionName("minhash_demo")
        .collectionSchema(schema)
        .indexParams(Collections.singletonList(indexParam))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
idx := index.NewMinHashLSHIndex(entity.MHJACCARD, 16).
    WithElementBitWidth(64).
    WithRawData(true)

err = client.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("minhash_demo", schema).
    WithIndexOptions(milvusclient.NewCreateIndexOption("minhash_demo", "minhash_signature", idx)))
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
let index_param = IndexParam::new()
    .field_name("minhash_signature")
    .index_type(IndexType::MinhashLsh)
    .metric_type(MetricType::MhJaccard)
    .extra_params(HashMap::from([
        ("mh_element_bit_width".into(), "64".into()),
        ("mh_lsh_band".into(), "16".into()),
        ("with_raw_data".into(), "true".into()),
    ]));

client
    .create_collection(
        CreateCollectionRequest::builder()
            .collection_name("minhash_demo")
            .schema(schema)
            .index_param(index_param)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::IndexDesc index_vector("minhash_signature", "", milvus::IndexType::MINHASH_LSH, milvus::MetricType::MHJACCARD);
index_vector.AddExtraParam("mh_element_bit_width", "64");
index_vector.AddExtraParam("mh_lsh_band", "16");
index_vector.AddExtraParam("with_raw_data", "true");

auto status = client->CreateCollection(milvus::CreateCollectionRequest()
                                .WithCollectionName("minhash_demo")
                                .WithCollectionSchema(schema)
                                .AddIndex(std::move(index_vector)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.createCollection({
  collection_name: 'minhash_demo',
  fields: schema,
  index_params: [{
    field_name: 'minhash_signature',
    index_type: 'MINHASH_LSH',
    metric_type: 'MHJACCARD',
    params: { mh_element_bit_width: 64, mh_lsh_band: 16, with_raw_data: true },
  }],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
IndexParam indexParam = new("minhash_signature", "vector_index", IndexType.MinHashLsh, MetricType.MhJaccard)
{
    ExtraParams =
    {
        ["mh_element_bit_width"] = 64, // Must match signature bit width
        ["mh_lsh_band"] = 16,          // Band count (256/16 = 16 hashes per band)
        ["with_raw_data"] = true       // Required for Jaccard refinement
    }
};

await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = "minhash_demo",
    Schema = schema,
    Indexes = [indexParam]
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
--data "{
    \"collectionName\": \"minhash_demo\",
    \"schema\": ${SCHEMA},
    \"indexParams\": [
        {
            \"fieldName\": \"minhash_signature\",
            \"indexType\": \"MINHASH_LSH\",
            \"metricType\": \"MHJACCARD\",
            \"params\": {\"mh_element_bit_width\": \"64\", \"mh_lsh_band\": \"16\", \"with_raw_data\": \"true\"}
        }
    ]
}"
```

</TabItem>

</Tabs>

インデックスの構築パラメーターの詳細については、[インデックス構築パラメーター](./minhash-lsh#index-building-params) を参照してください。

### データを挿入する\{#insert-data}

各ドキュメントについて、次のものを準備します：

- バイナリの MinHash シグネチャ

- シリアル化されたトークンセット文字列

- （任意）元のテキスト

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
documents = [
    "machine learning algorithms process data automatically",
    "deep learning uses neural networks to model patterns"
]

insert_data = []
for i, doc in enumerate(documents):
    sig = generate_minhash_signature(doc)
    token_str = extract_token_set(doc)
    insert_data.append({
        "doc_id": i,
        "minhash_signature": sig,
        "token_set": token_str,
        "document": doc
    })

client.insert("minhash_demo", insert_data)
client.flush("minhash_demo")
```

</TabItem>

<TabItem value='java'>

```java
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
String[] documents = {
    "machine learning algorithms process data automatically",
    "deep learning uses neural networks to model patterns"
};
String[] tokenSets = {
    "automatically learning data machine algorithms process",
    "learning uses deep neural networks to model patterns"
};
byte[][] signatures = { signature0, signature1 };

Gson gson = new Gson();
List<JsonObject> rows = new ArrayList<>();
for (int i = 0; i < documents.length; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("doc_id", i);
    row.add("minhash_signature", gson.toJsonTree(signatures[i]));
    row.addProperty("token_set", tokenSets[i]);
    row.addProperty("document", documents[i]);
    rows.add(row);
}

client.insert(InsertReq.builder()
        .collectionName("minhash_demo")
        .data(rows)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
documents := []string{
    "machine learning algorithms process data automatically",
    "deep learning uses neural networks to model patterns",
}
tokenSets := []string{
    "automatically learning data machine algorithms process",
    "learning uses deep neural networks to model patterns",
}
signatures := [][]byte{signature0, signature1}

result, err := client.Insert(ctx, milvusclient.NewColumnBasedInsertOption("minhash_demo").
    WithInt64Column("doc_id", []int64{0, 1}).
    WithColumns(
        column.NewColumnBinaryVector("minhash_signature", 16384, signatures),
        column.NewColumnVarChar("token_set", tokenSets),
        column.NewColumnVarChar("document", documents),
    ))
if err != nil {
    log.Fatal(err)
}
log.Println("insert count:", result.InsertCount)
```

</TabItem>

<TabItem value='rust'>

```rust
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
let documents = [
    "machine learning algorithms process data automatically",
    "deep learning uses neural networks to model patterns",
];
let token_sets = [
    "automatically learning data machine algorithms process",
    "learning uses deep neural networks to model patterns",
];
let signatures: [Vec<u8>; 2] = [signature0, signature1];

for i in 0..documents.len() {
    client
        .insert(
            InsertRequest::builder()
                .collection_name("minhash_demo")
                .row(json!({
                    "doc_id": i,
                    "minhash_signature": signatures[i],
                    "token_set": token_sets[i],
                    "document": documents[i],
                }))
                .build()?,
        )
        .await?;
}
```

</TabItem>

<TabItem value='c++'>

```cpp
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
std::vector<std::vector<uint8_t>> signatures = {signature0, signature1};

milvus::EntityRows data = {
    {{"doc_id", 0}, {"minhash_signature", signatures[0]},
     {"token_set", "automatically learning data machine algorithms process"},
     {"document", "machine learning algorithms process data automatically"}},
    {{"doc_id", 1}, {"minhash_signature", signatures[1]},
     {"token_set", "learning uses deep neural networks to model patterns"},
     {"document", "deep learning uses neural networks to model patterns"}},
};

milvus::InsertResponse response;
auto status = client->Insert(milvus::InsertRequest()
                                .WithCollectionName("minhash_demo")
                                .WithRowsData(std::move(data)),
                             response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
const documents = [
  'machine learning algorithms process data automatically',
  'deep learning uses neural networks to model patterns',
];
const tokenSets = [
  'automatically learning data machine algorithms process',
  'learning uses deep neural networks to model patterns',
];
const signatures = [signature0, signature1]; // Buffer(2048) each

const rows = documents.map((doc, i) => ({
  doc_id: i,
  minhash_signature: signatures[i],
  token_set: tokenSets[i],
  document: doc,
}));

await client.insert({
  collection_name: 'minhash_demo',
  data: rows,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
// MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch.
// `signatures[i]` corresponds to `documents[i]`.
string[] documents =
{
    "machine learning algorithms process data automatically",
    "deep learning uses neural networks to model patterns"
};
string[] tokenSets =
{
    "automatically learning data machine algorithms process",
    "learning uses deep neural networks to model patterns"
};
ReadOnlyMemory<byte>[] signatures = { signature0, signature1 }; // 2048 bytes each

await client.InsertAsync(new InsertReq
{
    CollectionName = "minhash_demo",
    ColumnsData =
    [
        FieldData.Create("doc_id", new long[] { 0, 1 }),
        new BinaryVectorFieldData("minhash_signature", signatures),
        FieldData.Create("token_set", tokenSets),
        FieldData.Create("document", documents)
    ]
});
```

</TabItem>

<TabItem value='bash'>

```bash
# MinHash signatures (2048 bytes each) generated externally, e.g. via datasketch,
# and base64-encoded for the REST insert.
SIGNATURE_0="<base64 of the 2048-byte MinHash signature>"
SIGNATURE_1="<base64 of the 2048-byte MinHash signature>"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
--data "{
    \"collectionName\": \"minhash_demo\",
    \"data\": [
        {
            \"doc_id\": 0,
            \"minhash_signature\": \"${SIGNATURE_0}\",
            \"token_set\": \"automatically learning data machine algorithms process\",
            \"document\": \"machine learning algorithms process data automatically\"
        },
        {
            \"doc_id\": 1,
            \"minhash_signature\": \"${SIGNATURE_1}\",
            \"token_set\": \"learning uses deep neural networks to model patterns\",
            \"document\": \"deep learning uses neural networks to model patterns\"
        }
    ]
}"
```

</TabItem>

</Tabs>

### 類似検索を実行する\{#perform-similarity-search}

Zilliz Cloud は、MinHash LSH を使用した 2つの類似検索モードをサポートしています：

- **近似検索** — MinHash シグネチャと LSH のみを使用し、高速ですが確率的な結果を得ます。

- **絞り込み検索** — 元のトークンセットを使用して Jaccard 類似度を再計算し、精度を向上させます。

#### 5.1 クエリを準備する\{#51-prepare-the-query}

類似検索を実行するには、クエリドキュメントの MinHash シグネチャを生成します。このシグネチャは、データ挿入時に使用したものと同じ次元とエンコード形式に一致する必要があります。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
query_text = "deep learning uses neural networks to model patterns"
query_sig = generate_minhash_signature(query_text)
```

</TabItem>

<TabItem value='java'>

```java
String queryText = "deep learning uses neural networks to model patterns";
// MinHash signature of the query text, generated externally (e.g., via datasketch).
byte[] querySignature = querySignatureBytes;
```

</TabItem>

<TabItem value='go'>

```go
queryText := "deep learning uses neural networks to model patterns"
// MinHash signature of the query text, generated externally (e.g., via datasketch).
querySignature := querySignatureBytes
```

</TabItem>

<TabItem value='rust'>

```rust
let query_text = "deep learning uses neural networks to model patterns";
// MinHash signature of the query text, generated externally (e.g., via datasketch).
let query_signature: Vec<u8> = query_signature_bytes;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string query_text = "deep learning uses neural networks to model patterns";
// MinHash signature of the query text, generated externally (e.g., via datasketch).
std::vector<uint8_t> query_signature = query_signature_bytes;
```

</TabItem>

<TabItem value='javascript'>

```javascript
const queryText = 'deep learning uses neural networks to model patterns';
// MinHash signature of the query text, generated externally (e.g., via datasketch).
const querySignature = querySignatureBytes; // Buffer(2048)
```

</TabItem>

<TabItem value='csharp'>

```csharp
string queryText = "deep learning uses neural networks to model patterns";
// MinHash signature of the query text, generated externally (e.g., via datasketch).
byte[] querySignature = querySignatureBytes; // 2048 bytes
```

</TabItem>

<TabItem value='bash'>

```bash
# MinHash signature of the query text, generated externally (e.g., via datasketch),
# and base64-encoded for the REST search request.
QUERY_SIGNATURE="<base64 of the query MinHash signature>"

# Load the collection before searching (REST does not auto-load).
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/load" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--data '{"collectionName": "minhash_demo"}'
```

</TabItem>

</Tabs>

#### 5.2 近似検索（LSH のみ）\{#52-approximate-search-lsh-only}

この方法は高速でスケーラブルですが、近い一致を見逃したり、誤検出を含んだりする可能性があります：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
search_params={
    "metric_type": "MHJACCARD",
    "params": {}
}
# highlight-end

approx_results = client.search(
    collection_name="minhash_demo",
    data=[query_sig],
    anns_field="minhash_signature",
    # highlight-next-line
    search_params=search_params,
    limit=3,
    output_fields=["doc_id", "document"],
    consistency_level="Strong"
)

for i, hit in enumerate(approx_results[0]):
    sim = hit['distance']
    print(f"{i+1}. Similarity: {sim:.3f} | {hit['entity']['document']}")
```

</TabItem>

<TabItem value='java'>

```java
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
SearchResp approxResp = client.search(SearchReq.builder()
        .collectionName("minhash_demo")
        .annsField("minhash_signature")
        .data(Collections.singletonList(new BinaryVec(querySignature)))
        .metricType(IndexParam.MetricType.MHJACCARD)
        .searchParams(Collections.emptyMap())
        .limit(3)
        .outputFields(Arrays.asList("doc_id", "document"))
        .build());

for (SearchResp.SearchResult hit : approxResp.getSearchResults().get(0)) {
    double sim = hit.getScore();
    System.out.printf("Similarity: %.3f | %s%n", sim, hit.getEntity().get("document"));
}
```

</TabItem>

<TabItem value='go'>

```go
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
resultSets, err := client.Search(ctx, milvusclient.NewSearchOption("minhash_demo", 3, []entity.Vector{entity.BinaryVector(querySignature)}).
    WithANNSField("minhash_signature").
    WithAnnParam(index.NewMinHashLSHAnnParam()).
    WithOutputFields("doc_id", "document"))
if err != nil {
    log.Fatal(err)
}
for _, resultSet := range resultSets {
    docCol := resultSet.GetColumn("document")
    for i := 0; i < resultSet.ResultCount; i++ {
        doc, _ := docCol.GetAsString(i)
        log.Printf("Similarity: %.3f | %s", resultSet.Scores[i], doc)
    }
}
```

</TabItem>

<TabItem value='rust'>

```rust
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
let response = client
    .search(
        SearchRequest::builder()
            .collection_name("minhash_demo")
            .vector_field("minhash_signature")
            .vectors(SearchVectors::Binary(vec![query_signature]))
            .metric_type(MetricType::MhJaccard)
            .limit(3)
            .output_fields(["doc_id", "document"])
            .build()?,
    )
    .await?;

for result in response.results() {
    for row in result.rows()? {
        let entity = row.to_entity_row()?;
        let sim = entity.get("distance").unwrap_or_default();
        println!("{:?}", entity);
    }
}
```

</TabItem>

<TabItem value='c++'>

```cpp
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
auto request = milvus::SearchRequest()
                    .WithCollectionName("minhash_demo")
                    .WithAnnsField("minhash_signature")
                    .WithMetricType(milvus::MetricType::MHJACCARD)
                    .WithLimit(3)
                    .AddOutputField("doc_id")
                    .AddOutputField("document")
                    .AddBinaryVector(query_signature);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto search_results = response.Results();
for (auto& result : search_results.Results()) {
    milvus::EntityRows rows;
    status = result.OutputRows(rows);
    for (const auto& row : rows) {
        std::cout << row << std::endl;
    }
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
const approx_results = await client.search({
  collection_name: 'minhash_demo',
  data: [querySignature],
  anns_field: 'minhash_signature',
  metric_type: 'MHJACCARD',
  params: {},
  limit: 3,
  output_fields: ['doc_id', 'document'],
  consistency_level: 'Strong',
});
for (const hit of approx_results.results) {
  const sim = hit.score;
  console.log(`Similarity: ${sim.toFixed(3)} | ${hit.document}`);
}
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Approximate search (LSH-only): uses only MinHash signatures and LSH.
SearchResp resp = await client.SearchAsync(new SearchReq
{
    CollectionName = "minhash_demo",
    VectorFieldName = "minhash_signature",
    BinaryVectors = [querySignature],
    MetricType = MetricType.MhJaccard,
    Limit = 3,
    Parameters = new SearchParameters
    {
        OutputFields = { "doc_id", "document" }
    }
});

for (int i = 0; i < resp.Scores.Count; i++)
{
    Console.WriteLine($"{i + 1}. Similarity: {resp.Scores[i]:F3}");
}
```

</TabItem>

<TabItem value='bash'>

```bash
# Approximate search (LSH-only): uses only MinHash signatures and LSH.
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
--data "{
    \"collectionName\": \"minhash_demo\",
    \"data\": [\"${QUERY_SIGNATURE}\"],
    \"annsField\": \"minhash_signature\",
    \"metricType\": \"MHJACCARD\",
    \"limit\": 3,
    \"outputFields\": [\"doc_id\", \"document\"]
}"
```

</TabItem>

</Tabs>

#### 5.3 絞り込み検索（精度重視の場合に推奨）\{#53-refined-search-recommended-for-accuracy}

これにより、Zilliz Cloud に保存された元のトークンセットを使用して、正確な Jaccard 比較を実行できます。わずかに遅くなりますが、品質が重要なタスクに推奨されます：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# highlight-start
search_params = {
    "metric_type": "MHJACCARD",
    "params": {
        "mh_search_with_jaccard": True,  # Enable real Jaccard computation
        "refine_k": 5                    # Refine top 5 candidates
    }
}
# highlight-end

refined_results = client.search(
    collection_name="minhash_demo",
    data=[query_sig],
    anns_field="minhash_signature",
    # highlight-next-line
    search_params=search_params,
    limit=3,
    output_fields=["doc_id", "document"],
    consistency_level="Strong"
)

for i, hit in enumerate(refined_results[0]):
    sim = hit['distance']
    print(f"{i+1}. Similarity: {sim:.3f} | {hit['entity']['document']}")
```

</TabItem>

<TabItem value='java'>

```java
// Refined search: re-computes the exact Jaccard similarity on the candidates.
SearchResp refinedResp = client.search(SearchReq.builder()
        .collectionName("minhash_demo")
        .annsField("minhash_signature")
        .data(Collections.singletonList(new BinaryVec(querySignature)))
        .metricType(IndexParam.MetricType.MHJACCARD)
        .searchParams(new java.util.HashMap<String, Object>() {{
            put("mh_search_with_jaccard", true);
            put("refine_k", 5);
        }})
        .limit(3)
        .outputFields(Arrays.asList("doc_id", "document"))
        .build());

for (SearchResp.SearchResult hit : refinedResp.getSearchResults().get(0)) {
    double sim = hit.getScore();
    System.out.printf("Similarity: %.3f | %s%n", sim, hit.getEntity().get("document"));
}
```

</TabItem>

<TabItem value='go'>

```go
// Refined search: re-computes the exact Jaccard similarity on the candidates.
resultSets, err := client.Search(ctx, milvusclient.NewSearchOption("minhash_demo", 3, []entity.Vector{entity.BinaryVector(querySignature)}).
    WithANNSField("minhash_signature").
    WithSearchParam("params", `{"mh_search_with_jaccard":true,"refine_k":5}`).
    WithOutputFields("doc_id", "document"))
if err != nil {
    log.Fatal(err)
}
for _, resultSet := range resultSets {
    docCol := resultSet.GetColumn("document")
    for i := 0; i < resultSet.ResultCount; i++ {
        doc, _ := docCol.GetAsString(i)
        log.Printf("Similarity: %.3f | %s", resultSet.Scores[i], doc)
    }
}
```

</TabItem>

<TabItem value='rust'>

```rust
// Refined search: re-computes the exact Jaccard similarity on the candidates.
// The JSON search params are passed under the "params" key (mirrors the Go SDK).
let mut extra_params = std::collections::HashMap::new();
extra_params.insert("params".to_string(), r#"{"mh_search_with_jaccard":true,"refine_k":5}"#.to_string());

let response = client
    .search(
        SearchRequest::builder()
            .collection_name("minhash_demo")
            .vector_field("minhash_signature")
            .vectors(SearchVectors::Binary(vec![query_signature]))
            .metric_type(MetricType::MhJaccard)
            .limit(3)
            .output_fields(["doc_id", "document"])
            .extra_params(extra_params)
            .build()?,
    )
    .await?;

for result in response.results() {
    for row in result.rows()? {
        let entity = row.to_entity_row()?;
        println!("{:?}", entity);
    }
}
```

</TabItem>

<TabItem value='c++'>

```cpp
// Refined search: re-computes the exact Jaccard similarity on the candidates.
auto request = milvus::SearchRequest()
                    .WithCollectionName("minhash_demo")
                    .WithAnnsField("minhash_signature")
                    .WithMetricType(milvus::MetricType::MHJACCARD)
                    .WithExtraParams({{"mh_search_with_jaccard", "true"}, {"refine_k", "5"}})
                    .WithLimit(3)
                    .AddOutputField("doc_id")
                    .AddOutputField("document")
                    .AddBinaryVector(query_signature);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto search_results = response.Results();
for (auto& result : search_results.Results()) {
    milvus::EntityRows rows;
    status = result.OutputRows(rows);
    for (const auto& row : rows) {
        std::cout << row << std::endl;
    }
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Refined search: re-computes the exact Jaccard similarity on the candidates.
const refined_results = await client.search({
  collection_name: 'minhash_demo',
  data: [querySignature],
  anns_field: 'minhash_signature',
  metric_type: 'MHJACCARD',
  params: {
    mh_search_with_jaccard: true,
    refine_k: 5,
  },
  limit: 3,
  output_fields: ['doc_id', 'document'],
  consistency_level: 'Strong',
});
for (const hit of refined_results.results) {
  const sim = hit.score;
  console.log(`Similarity: ${sim.toFixed(3)} | ${hit.document}`);
}
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Refined search: re-computes the exact Jaccard similarity on the candidates.
// The JSON search params are passed under the "params" key (mirrors the Go SDK).
var searchParams = new SearchParameters
{
    OutputFields = { "doc_id", "document" }
};
searchParams.ExtraParameters["params"] = "{\"mh_search_with_jaccard\":true,\"refine_k\":5}";

SearchResp resp = await client.SearchAsync(new SearchReq
{
    CollectionName = "minhash_demo",
    BinaryVectors = [querySignature],
    VectorFieldName = "minhash_signature",
    MetricType = MetricType.MhJaccard,
    Limit = 3,
    Parameters = searchParams
});

for (int i = 0; i < resp.Scores.Count; i++)
{
    Console.WriteLine($"{i + 1}. Similarity: {resp.Scores[i]:F3}");
}
```

</TabItem>

<TabItem value='bash'>

```bash
# The REST API accepts only numeric values in search `params`, so the boolean
# `mh_search_with_jaccard` cannot be expressed. Use the approximate LSH search
# (refined Jaccard search is available via the SDKs).
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
--data "{
    \"collectionName\": \"minhash_demo\",
    \"data\": [\"${QUERY_SIGNATURE}\"],
    \"annsField\": \"minhash_signature\",
    \"metricType\": \"MHJACCARD\",
    \"limit\": 3,
    \"outputFields\": [\"doc_id\", \"document\"]
}"
```

</TabItem>

</Tabs>

## インデックスパラメーター\{#index-params}

このセクションでは、インデックスの構築とインデックスの検索に使用するパラメーターの概要を説明します。

### インデックス構築パラメーター\{#index-building-params}

次の表に、[インデックスを構築する](./minhash-lsh#build-index-parameters-and-create-collection) ときに `params` で設定できるパラメーターを示します。

<NextChannel action="exclude">

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>説明</p></th>
     <th><p>値の範囲</p></th>
     <th><p>チューニングの推奨事項</p></th>
   </tr>
   <tr>
     <td><p><code>mh_element_bit_width</code></p></td>
     <td><p>MinHash シグネチャ内の各ハッシュ値のビット幅です。8 で割り切れる必要があります。</p></td>
     <td><p>8, 16, 32, 64</p></td>
     <td><p>パフォーマンスと精度のバランスを取るには <code>32</code> を使用します。大規模なデータセットでより高い精度を得るには <code>64</code> を使用します。許容できる精度低下と引き換えにメモリを節約するには <code>16</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_band</code></p></td>
     <td><p>LSH 用に MinHash シグネチャを分割するバンド数です。再現率とパフォーマンスのトレードオフを制御します。</p></td>
     <td><p>[1, <em>signature_length</em>]</p></td>
     <td><p>128 次元のシグネチャの場合は、32 バンドから開始します (4 values/band). 再現率を高めるには 64 に増やし、パフォーマンスを向上させるには 16 に減らします。シグネチャ長を均等に分割できる必要があります。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_code_in_mem</code></p></td>
     <td><p>LSH ハッシュコードを匿名メモリに格納するか（<code>true</code>）、メモリマッピングを使用するか（<code>false</code>）を指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>大規模なデータセット（100 万セット超）でメモリ使用量を削減するには <code>false</code> を使用します。最大の検索速度を必要とする小規模なデータセットには <code>true</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>with_raw_data</code></p></td>
     <td><p>絞り込み用に、元の MinHash シグネチャを LSH コードとともに格納するかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>高い精度が必要で、ストレージコストを許容できる場合は <code>true</code> を使用します。わずかな精度低下を許容してストレージのオーバーヘッドを最小限に抑えるには <code>false</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_bloom_false_positive_prob</code></p></td>
     <td><p>LSH バケットの最適化で使用されるブルームフィルターの偽陽性確率です。</p></td>
     <td><p>[0.001, 0.1]</p></td>
     <td><p>メモリ使用量と精度のバランスを取るには <code>0.01</code> を使用します。値を小さくする（<code>0.001</code>）と偽陽性は減少しますが、メモリ使用量が増加します。値を大きくする（<code>0.05</code>）とメモリを節約できますが、精度が低下する可能性があります。</p></td>
   </tr>
</table>

</NextChannel>

<NextChannel action="include">

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>説明</p></th>
     <th><p>値の範囲</p></th>
     <th><p>チューニングの推奨事項</p></th>
   </tr>
   <tr>
     <td><p><code>mh_element_bit_width</code></p></td>
     <td><p>MinHash シグネチャ内の各ハッシュ値のビット幅です。8 で割り切れる必要があります。</p></td>
     <td><p>8, 16, 32, 64</p></td>
     <td><p>パフォーマンスと精度のバランスを取るには <code>32</code> を使用します。大規模なデータセットでより高い精度を得るには <code>64</code> を使用します。許容できる精度低下と引き換えにメモリを節約するには <code>16</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_band</code></p></td>
     <td><p>LSH 用に MinHash シグネチャを分割するバンド数です。再現率とパフォーマンスのトレードオフを制御します。</p></td>
     <td><p>[1, <em>signature_length</em>]</p></td>
     <td><p>128 次元のシグネチャの場合は、32 バンドから開始します (4 values/band). 再現率を高めるには 64 に増やし、パフォーマンスを向上させるには 16 に減らします。シグネチャ長を均等に分割できる必要があります。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_code_in_mem</code></p></td>
     <td><p>LSH ハッシュコードを匿名メモリに格納するか（<code>true</code>）、メモリマッピングを使用するか（<code>false</code>）を指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>大規模なデータセット（100 万セット超）でメモリ使用量を削減するには <code>false</code> を使用します。最大の検索速度を必要とする小規模なデータセットには <code>true</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_shared_bloom_filter</code></p></td>
     <td><p>すべての LSH バンドでバンドごとに 1 つのブルームフィルターを使用する（<code>false</code>）代わりに、単一のブルームフィルターを共有するか（<code>true</code>）を指定します。1 つのフィルターを共有すると、ブルームフィルターが使用するメモリがバンド数に比例して削減されます。インデックスのロード時に有効になります。</p></td>
     <td><p>true, false</p><p><strong>デフォルト値</strong>：<code>false</code></p></td>
     <td><p>バンド数が多い大規模なデータセットでブルームフィルターが使用するメモリを削減するには、<code>true</code> に設定します。小規模なデータセットでルックアップのオーバーヘッドを抑えるには、デフォルトの <code>false</code> のままにします。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_aligned_block_size</code></p></td>
     <td><p>インデックスファイルを書き込む際に LSH バンドデータを編成するために使用するブロックサイズ（バイト単位）です。インデックスのディスク上のデータ形式を決定します。</p></td>
     <td><p>[4096, <em>int_max</em>]</p><p><strong>デフォルト値</strong>：<code>4096</code></p></td>
     <td><p>デフォルトの <code>4096</code> のままにします。この値では、インデックスファイルが 4 KB のストレージページサイズに整列されます。値を大きくすると、部分ページ読み取りを減らせる場合がありますが、その代わりにインデックスファイルが大きくなります。</p></td>
   </tr>
   <tr>
     <td><p><code>with_raw_data</code></p></td>
     <td><p>絞り込み用に、元の MinHash シグネチャを LSH コードとともに格納するかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>高い精度が必要で、ストレージコストを許容できる場合は <code>true</code> を使用します。わずかな精度低下を許容してストレージのオーバーヘッドを最小限に抑えるには <code>false</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_bloom_false_positive_prob</code></p></td>
     <td><p>LSH バケットの最適化で使用されるブルームフィルターの偽陽性確率です。</p></td>
     <td><p>[0.0, 1.0]</p><p><strong>デフォルト値</strong>：<code>0.01</code></p></td>
     <td><p>メモリ使用量と精度のバランスを取るには <code>0.01</code> を使用します。値を小さくする（<code>0.001</code>）と偽陽性は減少しますが、メモリ使用量が増加します。値を大きくする（<code>0.05</code>）とメモリを節約できますが、精度が低下する可能性があります。</p></td>
   </tr>
</table>

</NextChannel>

### インデックス固有の検索パラメーター\{#index-specific-search-params}

次の表に、[インデックスを検索する](./minhash-lsh#perform-similarity-search) ときに `search_params.params` で設定できるパラメーターを示します。

<NextChannel action="exclude">

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>説明</p></th>
     <th><p>値の範囲</p></th>
     <th><p>チューニングの推奨事項</p></th>
   </tr>
   <tr>
     <td><p><code>mh_search_with_jaccard</code></p></td>
     <td><p>絞り込みのために候補結果に対して正確な Jaccard 類似度計算を実行するかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>高い精度を必要とするアプリケーション（重複排除など）には <code>true</code> を使用します。わずかな精度低下を許容できる場合は、より高速な近似検索のために <code>false</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>refine_k</code></p></td>
     <td><p>Jaccard 絞り込みの前に取得する候補の数です。<code>mh_search_with_jaccard</code> が <code>true</code> の場合にのみ有効です。</p></td>
     <td><p>[<em>top_k</em>, <em>top_k &ast; 10</em>]</p></td>
     <td><p>再現率とパフォーマンスのバランスを良好に保つには、目的の <em>top_k</em> の 2〜5 倍に設定します。値を大きくすると再現率は向上しますが、計算コストが増加します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_batch_search</code></p></td>
     <td><p>複数の同時クエリに対してバッチ最適化を有効にするかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>複数のクエリを同時に検索してスループットを向上させる場合は <code>true</code> を使用します。単一クエリのシナリオでは、メモリのオーバーヘッドを削減するために <code>false</code> を使用します。</p></td>
   </tr>
</table>

</NextChannel>

<NextChannel action="include">

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>説明</p></th>
     <th><p>値の範囲</p></th>
     <th><p>チューニングの推奨事項</p></th>
   </tr>
   <tr>
     <td><p><code>mh_search_with_jaccard</code></p></td>
     <td><p>絞り込みのために候補結果に対して正確な Jaccard 類似度計算を実行するかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>高い精度を必要とするアプリケーション（重複排除など）には <code>true</code> を使用します。わずかな精度低下を許容できる場合は、より高速な近似検索のために <code>false</code> を使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>refine_k</code></p></td>
     <td><p>Jaccard 絞り込みの前に取得する候補の数です。<code>mh_search_with_jaccard</code> が <code>true</code> の場合にのみ有効です。</p></td>
     <td><p>[1, <em>int_max</em>]</p><p><strong>デフォルト値</strong>：<code>1</code></p></td>
     <td><p>再現率とパフォーマンスのバランスを良好に保つには、目的の <em>top_k</em> の 2〜5 倍に設定します。値を大きくすると再現率は向上しますが、計算コストが増加します。</p></td>
   </tr>
   <tr>
     <td><p><code>mh_lsh_batch_search</code></p></td>
     <td><p>複数の同時クエリに対してバッチ最適化を有効にするかどうかを指定します。</p></td>
     <td><p>true, false</p></td>
     <td><p>複数のクエリを同時に検索してスループットを向上させる場合は <code>true</code> を使用します。単一クエリのシナリオでは、メモリのオーバーヘッドを削減するために <code>false</code> を使用します。</p></td>
   </tr>
</table>

</NextChannel>
