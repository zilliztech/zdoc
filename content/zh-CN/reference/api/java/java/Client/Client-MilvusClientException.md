---
title: "MilvusClientException | Java"
slug: /java/java/Client-MilvusClientException
sidebar_label: "MilvusClientException"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**MilvusClientException** 实例表示当客户端或服务端发生错误时，Milvus Java SDK v2 抛出的运行时异常。该异常携带 **ErrorCode**，用于描述故障类别，并可选择性地包含 Milvus 服务器返回的原始错误代码。 | Java"
type: origin
token: shared-Client-MilvusClientException
displayed_sidebar: javaSidebar

---

# MilvusClientException

**MilvusClientException** 实例表示当客户端或服务端发生错误时，Milvus Java SDK v2 抛出的运行时异常。该异常携带 **ErrorCode**，用于描述故障类别，并可选择性地包含 Milvus 服务器返回的原始错误代码。

```java
class io.milvus.v2.exception.MilvusClientException extends RuntimeException
```

## 构造函数\{#constructors}

构造 **MilvusClientException** 实例。

```java
MilvusClientException(ErrorCode errorCode, String message)
MilvusClientException(ErrorCode errorCode, Throwable e)
MilvusClientException(ErrorCode errorCode, String message, int serverErrCode, int legacyServerCode)
```

**参数：**

- **errorCode**（*ErrorCode*）

    此异常的错误代码。可能的值包括 `SUCCESS`、`COLLECTION_NOT_FOUND`、`SERVER_ERROR`、`INVALID_PARAMS`、`CLIENT_ERROR`、`RPC_ERROR` 和 `TIMEOUT`。

- **message**（*String*）

    此异常的详细消息。

- **e**（*Throwable*）

    此异常的根本原因。

- **serverErrCode**（*int*）

    Milvus 服务器返回的错误代码。

- **legacyServerCode**（*int*）

    较旧版本的 Milvus 服务器返回的旧版错误代码。

## 方法\{#methods}

- **getErrorCode()**（*ErrorCode*）

    返回此异常的错误代码。

- **getServerErrCode()**（*int*）

    返回 Milvus 服务器返回的错误代码；如果未设置，则返回 `0`。

- **getLegacyServerCode()**（*int*）

    返回较旧版本的 Milvus 服务器返回的旧版错误代码；如果未设置，则返回 `0`。

- **toString()**（*String*）

    返回此异常的字符串表示形式，其中包含错误代码名称；如果已设置服务器错误代码，则还会包含该服务器错误代码。

## ErrorCode\{#errorcode}

**ErrorCode** 枚举对 **MilvusClientException** 的故障类别进行分类。

| 常量 | 值 |
|---|---|
| **SUCCESS** | 0 |
| **COLLECTION_NOT_FOUND** | 1 |
| **SERVER_ERROR** | 2 |
| **INVALID_PARAMS** | 3 |
| **CLIENT_ERROR** | 4 |
| **RPC_ERROR** | 5 |
| **TIMEOUT** | 6 |

## 示例\{#example}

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
