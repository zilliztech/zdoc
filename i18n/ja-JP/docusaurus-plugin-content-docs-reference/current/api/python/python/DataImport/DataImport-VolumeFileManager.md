---
title: "VolumeFileManager | Python"
slug: /python/python/DataImport-VolumeFileManager
sidebar_label: "VolumeFileManager"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "\"`VolumeFileManager` インスタンスは、特定の Zilliz Cloud マネージドボリュームへの接続を維持します。データファイルをボリュームにアップロードする前に、`VolumeFileManager` インスタンスを初期化する必要があります。 | Python\" | Python"
type: docx
token: IbWgdAwWOoTa1exF2LicP9henJJ
sidebar_position: 2
keywords: 
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeFileManager
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeFileManager

**VolumeFileManager** インスタンスは、ローカルファイルの Zilliz Cloud ボリュームへのアップロードを管理します。

```python
class pymilvus.VolumeFileManager
```

## コンストラクター\{#constructor}

一連のパラメーター（**cloud_endpoint**、**api_key**、**volume_name** など）を指定して、**VolumeFileManager** オブジェクトを構築します。

```python
from pymilvus.bulk_writer import VolumeFileManager

manager = VolumeFileManager(
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    volume_name="book-volume",
)
```

**パラメーター：**

- **cloud_endpoint** (*str*)

    **[必須]**

    固定のクラウドエンドポイント URL です。国際リージョンでは `https://api.cloud.zilliz.com` を、中国のリージョンでは `https://api.cloud.zilliz.com.cn` を使用します。

- **api_key** (*str*)

    **[必須]**

    組織に関連付けられた API キーです。

- **volume_name** (*str*)

    **[必須]**

    ボリュームの名前です。

- **connect_type** (*ConnectType*)

    ボリュームへのアクセスに使用する接続タイプです。

    値はデフォルトで **ConnectType.AUTO** になり、ボリュームが内部エンドポイント経由で到達可能な場合は内部エンドポイントを使用し、それ以外の場合はパブリックエンドポイントを使用します。内部エンドポイントまたはパブリックエンドポイントのいずれかを使用するよう強制することもできます。

**戻り値の型：**

*VolumeFileManager*

**戻り値：**

**VolumeFileManager** オブジェクトです。

## メソッド\{#methods}

- **upload_file_to_volume()**

    ページ分割された存在チェックを使用して、ローカルファイルまたはディレクトリをボリュームにアップロードします。

    **パラメーター：**

    - **source_file_path** (*str*)

        **[必須]**

        アップロードするローカルファイルまたはディレクトリのパスです。

    - **target_volume_path** (*str*)

        **[必須]**

        ボリューム内のターゲットパスです。`..` セグメントを含むパスは拒否されます。

    - **upload_concurrency** (*int*)

        同時にアップロードするファイルの最大数です。値はデフォルトで **5** です。

    - **max_retries** (*int*)

        再試行可能な失敗に対する追加試行回数です。**0** を指定すると再試行が無効になります。値はデフォルトで **5** です。

    - **retry_interval** (*float*)

        再試行間に待機する秒数です。値はデフォルトで **5.0** です。

    - **progress_callback** (*Callable[[UploadProgress], None]*)

        アップロード中に、スロットリングされた [UploadProgress](./DataImport-UploadProgress) スナップショットを受け取るオプションのコールバックです。値はデフォルトで **None** です。

    - **part_size** (*int*)

        マルチパートアップロードのパーツサイズ（バイト単位）です。**0** を指定するとパーツサイズが自動的に選択されます。値はデフォルトで **0** です。

    - **upload_policy** (*[UploadPolicy](./DataImport-UploadPolicy)*)

        ターゲットオブジェクトをスキップできるかどうかを決定するために使用するポリシーです。値はデフォルトで **UploadPolicy.SKIP_IF_SAME_SIZE** です。

    - **temporary_directory** (*str*)

        一時アップロードマニフェストに使用するディレクトリです。値はデフォルトで **None** になり、システムの一時ディレクトリが使用されます。

    **戻り値の型：**

    *dict*

    **戻り値：**

    以下のキーを含む辞書です。

    - **volumeName** (*str*)

        ターゲットボリュームの名前です。

    - **volume_name** (*str*)

        ターゲットボリュームの名前です。

    - **path** (*str*)

        アップロードされたデータを保持するボリューム内のターゲットパスです。
