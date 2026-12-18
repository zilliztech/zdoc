---
title: "MilvusClientV2Pool | Java"
slug: /java/java/Client-MilvusClientV2Pool
sidebar_label: "MilvusClientV2Pool"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "MilvusClientV2Pool インスタンスは、MilvusClientV2 オブジェクトのコネクションプールです。接続を頻繁に開いたり閉じたりすることを防ぎ、アプリケーションのパフォーマンスを向上させるため、MilvusClientV2 オブジェクトの数は自動的に増減します。 | Java"
type: docx
token: Trm7dn8V2o4jEUxPJFmcuO15nkc
sidebar_position: 2
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - Faiss
  - zilliz
  - zilliz cloud
  - クラウド
  - MilvusClientV2Pool
  - javaV230
displayed_sidebar: javaSidebar

---

# MilvusClientV2Pool

**MilvusClientV2Pool** インスタンスは、MilvusClientV2 オブジェクトのコネクションプールです。接続を頻繁に開いたり閉じたりすることを防ぎ、アプリケーションのパフォーマンスを向上させるため、MilvusClientV2 オブジェクトの数は自動的に増減します。

```java
io.milvus.pool.MilvusClientV2Pool
```

## コンストラクター\{#constructor}

一般的なユースケース向けのクライアントプールを構築します。

```java
MilvusClientV2Pool(PoolConfig poolConfig, ConnectConfig connectConfig);
```

**メソッド：**

- `getClient(String key)`

    プールからアイドル状態のクライアントオブジェクトを取得します。

    呼び出し元がクライアントを保持すると、そのクライアントはアクティブ状態としてマークされ、他の呼び出し元から取得できなくなります。

    - クライアント数が **MaxTotalPerKey** の値に達すると、このメソッドは **MaxBlockWaitDuration** の間ブロックされます。

    - **MaxBlockWaitDuration** の経過後も利用可能なアイドルクライアントがない場合、このメソッドは呼び出し元に null オブジェクトを返します。

- `returnClient(String key, MilvusClient grpcClient)`

    クライアントオブジェクトを返却します。クライアントが返却されると、アイドル状態になり、次の呼び出し元を待ちます。

    呼び出し元は、クライアントが確実に返却されるようにする必要があります。そうしない場合、クライアントはアクティブ状態のままとなり、次の呼び出し元から使用できなくなります。

    キーが存在しない場合、またはクライアントがこのキーグループに属していない場合は、例外をスローします。

- `getIdleClientNumber(String key)`

    キーグループのアイドルクライアント数を返します。

- `getActiveClientNumber(String key)`

    キーグループのアクティブクライアント数を返します。

- `getTotalIdleClientNumber()`

    すべてのキーグループのアイドルクライアント数を返します。

- `getTotalActiveClientNumber()`

    すべてのキーグループのアクティブクライアント数を返します。

- `clear(String key)`

    キーグループのアイドルクライアントを Release/disconnect します。

- `clear()`

    すべてのキーグループのアイドルクライアントを Release/disconnect します。

- `close()`

    すべてのキーグループのすべてのクライアントを Release/disconnect し、プールを閉じます。

## PoolConfig\{#poolconfig}

**PoolConfig** を使用すると、プールに対して特定の設定を行えます。

```java
PoolConfig poolConfig = PoolConfig.builder()
        .maxIdlePerKey(10) // max idle clients per key
        .maxTotalPerKey(20) // max total(idle + active) clients per key
        .maxTotal(100) // max total clients for all keys
        .maxBlockWaitDuration(Duration.ofSeconds(5L)) // getClient() will wait 5 seconds if no idle client available
        .minEvictableIdleDuration(Duration.ofSeconds(10L)) // if number of idle clients is larger than maxIdlePerKey, redundant idle clients will be evicted after 10 seconds
        .build();
```

**ビルダーメソッド：**

- `maxIdlePerKey(int maxIdlePerKey)`

    各キーのアイドルクライアントの最大数です。アイドルクライアント数がこの数を超えると、一部のクライアントが自動的に閉じられます。デフォルト値は 5 です。

- `minIdlePerKey(int minIdlePerKey)`

    各キーのアイドルクライアントの最小数です。デフォルト値は 0 です。

- `maxTotalPerKey(int maxTotalPerKey)`

    アイドルクライアントとアクティブクライアントを含む、各キーのクライアントの最大数です。デフォルト値は 10 です。

- `maxTotal(int maxTotal)`

    アイドルクライアントとアクティブクライアントを含む、すべてのキーのクライアントの合計最大数です。デフォルト値は 50 です。

- `blockWhenExhausted(boolean blockWhenExhausted)`

    クライアントの最大数に達し、すべてのクライアントがアクティブな場合、getClient() メソッドを一定期間ブロックします。このフラグが false の場合、クライアントの最大数に達し、すべてのクライアントがアクティブになると、getClient() は直ちに例外をスローします。デフォルト値は true です。

- `maxBlockWaitDuration(Duration maxBlockWaitDuration)`

    クライアントの最大数に達し、すべてのクライアントがアクティブな場合の最大ブロック期間です。デフォルト値は 3 秒です。

- `evictionPollingInterval(Duration evictionPollingInterval)`

    この期間ごとに、期限切れのアイドルクライアントをエビクションするアクションをトリガーします。デフォルト値は 60 秒です。

- `minEvictableIdleDuration(Duration minEvictableIdleDuration)`

    この期間が経過するとアイドルクライアントは期限切れになり、エビクションできるようになります。

- `testOnBorrow(boolean testOnBorrow)`

    このフラグを true に設定すると、getClient() が呼び出されるたびに、プールはクライアントの gRPC 接続が終了または閉じられているかを確認します。

- `testOnReturn(boolean testOnReturn)`

    このフラグを true に設定すると、returnClient() が呼び出されるたびに、プールはクライアントの gRPC 接続が終了または閉じられているかを確認します。

## [ConnectConfig](./Client-ConnectConfig)\{#connectconfig}

**[MilvusClientV2](./Client-MilvusClientV2)** ページの説明を参照してください。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.pool.PoolConfig;
import io.milvus.pool.MilvusClientV2Pool;
import java.time.Duration;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

PoolConfig poolConfig = PoolConfig.builder()
        .maxIdlePerKey(10) // max idle clients per key
        .maxTotalPerKey(20) // max total(idle + active) clients per key
        .maxTotal(100) // max total clients for all keys
        .maxBlockWaitDuration(Duration.ofSeconds(5L)) // getClient() will wait 5 seconds if no idle client available
        .minEvictableIdleDuration(Duration.ofSeconds(10L)) // if number of idle clients is larger than maxIdlePerKey, redundant idle clients will be evicted after 10 seconds
        .build();
MilvusClientV2Pool pool = new MilvusClientV2Pool(poolConfig, connectConfig);

MilvusClientV2 client = pool.getClient("client_name");
try {
    // use the client to do something
} catch (Exception e) {
} finally {
    pool.returnClient("client_name", client); // make sure the client is returned after use
}
```
