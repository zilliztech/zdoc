---
title: "listFileResources() | Java"
slug: /java/java/FileResources-listFileResources
sidebar_label: "listFileResources()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、現在のデータベース内のアップロード済みファイルリソースをすべて一覧表示します。 | Java"
type: docx
token: JbG0d6GAdoOpkixsVUpcE0YMnPd
sidebar_position: 2
keywords: 
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - listFileResources()
  - javaV230
displayed_sidebar: javaSidebar

---

# listFileResources()

現在のデータベース内のアップロード済みファイルリソースをすべて一覧表示します。

```java
public ListFileResourcesResp listFileResources(ListFileResourcesReq request)
```

## リクエスト構文\{#request-syntax}

```java
listFileResources(ListFileResourcesReq.builder().build());
```

このリクエストにはパラメーターがありません。

**戻り値の型：**

*ListFileResourcesResp*

**戻り値：**

この操作の結果を含む **ListFileResourcesResp** オブジェクトです。

- `getResources()` (*List\<FileResourceInfo\>*)

    ファイルリソースの一覧です。各 **FileResourceInfo** には、以下のゲッターがあります。

    - `getName()` (*String*)

        リソースの一意の名前です。

    - `getPath()` (*String*)

        アップロードされた元のローカルパスです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.ListFileResourcesReq;
import io.milvus.v2.service.utility.response.ListFileResourcesResp;
import io.milvus.v2.service.utility.response.FileResourceInfo;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. List the file resources
ListFileResourcesResp resp = client.listFileResources(
    ListFileResourcesReq.builder().build()
);
for (FileResourceInfo res : resp.getResources()) {
    System.out.println(res.getName() + " -> " + res.getPath());
}
```
