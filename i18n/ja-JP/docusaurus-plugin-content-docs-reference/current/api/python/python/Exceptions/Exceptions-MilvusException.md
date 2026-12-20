---
title: "MilvusException | Python"
slug: /python/python/Exceptions-MilvusException
sidebar_label: "MilvusException"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**MilvusException** インスタンスは、失敗したリクエストやサーバー側の障害など、操作によって発生するエラーを表します。各例外は数値のエラーコードとメッセージを保持しているため、プログラムで障害を処理できます。 | Python"
type: origin
token: shared-Exceptions-MilvusException
displayed_sidebar: pythonSidebar

---

# MilvusException

**MilvusException** インスタンスは、失敗したリクエストやサーバー側の障害など、操作によって発生するエラーを表します。各例外は数値のエラーコードとメッセージを保持しているため、プログラムで障害を処理できます。

```python
class pymilvus.MilvusException
```

## コンストラクター\{#constructor}

**MilvusException** インスタンスを構築します。

```python
MilvusException(
    code: int = ErrorCode.UNEXPECTED_ERROR,
    message: str = "",
    compatible_code: int = common_pb2.UnexpectedError,
    *,
    is_input_error: bool = False,
    retriable: bool = False,
)
```

**パラメーター：**

- **code** (*int*)

    この例外の数値エラーコードです。

    デフォルト値は **ErrorCode.UNEXPECTED_ERROR** です。

- **message** (*str*)

    エラーの説明です。

    デフォルト値は空の文字列です。

- **compatible_code** (*int*)

    レガシー互換のエラーコードです。

    このパラメーターは、v2.4.0 より前のバージョンとの互換性のために維持されています。

- **is_input_error** (*bool*)

    サーバーがこのエラーを呼び出し元の入力エラーとして分類したかどうかです。

    入力エラーとは、リクエスト自体が不正な形式であることを意味します。そのため、修正するのは呼び出し元の責任です。サーバーは、リクエストを再試行したり別のレプリカにフェイルオーバーしたりせず、再試行不可にします。

- **retriable** (*bool*)

    同じリクエストを無条件に再試行することで成功する可能性があるかどうかです。

## プロパティ\{#properties}

- **code** (*int*)

    この例外の数値エラーコードです。

- **message** (*str*)

    エラーの説明です。

- **compatible_code** (*int*)

    レガシー互換のエラーコードです。

    このプロパティは、v2.4.0 より前のバージョンとの互換性のために維持されています。

- **is_input_error** (*bool*)

    サーバーがこのエラーを呼び出し元の入力エラーとして分類したかどうかです。

- **retriable** (*bool*)

    同じリクエストを無条件に再試行することで成功する可能性があるかどうかです。

## メソッド\{#methods}

- **from_status(status)**

    サーバーの **Status** オブジェクトから **MilvusException** を構築し、エラーコードとエラー分類を保持します。

## エラーコード\{#error-codes}

**MilvusException** は、次のクライアント側エラーコードを使用します。エラーがサーバーに起因する場合、**code** プロパティには、Milvus サーバーの共通 proto で定義されたエラーコードが格納されます。

| 定数 | 値 |
|---|---|
| **SUCCESS** | 0 |
| **UNEXPECTED_ERROR** | 1 |
| **RATE_LIMIT** | 8 |
| **FORCE_DENY** | 9 |
| **COLLECTION_NOT_FOUND** | 100 |
| **INDEX_NOT_FOUND** | 700 |

## サブクラス\{#subclasses}

次の例外クラスは **MilvusException** から派生します。

- **ParamError**

    パラメーターが正しくない場合に発生します。

- **ConnectError**

    クライアントがサーバーへの接続に失敗した場合に発生します。

- **MilvusUnavailableException**

    サーバーが利用できない場合に発生します。

- **CollectionNotExistException**

    コレクションが存在しない場合に発生します。

- **DescribeCollectionException**

    クライアントがコレクションの記述に失敗した場合に発生します。

- **PartitionAlreadyExistException**

    既存のパーティションを作成しようとした場合に発生します。

- **IndexNotExistException**

    インデックスが存在しない場合に発生します。

- **AmbiguousIndexName**

    複数のインデックスが存在し、インデックス名を指定する必要がある場合に発生します。

- **CannotInferSchemaException**

    クライアントがデータフレームをスキーマに変換できない場合に発生します。

- **SchemaNotReadyException**

    スキーマが無効な場合に発生します。

- **DataTypeNotMatchException**

    データ型が一致しない場合に発生します。

- **DataTypeNotSupportException**

    データ型がサポートされていない場合に発生します。

- **DataNotMatchException**

    挿入されたデータがスキーマと一致しない場合に発生します。

- **SchemaMismatchRetryableException**

    サーバーがスキーマ不一致エラーを返した場合に発生します。これは、キャッシュされたスキーマが古く、更新する必要があることを示します。

- **ConnectionNotExistException**

    接続が存在しない場合に発生します。

- **ConnectionConfigException**

    接続設定が無効な場合に発生します。

- **PrimaryKeyException**

    プライマリキーが無効な場合に発生します。

- **PartitionKeyException**

    パーティションキーが無効な場合に発生します。

- **ClusteringKeyException**

    クラスタリングキーが無効な場合に発生します。

- **FieldsTypeException**

    フィールドが無効な場合に発生します。

- **FunctionsTypeException**

    関数が無効な場合に発生します。

- **FieldTypeException**

    フィールドが無効な場合に発生します。

- **AutoIDException**

    autoID 設定が無効な場合に発生します。

- **InvalidConsistencyLevel**

    一貫性レベルが無効な場合に発生します。

- **ServerVersionIncompatibleException**

    サーバーのバージョンに互換性がない場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient, MilvusException

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

try:
    client.create_collection(
        collection_name="my_collection",
        dimension=5,
    )
except MilvusException as e:
    print(f"Error code: {e.code}")
    print(f"Error message: {e.message}")
```
