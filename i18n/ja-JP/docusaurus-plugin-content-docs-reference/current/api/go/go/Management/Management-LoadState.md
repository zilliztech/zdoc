---
title: "LoadState | Go"
slug: /go/go/Management-LoadState
sidebar_label: "LoadState"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "コレクションまたはパーティションのロード状態を、進捗率を含めて表します。 | Go"
type: docx
token: XWSAdFkdDoaDPnxOtkEcuFETngL
sidebar_position: 19
keywords: 
  - 質問応答システム
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - zilliz
  - zilliz cloud
  - cloud
  - LoadState
  - gov230
displayed_sidebar: goSidebar

---

# LoadState

コレクションまたはパーティションのロード状態を、進捗率を含めて表します。

```go
type LoadState struct {
    State LoadStateCode
    Progress int64
}
```

**パラメーター：**

- **State** (*LoadStateCode*)

    コレクションまたはパーティションの現在のロード状態です。

    **定数：**

    - **LoadStateLoading**

        コレクションまたはパーティションはロード中です。

    - **LoadStateLoaded**

        コレクションまたはパーティションは完全にロードされています。

    - **LoadStateUnloading**

        コレクションまたはパーティションは解放中です。

    - **LoadStateNotLoad**

        コレクションまたはパーティションはロードされていません。

- **Progress** (*int64*)

    進捗率です。

## 例\{#example}

LoadState の使用例を示します。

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

loadState, err := cli.GetLoadState(ctx, milvusclient.NewGetLoadStateOption("quick_setup"))
if err != nil {
	// handle error
}
fmt.Println(loadState.State, loadState.Progress)

if loadState.State == entity.LoadStateLoaded {
	// collection is ready for search
}
```
