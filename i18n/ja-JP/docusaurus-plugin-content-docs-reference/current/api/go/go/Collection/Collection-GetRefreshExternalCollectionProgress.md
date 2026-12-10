---
title: "GetRefreshExternalCollectionProgress() | Go"
slug: /go/go/Collection-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定された外部コレクションのリフレッシュジョブの進捗状況を返します。 | Go"
type: docx
token: OTM3db7aroAXAYxrTy4cyVbwnGG
sidebar_position: 31
keywords: 
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - zilliz
  - zilliz cloud
  - クラウド
  - GetRefreshExternalCollectionProgress()
  - gov230
displayed_sidebar: goSidebar

---

# GetRefreshExternalCollectionProgress()

この操作は、指定された外部コレクションのリフレッシュジョブの進捗状況を返します。

```go
func (c *Client) GetRefreshExternalCollectionProgress(ctx context.Context, option GetRefreshExternalCollectionProgressOption, callOptions ...grpc.CallOption) (*entity.RefreshExternalCollectionJobInfo, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewGetRefreshExternalCollectionProgressOption(jobID)

result, err := client.GetRefreshExternalCollectionProgress(option)
```

**パラメーター：**

- **jobID** (*int64*)

    `refresh_external_collection()` によって返されるジョブ ID です。

**戻り値の型：**

*&ast;[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo)*

**戻り値：**

指定された外部コレクションのリフレッシュジョブの詳細を記録する **RefreshExternalCollectionJobInfo** オブジェクトです。詳細は、[RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo) を参照してください。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    client.NewRefreshExternalCollectionOption("test_collection"))

jobID := refreshResult.JobID

for {
    progress, _ := client.GetRefreshExternalCollectionProgress(ctx,
        client.NewGetRefreshExternalCollectionProgressOption(jobID))

    fmt.Printf("State: %s\n", progress.State)

    if progress.State == entity.RefreshStateCompleted {
        fmt.Println("Refresh completed!")
        break
    }
    if progress.State == entity.RefreshStateFailed {
        fmt.Printf("Refresh failed: %s\n", progress.Reason)
        break
    }
    time.Sleep(2 * time.Second)
}
```
