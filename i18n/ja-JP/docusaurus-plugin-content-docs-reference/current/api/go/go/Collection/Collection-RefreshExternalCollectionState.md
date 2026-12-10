---
title: "RefreshExternalCollectionState | Go"
slug: /go/go/Collection-RefreshExternalCollectionState
sidebar_label: "RefreshExternalCollectionState"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RefreshExternalCollectionState インスタンスは、外部コレクションのリフレッシュジョブで取り得る状態を列挙します。リフレッシュジョブは `RefreshStateInProgress` から `RefreshStateCompleted` または `RefreshStateFailed` に遷移します。 | Go"
type: docx
token: Or8Gd2JEIo1swQxD3QTccFoBn9b
sidebar_position: 35
keywords: 
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - RefreshExternalCollectionState
  - gov230
displayed_sidebar: goSidebar

---

# RefreshExternalCollectionState

外部コレクションのリフレッシュジョブで取り得る状態を列挙します。リフレッシュジョブは、`RefreshStateInProgress` から `RefreshStateCompleted` または `RefreshStateFailed` に遷移します。

```go
type RefreshExternalCollectionState milvuspb.RefreshExternalCollectionState
```

**定数：**

- **RefreshStatePending** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshPending)

    リフレッシュジョブは保留中です。

- **RefreshStateInProgress** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshInProgress)

    リフレッシュジョブは実行中です。

- **RefreshStateCompleted** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshCompleted)

    リフレッシュジョブは完了しました。

- **RefreshStateFailed** = RefreshExternalCollectionState(RefreshExternalCollectionState_RefreshFailed)

    リフレッシュジョブは失敗しました。

**メソッド：**

- `String() string`

    状態の文字列表現を返します。

## 例\{#example}

RefreshExternalCollectionState の使用方法を示します。

```go
import (
	"context"
	"fmt"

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

info, err := cli.GetRefreshExternalCollectionProgress(ctx, milvusclient.NewGetRefreshExternalCollectionProgressOption(123))
if err != nil {
	// handle error
}

switch info.State {
case entity.RefreshStatePending, entity.RefreshStateInProgress:
	fmt.Println("refresh in progress")
case entity.RefreshStateCompleted:
	fmt.Println("refresh completed")
case entity.RefreshStateFailed:
	fmt.Println("refresh failed:", info.Reason)
}
```
