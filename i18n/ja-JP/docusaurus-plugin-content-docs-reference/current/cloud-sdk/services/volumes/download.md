---
title: "download() | Cloud"
slug: /cloud-sdk/services/volumes/download
sidebar_label: "download()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ボリュームから単一ファイルまたはディレクトリプレフィックスを再帰的にローカルディスクへダウンロードします。 | Cloud"
sidebar_position: 483
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download()

ボリュームから単一ファイルまたはディレクトリプレフィックスを再帰的にローカルディスクへダウンロードします。

2 つの呼び出し形式がサポートされています: ``download(volume_name, remote_path, dest)`` と ``download("volume://<volume_name>/<path>", dest)``。

## Request syntax\{#request-syntax}

```python
download(
    volume_name: str,
    remote_path: str | os.PathLike[str],
    dest: str | os.PathLike[str] | None = None,
    recursive: bool = False,
    overwrite: bool = True,
    chunk_size: int = 65536,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Path | list[Path]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    ダウンロード元のボリュームの名前。
- **remote_path** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    取得するボリューム内のリモートパス。
- **dest** (*str | os.PathLike[str] | None*) -

    ダウンロードしたコンテンツの保存先ローカルパス。
- **recursive** (*bool*) -

    ダウンロードにサブディレクトリを含めるかどうか。
- **overwrite** (*bool*) -

    ダウンロード中に既存のローカルファイルを上書きするかどうか。
- **chunk_size** (*int*) -

    ダウンロードに使用する各チャンクのサイズ（バイト単位）。
- **expire_seconds** (*int | None*) -

    署名付き URL の有効期間（秒）。有効な値の範囲は 1～43200 です。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*Path | list[Path]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.download(
        "incoming",
        "samples/records.parquet",
        "./records.parquet",
        overwrite=True,
    )
```
