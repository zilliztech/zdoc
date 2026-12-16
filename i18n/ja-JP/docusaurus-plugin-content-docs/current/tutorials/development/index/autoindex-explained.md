---
title: "AUTOINDEX の解説 | Cloud"
slug: /autoindex-explained
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、さまざまな構成で動作するクラスターが提供されています。これらのクラスターでインデックスを構築するには、それぞれ異なるアプローチが必要です。インデックスパラメーターの調整や微調整に手間をかけずに済むように、AUTOINDEX が役立ちます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-autoindex-explained
sidebar_label: "AUTOINDEX"
sidebar_position: 28
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/autoindex-explained/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# AUTOINDEX の解説

Zilliz Cloud では、さまざまな構成で動作するクラスターが提供されています。これらのクラスターでインデックスを構築するには、それぞれ異なるアプローチが必要です。インデックスパラメーターの調整や微調整に手間をかけずに済むように、**AUTOINDEX** が役立ちます。

**AUTOINDEX** は、Zilliz Cloud で利用できる独自のインデックスタイプであり、より優れた検索パフォーマンスを実現するのに役立ちます。Zilliz Cloud のコレクションでベクトルフィールドまたはスカラーフィールドにインデックスを作成する場合、**AUTOINDEX** が適用されます。

## 機能と利点\{#features-and-benefits}

ベクトルフィールドの場合、**AUTOINDEX** はオープンソースの Milvus と比較して大幅なパフォーマンス上の利点を提供し、特定のデータセットでは最大 3 倍の QPS を実現します。AUTOINDEX を使用すると、Zilliz Cloud のクラスターがサポートするすべてのフィールドタイプ（[密ベクトル](./use-dense-vector)、[バイナリーベクトル](./use-binary-vector)、[バイナリーベクトル](./use-binary-vector) など）にインデックスを作成できます。

スカラーフィールドの場合、**AUTOINDEX** はフィールドタイプと最も適切なスカラーインデックスタイプとの間の効率的なマッピングを提供します。

| フィールドタイプ | AUTOINDEX が解決するインデックスタイプ | 説明 |
| --- | --- | --- |
| `VARCHAR` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | 文字列データ型です。詳細については、[文字列フィールド](./use-string-field) を参照してください。 |
| `INT8`, `INT16`, `INT32`, `INT64` | **BITMAP** (C < 100) / **STL_SORT** (C ≥ 100) | 整数です。詳細については、[ブール値と数値](./use-number-field) を参照してください。 |
| `FLOAT`, `DOUBLE` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | 浮動小数点数です。詳細については、[ブール値と数値](./use-number-field) を参照してください。 |
| `BOOL` | **BITMAP** | ブール値です。詳細については、[ブール値と数値](./use-number-field) を参照してください。 |
| `ARRAY` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | スカラー値の同種配列です。詳細については、[配列フィールド](./use-array-fields) を参照してください。 |
| `GEOMETRY` | **RTREE** | 空間情報を格納する幾何学データです。詳細については、[ジオメトリフィールド](./use-geometry-field) を参照してください。 |
| `TIMESTAMPTZ` | **STL_SORT** | タイムゾーンを認識する ISO 8601 入力です。タイムゾーン間で一貫したフィルタリングと並べ替えを行うために UTC で格納されます。詳細については、[TIMESTAMPTZ フィールド](./use-timestamptz-field) を参照してください。 |

<Admonition type="info" title="Notes">

カーディナリティ（上の表の C）は、コレクション全体におけるフィールド内の一意な値の数を表します。たとえば、float フィールドのカーディナリティは、そのフィールド内の異なる float 値の数です。

配列フィールドの場合、カーディナリティは、セグメント内のすべての配列にわたる**異なる要素値**の数です。たとえば、次のようになります。

```plaintext
[1, 2, 3]
[2, 3, 4]
[1, 4, 5]
```

異なる要素値は `{1, 2, 3, 4, 5}` → カーディナリティ = **5** です。すべての配列からすべての要素をフラット化してから一意な値を数えます。異なる配列の数や配列の長さを数えるわけではありません。

</Admonition>

**AUTOINDEX** は、以下の点で高いパフォーマンスを実現します。

- Single Instruction, Multiple Data（SIMD）を活用してクエリとストレージを高速化し、マシンのパフォーマンスを最大限に引き出します。

- データのグラフ化とクロッピングの戦略を最適化し、検索時にアクセスするデータポイントの数を減らします。

- 動的な量子化戦略を実装して、距離計算のコストを削減します。

### コスト効率\{#cost-efficiency}

**AUTOINDEX** は、純粋なインメモリモード、ハイブリッドディスクモード、メモリマップド（MMAP）モードをサポートし、容量とパフォーマンスに関するユーザーのさまざまなニーズに対応します。インメモリモードでは、**AUTOINDEX** は動的な量子化を使用してメモリ使用量を大幅に削減します。ハイブリッドディスクモードでは、**AUTOINDEX** はデータを動的にキャッシュし、アルゴリズムを使用して I/O 操作を最小限に抑え、高いパフォーマンスを維持します。

