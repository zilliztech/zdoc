---
title: "RefreshExternalCollectionJobInfo | Go"
slug: /go/go/Collection-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "RefreshExternalCollectionJobInfo インスタンスには、外部コレクションのリフレッシュジョブに関する情報が含まれます。 | Go"
type: docx
token: TxIQdcx34oB2CUxHIRMcRGPNnic
sidebar_position: 34
keywords: 
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - RefreshExternalCollectionJobInfo
  - gov230
displayed_sidebar: goSidebar

---

# RefreshExternalCollectionJobInfo

この型には、外部コレクションのリフレッシュジョブに関する情報が含まれます。

```go
type RefreshExternalCollectionJobInfo struct {
    JobID          int64
    CollectionName string
    State          RefreshExternalCollectionState
    Progress       int64
    Reason         string
    ExternalSource string
    ExternalSpec   string
    StartTime      int64
    EndTime        int64
}
```

**パラメーター：**

- **JobID** (*int64*)
リフレッシュジョブの一意の識別子です。

- **CollectionName** (*string*)
リフレッシュ対象のコレクションの名前です。

- **State** (*[RefreshExternalCollectionState](./Collection-RefreshExternalCollectionState)*)
リフレッシュジョブの現在の状態です。

- **Progress** (*int64*)
リフレッシュジョブの進捗率です。

- **Reason** (*string*)
現在の状態に関する追加情報または理由です。

- **ExternalSource** (*string*)
外部データソースの識別子です。

- **ExternalSpec** (*string*)
外部データソースの仕様（JSON）で、ファイル形式とオブジェクトストレージ設定を記述します。

- **StartTime** (*int64*)
ジョブが開始されたときの Unix タイムスタンプです。

- **EndTime** (*int64*)
ジョブが完了したときの Unix タイムスタンプです。

## 例\{#example}

RefreshExternalCollectionJobInfo の使用方法を示します。

```go
import (
	"context"
	"fmt"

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
fmt.Println(info.State, info.Progress)
```
