---
title: "FunctionScore | Go"
slug: /go/go/Collection-FunctionScore
sidebar_label: "FunctionScore"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "FunctionScore インスタンスは、検索時の FunctionScore メッセージをモデル化します。このメッセージは、一連のスコアリング関数（Boost Ranker など）と、`boostmode` や `functionmode` などのスコアオプションのパラメーターで構成されます。`WithFunctionScore()` を介して検索オプションに渡します。 | Go"
type: docx
token: XNZ5dgPuHo1PD8xMlAycMzjxnrc
sidebar_position: 30
keywords: 
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionScore
  - gov230
displayed_sidebar: goSidebar

---

# FunctionScore

検索時の FunctionScore メッセージをモデル化します。このメッセージは、一連のスコアリング関数（Boost Ranker など）と、`boost_mode` や `function_mode` などのスコアオプションのパラメーターで構成されます。`WithFunctionScore()` を介して検索オプションに渡します。

```go
type FunctionScore struct {
    Functions []*Function
    Params    map[string]string
}
```

**コンストラクター：**

- `NewFunctionScore()`

    空の FunctionScore を作成します。

**ビルダーメソッド：**

- `AddFunction(f *[Function](Function.md)) *FunctionScore`

    スコアにスコアリング関数を追加します。

- `WithParam(key string, value any) *FunctionScore`

    スコアオプションのパラメーターのキーと値のペアを設定し、値をその文字列表現に変換します。

**メソッド：**

- `Clone() *FunctionScore`

    スコアのディープコピーを返します。関数とパラメーターがコピーされるため、返されたスコアはソースと可変状態を共有しません。

- `ProtoMessage() *schemapb.FunctionScore`

    対応する protobuf の FunctionScore メッセージを返します。

- `ReadProto(p *schemapb.FunctionScore) *FunctionScore`

    protobuf の FunctionScore を構造体に解析します。

## 例\{#example}

FunctionScore の使用例を示します。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

score := entity.NewFunctionScore().
	AddFunction(entity.NewFunction().
		WithName("title_boost").
		WithType(entity.FunctionTypeRerank).
		WithParam("reranker", "boost").
		WithParam("weight", "2.0")).
	WithParam("boost_mode", "sum")

_, err = cli.Search(ctx, milvusclient.NewSearchOption("quick_setup", 5, []entity.Vector{entity.Text("hello")}).
	WithFunctionScore(score))
if err != nil {
	// handle error
}
```
