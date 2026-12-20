---
title: "commit_import() | Python"
slug: /python/python/BulkImport-commit_import
sidebar_label: "commit_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "2 フェーズコミット（2PC）フローの一環としてインポートジョブをコミットし、インポート済みデータを可視化します。 | Python"
type: origin
token: shared-BulkImport-commit_import
displayed_sidebar: pythonSidebar

---

# commit_import()

2 フェーズコミット（2PC）フローの一環としてインポートジョブをコミットし、インポート済みデータを可視化します。

## リクエスト構文\{#request-syntax}

```python
commit_import(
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
```

**パラメーター：**

- **url** (*str*)
**[必須]**
`http://localhost:19530` などの Milvus サーバーエンドポイントです。

- **job_id** (*str*)
**[必須]**
コミットするインポートジョブの ID です。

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

インポートコミットエンドポイントから返される HTTP レスポンスです。コミット結果については、JSON ペイロードを確認してください。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

この例では、完了したインポートジョブをコミットします。

```python
from pymilvus.bulk_writer import commit_import

response = commit_import(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    job_id="job-123",
)
print(response.json())
```
