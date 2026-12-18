---
title: "MilvusClientException | Java"
slug: /java/java/Client-MilvusClientException
sidebar_label: "MilvusClientException"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**MilvusClientException** インスタンスは、クライアント側またはサーバー側のエラーが発生したときに Milvus Java SDK v2 がスローする実行時例外を表します。この例外は、失敗カテゴリを表す **ErrorCode** と、必要に応じて Milvus サーバーから返される生のエラーコードを保持します。 | Java"
type: origin
token: shared-Client-MilvusClientException
displayed_sidebar: javaSidebar

---

# MilvusClientException

**MilvusClientException** インスタンスは、クライアント側またはサーバー側のエラーが発生したときに Milvus Java SDK v2 がスローする実行時例外を表します。この例外は、失敗カテゴリを表す **ErrorCode** と、必要に応じて Milvus サーバーから返される生のエラーコードを保持します。

```java
class io.milvus.v2.exception.MilvusClientException extends RuntimeException
```

## コンストラクター\{#constructors}

**MilvusClientException** インスタンスを構築します。

```java
MilvusClientException(ErrorCode errorCode, String message)
MilvusClientException(ErrorCode errorCode, Throwable e)
MilvusClientException(ErrorCode errorCode, String message, int serverErrCode, int legacyServerCode)
```

**パラメーター：**

- **errorCode**（*ErrorCode*）

    この例外のエラーコードです。指定可能な値は `SUCCESS`、`COLLECTION_NOT_FOUND`、`SERVER_ERROR`、`INVALID_PARAMS`、`CLIENT_ERROR`、`RPC_ERROR`、`TIMEOUT` です。

- **message**（*String*）

    この例外の詳細メッセージです。

- **e**（*Throwable*）

    この例外の根本原因です。

- **serverErrCode**（*int*）

    Milvus サーバーから返されるエラーコードです。

- **legacyServerCode**（*int*）

    以前のバージョンの Milvus サーバーから返されるレガシーエラーコードです。

## メソッド\{#methods}

- **getErrorCode()**（*ErrorCode*）

    この例外のエラーコードを返します。

- **getServerErrCode()**（*int*）

    Milvus サーバーから返されるエラーコードを返します。設定されていない場合は `0` を返します。

- **getLegacyServerCode()**（*int*）

    以前のバージョンの Milvus サーバーから返されるレガシーエラーコードを返します。設定されていない場合は `0` を返します。

- **toString()**（*String*）

    この例外の文字列表現を返します。この文字列表現には、エラーコード名と、設定されている場合はサーバーエラーコードが含まれます。

## ErrorCode\{#errorcode}

**ErrorCode** 列挙型は、**MilvusClientException** の失敗カテゴリを分類します。

| 定数 | 値 |
|---|---|
| **SUCCESS** | 0 |
| **COLLECTION_NOT_FOUND** | 1 |
| **SERVER_ERROR** | 2 |
| **INVALID_PARAMS** | 3 |
| **CLIENT_ERROR** | 4 |
| **RPC_ERROR** | 5 |
| **TIMEOUT** | 6 |

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.exception.MilvusClientException;
import io.milvus.v2.service.collection.request.HasCollectionReq;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

try {
    Boolean exists = client.hasCollection(HasCollectionReq.builder()
            .collectionName("test")
            .build());
    System.out.println(exists);
} catch (MilvusClientException e) {
    System.out.println("Error code: " + e.getErrorCode());
    System.out.println("Error message: " + e.getMessage());
}
```
