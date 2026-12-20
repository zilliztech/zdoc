---
title: "list_import_jobs() | Python"
slug: /python/python/BulkImport-list_import_jobs
sidebar_label: "list_import_jobs()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この関数は、オプションのコレクションおよびページネーションフィルターを使用して、一括インポートジョブを一覧表示します。 | Python\" | Python"
type: docx
token: N13hd7jVjoA6B1xlgwic2GKRn5f
sidebar_position: 3
keywords: 
  - 質問応答システム
  - LLM 評価
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - zilliz
  - zilliz cloud
  - クラウド
  - list_import_jobs()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_import_jobs()

project_id と region_id によるフィルタリングを追加します。

## リクエスト構文\{#request-syntax}

```python
# include-start milvus
list_import_jobs(
    url: str,
    collection_name: str = "",
    db_name: str = "",
    api_key: str = "",
    page_size: int = 10,
    current_page: int = 1,
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
list_import_jobs(
    url: str,
    collection_name: str = "",
    db_name: str = "",
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    page_size: int = 10,
    current_page: int = 1,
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

- **collection_name** (*str*)
デフォルト：`""`
インポートジョブが一覧表示されるコレクションの名前です。

- **db_name** (*str*)
デフォルト：`""`
インポートジョブが一覧表示されるデータベースの名前です。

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

- **page_size** (*int*)
デフォルト：`10`
1 ページあたりに返されるインポートジョブの最大数です。

- **current_page** (*int*)
デフォルト：`1`
返すページ番号です。1 から始まります。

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

一致するインポートジョブとページネーション情報を含む HTTP レスポンスです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

次の例では、Milvus サーバーからインポートジョブを一覧表示します。

```python
# include-start milvus
from pymilvus.bulk_writer import list_import_jobs

response = list_import_jobs(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    collection_name="book_chunks",
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import list_import_jobs

response = list_import_jobs(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
)
print(response.json())
# include-end
```
