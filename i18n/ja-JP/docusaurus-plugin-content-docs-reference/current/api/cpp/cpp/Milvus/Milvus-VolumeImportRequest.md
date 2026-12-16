---
title: "VolumeImportRequest | C++"
slug: /cpp/cpp/Milvus-VolumeImportRequest
sidebar_label: "VolumeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`VolumeImportRequest` は、Zilliz ボリュームから Zilliz Cloud インスタンスにデータを読み込むインポートジョブを説明します。このリクエストタイプは Zilliz Cloud 専用です。 | C++"
type: origin
token: shared-Milvus-VolumeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# VolumeImportRequest

`VolumeImportRequest` は、Zilliz ボリュームから Zilliz Cloud インスタンスにデータを読み込むインポートジョブを説明します。このリクエストタイプは Zilliz Cloud 専用です。

リクエストには、ターゲットクラスター ID、ソースボリューム名、およびインポートするデータパスが格納されます。`ToJson()` を呼び出して、それらの値をインポートジョブで使用する REST ペイロードにシリアル化します。デフォルトで構築されたリクエストでは、クラスター ID、ボリューム名、データパスコレクションが空です。

```cpp
class VolumeImportRequest : public BaseImportRequest<VolumeImportRequest>
```

## コンストラクター\{#constructor}

### `VolumeImportRequest()`\{#volumeimportrequest}

空のボリュームインポートリクエストを作成します。

## クラスター ID\{#cluster-id}

クラスター ID は、インポートされたデータを受け取る Zilliz Cloud クラスターを識別します。

### `const std::string& ClusterId() const`\{#const-stdstringand-clusterid-const}

設定されたクラスター ID を返します。

### `void SetClusterId(const std::string& cluster_id)`\{#void-setclusteridconst-stdstringand-clusterid}

クラスター ID を設定します。

**パラメーター**

- `cluster_id`: ターゲット Zilliz Cloud クラスターの ID です。

### `VolumeImportRequest& WithClusterId(const std::string& cluster_id)`\{#volumeimportrequestand-withclusteridconst-stdstringand-clusterid}

クラスター ID を設定し、メソッドチェーン用にリクエストを返します。

**パラメーター**

- `cluster_id`: ターゲット Zilliz Cloud クラスターの ID です。

## ボリューム名\{#volume-name}

ボリューム名は、インポートするデータを含む Zilliz ボリュームを識別します。

### `const std::string& VolumeName() const`\{#const-stdstringand-volumename-const}

設定されたボリューム名を返します。

### `void SetVolumeName(const std::string& volume_name)`\{#void-setvolumenameconst-stdstringand-volumename}

ボリューム名を設定します。

**パラメーター**

- `volume_name`: ソース Zilliz ボリュームの名前です。

### `VolumeImportRequest& WithVolumeName(const std::string& volume_name)`\{#volumeimportrequestand-withvolumenameconst-stdstringand-volumename}

ボリューム名を設定し、メソッドチェーン用にリクエストを返します。

**パラメーター**

- `volume_name`: ソース Zilliz ボリュームの名前です。

## データパス\{#data-paths}

データパスは、ボリュームからインポートするデータを識別します。パスは、パスグループのコレクションとして表されます。

### `const std::vector<std::vector<std::string>>& DataPaths() const`\{#const-stdvectorlessstdvectorlessstdstringgreatergreaterand-datapaths-const}

設定されたデータパスを返します。

### `void SetDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#void-setdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

データパスを設定します。リクエストは、ムーブセマンティクスにより、渡されたコレクションの所有権を取得します。

**パラメーター**

- `data_paths`: インポートするデータパスです。

### `VolumeImportRequest& WithDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#volumeimportrequestand-withdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

データパスを設定し、メソッドチェーン用にリクエストを返します。リクエストは、ムーブセマンティクスにより、渡されたコレクションの所有権を取得します。

**パラメーター**

- `data_paths`: インポートするデータパスです。

## シリアル化\{#serialization}

### `nlohmann::json ToJson() const override`\{#nlohmannjson-tojson-const-override}

リクエストを REST インポートジョブのペイロードにシリアル化します。ペイロードには、設定されたクラスター ID、ボリューム名、およびデータパスが含まれます。

## 例\{#example}

```cpp
#include "milvus/request/import/VolumeImportRequest.h"

VolumeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithVolumeName("YOUR_VOLUME_NAME")
       .WithDataPaths({
           {"YOUR_DATA_PATH_1", "YOUR_DATA_PATH_2"}
       });

nlohmann::json payload = request.ToJson();
```

## 関連トピック\{#related-topics}

- [CreateImportJobs](./DataImport-CreateImportJobs)
