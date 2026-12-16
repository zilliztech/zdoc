---
title: "CloudImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudImportRequest
sidebar_label: "CloudImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudImportRequest` は、ストレージバケットから Zilliz Cloud インスタンスにデータをインポートするための Zilliz Cloud 専用リクエストオブジェクトです。`BaseImportRequest<CloudImportRequest>` を継承し、リクエストを設定するためのチェーン可能な `With...()` メソッドを提供します。 | C++"
type: origin
token: shared-Milvus-CloudImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudImportRequest

`CloudImportRequest` は、ストレージバケットから Zilliz Cloud インスタンスにデータをインポートするための Zilliz Cloud 専用リクエストオブジェクトです。`BaseImportRequest<CloudImportRequest>` を継承し、リクエストを設定するためのチェーン可能な `With...()` メソッドを提供します。

インポートジョブを送信するには、`CloudImportRequest` を [CreateImportJobs](./DataImport-CreateImportJobs) とともに使用します。送信したジョブのステータスを確認するには、[GetImportJobProgress](./DataImport-GetImportJobProgress) または [ListImportJobs](./DataImport-ListImportJobs) を使用します。

## コンストラクター\{#constructor}

### CloudImportRequest()\{#cloudimportrequest}

```cpp
CloudImportRequest() = default;
```

空のクラウドインポートリクエストを作成します。

## クラスターとプロジェクトの設定\{#cluster-and-project-settings}

### ClusterId\{#clusterid}

```cpp
const std::string& ClusterId() const;
void SetClusterId(const std::string& cluster_id);
CloudImportRequest& WithClusterId(const std::string& cluster_id);
```

クラスター ID を取得または設定します。`WithClusterId()` は値を設定し、追加の設定をチェーンできるようにリクエストを返します。

### ProjectId\{#projectid}

```cpp
const std::string& ProjectId() const;
void SetProjectId(const std::string& project_id);
CloudImportRequest& WithProjectId(const std::string& project_id);
```

プロジェクトデータベースデプロイメントに使用するプロジェクト ID を取得または設定します。`WithProjectId()` は値を設定し、チェーンできるようにリクエストを返します。

### RegionId\{#regionid}

```cpp
const std::string& RegionId() const;
void SetRegionId(const std::string& region_id);
CloudImportRequest& WithRegionId(const std::string& region_id);
```

プロジェクトデータベースデプロイメントに使用するリージョン ID を取得または設定します。`WithRegionId()` は値を設定し、チェーンできるようにリクエストを返します。

## オブジェクトストレージ\{#object-storage}

### ObjectUrls\{#objecturls}

```cpp
const std::vector<std::vector<std::string>>& ObjectUrls() const;
void SetObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
CloudImportRequest& WithObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
```

インポートするオブジェクト URL を取得または設定します。`WithObjectUrls()` は値を設定し、チェーンできるようにリクエストを返します。

### ObjectUrl\{#objecturl}

```cpp
[[deprecated("Use ObjectUrls() instead")]] const std::string& ObjectUrl() const;
[[deprecated("Use SetObjectUrls() instead")]] void SetObjectUrl(const std::string& object_url);
[[deprecated("Use WithObjectUrls() instead")]] CloudImportRequest& WithObjectUrl(const std::string& object_url);
```

非推奨の単一オブジェクト URL アクセサーを提供します。代わりに対応する `ObjectUrls` メソッドを使用してください。

### AccessKey\{#accesskey}

```cpp
const std::string& AccessKey() const;
void SetAccessKey(const std::string& access_key);
CloudImportRequest& WithAccessKey(const std::string& access_key);
```

ストレージバケットのアクセスキーを取得または設定します。`WithAccessKey()` は値を設定し、チェーンできるようにリクエストを返します。

### SecretKey\{#secretkey}

```cpp
const std::string& SecretKey() const;
void SetSecretKey(const std::string& secret_key);
CloudImportRequest& WithSecretKey(const std::string& secret_key);
```

ストレージバケットのシークレットキーを取得または設定します。`WithSecretKey()` は値を設定し、チェーンできるようにリクエストを返します。

### Token\{#token}

```cpp
const std::string& Token() const;
void SetToken(const std::string& token);
CloudImportRequest& WithToken(const std::string& token);
```

短期認証情報に使用するトークンを取得または設定します。`WithToken()` は値を設定し、チェーンできるようにリクエストを返します。

## シリアル化\{#serialization}

### ToJson\{#tojson}

```cpp
nlohmann::json ToJson() const override;
```

リクエストを REST インポートジョブペイロードにシリアル化します。
