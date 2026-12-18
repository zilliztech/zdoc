---
title: "removeFileResource() | Java"
slug: /java/java/FileResources-removeFileResource
sidebar_label: "removeFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、アップロード済みのファイルリソースを名前で削除します。アクティブな関数またはアナライザーによってまだ参照されているリソースを削除すると、エラーが発生します。 | Java"
type: docx
token: I5yTdfJXNoHDICxSwWXcNjwxnoc
sidebar_position: 3
keywords: 
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - removeFileResource()
  - javaV230
displayed_sidebar: javaSidebar

---

# removeFileResource()

アップロード済みのファイルリソースを名前で削除します。アクティブな関数またはアナライザーによってまだ参照されているリソースを削除すると、エラーが発生します。

```java
public void removeFileResource(RemoveFileResourceReq request)
```

## リクエスト構文\{#request-syntax}

```java
removeFileResource(RemoveFileResourceReq.builder()
    .name(String name)
    .build()
);
```

**ビルダーメソッド：**

- `name(String name)`

    **[必須]**

    削除するファイルリソースの名前です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.RemoveFileResourceReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Remove a file resource
client.removeFileResource(RemoveFileResourceReq.builder()
    .name("stopwords")
    .build());
```
