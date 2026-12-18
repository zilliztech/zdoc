---
title: "listVolumes() | Java"
slug: /java/java/VolumeManager-listVolumes
sidebar_label: "listVolumes()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Lists volumes with optional project, type, and pagination filters. | Java"
type: docx
token: CWVPd10ixoosYHxkJSScNe8mnoh
sidebar_position: 3
keywords: 
  - llm hallucinations
  - hybrid search
  - lexical search
  - nearest neighbor search
  - zilliz
  - zilliz cloud
  - cloud
  - listVolumes()
  - javaV230
displayed_sidebar: javaSidebar

---

# listVolumes()

Lists volumes with optional project, type, and pagination filters.

```java
public ListVolumesResponse listVolumes(ListVolumesRequest request)
```

## Request Syntax\{#request-syntax}

```java
ListVolumesRequest.builder()
    .projectId(projectId)
    .pageSize(pageSize)
    .currentPage(currentPage)
    .type(type)
    .build();
```

**BUILDER METHODS:**

- `projectId(String projectId)`

    The ID of the Zilliz Cloud project.

- `pageSize(Integer pageSize)`

    The number of volumes to return on each page.

- `currentPage(Integer currentPage)`

    The page number to return.

- `type(String type)`

    The optional volume type filter: `MANAGED` or `EXTERNAL`.

**RETURNS:**

A `ListVolumesResponse` contains the result count (`getCount()`), current page (`getCurrentPage()`), page size (`getPageSize()`), and a list of [VolumeInfo](./VolumeManager-describeVolume) objects (`getVolumes()`).

## Example\{#example}

Lists volumes with optional project, type, and pagination filters.

```java
ListVolumesResponse response = volumeManager.listVolumes(
    ListVolumesRequest.builder()
        .projectId(PROJECT_ID)
        .type("EXTERNAL")
        .currentPage(1)
        .pageSize(20)
        .build());
```
