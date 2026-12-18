---
title: "addFileResource() | Java"
slug: /java/java/FileResources-addFileResource
sidebar_label: "addFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ローカルファイルを名前付きリソースとしてアップロードし、他の Milvus 操作（関数、アナライザーなど）から参照できるようにします。名前はデータベースごとに一意です。同じ名前を再利用すると、既存のリソースが上書きされます。 | Java"
type: docx
token: H0kadFay8oD1d0xserJcuL8wnhf
sidebar_position: 1
keywords: 
  - 字句検索
  - 最近傍検索
  - エージェント型 RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - addFileResource()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFileResource()

ローカルファイルを名前付きリソースとしてアップロードし、他の Milvus 操作（関数、アナライザーなど）から参照できるようにします。名前はデータベースごとに一意です。同じ名前を再利用すると、既存のリソースが上書きされます。

```java
public void addFileResource(AddFileResourceReq request)
```

## リクエスト構文\{#request-syntax}

```java
addFileResource(AddFileResourceReq.builder()
    .name(String name)
    .path(String path)
    .build()
);
```

**ビルダーメソッド：**

- `name(String name)`

    **[必須]**

    ファイルリソースの一意の名前です。

- `path(String path)`

    **[必須]**

    アップロードするファイルのローカルファイルシステムパスです。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.AddFileResourceReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Add a file resource from a path on the server
client.addFileResource(AddFileResourceReq.builder()
    .name("stopwords")
    .path("/data/stopwords-en.txt")
    .build());
```
