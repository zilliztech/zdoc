# listVolumes()

Lists volumes with optional project, type, and pagination filters.

```java
public ListVolumesResponse listVolumes(ListVolumesRequest request)
```

## Request Syntax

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

A `ListVolumesResponse` contains the result count (`getCount()`), current page (`getCurrentPage()`), page size (`getPageSize()`), and a list of [VolumeInfo](describeVolume.md) objects (`getVolumes()`).

## Example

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
