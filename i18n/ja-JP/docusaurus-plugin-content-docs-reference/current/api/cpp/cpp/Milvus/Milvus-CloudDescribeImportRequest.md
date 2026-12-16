---
title: "CloudDescribeImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudDescribeImportRequest
sidebar_label: "CloudDescribeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudDescribeImportRequest` は、インポートジョブの詳細取得、コミット、または中止を行うための Zilliz Cloud 専用のリクエストオブジェクトです。操作の識別に使用するクラスター、プロジェクト、リージョン、およびジョブの識別子を保持します。 | C++"
type: origin
token: shared-Milvus-CloudDescribeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudDescribeImportRequest

`CloudDescribeImportRequest` は、インポートジョブの詳細取得、コミット、または中止を行うための Zilliz Cloud 専用のリクエストオブジェクトです。操作の識別に使用するクラスター、プロジェクト、リージョン、およびジョブの識別子を保持します。

## コンストラクター\{#constructor}

### `CloudDescribeImportRequest()`\{#clouddescribeimportrequest}

空のリクエストを作成します。リクエストをシリアライズする前に、`Set*` または `With*` メソッドで識別子を設定してください。

## メソッド\{#methods}

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `const std::string& ClusterId() const` | `const std::string&` | クラスター ID を返します。 |
| `void SetClusterId(const std::string& cluster_id)` | `void` | クラスター ID を設定します。 |
| `CloudDescribeImportRequest& WithClusterId(const std::string& cluster_id)` | `CloudDescribeImportRequest&` | クラスター ID を設定し、チェーン用にリクエストを返します。 |
| `const std::string& ProjectId() const` | `const std::string&` | プロジェクトデータベースのデプロイに使用するプロジェクト ID を返します。 |
| `void SetProjectId(const std::string& project_id)` | `void` | プロジェクトデータベースのデプロイに使用するプロジェクト ID を設定します。 |
| `CloudDescribeImportRequest& WithProjectId(const std::string& project_id)` | `CloudDescribeImportRequest&` | プロジェクトデータベースのデプロイに使用するプロジェクト ID を設定し、チェーン用にリクエストを返します。 |
| `const std::string& RegionId() const` | `const std::string&` | プロジェクトデータベースのデプロイに使用するリージョン ID を返します。 |
| `void SetRegionId(const std::string& region_id)` | `void` | プロジェクトデータベースのデプロイに使用するリージョン ID を設定します。 |
| `CloudDescribeImportRequest& WithRegionId(const std::string& region_id)` | `CloudDescribeImportRequest&` | プロジェクトデータベースのデプロイに使用するリージョン ID を設定し、チェーン用にリクエストを返します。 |
| `const std::string& JobId() const` | `const std::string&` | インポートジョブ ID を返します。 |
| `void SetJobId(const std::string& job_id)` | `void` | インポートジョブ ID を設定します。 |
| `CloudDescribeImportRequest& WithJobId(const std::string& job_id)` | `CloudDescribeImportRequest&` | インポートジョブ ID を設定し、チェーン用にリクエストを返します。 |
| `nlohmann::json ToJson() const override` | `nlohmann::json` | リクエストを REST インポートジョブのペイロードにシリアライズします。 |

## 例\{#example}

```cpp
milvus::CloudDescribeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithJobId("YOUR_IMPORT_JOB_ID");

auto payload = request.ToJson();
```

## 関連項目\{#see-also}

- [CreateImportJobs](./DataImport-CreateImportJobs)
- [CommitImport](./DataImport-CommitImport)
- [AbortImport](./DataImport-AbortImport)
- [ListImportJobs](./DataImport-ListImportJobs)
- [GetImportJobProgress](./DataImport-GetImportJobProgress)