### 自律的なチューニング\{#autonomous-tuning}

近似最近傍（ANN）アルゴリズムでは、再現率とパフォーマンスの間でトレードオフが必要です。クエリパラメーターは結果に大きな影響を与えます。クエリパラメーターのサイズが小さすぎると、再現率が極端に低くなり、ビジネス要件を満たせない可能性があります。反対に、クエリパラメーターのサイズが大きすぎると、パフォーマンスが大幅に低下します。

クエリパラメーターの選択には多くのドメイン固有の知識が必要であり、ユーザーの学習曲線が大幅に増大します。この問題に対処するため、**AUTOINDEX** はクエリパラメーターの選択を容易にするインテリジェントなアルゴリズムを開発しました。インデックス構築中にユーザーのデータセットの分布を分析することで、**AUTOINDEX** はクエリパラメーターの推奨に機械学習モデルを活用し、再現率とパフォーマンスの間のトレードオフを実現します。これにより、ユーザーはクエリパラメーターを手動で設定する必要がなくなります。

<Admonition type="info" title="Notes">

Milvus のコードベースを Zilliz Cloud に移行する場合、使用するインデックスタイプを手動で変更する必要はありません。Zilliz Cloud はインデックス作成時に AUTOINDEX を自動的に適用します。

</Admonition>

## インデックスの構築と検索の設定\{#index-building-and-search-settings}

インデックスを構築するプロセスでは、結果をより迅速に取得できるように、コレクション内のエンティティを特定の順序で並べ替えます。

Zilliz Cloud で浮動ベクトルにインデックスを作成するのは難しくありません。インデックスタイプを **`AUTOINDEX`** に設定し、メトリックタイプを選択するだけで、Zilliz Cloud がインデックス構築プロセスと検索プロセスに最適な構成を決定します。メトリックタイプは、ベクトル間の距離の測定方法を決定するものであり、考慮する必要がある唯一の項目です。

Milvus と Zilliz Cloud のインデックス構築設定の違いを以下に示します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# For index-building
# On Milvus
index_params = {
    # Another option is IP.
    "metric_type": "L2",
    # There are six more options available there.
    "index_type": "IVF_FLAT",
    # This varies with the specified index type.
    "params": {
        # This is the parameter required for IVF_FLAT to work.
        "nlist": 1024
    }
}

# On Zilliz Cloud
index_params = {
    # Always set this to AUTOINDEX
    "index_type": "AUTOINDEX",
    # This is the only parameter you should think about.
    "metric_type": "L2"
}
```

</TabItem>

<TabItem value='java'>

```java
import java.util.HashMap;
import java.util.Map;

// On Milvus
Map<String, Object> indexParams = new HashMap<>();
indexParams.put("metric_type", "L2");
indexParams.put("index_type", "IVF_FLAT");
Map<String, Object> milvusParams = new HashMap<>();
milvusParams.put("nlist", 1024);
indexParams.put("params", milvusParams);

// On Zilliz Cloud
Map<String, Object> cloudIndexParams = new HashMap<>();
cloudIndexParams.put("index_type", "AUTOINDEX");
cloudIndexParams.put("metric_type", "L2");
```

</TabItem>

<TabItem value='go'>

```go
// On Milvus
indexParams := map[string]any{
    "metric_type": "L2",
    "index_type":  "IVF_FLAT",
    "params":      map[string]any{"nlist": 1024},
}

// On Zilliz Cloud
indexParams = map[string]any{
    "index_type": "AUTOINDEX",
    "metric_type": "L2",
}
```

</TabItem>

<TabItem value='rust'>

```rust
use serde_json::json;

// On Milvus
let index_params = json!({
    "metric_type": "L2",
    "index_type": "IVF_FLAT",
    "params": { "nlist": 1024 }
});

// On Zilliz Cloud
let cloud_index_params = json!({
    "index_type": "AUTOINDEX",
    "metric_type": "L2"
});
```

</TabItem>

<TabItem value='c++'>

```c++
// On Milvus
nlohmann::json index_params = {
    {"metric_type", "L2"},
    {"index_type", "IVF_FLAT"},
    {"params", {{"nlist", 1024}}}
};

