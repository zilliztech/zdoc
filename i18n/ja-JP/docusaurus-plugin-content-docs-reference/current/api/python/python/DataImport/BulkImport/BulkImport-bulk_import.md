---
title: "bulk_import() | Python"
slug: /python/python/BulkImport-bulk_import
sidebar_label: "bulk_import()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この関数は、オープンソースの Milvus または Zilliz Cloud 向けに一括インポートジョブを送信します。 | Python\" | Python"
type: docx
token: HVwRdVSbAo2jUexpxmdczdqPnzh
sidebar_position: 1
keywords: 
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - bulk_import()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# bulk_import()

project_id/region_id のルーティングとプロジェクトデータベースのインポート動作を追加します。

## リクエスト構文\{#request-syntax}

```python
# include-start milvus
bulk_import(
    url: str,
    collection_name: str,
    db_name: str = "",
    files: Optional[List[List[str]]] = None,
    api_key: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
bulk_import(
    url: str,
    collection_name: str,
    db_name: str = "",
    object_url: str = "",
    object_urls: Optional[List[List[str]]] = None,
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    access_key: str = "",
    secret_key: str = "",
    token: str = "",
    volume_name: str = "",
    data_paths: Optional[List[List[str]]] = None,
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
**[必須]**
対象コレクションの名前です。

- **db_name** (*str*)
デフォルト：`""`
対象データベースの名前です。

- **files** (*Optional[List[List[str]]]*)
デフォルト：`None`
ローカルのインポートファイルです。各ネストされたリストには、1 つの JSON ファイルまたは Parquet ファイル、あるいは関連する一連の NumPy ファイルが含まれます。

- **object_url** (*str*)
デフォルト：`""`
オブジェクトストレージからインポートするファイルのオブジェクト URL です。このパラメーターは非推奨です。代わりに **object_urls** を使用してください。

- **object_urls** (*Optional[List[List[str]]]*)
デフォルト：`None`
インポートするデータを含むオブジェクト URL です。各ネストされたリストには、1 つのオブジェクト URL またはフォルダーが含まれます。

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

- **access_key** (*str*)
デフォルト：`""`
オブジェクトストレージへのアクセスに使用するアクセスキーです。

- **secret_key** (*str*)
デフォルト：`""`
オブジェクトストレージへのアクセスに使用する秘密鍵です。

- **token** (*str*)
デフォルト：`""`
短期認証情報用に、オブジェクトストレージへのアクセスに使用するアクセストークンです。

- **volume_name** (*str*)
デフォルト：`""`
データをインポートする Zilliz Cloud 上のボリュームの名前です。

- **data_paths** (*Optional[List[List[str]]]*)
デフォルト：`None`
ボリュームからインポートするファイルのパスです。各ネストされたリストには、1 つのファイルまたはフォルダーのパスが含まれます。

- **verify** (*Optional[Union[bool, str]]*)
デフォルト：`True`
TLS 検証設定です。デフォルトのトラストストアで検証するには `True` を使用するか、CA 証明書のパスを指定してください。

- **cert** (*Optional[Union[str, tuple]]*)
デフォルト：`None`
クライアント証明書のパス、または相互 TLS 用の証明書と秘密鍵のペアです。

- **headers** (*Optional[Dict[str, str]]*)
デフォルト：`None`
リクエストにマージされる追加の HTTP ヘッダーです。呼び出し元の値は、同じ名前の SDK デフォルト値を上書きします。

    `pymilvus.bulk_writer.IDEMPOTENCY_KEY_HEADER` 定数（`"Idempotency-Key"`）をヘッダーキーとして使用できます。再試行時に同じ冪等キーを渡すと、2 つ目のインポートジョブを作成する代わりに、リクエストが元のインポートジョブに解決されます。

- **kwargs** (*Any*)
HTTP リクエストに転送される追加オプションです。

**戻り値の型：**

*requests.Response*

**戻り値：**

一括インポートエンドポイントから返される HTTP レスポンスです。送信したジョブの識別子については、JSON ペイロードを確認してください。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

この例では、ローカルファイルを Milvus サーバーに送信します。

```python
# include-start milvus
from pymilvus.bulk_writer import bulk_import

response = bulk_import(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    collection_name="book_chunks",
    files=[["./data/part-0001.parquet"]],
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import bulk_import

response = bulk_import(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
    collection_name="book_chunks",
    object_urls=[["s3://bucket/books/part-0001.parquet"]],
)
print(response.json())
# include-end
```
