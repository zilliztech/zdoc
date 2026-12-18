---
title: "uploadFilesAsync() | Java"
slug: /java/java/VolumeFileManager-uploadFilesAsync
sidebar_label: "uploadFilesAsync()"
beta: false
added_since: FALSE
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将文件或目录异步上传到 Zilliz Cloud 存储卷，并可配置重试、并发、分片上传和进度报告。 | Java"
type: docx
token: Op8ydBXyZo2rlZxhgfNcaC3unRg
sidebar_position: 1
keywords: 
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - zilliz
  - zilliz cloud
  - 云
  - uploadFilesAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# uploadFilesAsync()

此操作会将文件或目录异步上传到 Zilliz Cloud 存储卷，并可配置重试、并发、分片上传和进度报告。

```java
public CompletableFuture<UploadFilesResult> uploadFilesAsync(UploadFilesRequest request)
```

## 请求语法\{#request-syntax}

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

**构建器方法：**

- `sourceFilePath(String sourceFilePath)`

    要上传的本地文件或目录。

- `targetVolumePath(String targetVolumePath)`

    存储卷内的目标目录。

- `uploadConcurrency(int uploadConcurrency)`

    并发上传的最大文件数。

- `maxRetries(int maxRetries)`

    每个文件的最大重试次数。

- `retryIntervalMillis(long retryIntervalMillis)`

    重试尝试之间的延迟，以毫秒为单位。

- `progressListener(ProgressListener progressListener)`

    用于接收 UploadProgress 快照的回调。

- `partSizeBytes(long partSizeBytes)`

    分片上传中每个分片的大小，以字节为单位。非正值会启用自动大小设置。

**返回类型：**

*CompletableFuture&lt;UploadFilesResult&gt;*

**返回：**

一个 **CompletableFuture**，在全部文件上传完成后以 **UploadFilesResult** 完成，指明目标存储卷和已上传路径，并包含以下字段：

**参数：**

- **volumeName** （*String*） -

    文件上传到的存储卷的名称。

- **path** （*String*） -

    已上传文件在存储卷内的路径。

## 示例\{#example}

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
