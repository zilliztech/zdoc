---
title: "NewFMIndex() | Go"
slug: /go/go/Index-NewFMIndex
sidebar_label: "NewFMIndex()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、大規模なテキストコレクションに対する全文検索用の FM インデックス構成を作成します。 | Go"
type: docx
token: Ssc4diNLwoorWTxbH6ecs2ZenAd
sidebar_position: 28
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - NewFMIndex
  - gov230
displayed_sidebar: goSidebar

---

# NewFMIndex()

この関数は、FM インデックスのスカラーインデックスを作成します。これは VARCHAR 用の正確なバイトレベルの部分文字列インデックスであり、候補を再チェックせずに、アンカー付き LIKE（前方一致、中間一致、後方一致）に応答します。

```go
func NewFMIndex() *FMIndex
```

**戻り値:**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。インデックスオプションを介して、これを `CreateIndex()` に渡します。両方のビルドパラメーターは省略可能です。未設定のままにすると、サーバーのデフォルト値が使用されます。

**ビルダーメソッド:**

- `WithIndexName(name string) *FMIndex`

    インデックスの名前を設定します。

- `WithSaSampleRate(rate int) *FMIndex`

    サフィックス配列のサンプリングレートを設定し、インデックスサイズと位置特定のレイテンシーをトレードオフします（件数のみのクエリには影響しません）。4 以上 256 以下である必要があります。サーバーのデフォルト値は 8 です。

- `WithBlockBytes(blockBytes int) *FMIndex`

    ランクディレクトリのブロック粒度をバイト単位で設定します。2 のべき乗で、8 以上 128 以下である必要があります。サーバーのデフォルト値は 64 です。ブロックを大きくすると、約 64 まではスループットを低下させることなく、常駐ディレクトリを縮小できます。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewFMIndex()

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "text_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
