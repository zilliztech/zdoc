---
title: "AUTOINDEX の説明 | Cloud"
slug: /autoindex-explained
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、さまざまな構成で動作するクラスターを提供しています。これらのクラスター上でインデックスを構築するには、それぞれ異なるアプローチが必要です。ユーザーがインデックスパラメーターの調整や微調整に手間をかけずに済むように、AUTOINDEX が役立ちます。 | Cloud"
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

# AUTOINDEX の説明

Zilliz Cloud は、さまざまな構成で動作するクラスターを提供しています。これらのクラスター上でインデックスを構築するには、それぞれ異なるアプローチが必要です。ユーザーがインデックスパラメーターの調整や微調整に手間をかけずに済むように、**AUTOINDEX** が役立ちます。

**AUTOINDEX** は、Zilliz Cloud で利用できる独自のインデックスタイプであり、より優れた検索パフォーマンスを実現できます。Zilliz Cloud のコレクションでベクトルフィールドまたはスカラーフィールドにインデックスを作成する場合は、**AUTOINDEX** が適用されます。

## 機能と利点\{#features-and-benefits}

ベクトルフィールドでは、**AUTOINDEX** はオープンソースの Milvus と比較して大幅なパフォーマンス上の利点を提供し、特定のデータセットでは最大 3 倍の QPS を実現します。AUTOINDEX を使用すると、Zilliz Cloud クラスターがサポートするすべてのフィールドタイプにインデックスを作成できます。これには、[密ベクトル](./use-dense-vector)、[バイナリベクトル](./use-binary-vector)、および [バイナリベクトル](./use-binary-vector) が含まれます。

スカラーフィールドでは、**AUTOINDEX** がフィールドタイプと最も適切なスカラーインデックスタイプとの効率的なマッピングを提供します。

| フィールドタイプ | AUTOINDEX の解決先 | 説明 |
| --- | --- | --- |
| `VARCHAR` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | 文字列データ型です。詳細は、[文字列フィールド](./use-string-field) を参照してください。 |
| `INT8`, `INT16`, `INT32`, `INT64` | **BITMAP** (C < 100) / **STL_SORT** (C ≥ 100) | 整数です。詳細は、[Boolean と数値](./use-number-field) を参照してください。 |
| `FLOAT`, `DOUBLE` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | 浮動小数点です。詳細は、[Boolean と数値](./use-number-field) を参照してください。 |
| `BOOL` | **BITMAP** | ブール値です。詳細は、[Boolean と数値](./use-number-field) を参照してください。 |
| `ARRAY` | **BITMAP** (C&ast; < 100) / **INVERTED** ( C ≥ 100) | スカラー値の同種配列です。詳細は、[配列フィールド](./use-array-fields) を参照してください。 |
| `GEOMETRY` | **RTREE** | 空間情報を格納する幾何学データです。詳細は、[ジオメトリフィールド](./use-geometry-field) を参照してください。 |
| `TIMESTAMPTZ` | **STL_SORT** | タイムゾーンを考慮した ISO 8601 入力で、タイムゾーン間で一貫したフィルタリングと並べ替えを行うために UTC として保存されます。詳細は、[TIMESTAMPTZ フィールド](./use-timestamptz-field) を参照してください。 |

<Admonition type="info" title="Notes">

カーディナリティ（上の表の C）は、コレクション全体におけるフィールド内の一意の値の数を示します。たとえば、浮動小数点フィールドのカーディナリティは、そのフィールド内の異なる浮動小数点値の数です。

配列フィールドの場合、カーディナリティは、セグメント内のすべての配列にわたる**異なる要素値**の数です。例：

```plaintext
[1, 2, 3]
[2, 3, 4]
[1, 4, 5]
```

異なる要素値は `{1, 2, 3, 4, 5}` → カーディナリティ = **5** です。すべての配列からすべての要素をフラット化してから一意の値をカウントします。異なる配列の数や配列の長さではありません。

</Admonition>

**AUTOINDEX** は、次の点で高いパフォーマンスを発揮します。

- Single Instruction, Multiple Data（SIMD）を活用してクエリとストレージを高速化し、マシンの可能な限りのパフォーマンスを引き出します。

- データのグラフ化およびクロッピング戦略を最適化して、検索時にアクセスするデータポイントの数を減らします。

- 動的量子化戦略を実装して、距離計算のコストを削減します。

### コスト効率\{#cost-efficiency}