// On Zilliz Cloud
nlohmann::json cloud_index_params = {
    {"index_type", "AUTOINDEX"},
    {"metric_type", "L2"}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
// On Milvus
const indexParams = {
  metric_type: 'L2',
  index_type: 'IVF_FLAT',
  params: { nlist: 1024 },
};

// On Zilliz Cloud
const cloudIndexParams = {
  index_type: 'AUTOINDEX',
  metric_type: 'L2',
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// On Milvus
Dictionary<string, object> indexParams = new()
{
    ["metric_type"] = "L2",
    ["index_type"] = "IVF_FLAT",
    ["params"] = new Dictionary<string, object> { ["nlist"] = 1024 }
};

// On Zilliz Cloud
Dictionary<string, object> cloudIndexParams = new()
{
    ["index_type"] = "AUTOINDEX",
    ["metric_type"] = "L2"
};
```

</TabItem>

<TabItem value='bash'>

```bash
# On Milvus
index_params='{
  "metric_type": "L2",
  "index_type": "IVF_FLAT",
  "params": { "nlist": 1024 }
}'

# On Zilliz Cloud
cloud_index_params='{
  "index_type": "AUTOINDEX",
  "metric_type": "L2"
}'
```

</TabItem>
</Tabs>

検索パラメーター設定の違いは以下の通りです。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# For searches
# On Milvus
search_params = {
    # Applicable tuning parameters vary with the index type
    "params": {
        "nprobe": 10
    }
}

# On Zilliz Cloud
search_params = {
    # highlight-next-line
    "params": {
        "level": 1 # The default value applies when left unspecified
    }
}
```

</TabItem>

<TabItem value='java'>

```java
// On Milvus
Map<String, Object> searchParams = new HashMap<>();
Map<String, Object> milvusParams = new HashMap<>();
milvusParams.put("nprobe", 10);
searchParams.put("params", milvusParams);

// On Zilliz Cloud
Map<String, Object> cloudSearchParams = new HashMap<>();
Map<String, Object> levelParams = new HashMap<>();
levelParams.put("level", 1); // The default value applies when left unspecified
cloudSearchParams.put("params", levelParams);
```

</TabItem>

<TabItem value='go'>

```go
// On Milvus
searchParams := map[string]any{
    "params": map[string]any{"nprobe": 10},
}

// On Zilliz Cloud
searchParams = map[string]any{
    "params": map[string]any{"level": 1}, // The default value applies when left unspecified
}
```

</TabItem>

<TabItem value='rust'>

```rust
// On Milvus
let search_params = json!({
    "params": { "nprobe": 10 }
});

// On Zilliz Cloud
let cloud_search_params = json!({
    "params": { "level": 1 } // The default value applies when left unspecified
});
```

</TabItem>

<TabItem value='c++'>

```c++
// On Milvus
nlohmann::json search_params = {
    {"params", {{"nprobe", 10}}}
};

// On Zilliz Cloud
nlohmann::json cloud_search_params = {
    {"params", {{"level", 1}}} // The default value applies when left unspecified
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
// On Milvus
const searchParams = {
  params: { nprobe: 10 },
};

// On Zilliz Cloud
const cloudSearchParams = {
  params: { level: 1 }, // The default value applies when left unspecified
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// On Milvus
Dictionary<string, object> searchParams = new()
{
    ["params"] = new Dictionary<string, object> { ["nprobe"] = 10 }
};

// On Zilliz Cloud
Dictionary<string, object> cloudSearchParams = new()
{
    ["params"] = new Dictionary<string, object> { ["level"] = 1 } // The default value applies when left unspecified
};
```

</TabItem>

<TabItem value='bash'>

```bash
# On Milvus
search_params='{
  "params": { "nprobe": 10 }
}'

# On Zilliz Cloud
cloud_search_params='{
  "params": { "level": 1 }
}'
```

</TabItem>
</Tabs>

### `level` パラメーターについて\{#about-the-level-parameter}

検索パフォーマンスをチューニングするには、インデックスタイプに応じて異なるパラメーターセットを調整する必要があります。たとえば、HNSW を使用する場合に調整すべきパラメーターは `ef` であり、IVF を使用する場合に調整するパラメーターは `nprobe` です。最適な再現率と検索パフォーマンスのバランスを実現するには、使用するインデックスのタイプに固有のこれらのパラメーターを微調整する必要があります。

Zilliz Cloud では、検索パラメーターのチューニングを簡素化するために統一されたパラメーター `level` を使用しており、前述のような複雑なパラメーターセットを扱う必要はありません。

`level` パラメーターを大きくすると再現率は高くなりますが、検索パフォーマンスが低下する可能性もあります。値はデフォルトで `1` になり、`1` から `10` の範囲です。デフォルト値では再現率が 90% になり、通常はほとんどのユースケースで十分です。ただし、より高い再現率が必要な場合は、この値を大きくしてください。

`level` パラメーターを調整するときに `enable_recall_calculation` を `true` に設定すると、異なる `level` 値を使用した検索の精度を評価できます。

## まとめ\{#conclusion}

この記事が、Zilliz Cloud のコレクション内のベクトルフィールドに対してインデックスを構築および最適化するプロセスを簡素化する強力なツールである AUTOINDEX の理解に役立ったことを願っています。検索とインデックスに最も適した構成を自動的に決定することで、AUTOINDEX は従来の方法と比較してユーザーの時間と労力を節約します。Performance-optimized クラスターまたは Capacity-optimized クラスターのいずれを使用している場合でも、AUTOINDEX はニーズに合わせて最適化されたインデックスにより、より高速で効率的な検索を実現できます。AUTOINDEX または Zilliz Cloud のその他の機能についてご質問がある場合は、お気軽に当社のチームまでお問い合わせください。いつでも喜んでサポートいたします。
