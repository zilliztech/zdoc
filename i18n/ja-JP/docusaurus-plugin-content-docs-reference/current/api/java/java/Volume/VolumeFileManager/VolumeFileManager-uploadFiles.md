---
title: "uploadFiles() | Java"
slug: /java/java/VolumeFileManager-uploadFiles
sidebar_label: "uploadFiles()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、再試行、同時実行、マルチパート、進捗の制御を備え、ファイルまたはディレクトリを Zilliz Cloud のボリュームに同期的にアップロードします。 | Java"
type: docx
token: FiyGdmoSHoDbrPxhSdncsMWbnhc
sidebar_position: 4
keywords: 
  - IVF
  - knn
  - 画像検索
  - LLMs
  - zilliz
  - zilliz cloud
  - クラウド
  - uploadFiles()
  - javaV230
displayed_sidebar: javaSidebar

---

# uploadFiles()

この操作は、再試行、同時実行、マルチパート、進捗の制御を備え、ファイルまたはディレクトリを Zilliz Cloud のボリュームに同期的にアップロードします。

```java
public UploadFilesResult uploadFiles(UploadFilesRequest request)
    throws ExecutionException, InterruptedException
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

*UploadFilesResult*

**戻り値：**

対象のボリュームとアップロード済みパスを識別する **UploadFilesResult** オブジェクトです。以下のフィールドがあります：

**パラメーター：**

- **volumeName** (*String*) -

    ファイルのアップロード先であるボリュームの名前です。

- **path** (*String*) -

    ボリューム内にアップロードされたファイルのパスです。

**例外：**

アップロードに失敗した場合は `ExecutionException` を、待機中のスレッドが中断された場合は `InterruptedException` を処理するか、呼び出し元のメソッドで両方の例外を宣言します。

## 例\{#example}

```java
UploadFilesResult result = volumeFileManager.uploadFiles(UploadFilesRequest.builder()
    .sourceFilePath("./data")
    .targetVolumePath("imports/")
    .uploadConcurrency(5)
    .maxRetries(5)
    .progressListener(progress -> System.out.println(progress.getPercent()))
    .build());
```
