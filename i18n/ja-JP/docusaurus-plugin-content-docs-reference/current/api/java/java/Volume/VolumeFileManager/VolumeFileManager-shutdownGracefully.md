---
title: "shutdownGracefully() | Java"
slug: /java/java/VolumeFileManager-shutdownGracefully
sidebar_label: "shutdownGracefully()"
beta: false
added_since: FALSE
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、現在のボリュームストレージセッションを閉じ、そのリソースを解放します。 | Java"
type: docx
token: F1GvdNp0rosDfCxonr7cJpzcn9w
sidebar_position: 3
keywords: 
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - shutdownGracefully()
  - javaV230
displayed_sidebar: javaSidebar

---

# shutdownGracefully()

この操作は、現在のボリュームストレージセッションを閉じ、そのリソースを解放します。

```java
public void shutdownGracefully()
```

セッションを解放する前に、非同期アップロードがすべて完了するまで待機してください。

## 例\{#example}

```java
volumeFileManager.shutdownGracefully();
```
