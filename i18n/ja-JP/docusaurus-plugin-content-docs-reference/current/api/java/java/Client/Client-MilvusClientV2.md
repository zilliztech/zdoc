---
title: "MilvusClientV2 | Java"
slug: /java/java/Client-MilvusClientV2
sidebar_label: "MilvusClientV2"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "MilvusClientV2 インスタンスは、特定の Zilliz Cloud クラスターに接続する Java クライアントを表します。 | Java"
type: docx
token: IeOWd0yR2onm5Ex6XyqcrGjKnpS
sidebar_position: 1
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - MilvusClientV2
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2

**MilvusClientV2** インスタンスは、特定の Milvus インスタンスに接続する Java クライアントを表します。

```java
io.milvus.v2.client.MilvusClientV2
```

## コンストラクター\{#constructor}

一般的なユースケース向けのクライアントを構築します。

<Admonition type="info" icon="📘" title="Notes">

このクライアントは、Milvus の作成、読み取り、更新、削除（CRUD）操作を処理する現在の一連の API に代わる、使いやすいクライアントです。

</Admonition>

```java
MilvusClientV2(ConnectConfig connectConfig);
```

## 非推奨のメソッド\{#deprecated-methods}

以下のメソッドは非推奨です。

- `alterDatabase(AlterDatabaseReq)`

    SDK v2.5.3 以降で非推奨です。`alterDatabaseProperties(AlterDatabasePropertiesReq)` を使用してください。

- `createSchema()`

    SDK v2.5.9 以降で非推奨です。静的メソッド `CreateSchema()` を使用してください。

- `alterCollection(AlterCollectionReq)`

    SDK v2.5.3 以降で非推奨です。`alterCollectionProperties(AlterCollectionPropertiesReq)` を使用してください。

- `alterIndex(AlterIndexReq)`

    SDK v2.5.3 以降で非推奨です。`alterIndexProperties(AlterIndexPropertiesReq)` を使用してください。

## [ConnectConfig](./Client-ConnectConfig)\{#connectconfig}

**[ConnectConfig](./Client-ConnectConfig)** を使用すると、接続プロパティを 1 か所で設定できるため、**MilvusClientV2** がそれを参照して接続プールを作成および管理できます。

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

**ビルダーメソッド：**

- `uri(String uri)`

    Milvus インスタンスの URI です。例：

    ```java
    YOUR_CLUSTER_ENDPOINT
    ```

- `token(String token)`

    指定された Milvus インスタンスにアクセスするための有効なアクセストークンです。

    **user** と **password** を個別に設定する代わりに使用できる推奨の方法です。

    このフィールドを設定する際は、以下に注意してください。

    有効なトークンは、ターゲットクラスターへのアクセスに使用するユーザー名とパスワードをコロン（:）で連結したものです。たとえば、root ユーザーのデフォルト認証情報である `root:Milvus` に設定できます。

    ターゲット Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にするには、[Authenticate User Access](https://milvus.io/docs/authenticate.md) を参照してください。

- `username(String userName)`

    指定された Milvus インスタンスへの接続に使用する有効なユーザー名です。

    ターゲット Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にするには、[Authenticate User Access](https://milvus.io/docs/authenticate.md) を参照してください。

    **password** と併用する必要があります。

- `password(String password)`

    指定された Milvus インスタンスへの接続に使用する有効なパスワードです。

    ターゲット Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にするには、[Authenticate User Access](https://milvus.io/docs/authenticate.md) を参照してください。

    **user** と併用する必要があります。

- `dbName(String databaseName)`

    ターゲット Milvus インスタンスが属するデータベースの名前です。

- `connectTimeoutMs(long connectTimeout)`

    この操作のタイムアウト期間です（ミリ秒単位）。

    デフォルト値は **10000** です。

- `keepAliveTimeMs(long keepAliveTime)`

    クライアントがサーバーにキープアライブプローブを送信する間隔です（ミリ秒単位）。

    デフォルト値は **55000** です。

- `keepAliveTimeoutMs(long keepAliveTimeout)`

    サーバーがクライアントから送信されたキープアライブプローブに応答するためのタイムアウト期間です（ミリ秒単位）。

    デフォルト値は **20000** です。

- `keepAliveWithoutCalls(boolean enable)`

    リクエストを行わずにキープアライブプローブを送信するかどうかです。

    デフォルト値は **false** です。

- `rpcDeadlineMs(long rpcDeadline)`

    RPC 呼び出しの期限です（無効）。

    デフォルト値は **0** で、期限が無効であることを示します。

- `clientKeyPath(String clientKeyPath)`

    双方向認証用のクライアントキーファイルのパスです。

- `clientPemPath(String clientPemPath)`

    双方向認証用のクライアント PEM ファイルのパスです。

- `caPemPath(String caPemPath)`

    双方向認証用の CA PEM ファイルのパスです。

- `serverPemPath(String serverPemPath)`

    双方向認証用のサーバー PEM ファイルのパスです。

- `serverName(String serverName)`

    サーバーの期待される名前です。

- `proxyAddress(String proxyAddress)`

    接続を確立するプロキシサーバーのアドレスです。

- `secure(boolean enable)`

    接続に TLS を使用するかどうかです。

    デフォルト値は **true** です。

- `idleTimeoutMs(long idleTimeout)`

    接続のアイドルタイムアウトです。

- `.clientRequestId(ThreadLocal<String> clientRequestId)`

    クライアントリクエストの ID です。このパラメーターを使用すると、スレッドのマップを維持し、各スレッドを特定のリクエスト ID に対応付けることができます。

    リクエスト ID はサーバーに渡されるため、アクセスログから、どのクライアントがこのインターフェイスを呼び出したかを確認できます。

**パブリックメソッド：**

- `getHost()`

    現在接続している Milvus インスタンスのホスト名を返します。

- `getPort()`

    現在接続している Milvus インスタンスのポート番号を返します。

- `getAuthorization()`

    現在の接続の確立に使用された認証情報を返します。

- `getDbName()`

    現在使用中のデータベースの名前を返します。

- `isSecure()`

    現在の接続が TLS 経由かどうかを返します。

- `getProxyAddress()`

    **[ConnectConfig](./Client-ConnectConfig)** で指定されたプロキシサーバーのアドレスを返します。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```
