---
title: "session() | Java"
slug: /java/java/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.2
last_modified: FALSE
deprecate_since: false
notebook: false
description: "グローバルクラスター内の特定のクラスターに対する読み取り専用セッションを作成します。 | Java"
type: docx
token: Ay5BdddEboorRGxq3XacHXYHnwf
sidebar_position: 8
keywords: 
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - session()
  - javaV230
displayed_sidebar: javaSidebar

---

# session()

グローバルクラスター内の特定のクラスターに対する読み取り専用セッションを作成します。

```java
public MilvusClientV2Session session(String clusterId)
```

**パラメーター：**

- `clusterId`（*String*、必須） — 読み取りを処理するクラスターの ID です。ID が null または空の場合は、`MilvusClientException` がスローされます。

**戻り値：**

`MilvusClientV2Session` は、クエリ、検索、および ID による読み取りを選択したクラスターにルーティングします。バインディングを確認するには、`getClusterId()` を使用します。読み取りが完了したら、セッションを閉じます。

## 例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2Session;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

MilvusClientV2Session session = client.session("cluster-a");
try {
    QueryResp resp = session.query(QueryReq.builder()
        .collectionName("book_catalog")
        .filter("category == \"database\"")
        .outputFields(Arrays.asList("id", "title"))
        .limit(10)
        .build());
    System.out.println(resp.getQueryResults().size());
} finally {
    session.close();
}
```