**AUTOINDEX** は、純粋なインメモリ、ハイブリッドディスク、メモリマップ（MMAP）モードをサポートし、容量とパフォーマンスに関するユーザーの多様なニーズに対応します。インメモリモードでは、**AUTOINDEX** は動的量子化を使用してメモリ使用量を大幅に削減します。ハイブリッドディスクモードでは、**AUTOINDEX** はデータを動的にキャッシュし、アルゴリズムを使用して I/O 操作を最小化しながら高いパフォーマンスを維持できます。

### 自律チューニング\{#autonomous-tuning}

近似最近傍（ANN）アルゴリズムでは、再現率とパフォーマンスのトレードオフが必要です。クエリパラメーターは結果に大きく影響します。クエリパラメーターのサイズが小さすぎると、再現率が極端に低くなり、ビジネス要件を満たせない可能性があります。反対に、クエリパラメーターのサイズが大きすぎると、パフォーマンスが大幅に低下します。

クエリパラメーターの選択には多くのドメイン固有の知識が必要であり、ユーザーの学習曲線が大幅に高まります。この問題に対処するため、**AUTOINDEX** はクエリパラメーターの選択を容易にするインテリジェントアルゴリズムを開発しました。インデックス構築中にユーザーのデータセットの分布を分析することで、**AUTOINDEX** はクエリパラメーターレコメンデーション用の機械学習モデルを活用し、再現率とパフォーマンスのトレードオフを実現します。これにより、ユーザーはクエリパラメーターを手動で設定する必要がなくなります。

<Admonition type="info" title="Notes">

Milvus のコードベースを Zilliz Cloud に移行する場合、使用するインデックスタイプを手動で変更する必要はありません。Zilliz Cloud は、インデックスの作成時に AUTOINDEX を自動的に適用します。

</Admonition>

## インデックス構築と検索の設定\{#index-building-and-search-settings}

インデックスを構築するプロセスでは、結果をより迅速に取得できるように、コレクション内のエンティティを特定の順序で並べ替えます。

Zilliz Cloud での浮動ベクトルのインデックス作成は難しくありません。インデックスタイプを **`AUTOINDEX`** に設定し、メトリックタイプを選択するだけで、Zilliz Cloud がインデックス構築プロセスと検索プロセスに最も適切な構成を決定します。メトリックタイプはベクトル間の距離の測定方法を決定し、考慮する必要がある唯一の項目です。

Milvus と Zilliz Cloud のインデックス構築設定の違いは次のとおりです。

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

検索パラメーター設定の違いは次のとおりです。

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

検索パフォーマンスをチューニングするには、インデックスタイプによって異なるパラメーターセットを調整する必要があります。たとえば、HNSW を使用する場合は調整すべきパラメーターは `ef` であり、IVF を使用する場合は調整するパラメーターは `nprobe` です。最適な再現率と検索パフォーマンスのバランスを取るには、使用するインデックスタイプに固有のこれらのパラメーターを微調整する必要があります。

Zilliz Cloud は、上記の複雑なパラメーターセットを扱う代わりに、検索パラメーターのチューニングを簡素化する統合パラメーター `level` を使用します。

`level` パラメーターを増やすと再現率が高くなりますが、検索パフォーマンスが低下する可能性もあります。値のデフォルトは `1` で、範囲は `1` から `10` です。デフォルト値では再現率が 90% になり、通常はほとんどのユースケースで十分です。ただし、より高い再現率が必要な場合は、この値を増やしてください。

`enable_recall_calculation` を `true` に設定して `level` パラメーターを調整することもできます。これにより、異なる `level` 値で検索の精度を評価できます。

## まとめ\{#conclusion}

この記事が、Zilliz Cloud のコレクション内のベクトルフィールドのインデックスを構築および最適化するプロセスを簡素化する強力なツールである AUTOINDEX をよりよく理解するのに役立つことを願っています。検索とインデックスに最適な構成を自動的に決定することで、AUTOINDEX は従来の方法と比較してユーザーの時間と労力を節約します。Performance-optimized クラスターまたは Capacity-optimized クラスターのいずれを使用している場合でも、AUTOINDEX はニーズに合わせて最適化されたインデックスにより、より高速で効率的な検索を実現します。AUTOINDEX または Zilliz Cloud のその他の機能についてご質問がある場合は、お気軽に当社のチームにお問い合わせください。喜んでお手伝いいたします。
