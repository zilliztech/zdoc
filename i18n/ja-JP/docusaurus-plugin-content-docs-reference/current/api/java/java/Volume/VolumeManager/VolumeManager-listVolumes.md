---
title: "listVolumes() | Java"
slug: /java/java/VolumeManager-listVolumes
sidebar_label: "listVolumes()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "オプションのプロジェクト、タイプ、およびページネーションフィルターを使用して、ボリュームを一覧表示します。 | Java"
type: docx
token: CWVPd10ixoosYHxkJSScNe8mnoh
sidebar_position: 3
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - listVolumes()
  - javaV230
displayed_sidebar: javaSidebar

---

# listVolumes()

オプションのプロジェクト、タイプ、およびページネーションフィルターを使用して、ボリュームを一覧表示します。

```java
public ListVolumesResponse listVolumes(ListVolumesRequest request)
```

## リクエスト構文\{#request-syntax}

```java
ListVolumesRequest.builder()
    .projectId(projectId)
    .pageSize(pageSize)
    .currentPage(currentPage)
    .type(type)
    .build();
```

**ビルダーメソッド：**

- `projectId(String projectId)`

    Zilliz Cloud プロジェクトの ID です。

- `pageSize(Integer pageSize)`

    各ページで返すボリューム数です。

- `currentPage(Integer currentPage)`

    返すページ番号です。

- `type(String type)`

    オプションのボリュームタイプフィルターです。`MANAGED` または `EXTERNAL` を指定します。

**戻り値：**

`ListVolumesResponse` には、結果件数（`getCount()`）、現在のページ（`getCurrentPage()`）、ページサイズ（`getPageSize()`）、および [VolumeInfo](./VolumeManager-describeVolume) オブジェクトのリスト（`getVolumes()`）が含まれます。

## 例\{#example}

オプションのプロジェクト、タイプ、およびページネーションフィルターを使用して、ボリュームを一覧表示します。

```java
ListVolumesResponse response = volumeManager.listVolumes(
    ListVolumesRequest.builder()
        .projectId(PROJECT_ID)
        .type("EXTERNAL")
        .currentPage(1)
        .pageSize(20)
        .build());
```
