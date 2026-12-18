---
title: "uploadFilesAsync() | Java"
slug: /java/java/VolumeFileManager-uploadFilesAsync
sidebar_label: "uploadFilesAsync()"
beta: false
added_since: FALSE
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、設定可能な再試行、同時実行、マルチパート、進捗レポートを備え、ファイルまたはディレクトリを Zilliz Cloud のボリュームに非同期的にアップロードします。 | Java"
type: docx
token: Op8ydBXyZo2rlZxhgfNcaC3unRg
sidebar_position: 1
keywords: 
  - ANN 検索
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - zilliz
  - zilliz cloud
  - クラウド
  - uploadFilesAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# uploadFilesAsync()

この操作は、設定可能な再試行、同時実行、マルチパート、進捗レポートを備え、ファイルまたはディレクトリを Zilliz Cloud のボリュームに非同期的にアップロードします。

```java
public CompletableFuture<UploadFilesResult> uploadFilesAsync(UploadFilesRequest request)
```

## リクエスト構文\{#request-syntax}

```java
UploadFilesRequest.builder()
    .sourceFilePath(sourceFilePath)
    .targetVolumePath(targetVolumePath)
    .uploadConcurrency(uploadConcurrency)
    .maxRetries(maxRetries)
    .retryIntervalMillis(retryIntervalMillis)
    .progressListener(progressListener)
    .partSizeBytes(partSizeBytes)
    .build();
```

**ビルダーメソッド：**

- `sourceFilePath(String sourceFilePath)`

    アップロードするローカルファイルまたはディレクトリです。

- `targetVolumePath(String targetVolumePath)`

    ボリューム内の送信先ディレクトリです。

- `uploadConcurrency(int uploadConcurrency)`

    同時にアップロードするファイルの最大数です。

- `maxRetries(int maxRetries)`

    各ファイルの最大再試行回数です。

- `retryIntervalMillis(long retryIntervalMillis)`

    再試行の間隔（ミリ秒）です。

- `progressListener(ProgressListener progressListener)`

    UploadProgress スナップショットを受け取るコールバックです。

- `partSizeBytes(long partSizeBytes)`

    マルチパートアップロードのパートサイズ（バイト）です。正でない値は自動サイズ設定を有効にします。

**戻り値の型：**

*CompletableFuture&lt;UploadFilesResult&gt;*

**戻り値：**

すべてのファイルがアップロードされると、**UploadFilesResult** で完了する **CompletableFuture** です。この結果は、アップロード先のボリュームとアップロードされたパスを識別し、以下のフィールドを持ちます：

**パラメーター：**

- **volumeName** (*String*) -

    ファイルのアップロード先であるボリュームの名前です。

- **path** (*String*) -

    ボリューム内にアップロードされたファイルのパスです。

## 例\{#example}

```java
CompletableFuture<UploadFilesResult> future = volumeFileManager.uploadFilesAsync(UploadFilesRequest.builder()
    .sourceFilePath("./data")
    .targetVolumePath("imports/")
    .uploadConcurrency(5)
    .maxRetries(5)
    .progressListener(progress -> System.out.println(progress.getPercent()))
    .build());
try {
    UploadFilesResult result = future.join();
    System.out.println(result.getPath());
} catch (java.util.concurrent.CompletionException error) {
    System.err.println(error.getCause());
    throw error;
} finally {
    volumeFileManager.shutdownGracefully();
}
```
