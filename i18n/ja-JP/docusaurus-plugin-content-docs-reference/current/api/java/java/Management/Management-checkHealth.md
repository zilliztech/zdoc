---
title: "checkHealth() | Java"
slug: /java/java/Management-checkHealth
sidebar_label: "checkHealth()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、現在の Milvus インスタンスのヘルス状態を確認します。 | Java"
type: docx
token: TSuFdRAGiopuefxPbEVczwlCnRg
sidebar_position: 19
keywords: 
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - checkHealth()
  - javaV230
displayed_sidebar: javaSidebar

---

# checkHealth()

この操作は、現在の Milvus インスタンスのヘルス状態を確認します。

```java
public CheckHealthResp checkHealth()
```

## リクエスト構文\{#request-syntax}

```java
CheckHealthResp()
```

**ビルダーメソッド：**

なし

**戻り値の型：**

*CheckHealthResp*

**戻り値の型：**

*CheckHealthResp*

**戻り値：**

現在の Milvus インスタンスに関する詳細情報を含む **CheckHealthResp** オブジェクトです。

- `getIsHealthy()` (*Boolean*)

    現在の Milvus インスタンスが正常な状態であるかどうかを示します。

- `getReasons()` (*List&lt;String&gt;*)

    サーバーが異常な状態である場合に、その理由を返します。

- `getQuotaStates()` (*List&lt;String&gt;*)

    異常な状態の名前です。リストには、"*ReadLimited*"、"*WriteLimited*"、"*DenyToRead*"、"*DenyToWrite*"、"*DenyToDDL*" が含まれる場合があります。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.response.CheckHealthResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Check healthy
CheckHealthResp healthyResp = client.checkHealth();
```
