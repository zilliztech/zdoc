---
title: "ListRefreshExternalCollectionJobs() | Go"
slug: /go/go/Collection-ListRefreshExternalCollectionJobs
sidebar_label: "ListRefreshExternalCollectionJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、外部コレクションのリフレッシュジョブを、すべてのコレクションまたは指定したコレクションについて一覧表示します。 | Go"
type: docx
token: KTeqdqUI2o3YO1xg3EXcJqGcnbe
sidebar_position: 32
keywords: 
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - ListRefreshExternalCollectionJobs()
  - gov230
displayed_sidebar: goSidebar

---

# ListRefreshExternalCollectionJobs()

この操作では、外部コレクションのリフレッシュジョブを、すべてのコレクションまたは指定したコレクションについて一覧表示します。

```go
func (c *Client) ListRefreshExternalCollectionJobs(ctx context.Context, option ListRefreshExternalCollectionJobsOption, callOptions ...grpc.CallOption) ([]*entity.RefreshExternalCollectionJobInfo, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewListRefreshExternalCollectionJobsOption(collectionName)

result, err := client.ListRefreshExternalCollectionJobs(option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。このパラメーターを指定しない場合は、すべての外部コレクションのリフレッシュジョブが返されます。

**戻り値の型:**

*[]*[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo), error*

**戻り値:**

[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo) 構造体のリストです。各構造体には、外部コレクションのリフレッシュジョブの詳細が記録されます。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
// List refresh jobs of a specified collection
option := client.NewListRefreshExternalCollectionJobsOption("test_collection")

result, err = client.ListRefreshExternalCollectionJobs(option)
```
