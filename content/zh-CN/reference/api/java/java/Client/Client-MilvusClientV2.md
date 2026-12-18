---
title: "MilvusClientV2 | Java"
slug: /java/java/Client-MilvusClientV2
sidebar_label: "MilvusClientV2"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "MilvusClientV2 实例表示一个连接到特定 Zilliz Cloud 集群的 Java 客户端。 | Java"
type: docx
token: IeOWd0yR2onm5Ex6XyqcrGjKnpS
sidebar_position: 1
keywords: 
  - 向量 Database
  - IVF
  - knn
  - 图像搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - MilvusClientV2
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2

**MilvusClientV2** 实例表示一个连接到特定 Milvus 实例的 Java 客户端。

```java
io.milvus.v2.client.MilvusClientV2
```

## 构造函数\{#constructor}

构造一个用于常见用例的客户端。

<Admonition type="info" icon="📘" title="Notes">

此客户端可作为当前一组 API 的易用替代方案，这些 API 用于处理 Milvus 中的创建、读取、更新和删除（CRUD）操作。

</Admonition>

```java
MilvusClientV2(ConnectConfig connectConfig);
```

## 已弃用方法\{#deprecated-methods}

以下方法已弃用。

- `alterDatabase(AlterDatabaseReq)`

    自 SDK v2.5.3 起已弃用。请使用 `alterDatabaseProperties(AlterDatabasePropertiesReq)`。

- `createSchema()`

    自 SDK v2.5.9 起已弃用。请使用静态 `CreateSchema()` 方法。

- `alterCollection(AlterCollectionReq)`

    自 SDK v2.5.3 起已弃用。请使用 `alterCollectionProperties(AlterCollectionPropertiesReq)`。

- `alterIndex(AlterIndexReq)`

    自 SDK v2.5.3 起已弃用。请使用 `alterIndexProperties(AlterIndexPropertiesReq)`。

## [ConnectConfig](./Client-ConnectConfig)\{#connectconfig}

**[ConnectConfig](./Client-ConnectConfig)** 允许您在一处配置连接属性，以便 **MilvusClientV2** 可以引用它来创建和管理连接池。

```java
// use either token or username/password
ConnectConfig.builder()
    .uri(String uri)
    .token(String token)
    .username(String userName)
    .password(String password)
    .dbName(String dbName)
    .connectTimeoutMs(long connectTimeoutMs)
    .keepAliveTimeMs(long keepAliveTimeMs)
    .keepAliveTimeoutMs(long keepAliveTimeoutMs)
    .keepAliveWithoutCalls(Boolean keeAliveWithoutCalls)
    .rpcDeadlineMs(long rpcDeadlineMs)
    .clientKeyPath(String clientKeyPath)
    .clientPemPath(String clientPemPath)
    .caPemPath(String caPemPath)
    .serverPemPath(String serverPemPath)
    .serverName(String serverName)
    .proxyAddress(String proxyAddress)
    .secure(Boolean secure)
    .idleTimeoutMs(long idleTimeoutMs)
    .sslContext(SSLContext sslContext)
    .clientRequestId(ThreadLocal<String> clientRequestId)
    .build();
```

**构建器方法：**

- `uri(String uri)`

    Milvus 实例的 URI。例如：

    ```java
    YOUR_CLUSTER_ENDPOINT
    ```

- `token(String token)`

    用于访问指定 Milvus 实例的有效访问令牌。

    这可以作为分别设置 **user** 和 **password** 的推荐替代方案。

    设置此字段时，请注意：

    有效令牌应为用于访问目标集群的用户名和密码组合，两者以冒号（:）连接。例如，您可以将其设置为 `root:Milvus`，这是 root 用户的默认凭据。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

- `username(String userName)`

    用于连接指定 Milvus 实例的有效用户名。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **password** 一起使用。

- `password(String password)`

    用于连接指定 Milvus 实例的有效密码。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **user** 一起使用。

- `dbName(String databaseName)`

    目标 Milvus 实例所属的 Database 名称。

- `connectTimeoutMs(long connectTimeout)`

    此操作的超时时间，以毫秒为单位。

    该值默认为 **10000**。

- `keepAliveTimeMs(long keepAliveTime)`

    客户端向服务器发送的保活探测之间的时间间隔，以毫秒为单位。

    该值默认为 **55000**。

- `keepAliveTimeoutMs(long keepAliveTimeout)`

    服务器响应客户端发送的保活探测的超时时间，以毫秒为单位。

    该值默认为 **20000**。

- `keepAliveWithoutCalls(boolean enable)`

    是否在不发起请求的情况下发送保活探测。

    该值默认为 **false**。

- `rpcDeadlineMs(long rpcDeadline)`

    RPC 调用的截止时间（已禁用）。

    该值默认为 **0**，表示截止时间已禁用。

- `clientKeyPath(String clientKeyPath)`

    用于双向身份验证的客户端密钥文件路径。

- `clientPemPath(String clientPemPath)`

    用于双向身份验证的客户端 PEM 文件路径。

- `caPemPath(String caPemPath)`

    用于双向身份验证的 CA PEM 文件路径。

- `serverPemPath(String serverPemPath)`

    用于双向身份验证的服务器 PEM 文件路径。

- `serverName(String serverName)`

    预期的服务器名称。

- `proxyAddress(String proxyAddress)`

    用于建立连接的代理服务器地址。

- `secure(boolean enable)`

    是否为连接使用 TLS。

    该值默认为 **true**。

- `idleTimeoutMs(long idleTimeout)`

    连接的空闲超时时间。

- `.clientRequestId(ThreadLocal<String> clientRequestId)`

    客户端请求的 ID。您可以使用此参数维护一个线程映射，将每个线程映射到特定的请求 ID。

    请求 ID 将被传递到服务器，以便您可以从访问日志中确认哪个客户端调用了此接口。

**公共方法：**

- `getHost()`

    返回当前连接的 Milvus 实例的主机名。

- `getPort()`

    返回当前连接的 Milvus 实例的端口号。

- `getAuthorization()`

    返回用于建立当前连接的凭据。

- `getDbName()`

    返回当前正在使用的 Database 名称。

- `isSecure()`

    返回当前连接是否通过 TLS 建立。

- `getProxyAddress()`

    返回 **[ConnectConfig](./Client-ConnectConfig)** 中指定的代理服务器地址。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```
