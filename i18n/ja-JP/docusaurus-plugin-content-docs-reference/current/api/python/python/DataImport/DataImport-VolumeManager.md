---
title: "VolumeManager | Python"
slug: /python/python/DataImport-VolumeManager
sidebar_label: "VolumeManager"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "\"`VolumeManager` インスタンスは、Zilliz Cloud のボリュームサービスへの接続を維持します。ボリュームを作成、一覧表示、または削除する前に、`VolumeManager` インスタンスを初期化する必要があります。 | Python\" | Python"
type: docx
token: G5c6dxWkno5FRAxeDMycR6AVntf
sidebar_position: 5
keywords: 
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - 非構造化データとは
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeManager
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeManager

**VolumeManager** インスタンスは、作成、削除、詳細取得、一覧表示など、Zilliz Cloud のボリュームを管理します。

```python
class pymilvus.VolumeManager
```

## コンストラクター\{#constructor}

**cloud_endpoint**、**api_key** などの一連のパラメーターを使用して、**VolumeManager** オブジェクトを構築します。

```python
from pymilvus.bulk_writer import VolumeManager

manager = VolumeManager(
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
)
```

**パラメーター：**

- **cloud_endpoint** (*str*)

    **[必須]**

    固定のクラウドエンドポイント URL です。国際リージョンでは `https://api.cloud.zilliz.com` を、中国のリージョンでは `https://api.cloud.zilliz.com.cn` を使用します。

- **api_key** (*str*)

    **[必須]**

    組織またはクラスターに関連付けられた API キーです。

**戻り値の型：**

*VolumeManager*

**戻り値：**

**VolumeManager** オブジェクトです。

## メソッド\{#methods}

- **create_volume()**

    指定されたプロジェクトおよびリージョンにボリュームを作成します。

    **パラメーター：**

    - **project_id** (*str*)

        **[必須]**

        プロジェクトの ID です。

    - **region_id** (*str*)

        **[必須]**

        リージョンの ID です。

    - **volume_name** (*str*)

        **[必須]**

        ボリュームの名前です。

    - **volume_type** (*str*)

        ボリュームのタイプです。指定できる値は **MANAGED** または **EXTERNAL** です。未設定の場合、デフォルトは **MANAGED** です。

    - **storage_integration_id** (*str*)

        ストレージ統合 ID です。**EXTERNAL** ボリュームタイプの場合に必要です。

    - **path** (*str*)

        **EXTERNAL** ボリュームタイプのストレージパスです。未設定の場合、値はストレージ統合のルートディレクトリに既定で設定されます。設定する場合、パスは `/` で終わる必要があります。

- **delete_volume()**

    ボリュームを削除します。

    **パラメーター：**

    - **volume_name** (*str*)

        **[必須]**

        削除するボリュームの名前です。

- **describe_volume()**

    特定のボリュームに関する詳細情報を取得します。

    **パラメーター：**

    - **volume_name** (*str*)

        **[必須]**

        詳細情報を取得するボリュームの名前です。

- **list_volumes()**

    指定されたプロジェクト配下のボリューム一覧を、ページ単位でクエリします。

    **パラメーター：**

    - **project_id** (*str*)

        **[必須]**

        プロジェクトの ID です。

    - **current_page** (*int*)

        現在のページです。値はデフォルトで **1** です。

    - **page_size** (*int*)

        各ページのサイズです。値はデフォルトで **10** です。

    - **volume_type** (*str*)

        ボリュームタイプで絞り込むフィルターです。指定できる値は **MANAGED** または **EXTERNAL** です。
