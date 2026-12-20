---
title: "get_import_progress() | Python"
slug: /python/python/BulkImport-get_import_progress
sidebar_label: "get_import_progress()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この関数は、一括インポートジョブの現在の状態を返します。 | Python\" | Python"
type: docx
token: CNQIdgQvXoux0KxpXHxca8EMnjg
sidebar_position: 2
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - クラウド
  - get_import_progress()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_import_progress()

project_id、region_id、db_name、および DB-Name ヘッダーの動作を追加します。

## リクエスト構文\{#request-syntax}

```python
# include-start milvus
get_import_progress(
    url: str,
    job_id: str,
    api_key: str = "",
    db_name: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
get_import_progress(
    url: str,
    job_id: str,
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    db_name: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
```

**パラメーター：**

- **url** (*str*)
**[必須]**

    `http://localhost:19530` などの Milvus サーバーエンドポイントです。

- **job_id** (*str*)
**[必須]**
確認するインポートジョブの ID です。

- **cluster_id** (*str*)
デフォルト：`""`
Zilliz Cloud 上の Milvus インスタンスの ID です。

- **project_id** (*str*)
デフォルト：`""`
プロジェクトデータベース用の Zilliz Cloud プロジェクトの ID です。

- **region_id** (*str*)
デフォルト：`""`
プロジェクトデータベース用の Zilliz Cloud リージョンの ID です。

- **api_key** (*str*)
デフォルト：`""`

    `root:Milvus` などの Milvus 認証トークンです。

- **db_name** (*str*)
デフォルト：`""`
ロールベースアクセス制御用に `DB-Name` ヘッダーで送信されるデータベース名です。

- **verify** (*Optional[Union[bool, str]]*)
デフォルト：`True`
TLS 検証設定です。デフォルトのトラストストアで検証するには `True` を使用するか、CA 証明書のパスを指定してください。

- **cert** (*Optional[Union[str, tuple]]*)
デフォルト：`None`
クライアント証明書のパス、または相互 TLS 用の証明書と秘密鍵のペアです。

- **headers** (*Optional[Dict[str, str]]*)
デフォルト：`None`
リクエストにマージされる追加の HTTP ヘッダーです。呼び出し元の値は、同じ名前の SDK デフォルト値を上書きします。

- **kwargs** (*Any*)
HTTP リクエストに転送される追加オプションです。

**戻り値の型：**

*requests.Response*

**戻り値：**

現在の一括インポートジョブの状態と進捗を含む HTTP レスポンスです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

この例では、Milvus サーバーからインポートの進捗を取得します。

```python
# include-start milvus
from pymilvus.bulk_writer import get_import_progress

response = get_import_progress(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    job_id="job-123",
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import get_import_progress

response = get_import_progress(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
    job_id="job-123",
)
print(response.json())
# include-end
```
