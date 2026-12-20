---
title: "BulkImport() for Zilliz Cloud | Go"
slug: /go/go/DataImport-CloudBulkImport
sidebar_label: "BulkImport() for Zilliz Cloud"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation submits a bulk import job to a Zilliz Cloud cluster through the RESTful import API, including cloud object-URL and volume import sources. | Go"
type: docx
token: shared-DataImport-CloudBulkImport
sidebar_position: 14
keywords: 
  - bulk import
  - Zilliz Cloud
  - zilliz cloud
  - cloud
  - object URL
  - volume import
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# BulkImport() for Zilliz Cloud

Submits a bulk import job to a Zilliz Cloud cluster through the RESTful import API, including cloud object-URL and volume import sources.

<Admonition type="info" icon="📘" title="Notes">

This operation and its cloud option builders apply to Zilliz Cloud only. Open-source Milvus clusters use [`BulkImport()`](./DataImport-BulkImport) with `NewBulkImportOption`.

</Admonition>

```go
func NewCloudBulkImportOption(uri string, collectionName string, apiKey string, objectURL string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func NewCloudBulkImportOptionV2(uri string, collectionName string, apiKey string, objectUrls [][]string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func BulkImport(ctx context.Context, option *BulkImportOption) (*BulkImportResponse, error)
```

**PARAMETERS:**

- **uri** (*string*)

    **[REQUIRED]**

    The Zilliz Cloud endpoint, such as `https://api.cloud.zilliz.com`. The function appends `/v2/vectordb/jobs/import/create`.

- **collectionName** (*string*)

    **[REQUIRED]**

    The target collection name.

- **apiKey** (*string*)

    **[REQUIRED]**

    The Zilliz Cloud API key sent as a `Bearer` token in the `Authorization` header.

- **objectUrls** (*[][]string*)

    The object URLs that contain the data to import. Each inner slice contains a single object URL or folder. `NewCloudBulkImportOptionV2` takes the plural form; `NewCloudBulkImportOption` takes a single deprecated `objectURL` string.

- **clusterID** (*string*)

    The Zilliz Cloud cluster ID that receives the import.

- **accessKey** (*string*)

    The object-storage access key used for object-URL import.

- **secretKey** (*string*)

    The object-storage secret key used for object-URL import.

**CLOUD OPTION FIELDS:**

- **ObjectURL** (*string*)

    The deprecated singular object URL. Prefer `ObjectUrls`.

- **ObjectUrls** (*[][]string*)

    The plural object-URL form, set by `WithObjectUrls` or `NewCloudBulkImportOptionV2`.

- **ClusterID** (*string*)

    The target Zilliz Cloud cluster ID.

- **ProjectID** / **RegionID** (*string*)

    The Zilliz Cloud project-database routing fields, set by `WithProjectDatabase(projectID, regionID)`.

- **Token** (*string*)

    A short-term cloud credential token, set by `WithToken(token)`.

- **VolumeName** / **DataPaths** (*string* / *[][]string*)

    The Zilliz Cloud volume source and the file or folder paths inside it, set by `WithVolumeSource(volumeName, dataPaths...)`.

- **AccessKey** / **SecretKey** (*string*)

    The object-storage credentials for object-URL import.

- **Options** (*map[string]string*)

    Reserved extra import options forwarded to the REST request, set by `WithOption(key, value)`.

**BUILDER METHODS:**

- `WithDbName(dbName string) *BulkImportOption`

    Sets the target database name.

- `WithObjectUrls(objectUrls ...[]string) *BulkImportOption`

    Sets the object URLs that contain the data to import.

- `WithVolumeSource(volumeName string, dataPaths ...[]string) *BulkImportOption`

    Imports from a Zilliz Cloud volume. Each inner slice contains one file or folder path inside the volume.

- `WithProjectDatabase(projectID, regionID string) *BulkImportOption`

    Sets the Zilliz Cloud project database routing fields.

- `WithToken(token string) *BulkImportOption`

    Sets the short-term cloud credential token.

- `WithAPIKey(key string) *BulkImportOption`

    Sets the API key used in the `Authorization: Bearer` header.

- `WithOption(key, value string) *BulkImportOption`

    Adds a reserved extra option forwarded to the import API.

## Example\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

func main() {
	ctx := context.Background()
	option := bulkwriter.NewCloudBulkImportOptionV2(
		"https://api.cloud.zilliz.com",
		"my_collection",
		"YOUR_API_KEY",
		[][]string{{"s3://my-bucket/part-0001.parquet"}},
		"YOUR_CLUSTER_ID",
		"YOUR_ACCESS_KEY",
		"YOUR_SECRET_KEY",
	).WithProjectDatabase("YOUR_PROJECT_ID", "YOUR_REGION_ID")

	resp, err := bulkwriter.BulkImport(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("job id: %s", resp.Data.JobID)
}
```
