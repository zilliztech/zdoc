---
title: "refresh_external_collection() | Python"
slug: /python/python/Collections-refresh_external_collection
sidebar_label: "refresh_external_collection()"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、スキーマで定義された外部ストレージ内のデータファイルをスキャンし、それらのデータファイルとのマッピング関係を記録するメタデータファイルを生成します。 | Python"
type: docx
token: ZVs4dDpvmoXI0OxOnKhc9numnJd
sidebar_position: 30
keywords: 
  - スパースと高密度
  - 高密度ベクトル
  - 階層型ナビゲーション可能スモールワールド
  - 高密度埋め込み
  - zilliz
  - Zilliz Cloud
  - クラウド
  - refresh_external_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# refresh_external_collection()

この操作は、スキーマで定義された外部ストレージ内のデータファイルをスキャンし、それらのデータファイルとのマッピング関係を記録するメタデータファイルを生成します。

## リクエスト構文\{#request-syntax}

```python
refresh_external_collection(
    collection_name: str,
    external_source: str = "",
    external_spec: str = "",
    timeout: Optional[float] = None,
    **kwargs,    
) -> int
```

**パラメーター：**

- **collection_name** (*string*)

    **[必須]**

    既存の外部コレクションの名前です。

- **external_source** (*str*)

    外部ソース URI で、AWS S3 のオブジェクトパスに類似しています。

    `external_source` と `external_spec` は、両方を指定するか、両方とも省略してください。両方を省略した場合、リフレッシュは永続化されたソースと仕様を再利用します。

- **external_spec** (*str*)

    外部ソースの仕様であり、副次的なパラメーターのセットです。

    - **format** (*str*)

        対象ソースデータファイルの形式です。

        指定可能な値は `parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`external_source` に Milvus スナップショットのメタデータ JSON パス（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）を設定してください。

    - **snapshot_id** (*str*)

        Iceberg テーブルの ID です。`format` が `iceberg-table` の場合にのみ適用されます。

    - **extfs** (*string*)

        文字列化された JSON 構造の外部ファイルシステム設定です。

        指定可能なオプションは以下の通りです。

        - **access_key_id** (*string*)

            オブジェクトストレージサービスのアクセスキー ID です。

        - **access_key_val** (*string*)

            オブジェクトストレージサービスのアクセスキー値です。

        - **cloud_provider** (*string*)

            オブジェクトストレージサービスのクラウドプロバイダーです。

        - **region** (*string*)

            オブジェクトストレージサービスのリージョンです。

        - **use_iam** (*string*)

            バケットアクセス認証に AWS IAM を使用するかどうかです。

            指定可能な値は `"true"` または `"false"` です。

        - **iam_endpoint** (*string*)

            AWS IAM STS エンドポイントです。

        - **use_ssl** (*string*)

            オブジェクトストレージバケットへのアクセスに SSL を使用するかどうかです。

            指定可能な値は `"true"` または `"false"` です。

        - **use_virtual_host** (*string*)

            バケットアクセスに仮想ホスティングを使用するかどうかです。

            詳細は、[この記事](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html) を参照してください。

        - **storage_type** (*string*)

            ストレージタイプです。指定可能な値は `remote` です。

        - **role_arn** (*string*)

            バケット所有者から取得した AWS IAM ロール ARN です。

        - **external_id** (*string*)

            バケット所有者から取得した外部 ID です。

        - **load_frequency** (*string*)

            Milvus が一時認証情報を取得する間隔（秒）です。

- **timeout** (*float*)

    この操作のタイムアウト期間です。

    これを **None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*int*

**戻り値：**

作成された非同期ジョブを示す整数です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
import time

from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

job_id = client.refresh_external_collection(
    collection_name="test_collection"
)

while True:
    progress = client.get_refresh_external_collection_progress(job_id=job_id)
    print(f"  {progress.state}: {progress.progress}%")

    if progress.state == "RefreshCompleted":
        elapsed = progress.end_time - progress.start_time
        print(f"  Completed in {elapsed}ms")
        break
    elif progress.state == "RefreshFailed":
        print(f"  Failed: {progress.reason}")
        break

    time.sleep(2)
```

