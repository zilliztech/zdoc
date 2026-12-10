---
title: "NewAISAQIndex() | Go"
slug: /go/go/Index-NewAISAQIndex
sidebar_label: "NewAISAQIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、ベクトルフィールド用の AISAQ インデックス構成を作成します。AISAQ は、転置ファイル構成とプロダクト量子化された補助ストレージを組み合わせており、ビルダーメソッドを通じて調整できます。 | Go"
type: docx
token: DIoqdCpn0o0y2sxi2QtcIGsynbc
sidebar_position: 27
keywords: 
  - what is milvus
  - milvus データベース
  - milvus lite
  - milvus benchmark
  - zilliz
  - zilliz cloud
  - cloud
  - NewAISAQIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewAISAQIndex()

この関数は、AISAQ インデックス構成を作成します。これは DiskANN のバリアントであり、プロダクト量子化されたコードをグラフ内にインラインで保持して、ホップごとのランダム読み取り回数を削減します。

```go
func NewAISAQIndex(metricType MetricType) *aisaqIndex
```

**パラメーター：**

- **[metricType](./Management-MetricType)** (*[MetricType](./Management-MetricType)*)

    類似検索に使用する距離メトリクスの種類です（例：entity.COSINE、entity.L2、entity.IP）。

**戻り値の型：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。すべてのビルドパラメーターにはサーバー側のデフォルト値があるため、残りのパラメーターは `With*` メソッドを通じてオプトインできます。

**ビルダーメソッド：**

- `WithInlinePQ(inlinePQ int) *aisaqIndex`

    ノード内にインラインで保存される圧縮ベクトルの数を設定します。グラフの最大次数によって上限が決まり、範囲は [0, 2048] です。

- `WithPQCacheSize(bytes int) *aisaqIndex`

    圧縮ベクトルキャッシュのサイズをバイト単位で設定します。

- `WithRearrange(rearrange bool) *aisaqIndex`

    圧縮ベクトルの並べ替え検索最適化を有効にします。

- `WithPQReadIOEngine(engine string) *aisaqIndex`

    PQ ベクトルの読み取りに使用する IO エンジンを選択します。値は "aio"（サーバーのデフォルト）または "uring" です。

- `WithNumEntryPoints(numEntryPoints int) *aisaqIndex`

    グラフの構築時に生成および保存されるエントリーポイントの数を設定します。これはビルドパラメーターであり、検索ごとに調整する設定ではありません。

- `WithPQReadPageCacheSize(bytes int) *aisaqIndex`

    スレッドごとの読み取りページキャッシュのサイズをバイト単位で設定します。この設定は、ビルド時と検索時の両方で適用されます。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewAISAQIndex(entity.COSINE)

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
