---
title: "uploadFiles() | Java"
slug: /java/java/VolumeFileManager-uploadFiles
sidebar_label: "uploadFiles()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会将文件或目录同步上传到 Zilliz Cloud 存储卷，并支持重试、并发、分片上传和进度控制。 | Java"
type: docx
token: FiyGdmoSHoDbrPxhSdncsMWbnhc
sidebar_position: 4
keywords: 
  - IVF
  - knn
  - 图像搜索
  - LLMs
  - zilliz
  - zilliz cloud
  - 云
  - uploadFiles()
  - javaV230
displayed_sidebar: javaSidebar

---

# uploadFiles()

此操作会将文件或目录同步上传到 Zilliz Cloud 存储卷，并支持重试、并发、分片上传和进度控制。

```java
public UploadFilesResult uploadFiles(UploadFilesRequest request)
    throws ExecutionException, InterruptedException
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

    重试尝试之间的延迟，单位为毫秒。

- `progressListener(ProgressListener progressListener)`

    接收 UploadProgress 快照的回调。

- `partSizeBytes(long partSizeBytes)`

    分片上传的分片大小，以字节为单位。非正值会启用自动大小设置。

**返回类型：**

*UploadFilesResult*

**返回：**

一个 **UploadFilesResult** 对象，用于标识目标存储卷和上传路径，包含以下字段：

**参数：**

- **volumeName** （*String*） -

    文件上传到的存储卷名称。

- **path** （*String*） -

    存储卷内已上传文件的路径。

**异常：**

如果上传失败，请处理 `ExecutionException`；如果等待线程被中断，请处理 `InterruptedException`，或在调用方法中声明这两个异常。

## 示例\{#example}

```java
UploadFilesResult result = volumeFileManager.uploadFiles(UploadFilesRequest.builder()
    .sourceFilePath("./data")
    .targetVolumePath("imports/")
    .uploadConcurrency(5)
    .maxRetries(5)
    .progressListener(progress -> System.out.println(progress.getPercent()))
    .build());
```
