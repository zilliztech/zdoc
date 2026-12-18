---
title: "listVolumes() | Java"
slug: /java/java/VolumeManager-listVolumes
sidebar_label: "listVolumes()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "列出存储卷，并支持可选的项目、类型和分页筛选条件。 | Java"
type: docx
token: CWVPd10ixoosYHxkJSScNe8mnoh
sidebar_position: 3
keywords: 
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - zilliz
  - zilliz cloud
  - 云
  - listVolumes()
  - javaV230
displayed_sidebar: javaSidebar

---

# listVolumes()

列出存储卷，并支持可选的项目、类型和分页筛选条件。

```java
public ListVolumesResponse listVolumes(ListVolumesRequest request)
```

## 请求语法\{#request-syntax}

```java
ListVolumesRequest.builder()
    .projectId(projectId)
    .pageSize(pageSize)
    .currentPage(currentPage)
    .type(type)
    .build();
```

**构建器方法：**

- `projectId(String projectId)`

    Zilliz Cloud 项目的 ID。

- `pageSize(Integer pageSize)`

    每页返回的存储卷数量。

- `currentPage(Integer currentPage)`

    要返回的页码。

- `type(String type)`

    可选的存储卷类型筛选条件：`MANAGED` 或 `EXTERNAL`。

**返回：**

`ListVolumesResponse` 包含结果数量（`getCount()`）、当前页码（`getCurrentPage()`）、每页大小（`getPageSize()`），以及 [VolumeInfo](./VolumeManager-describeVolume) 对象列表（`getVolumes()`）。

## 示例\{#example}

列出存储卷，并支持可选的项目、类型和分页筛选条件。

```java
ListVolumesResponse response = volumeManager.listVolumes(
    ListVolumesRequest.builder()
        .projectId(PROJECT_ID)
        .type("EXTERNAL")
        .currentPage(1)
        .pageSize(20)
        .build());
```
