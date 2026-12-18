---
title: "getServerVersionV2() | Java"
slug: /java/java/Client-getServerVersionV2
sidebar_label: "getServerVersionV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、サーバーのバージョン情報を取得します。バージョン文字列に加えてビルド時刻、Git コミット、Go バージョン、デプロイモードが必要な場合は、`detail(true)` を使用します。 | Java"
type: docx
token: KrSgdfCaJosFp5xwHIAcV0tAnec
sidebar_position: 6
keywords: 
  - 画像検索
  - LLMs
  - 機械学習
  - RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - getServerVersionV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# getServerVersionV2()

この操作は、サーバーのバージョン情報を取得します。バージョン文字列に加えてビルド時刻、Git コミット、Go バージョン、デプロイモードが必要な場合は、`detail(true)` を使用します。

```java
public GetServerVersionResp getServerVersionV2(GetServerVersionReq request)
```

## リクエスト構文\{#request-syntax}

```java
getServerVersionV2(GetServerVersionReq.builder()
    .detail(Boolean detail)
    .build());
```

**ビルダーメソッド：**

- `detail(Boolean detail)`

    サーバービルドの詳細情報を取得するかどうかを指定します。デフォルトは `Boolean.FALSE` です。

**戻り値の型：**

*GetServerVersionResp*

**戻り値：**

接続されている Milvus サーバーのバージョン情報を含む **GetServerVersionResp** オブジェクトです。

- `getVersion()` (*String*)

    Milvus サーバーのバージョンです。

- `getBuildTime()` (*String*)

    サーバーのビルド時刻です。

- `getGitCommit()` (*String*)

    サーバービルドの Git コミットです。

- `getGoVersion()` (*String*)

    サーバーのビルドに使用された Go バージョンです。

- `getDeployMode()` (*String*)

    サーバーのデプロイモードです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    検証に失敗した場合、またはこの操作に対してサーバーがエラーを返した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.GetServerVersionReq;
import io.milvus.v2.service.utility.response.GetServerVersionResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

GetServerVersionResp version = client.getServerVersionV2(GetServerVersionReq.builder()
        .detail(true)
        .build());
System.out.println(version.getVersion());
System.out.println(version.getGitCommit());
```

## 関連する操作\{#related-operations}

- [getServerVersion()](./Management-getServerVersion)
