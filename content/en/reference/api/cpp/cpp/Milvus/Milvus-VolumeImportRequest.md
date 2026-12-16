---
title: "VolumeImportRequest | C++"
slug: /cpp/cpp/Milvus-VolumeImportRequest
sidebar_label: "VolumeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`VolumeImportRequest` describes an import job that reads data from a Zilliz volume into a Zilliz Cloud instance. This request type is for Zilliz Cloud only. | C++"
type: origin
token: shared-Milvus-VolumeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# VolumeImportRequest

`VolumeImportRequest` describes an import job that reads data from a Zilliz volume into a Zilliz Cloud instance. This request type is for Zilliz Cloud only.

The request stores the target cluster ID, source volume name, and data paths to import. Call `ToJson()` to serialize those values into the REST payload used for an import job. A default-constructed request has an empty cluster ID, volume name, and data-path collection.

```cpp
class VolumeImportRequest : public BaseImportRequest<VolumeImportRequest>
```

## Constructor\{#constructor}

### `VolumeImportRequest()`\{#volumeimportrequest}

Creates an empty volume import request.

## Cluster ID\{#cluster-id}

The cluster ID identifies the Zilliz Cloud cluster that receives the imported data.

### `const std::string& ClusterId() const`\{#const-stdstringand-clusterid-const}

Returns the configured cluster ID.

### `void SetClusterId(const std::string& cluster_id)`\{#void-setclusteridconst-stdstringand-clusterid}

Sets the cluster ID.

**Parameters**

- `cluster_id`: The ID of the target Zilliz Cloud cluster.

### `VolumeImportRequest& WithClusterId(const std::string& cluster_id)`\{#volumeimportrequestand-withclusteridconst-stdstringand-clusterid}

Sets the cluster ID and returns the request for method chaining.

**Parameters**

- `cluster_id`: The ID of the target Zilliz Cloud cluster.

## Volume name\{#volume-name}

The volume name identifies the Zilliz volume that contains the data to import.

### `const std::string& VolumeName() const`\{#const-stdstringand-volumename-const}

Returns the configured volume name.

### `void SetVolumeName(const std::string& volume_name)`\{#void-setvolumenameconst-stdstringand-volumename}

Sets the volume name.

**Parameters**

- `volume_name`: The name of the source Zilliz volume.

### `VolumeImportRequest& WithVolumeName(const std::string& volume_name)`\{#volumeimportrequestand-withvolumenameconst-stdstringand-volumename}

Sets the volume name and returns the request for method chaining.

**Parameters**

- `volume_name`: The name of the source Zilliz volume.

## Data paths\{#data-paths}

The data paths identify the data to import from the volume. Paths are represented as a collection of path groups.

### `const std::vector<std::vector<std::string>>& DataPaths() const`\{#const-stdvectorlessstdvectorlessstdstringgreatergreaterand-datapaths-const}

Returns the configured data paths.

### `void SetDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#void-setdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

Sets the data paths. The request takes ownership of the supplied collection through move semantics.

**Parameters**

- `data_paths`: The data paths to import.

### `VolumeImportRequest& WithDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#volumeimportrequestand-withdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

Sets the data paths and returns the request for method chaining. The request takes ownership of the supplied collection through move semantics.

**Parameters**

- `data_paths`: The data paths to import.

## Serialization\{#serialization}

### `nlohmann::json ToJson() const override`\{#nlohmannjson-tojson-const-override}

Serializes the request into the REST import job payload. The payload contains the configured cluster ID, volume name, and data paths.

## Example\{#example}

```cpp
#include "milvus/request/import/VolumeImportRequest.h"

VolumeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithVolumeName("YOUR_VOLUME_NAME")
       .WithDataPaths({
           {"YOUR_DATA_PATH_1", "YOUR_DATA_PATH_2"}
       });

nlohmann::json payload = request.ToJson();
```

## Related topics\{#related-topics}

- [CreateImportJobs](./DataImport-CreateImportJobs)
