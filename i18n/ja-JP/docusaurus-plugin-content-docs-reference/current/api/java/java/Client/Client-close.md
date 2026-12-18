---
title: "close() | Java"
slug: /java/java/Client-close
sidebar_label: "close()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "クライアントを閉じ、保留中の再試行をキャンセルして、gRPC チャネルを解放します。 | Java"
type: docx
token: TX2vdOOxtomTrQxK4EbcjxPCn1g
sidebar_position: 4
keywords: 
  - HNSW アルゴリズム
  - ベクトル類似検索
  - 近似最近傍探索
  - DiskANN
  - zilliz
  - zilliz cloud
  - クラウド
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

クライアントを閉じ、保留中の再試行をキャンセルして、gRPC チャネルを解放します。

```java
public void close()
public void close(long maxWaitSeconds) throws InterruptedException
```

引数なしのオーバーロードは、チャネルが終了するまで最大 60 秒間待機します。このオーバーロードは、割り込みを内部でログに記録します。タイムアウトを秒単位で指定し、割り込みを自身で処理するには、2 番目のオーバーロードを使用します。

## 例\{#example}

クライアントを使い終わったら、閉じます。

```java
client.close();
```
