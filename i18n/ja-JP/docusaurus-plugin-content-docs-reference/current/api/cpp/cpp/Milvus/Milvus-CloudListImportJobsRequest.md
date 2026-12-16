---
title: "CloudListImportJobsRequest | C++"
slug: /cpp/cpp/Milvus-CloudListImportJobsRequest
sidebar_label: "CloudListImportJobsRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud 専用です。`CloudListImportJobsRequest` は、Zilliz Cloud インスタンス上のインポートジョブを一覧表示するためのリクエストオブジェクトです。`BaseListImportJobsRequest<CloudListImportJobsRequest>` を継承し、リクエストの構築に必要なクラスター、プロジェクト、リージョン、ページネーションの設定を保持します。 | C++"
type: origin
token: shared-Milvus-CloudListImportJobsRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudListImportJobsRequest

Zilliz Cloud 専用です。`CloudListImportJobsRequest` は、Zilliz Cloud インスタンス上のインポートジョブを一覧表示するためのリクエストオブジェクトです。`BaseListImportJobsRequest<CloudListImportJobsRequest>` を継承し、リクエストの構築に必要なクラスター、プロジェクト、リージョン、ページネーションの設定を保持します。

## コンストラクター\{#constructor}

```cpp
CloudListImportJobsRequest() = default;
```

クラスター、プロジェクト、リージョンの識別子を空にし、ページネーション設定を 0 にしたリクエストを作成します。

## メソッド\{#methods}

| メソッド | 戻り値の型 | 説明 |
|---|---|---|
| `ClusterId()` | `const std::string&` | クラスター ID を返します。 |
| `SetClusterId(const std::string& cluster_id)` | `void` | クラスター ID を設定します。 |
| `WithClusterId(const std::string& cluster_id)` | `CloudListImportJobsRequest&` | クラスター ID を設定し、メソッドチェーン用のリクエストを返します。 |
| `ProjectId()` | `const std::string&` | プロジェクトデータベースのデプロイメントに使用するプロジェクト ID を返します。 |
| `SetProjectId(const std::string& project_id)` | `void` | プロジェクトデータベースのデプロイメントに使用するプロジェクト ID を設定します。 |
| `WithProjectId(const std::string& project_id)` | `CloudListImportJobsRequest&` | プロジェクトデータベースのデプロイメントに使用するプロジェクト ID を設定し、メソッドチェーン用のリクエストを返します。 |
| `RegionId()` | `const std::string&` | プロジェクトデータベースのデプロイメントに使用するリージョン ID を返します。 |
| `SetRegionId(const std::string& region_id)` | `void` | プロジェクトデータベースのデプロイメントに使用するリージョン ID を設定します。 |
| `WithRegionId(const std::string& region_id)` | `CloudListImportJobsRequest&` | プロジェクトデータベースのデプロイメントに使用するリージョン ID を設定し、メソッドチェーン用のリクエストを返します。 |
| `PageSize()` | `int64_t` | ページサイズを返します。 |
| `SetPageSize(int64_t page_size)` | `void` | ページサイズを設定します。 |
| `WithPageSize(int64_t page_size)` | `CloudListImportJobsRequest&` | ページサイズを設定し、メソッドチェーン用のリクエストを返します。 |
| `CurrentPage()` | `int64_t` | 現在のページ番号を返します。 |
| `SetCurrentPage(int64_t current_page)` | `void` | 現在のページ番号を設定します。 |
| `WithCurrentPage(int64_t current_page)` | `CloudListImportJobsRequest&` | 現在のページ番号を設定し、メソッドチェーン用のリクエストを返します。 |
| `ToJson()` | `nlohmann::json` | リクエストを REST インポートジョブのペイロードにシリアル化します。 |

## 例\{#example}

```cpp
#include "milvus/request/import/CloudListImportJobsRequest.h"

milvus::CloudListImportJobsRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithPageSize(20)
       .WithCurrentPage(1);

nlohmann::json payload = request.ToJson();
```
